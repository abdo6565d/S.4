-- ============================================================
--  Mindivora — تحديث بورتال الطلاب (2)
--  بيتلزق مرة واحدة في Supabase > SQL Editor > Run
--  آمن يتشغل أكتر من مرة.
--  - حفظ باسورد دخول الطالب عشان الأدمن يشوفه جنب اسمه وإيميله
--  - الباسورد محمي: الطالب ما يقدرش يقراه (ولا باسورده هو)،
--    والأدمن بس يجيبه عن طريق دالة get_student_passwords
-- ============================================================

-- ---------- عمود باسورد الدخول ----------
alter table public.profiles
  add column if not exists login_password text not null default '';

-- ---------- حماية العمود ----------
-- صلاحية القراءة على الجدول كله بتتلغي، وبترجع على كل الأعمدة
-- ما عدا login_password. كده أي حساب مسجل (طالب أو أدمن) ما يقدرش
-- يقرأ الباسوردات مباشرة من الجدول، والأدمن يجيبها بالدالة تحت بس.
revoke select on public.profiles from authenticated;
revoke all on public.profiles from anon;
grant select (id, user_id, email, role, name, parent_name, parent_phone,
              show_payment, show_attendance, show_progress, created_at)
  on public.profiles to authenticated;
-- الكتابة زي ما هي (RLS بيخلي الأدمن بس يكتب)، وservice_role كل حاجة.
grant insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;

-- ---------- دالة جلب الباسوردات للأدمن بس ----------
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
    where p.role = 'student';
end;
$$;
revoke all on function public.get_student_passwords() from public, anon;
grant execute on function public.get_student_passwords() to authenticated;

-- ---------- تأكيد صلاحيات باقي جداول البورتال ----------
grant all on public.portal_groups, public.enrollments, public.attendance,
             public.portal_messages, public.payments
  to service_role;
grant select, insert, update, delete
  on public.portal_groups, public.enrollments, public.attendance,
     public.portal_messages, public.payments
  to authenticated;
grant execute on function public.is_admin()      to anon, authenticated;
grant execute on function public.my_profile_id() to authenticated;
grant execute on function public.claim_profile() to authenticated;

-- خلصنا ✅ بعدها حدّث دالة create-student من ملفها (خطوة في PORTAL-README-AR.md)
-- عشان باسورد كل طالب جديد يتسجل ويظهر في قائمة الطلاب.
