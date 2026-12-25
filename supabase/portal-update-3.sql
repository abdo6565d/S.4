-- ============================================================
--  Mindivora — تحديث البورتال (3): المدرسين وبورتال المدرس
--  بيتلزق مرة واحدة في Supabase > SQL Editor > Run
--  آمن يتشغل أكتر من مرة، وإضافي بس: ما بيعدلش ولا يمسح
--  أي بيانات موجودة، والجداول الحالية زي ما هي.
--  - دور جديد teacher في profiles (نفس الجدول)
--  - كل جروب له مدرس مسؤول (portal_groups.teacher_id)
--  - الحضور بيتلعم من المدرس وبيتسجل مين علّمه (attendance.teacher_id)
--  - رسائل الطالب بتروح لمدرس جروبه، والمدرس يقدر يرد
--    (portal_messages.teacher_id / group_id / sender_role)
-- ============================================================

-- ---------- دور المدرس ----------
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('admin','student','teacher'));

-- ---------- أعمدة جديدة (إضافية بس) ----------
alter table public.portal_groups
  add column if not exists teacher_id uuid references public.profiles(id) on delete set null;
alter table public.attendance
  add column if not exists teacher_id uuid references public.profiles(id) on delete set null;
alter table public.portal_messages
  add column if not exists teacher_id uuid references public.profiles(id) on delete set null;
alter table public.portal_messages
  add column if not exists group_id uuid references public.portal_groups(id) on delete set null;
alter table public.portal_messages
  add column if not exists sender_role text not null default 'student';
alter table public.portal_messages drop constraint if exists portal_messages_sender_role_check;
alter table public.portal_messages
  add constraint portal_messages_sender_role_check check (sender_role in ('student','teacher'));

-- ---------- دوال مساعدة للصلاحيات ----------
create or replace function public.is_teacher()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = public.my_profile_id() and role = 'teacher'
  );
$$;

-- هل أنا المدرس المسؤول عن الجروب ده؟
create or replace function public.teaches_group(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.portal_groups
    where id = gid and teacher_id = public.my_profile_id()
  );
$$;

-- هل الطالب ده في جروب من جروباتي؟
create or replace function public.teaches_student(sid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.enrollments e
    join public.portal_groups g on g.id = e.group_id
    where e.student_id = sid and g.teacher_id = public.my_profile_id()
  );
$$;

-- ---------- البروفايلات ----------
-- المدرس يشوف طلاب جروباته، والطالب يشوف مدرس جروباته (الاسم بس عمليًا).
drop policy if exists "profiles_teacher_read_students" on public.profiles;
create policy "profiles_teacher_read_students" on public.profiles
  for select to authenticated using (
    public.is_teacher() and public.teaches_student(id)
  );
drop policy if exists "profiles_student_read_teachers" on public.profiles;
create policy "profiles_student_read_teachers" on public.profiles
  for select to authenticated using (
    role = 'teacher' and exists (
      select 1
      from public.enrollments e
      join public.portal_groups g on g.id = e.group_id
      where e.student_id = public.my_profile_id() and g.teacher_id = profiles.id
    )
  );

-- ---------- الجروبات والاشتراكات: المدرس يقرأ جروباته وطلابها بس ----------
drop policy if exists "groups_teacher_read" on public.portal_groups;
create policy "groups_teacher_read" on public.portal_groups
  for select to authenticated using (teacher_id = public.my_profile_id());

drop policy if exists "enrollments_teacher_read" on public.enrollments;
create policy "enrollments_teacher_read" on public.enrollments
  for select to authenticated using (public.teaches_group(group_id));

-- ---------- الحضور: المدرس يعلّم حضور جروباته هو بس ----------
-- (الأدمن يقدر يقرأ كل حاجة للمتابعة والحساب، بس التعليم من المدرس.)
drop policy if exists "attendance_teacher_all" on public.attendance;
create policy "attendance_teacher_all" on public.attendance
  for all to authenticated
  using (
    exists (select 1 from public.enrollments e
            where e.id = attendance.enrollment_id
              and public.teaches_group(e.group_id))
  )
  with check (
    teacher_id = public.my_profile_id()
    and exists (select 1 from public.enrollments e
                where e.id = attendance.enrollment_id
                  and e.student_id = attendance.student_id
                  and public.teaches_group(e.group_id))
  );

-- ---------- الرسائل: الطالب لمدرس جروبه، والمدرس يرد ----------
-- الطالب يبعت لمدرس جروب هو مشترك فيه فعلًا (أو من غير مدرس
-- توافقًا مع الرسائل القديمة قبل التحديث ده).
drop policy if exists "messages_self_insert" on public.portal_messages;
create policy "messages_self_insert" on public.portal_messages
  for insert to authenticated with check (
    student_id = public.my_profile_id()
    and sender_role = 'student'
    and (
      teacher_id is null
      or exists (
        select 1
        from public.enrollments e
        join public.portal_groups g on g.id = e.group_id
        where e.student_id = public.my_profile_id()
          and g.teacher_id = portal_messages.teacher_id
          and (portal_messages.group_id is null or portal_messages.group_id = g.id)
      )
    )
  );

-- المدرس يشوف الرسائل الموجهة له ويرد على طلابه ويعلّمها مقروءة.
drop policy if exists "messages_teacher_read"   on public.portal_messages;
drop policy if exists "messages_teacher_insert" on public.portal_messages;
drop policy if exists "messages_teacher_update" on public.portal_messages;
create policy "messages_teacher_read" on public.portal_messages
  for select to authenticated using (teacher_id = public.my_profile_id());
create policy "messages_teacher_insert" on public.portal_messages
  for insert to authenticated with check (
    sender_role = 'teacher'
    and teacher_id = public.my_profile_id()
    and public.teaches_student(student_id)
  );
create policy "messages_teacher_update" on public.portal_messages
  for update to authenticated
  using (teacher_id = public.my_profile_id())
  with check (teacher_id = public.my_profile_id());

-- ---------- باسوردات المدرسين تظهر للأدمن زي الطلاب ----------
create or replace function public.get_student_passwords()
returns table (profile_id uuid, login_password text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'not-admin';
  end if;
  return query
    select p.id, p.login_password
    from public.profiles p
    where p.role in ('student','teacher');
end;
$$;
revoke all on function public.get_student_passwords() from public, anon;
grant execute on function public.get_student_passwords() to authenticated;

-- ---------- منح الصلاحيات ----------
grant select, insert, update, delete
  on public.portal_groups, public.enrollments, public.attendance,
     public.portal_messages, public.payments
  to authenticated;
grant all on public.portal_groups, public.enrollments, public.attendance,
             public.portal_messages, public.payments
  to service_role;
grant execute on function public.is_admin()        to anon, authenticated;
grant execute on function public.my_profile_id()   to authenticated;
grant execute on function public.claim_profile()   to authenticated;
grant execute on function public.is_teacher()      to authenticated;
grant execute on function public.teaches_group(uuid)   to authenticated;
grant execute on function public.teaches_student(uuid) to authenticated;

-- خلصنا ✅ بعدها حدّث دالة create-student من ملفها في Edge Functions
-- (نفس الاسم، الكود الجديد بيعرف ينشئ مدرسين كمان).
-- الخطوات في supabase/PORTAL-README-AR.md — تحديث (3).
