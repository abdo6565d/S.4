-- ============================================================
--  Mindivora — تحديث البورتال (9): النفقات والمرتبات
--  بيتلزق مرة واحدة في Supabase > SQL Editor > Run
--  آمن يتشغل أكتر من مرة، وإضافي بس: ما بيمسحش أي بيانات.
--
--  - سعر سيشن لكل مدرس (teacher_rate) يتعدل من جدول المدرسين
--  - جدول نفقات (expenses): مرتبات المدرسين والنفقات اليدوية،
--    منظمة بالشهر من تاريخ النفقة، من غير أرقام تسلسلية
-- ============================================================

-- ---------- سعر سيشن المدرس ----------
alter table public.profiles
  add column if not exists is_teacher boolean not null default false;
alter table public.profiles
  add column if not exists teacher_rate numeric not null default 0;

-- القراءة على profiles مقصورة على أعمدة معينة (حماية الباسورد)،
-- فنضيف teacher_rate لقائمة الأعمدة المسموحة.
revoke select on public.profiles from authenticated;
revoke all on public.profiles from anon;
grant select (id, user_id, email, role, is_teacher, teacher_rate, name,
              parent_name, parent_phone, show_payment, show_attendance,
              show_progress, created_at)
  on public.profiles to authenticated;
grant insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;

-- ---------- جدول النفقات ----------
create table if not exists public.expenses (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  amount         numeric not null default 0,
  expense_date   date not null default current_date,
  category       text not null default 'عام',
  note           text not null default '',
  -- salary = مرتب مدرس اتحسب من سيشنز الشهر، expense = نفقة يدوية
  kind           text not null default 'expense',
  teacher_id     uuid references public.profiles(id) on delete set null,
  salary_month   text,            -- YYYY-MM شهر المرتب
  sessions_count integer not null default 0,
  rate           numeric not null default 0,
  -- رقم فاتورة المرتب التسلسلي: Mindivora_Salary_00001
  salary_no      integer,
  created_at     timestamptz not null default now()
);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'expenses_kind_check'
  ) then
    alter table public.expenses
      add constraint expenses_kind_check
      check (kind in ('salary', 'expense'));
  end if;
end $$;

create index if not exists expenses_date_idx on public.expenses (expense_date desc);
create index if not exists expenses_teacher_month_idx
  on public.expenses (teacher_id, salary_month) where kind = 'salary';

-- ---------- ترقيم فواتير المرتبات: Mindivora_Salary_00001 ----------
alter table public.expenses add column if not exists salary_no integer;
create sequence if not exists public.salary_no_seq;

-- مرتبات اتسجلت قبل الترقيم تاخد أرقامها بترتيب إنشائها.
with numbered as (
  select id, row_number() over (order by created_at, id) as rn
  from public.expenses where kind = 'salary' and salary_no is null
), base as (
  select coalesce(max(salary_no), 0) as mx from public.expenses
)
update public.expenses e
set salary_no = base.mx + numbered.rn
from numbered, base
where e.id = numbered.id;

select setval('public.salary_no_seq',
  greatest((select coalesce(max(salary_no), 0) from public.expenses), 1),
  (select coalesce(max(salary_no), 0) from public.expenses) > 0);

create unique index if not exists expenses_salary_no_unique
  on public.expenses (salary_no) where salary_no is not null;

create or replace function public.assign_salary_no()
returns trigger language plpgsql as $$
begin
  if new.kind = 'salary' and new.salary_no is null then
    new.salary_no := nextval('public.salary_no_seq');
  end if;
  return new;
end;
$$;
drop trigger if exists expenses_assign_salary_no on public.expenses;
create trigger expenses_assign_salary_no
  before insert on public.expenses
  for each row execute function public.assign_salary_no();

-- ---------- الصلاحيات: الأدمن بس ----------
-- is_admin بمطابقة قوية (user_id أو الإيميل) عشان الحساب
-- الأدمن+مدرس معًا يعدي. لو ظهرت رسالة «صلاحياتك الحالية مش أدمن»
-- شغل supabase/fix-expenses-admin.sql مرة واحدة.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where role = 'admin'
      and (user_id = auth.uid()
           or lower(trim(email)) = lower(trim(coalesce(auth.jwt() ->> 'email', ''))))
  );
$$;

alter table public.expenses enable row level security;
drop policy if exists "expenses_admin_all" on public.expenses;
create policy "expenses_admin_all" on public.expenses
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

revoke all on public.expenses from anon;
grant select, insert, update, delete on public.expenses to authenticated;
grant usage, select on sequence public.salary_no_seq to authenticated;
grant all on public.expenses to service_role;
grant execute on function public.is_admin() to anon, authenticated;

notify pgrst, 'reload schema';

-- خلصنا ✅ ارجع حدّث صفحة الأدمن: سعر السيشن بيتعدل من جدول
-- المدرسين، وصفحة «النفقات والمرتبات» فيها حساب مرتب كل مدرس
-- (سيشنز الشهر × سعر السيشن) وتسجيله كنفقة، ونفقات يدوية
-- منظمة بالشهر بإجمالياتها.
