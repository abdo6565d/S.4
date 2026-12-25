-- ============================================================
--  Mindivora — تحديث بورتال الطلاب (1)
--  بيتلزق مرة واحدة في Supabase > SQL Editor > Run
--  آمن يتشغل أكتر من مرة.
--  - مواعيد الجروب: كل يوم بساعته (schedule)
--  - الدفع بقى شهري: جدول payments لكل شهر لوحده
-- ============================================================

-- ---------- مواعيد الجروب: كل يوم وله ساعته ----------
alter table public.portal_groups
  add column if not exists schedule jsonb not null default '[]'::jsonb;
-- شكلها: [{"day":"الأحد","time":"17:00"},{"day":"الثلاثاء","time":"19:00"}]

-- ---------- الدفع الشهري ----------
create table if not exists public.payments (
  id            uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  student_id    uuid not null references public.profiles(id) on delete cascade,
  month         text not null check (month ~ '^\d{4}-\d{2}$'),  -- YYYY-MM
  amount_due    numeric not null default 0,
  amount_paid   numeric not null default 0,
  status        text not null default 'unpaid'
                check (status in ('full','partial','unpaid')),
  note          text not null default '',
  created_at    timestamptz not null default now(),
  unique (enrollment_id, month)
);

alter table public.payments enable row level security;

drop policy if exists "payments_admin_all" on public.payments;
drop policy if exists "payments_self_read" on public.payments;
create policy "payments_admin_all" on public.payments
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "payments_self_read" on public.payments
  for select to authenticated using (student_id = public.my_profile_id());

-- نقل الدفع الحالي المسجل على الاشتراكات لشهرنا الحالي
insert into public.payments (enrollment_id, student_id, month, amount_due, amount_paid, status)
select id, student_id, to_char(now(), 'YYYY-MM'), amount_total, amount_paid,
       case when payment_status = 'full' then 'full'
            when amount_paid > 0 then 'partial'
            else 'unpaid' end
from public.enrollments
on conflict (enrollment_id, month) do nothing;

-- ---------- منح الصلاحيات (GRANTS) لكل جداول البورتال ----------
grant all on public.profiles, public.portal_groups, public.enrollments,
             public.attendance, public.portal_messages, public.payments
  to service_role;
grant select, insert, update, delete
  on public.profiles, public.portal_groups, public.enrollments,
     public.attendance, public.portal_messages, public.payments
  to authenticated;
grant execute on function public.is_admin()      to anon, authenticated;
grant execute on function public.my_profile_id() to authenticated;
grant execute on function public.claim_profile() to authenticated;

-- خلصنا ✅
