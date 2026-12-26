-- ============================================================
--  Mindivora — تحديث البورتال (8): رقم فاتورة تسلسلي لكل دفعة
--  بيتلزق مرة واحدة في Supabase > SQL Editor > Run
--  آمن يتشغل أكتر من مرة، وإضافي بس: ما بيمسحش أي بيانات.
--
--  كل دفعة بيبقى لها رقم فاتورة واضح ومتسجل بشكله الرسمي:
--      Mindivora_Robotics_00004
--  يعني: Mindivora + أول كلمة من اسم الكورس + رقم تسلسلي.
--  الترقيم لكل كورس لوحده: Robotics بيعدّ 00001، 00002…
--  وGame بيعدّ لوحده من 00001، وهكذا (Web / Mobile / 3D).
--  الدفعات الموجودة بتترقم بترتيب إنشائها جوه كل كورس، وأي
--  دفعة جديدة بتاخد الرقم اللي بعده في كورسها تلقائيًا من
--  قاعدة البيانات نفسها (عدّاد ذري، فمفيش رقمين زي بعض في
--  نفس الكورس حتى لو دفعتين اتسجلوا في نفس اللحظة).
--  الرقم ثابت: تعديل الدفعة أو تغيير اسم الجروب/الكورس بعد
--  كده ما بيغيرش رقم فاتورتها (الكورس بيتحفظ لقطة مع الدفعة).
--  ولي الأمر لو قال «أنا دفعت» تقدر تبحث برقم الفاتورة الكامل
--  أو برقمه بس في «الاشتراكات والدفع» أو «نشاط الطلاب».
-- ============================================================

-- ---------- الأعمدة وجدول العدّادات ----------
alter table public.payments
  add column if not exists invoice_no bigint;
alter table public.payments
  add column if not exists invoice_course text;

create table if not exists public.payment_invoice_counters (
  course_key text primary key,
  last_no bigint not null default 0
);

-- ---------- لقطة كورس كل دفعة موجودة ----------
-- أول كلمة من اسم الكورس: Robotics / Game / Mobile / Web / 3D
update public.payments p
set invoice_course = split_part(g.course, ' ', 1)
from public.enrollments e
join public.portal_groups g on g.id = e.group_id
where e.id = p.enrollment_id
  and (p.invoice_course is null or p.invoice_course = '');

update public.payments
set invoice_course = 'Course'
where invoice_course is null or invoice_course = '';

-- ---------- ترقيم الدفعات الموجودة بترتيب إنشائها في كل كورس ----------
-- اللي مالوش رقم بس بياخد رقم، بيكمل بعد أكبر رقم في كورسه،
-- فإعادة تشغيل الملف ما بتغيرش أرقام اتسجلت قبل كده.
with ranked as (
  select id, invoice_course,
         row_number() over (
           partition by invoice_course order by created_at asc, id asc
         ) as rn
  from public.payments
  where invoice_no is null
),
base as (
  select invoice_course, coalesce(max(invoice_no), 0) as max_no
  from public.payments
  group by invoice_course
)
update public.payments p
set invoice_no = base.max_no + ranked.rn
from ranked
join base on base.invoice_course = ranked.invoice_course
where p.id = ranked.id;

-- العدّادات تكمل بعد أكبر رقم متسجل فعلًا في كل كورس
insert into public.payment_invoice_counters (course_key, last_no)
select invoice_course, max(invoice_no)
from public.payments
group by invoice_course
on conflict (course_key) do update
  set last_no = greatest(public.payment_invoice_counters.last_no, excluded.last_no);

alter table public.payments
  alter column invoice_no set not null;
alter table public.payments
  alter column invoice_course set not null;

create unique index if not exists payments_invoice_unique
  on public.payments (invoice_course, invoice_no);

-- ---------- أي دفعة جديدة تاخد الرقم اللي بعده في كورسها ----------
-- التريجر بيجيب الكورس من اشتراك الدفعة وجروبه، ويزود عدّاد
-- الكورس ذريًا. ولو حد حاول يغير رقم/كورس دفعة موجودة في
-- تعديل، القيم القديمة بتفضل زي ما هي.
create or replace function public.payments_assign_invoice_no()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_course text;
begin
  if tg_op = 'UPDATE' then
    if old.invoice_no is not null then
      new.invoice_no := old.invoice_no;
    end if;
    if old.invoice_course is not null and old.invoice_course <> '' then
      new.invoice_course := old.invoice_course;
    end if;
    return new;
  end if;

  if new.invoice_course is null or new.invoice_course = '' then
    select split_part(g.course, ' ', 1) into v_course
    from public.enrollments e
    join public.portal_groups g on g.id = e.group_id
    where e.id = new.enrollment_id;
    new.invoice_course := coalesce(nullif(v_course, ''), 'Course');
  end if;

  if new.invoice_no is null then
    insert into public.payment_invoice_counters (course_key, last_no)
    values (new.invoice_course, 1)
    on conflict (course_key) do update
      set last_no = public.payment_invoice_counters.last_no + 1
    returning last_no into new.invoice_no;
  else
    -- رقم متبعت يدويًا: العدّاد ما يرجعش وراه أبدًا
    insert into public.payment_invoice_counters (course_key, last_no)
    values (new.invoice_course, new.invoice_no)
    on conflict (course_key) do update
      set last_no = greatest(public.payment_invoice_counters.last_no, excluded.last_no);
  end if;

  return new;
end;
$$;

drop trigger if exists payments_assign_invoice_no on public.payments;
create trigger payments_assign_invoice_no
  before insert or update on public.payments
  for each row execute function public.payments_assign_invoice_no();

-- ---------- الصلاحيات ----------
grant select, insert, update, delete on public.payments to authenticated;
grant all on public.payments to service_role;
-- العدّادات مقفولة: التريجر بيشتغل بصلاحيات مالك الدالة
-- (security definer) فهو بس اللي يزودها، ومفيش حساب يقدر
-- يلعب فيها مباشرة من الـAPI.
alter table public.payment_invoice_counters enable row level security;
revoke all on public.payment_invoice_counters from anon, authenticated;
grant all on public.payment_invoice_counters to service_role;

notify pgrst, 'reload schema';

-- خلصنا ✅ ارجع حدّث صفحة الأدمن: كل دفعة بقى جنبها رقم
-- فاتورتها بشكله الرسمي Mindivora_Robotics_00004 وهكذا لكل
-- كورس، والإنفويس بيطلع بنفس الرقم، وتقدر تبحث برقم الفاتورة
-- الكامل أو برقمه بس أو باسم الطالب في «الاشتراكات والدفع»
-- و«نشاط الطلاب» — البحث برقم الفاتورة بيدور في كل الشهور.
