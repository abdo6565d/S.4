-- ============================================================
--  Mindivora — إصلاح صلاحيات النفقات والمرتبات (أدمن + مدرس)
--  بيتلزق مرة واحدة في Supabase > SQL Editor > Run
--  آمن يتشغل أكتر من مرة، وإضافي بس: ما بيمسحش أي بيانات.
--
--  بيصلح رسالة: «صلاحياتك الحالية مش أدمن، فالحفظ اترفض»
--  لحساب abdelrahman@mindivora.com اللي هو أدمن ومدرس معًا:
--   1) بيتأكد إن بروفايله role=admin و is_teacher=true ومربوط
--      بحساب الدخول بتاعه.
--   2) بيعرّف is_admin() من جديد بمطابقة قوية (user_id أو الإيميل).
--   3) بيظبط جدول النفقات وصلاحياته (RLS + grants) للأدمن بس.
-- ============================================================

-- ---------- أعمدة المدرس ----------
alter table public.profiles
  add column if not exists is_teacher boolean not null default false;
alter table public.profiles
  add column if not exists teacher_rate numeric not null default 0;

-- ---------- حساب عبد الرحمن: أدمن + مدرس معًا ----------
-- لو البروفايل موجود (بأي دور قديم زي teacher) يبقى أدمن ومدرس.
update public.profiles
set role = 'admin', is_teacher = true
where lower(trim(email)) = 'abdelrahman@mindivora.com';

-- لو البروفايل مش موجود أصلًا، يتعمل من حساب الدخول.
insert into public.profiles (user_id, email, role, name, is_teacher)
select u.id, lower(trim(u.email)), 'admin', 'Abdelrahman Alaa', true
from auth.users u
where lower(trim(u.email)) = 'abdelrahman@mindivora.com'
  and not exists (
    select 1 from public.profiles p
    where lower(trim(p.email)) = 'abdelrahman@mindivora.com'
  );

-- ربط البروفايل بحساب الدخول لو لسه مش مربوط.
update public.profiles p
set user_id = u.id
from auth.users u
where lower(trim(p.email)) = 'abdelrahman@mindivora.com'
  and lower(trim(u.email)) = 'abdelrahman@mindivora.com'
  and p.user_id is null
  and not exists (select 1 from public.profiles p2 where p2.user_id = u.id);

-- ---------- is_admin قوية: بالحساب أو بالإيميل ----------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where role = 'admin'
      and (user_id = auth.uid()
           or lower(trim(email)) = lower(trim(coalesce(auth.jwt() ->> 'email', ''))))
  );
$$;

create or replace function public.my_profile_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.profiles
  where user_id = auth.uid()
     or lower(trim(email)) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
  order by (role = 'admin') desc
  limit 1;
$$;

-- ---------- صلاحيات قراءة أعمدة البروفايل (من غير الباسورد) ----------
revoke select on public.profiles from authenticated;
revoke all on public.profiles from anon;
grant select (id, user_id, email, role, is_teacher, teacher_rate, name,
              parent_name, parent_phone, show_payment, show_attendance,
              show_progress, created_at)
  on public.profiles to authenticated;
grant insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;

-- ---------- جدول النفقات (لو تحديث 9 ما اتشغلش) ----------
create table if not exists public.expenses (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  amount         numeric not null default 0,
  expense_date   date not null default current_date,
  category       text not null default 'عام',
  note           text not null default '',
  kind           text not null default 'expense',
  teacher_id     uuid references public.profiles(id) on delete set null,
  salary_month   text,
  sessions_count integer not null default 0,
  rate           numeric not null default 0,
  salary_no      integer,
  created_at     timestamptz not null default now()
);
alter table public.expenses add column if not exists salary_no integer;
create sequence if not exists public.salary_no_seq;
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

-- ---------- RLS النفقات: الأدمن بس (حتى لو مدرس كمان) ----------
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
grant execute on function public.my_profile_id() to authenticated;

notify pgrst, 'reload schema';

-- خلصنا ✅ حدّث صفحة الأدمن وسجل دخولك بحساب
-- abdelrahman@mindivora.com: هتقدر تحفظ المرتبات والنفقات،
-- وحسابك يفضل مدرس كمان في جدول المدرسين والبورتال.
