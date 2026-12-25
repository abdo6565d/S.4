-- ============================================================
--  Mindivora — تحديث البورتال (4): إشعارات الطالب على الحساب
--  بيتلزق مرة واحدة في Supabase > SQL Editor > Run
--  آمن يتشغل أكتر من مرة، وإضافي بس: ما بيمسحش أي بيانات.
--  - عمود student_read على الرسائل: رد المدرس بييجي غير مقروء
--    للطالب، وبيتعلم مقروء لما الطالب يشوف الرسائل.
--  - كده عدّاد الجرس عند الطالب محسوب من الداتابيز على حسابه،
--    فيظهر صح من أي جهاز يفتح منه (مش من المتصفح بس).
--  - رسائل الطالب للمدرس زي ما هي: is_read للمدرس، ما اتغيرتش.
-- ============================================================

-- ---------- عمود جديد (إضافي بس) ----------
-- أول مرة بس: الرسائل القديمة كلها تعتبر مقروءة، عشان العدّاد
-- ما يطلعش برقم كبير من رسائل قديمة أول ما التحديث يشتغل.
-- لو اتشغل الملف تاني، ما بيعدلش أي رسالة موجودة.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'portal_messages'
      and column_name = 'student_read'
  ) then
    alter table public.portal_messages
      add column student_read boolean not null default false;
    update public.portal_messages set student_read = true;
  end if;
end $$;

-- ---------- الطالب يعلّم رسائل مدرسه مقروءة ----------
-- دالة مقصورة: بتعدل عمود student_read بس، وعلى رسائل المدرس
-- الموجهة للطالب اللي مسجل دخول نفسه بس. الطالب ما يقدرش يعدل
-- نص أي رسالة ولا رسائل طالب تاني.
create or replace function public.mark_my_messages_read()
returns integer
language plpgsql security definer set search_path = public as $$
declare
  updated_count integer;
begin
  update public.portal_messages
     set student_read = true
   where student_id = public.my_profile_id()
     and sender_role = 'teacher'
     and student_read = false;
  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;
revoke all on function public.mark_my_messages_read() from public, anon;
grant execute on function public.mark_my_messages_read() to authenticated;

-- ---------- سياسات الإرسال: حالة القراءة ثابتة من الأول ----------
-- رسالة الطالب: مقروءة لنفسه، وغير مقروءة للمدرس (is_read = false).
drop policy if exists "messages_self_insert" on public.portal_messages;
create policy "messages_self_insert" on public.portal_messages
  for insert to authenticated with check (
    student_id = public.my_profile_id()
    and sender_role = 'student'
    and student_read = true
    and is_read = false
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

-- رد المدرس: مقروء لنفسه (is_read = true)، وغير مقروء للطالب
-- لحد ما يشوفه (student_read = false).
drop policy if exists "messages_teacher_insert" on public.portal_messages;
create policy "messages_teacher_insert" on public.portal_messages
  for insert to authenticated with check (
    sender_role = 'teacher'
    and teacher_id = public.my_profile_id()
    and is_read = true
    and student_read = false
    and public.teaches_student(student_id)
  );

-- ---------- منح الصلاحيات ----------
grant select, insert, update, delete
  on public.portal_messages
  to authenticated;
grant all on public.portal_messages to service_role;
grant execute on function public.my_profile_id() to authenticated;

-- خلصنا ✅ من بعدها عدّاد إشعارات الطالب على حسابه من أي جهاز.
-- الخطوات في supabase/PORTAL-README-AR.md — تحديث (4).
