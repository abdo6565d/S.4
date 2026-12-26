-- ============================================================
--  Mindivora — تحديث البورتال (5): حساب واحد مدرس وأدمن معًا
--  بيتلزق مرة واحدة في Supabase > SQL Editor > Run
--  آمن يتشغل أكتر من مرة، وإضافي بس: ما بيمسحش أي بيانات.
--
--  الفكرة: «مدرس» بقت صفة إضافية على الحساب (is_teacher)
--  مش دور بديل. فالحساب يقدر يبقى:
--    - أدمن ومدرس في نفس الوقت (role=admin + is_teacher)
--    - طالب ومدرس في نفس الوقت (role=student + is_teacher)
--    - مدرس بس (role=teacher + is_teacher) زي ما هو
--  تعيين الصفة دي أو شيلها من الأدمن نفسه (قسم المدرسين)،
--  وقرار مين يبقى إيه عند عبد الرحمن.
-- ============================================================

-- ---------- صفة المدرس الإضافية ----------
alter table public.profiles
  add column if not exists is_teacher boolean not null default false;

-- المدرسين الحاليين يفضلوا مدرسين زي ما هم.
update public.profiles set is_teacher = true
where role = 'teacher' and is_teacher = false;

-- أي حساب متعيّن مدرس مسؤول على جروب يبقى مدرس،
-- حتى لو دوره اتغير لأدمن بعد كده.
update public.profiles p set is_teacher = true
where p.is_teacher = false
  and exists (select 1 from public.portal_groups g where g.teacher_id = p.id);

-- حساب عبد الرحمن اللي كان مدرس واتعيّن أدمن: يرجع مدرس كمان،
-- فيظهر في جدول المدرسين ويقدر يدخل البورتال كمدرس،
-- من غير ما يفقد صلاحيات الأدمن.
update public.profiles set is_teacher = true
where lower(email) = 'abdelrahman@mindivora.com';

-- ---------- صلاحية قراءة العمود الجديد ----------
-- القراءة على profiles مقصورة على أعمدة معينة (حماية الباسورد)،
-- فنضيف is_teacher لقائمة الأعمدة المسموحة.
revoke select on public.profiles from authenticated;
revoke all on public.profiles from anon;
grant select (id, user_id, email, role, is_teacher, name, parent_name,
              parent_phone, show_payment, show_attendance, show_progress,
              created_at)
  on public.profiles to authenticated;
grant insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;

-- ---------- دالة «هل أنا مدرس؟» بالصفة الجديدة ----------
create or replace function public.is_teacher()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = public.my_profile_id()
      and (is_teacher = true or role = 'teacher')
  );
$$;

-- الطالب يشوف مدرس جروباته حتى لو المدرس ده أدمن كمان.
drop policy if exists "profiles_student_read_teachers" on public.profiles;
create policy "profiles_student_read_teachers" on public.profiles
  for select to authenticated using (
    (is_teacher = true or role = 'teacher') and exists (
      select 1
      from public.enrollments e
      join public.portal_groups g on g.id = e.group_id
      where e.student_id = public.my_profile_id() and g.teacher_id = profiles.id
    )
  );

-- ---------- باسوردات المدرسين (حتى الأدمن+مدرس) تظهر للأدمن ----------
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
    where p.role in ('student', 'teacher') or p.is_teacher = true;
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
grant execute on function public.is_admin()          to anon, authenticated;
grant execute on function public.my_profile_id()     to authenticated;
grant execute on function public.claim_profile()     to authenticated;
grant execute on function public.is_teacher()        to authenticated;
grant execute on function public.teaches_group(uuid)   to authenticated;
grant execute on function public.teaches_student(uuid) to authenticated;

-- تحديث كاش الـAPI عشان العمود الجديد يظهر فورًا
notify pgrst, 'reload schema';

-- خلصنا ✅ بعدها حدّث دالة create-student من ملفها في Edge Functions
-- (نفس الاسم) عشان الحسابات الجديدة تتسجل بصفة المدرس صح،
-- وارجع حدّث صفحة الأدمن: حسابك هيظهر في جدول المدرسين كبادج
-- «أدمن + مدرس»، وتقدر تعيّنه على جروبات وتدخل البورتال كمدرس.
