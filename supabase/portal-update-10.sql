-- ============================================================
--  Mindivora — تحديث البورتال (10): تقارير تقدم الطلاب الشهرية
--  بيتلزق مرة واحدة في Supabase > SQL Editor > Run
--  آمن يتشغل أكتر من مرة، وإضافي بس: ما بيمسحش أي بيانات.
--
--  - المدرس يكتب تقرير شهري لكل طالب في كل جروب/كورس هو مسؤول عنه
--    (الطالب في أكتر من جروب = تقرير منفصل لكل جروب من مدرسه)
--  - الطالب يشوف تقاريره المنشورة بس، من كل مدرسينه وكل كورساته
--  - الأدمن يشوف ويدير الكل
-- ============================================================

create table if not exists public.student_reports (
  id               uuid primary key default gen_random_uuid(),
  student_id       uuid not null references public.profiles(id) on delete cascade,
  teacher_id       uuid not null references public.profiles(id) on delete cascade,
  group_id         uuid references public.portal_groups(id) on delete set null,
  enrollment_id    uuid references public.enrollments(id) on delete set null,
  course           text not null default '',
  level_label      text not null default '',
  level_number     integer not null default 1,
  total_levels     integer not null default 1,
  month            text not null,             -- YYYY-MM
  skills           jsonb not null default '[]'::jsonb,  -- [{name, score 1..5}]
  strengths        text not null default '',
  improve          text not null default '',
  project_progress integer not null default 0,          -- 0..100
  project_note     text not null default '',
  comment          text not null default '',
  next_steps       text not null default '',
  attendance_present integer not null default 0,
  attendance_total   integer not null default 0,
  published        boolean not null default false,
  student_read     boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- تقرير واحد لكل اشتراك (طالب × جروب) في الشهر — التعديل بيحدّثه.
create unique index if not exists student_reports_enrollment_month_unique
  on public.student_reports (enrollment_id, month)
  where enrollment_id is not null;
create index if not exists student_reports_student_idx
  on public.student_reports (student_id, month desc);
create index if not exists student_reports_teacher_idx
  on public.student_reports (teacher_id, month desc);

alter table public.student_reports enable row level security;

-- الأدمن: قراءة بس — ما بيعدلش ولا بينشئ تقارير، والسجلات القديمة ثابتة.
drop policy if exists "reports_admin_all" on public.student_reports;
drop policy if exists "reports_admin_read" on public.student_reports;
create policy "reports_admin_read" on public.student_reports
  for select to authenticated
  using (public.is_admin());

-- المدرس: ينشئ تقاريره لطلاب جروباته، ويعدّل/يمسح المسودة بس.
-- أول ما التقرير يتنشر يبقى ثابت: لا تعديل ولا مسح من أي حد.
drop policy if exists "reports_teacher_own" on public.student_reports;
drop policy if exists "reports_teacher_read" on public.student_reports;
create policy "reports_teacher_read" on public.student_reports
  for select to authenticated
  using (teacher_id = public.my_profile_id() and public.is_teacher());
drop policy if exists "reports_teacher_insert" on public.student_reports;
create policy "reports_teacher_insert" on public.student_reports
  for insert to authenticated
  with check (
    teacher_id = public.my_profile_id() and public.is_teacher()
    and group_id is not null and public.teaches_group(group_id)
  );
drop policy if exists "reports_teacher_update_draft" on public.student_reports;
create policy "reports_teacher_update_draft" on public.student_reports
  for update to authenticated
  using (teacher_id = public.my_profile_id() and public.is_teacher() and published = false)
  with check (
    teacher_id = public.my_profile_id() and public.is_teacher()
    and group_id is not null and public.teaches_group(group_id)
  );
drop policy if exists "reports_teacher_delete_draft" on public.student_reports;
create policy "reports_teacher_delete_draft" on public.student_reports
  for delete to authenticated
  using (teacher_id = public.my_profile_id() and public.is_teacher() and published = false);

-- الطالب: يقرأ تقاريره المنشورة بس (من كل مدرسينه وكورساته).
drop policy if exists "reports_student_read" on public.student_reports;
create policy "reports_student_read" on public.student_reports
  for select to authenticated
  using (student_id = public.my_profile_id() and published = true);

revoke all on public.student_reports from anon;
grant select, insert, update, delete on public.student_reports to authenticated;
grant all on public.student_reports to service_role;

-- الطالب يعلّم تقاريره كمقروءة (عدّاد الإشعارات على الحساب نفسه).
create or replace function public.mark_my_reports_read()
returns void language sql security definer set search_path = public as $$
  update public.student_reports
  set student_read = true
  where student_id = public.my_profile_id() and published = true
    and student_read = false;
$$;
revoke all on function public.mark_my_reports_read() from public, anon;
grant execute on function public.mark_my_reports_read() to authenticated;

notify pgrst, 'reload schema';

-- خلصنا ✅ بعدها حدّث صفحة البورتال: المدرس هيلاقي «📋 تقارير الطلاب»،
-- والطالب هيلاقي «📋 تقاريري» بتقارير كل كورس من كل مدرس بيتعامل معاه.
