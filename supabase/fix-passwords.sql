-- ============================================================
--  Mindivora — إصلاح ظهور باسوردات الطلاب (ملف واحد موحّد)
--  بيتلزق مرة واحدة في Supabase > SQL Editor > Run
--  آمن يتشغل أكتر من مرة، وبيجمع كل اللي الباسوردات محتاجاه:
--  عمود الباسورد + حمايته + تعيين الأدمن + دالة الجلب + الصلاحيات.
-- ============================================================

-- ---------- عمود باسورد الدخول ----------
alter table public.profiles
  add column if not exists login_password text not null default '';

-- ---------- دوال الصلاحيات (مطابقة بالحساب أو الإيميل) ----------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where role = 'admin'
      and (user_id = auth.uid()
           or lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
  );
$$;

create or replace function public.my_profile_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.profiles
  where user_id = auth.uid()
     or lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  order by (role = 'admin') desc
  limit 1;
$$;

-- ---------- أول حساب اتعمل (حساب عبد الرحمن) يبقى أدمن مربوط ----------
insert into public.profiles (user_id, email, role, name)
select id, lower(email), 'admin', 'Admin'
from auth.users
where email is not null
order by created_at asc
limit 1
on conflict (email) do update
  set role = 'admin', user_id = excluded.user_id;

-- ---------- حماية عمود الباسورد ----------
-- القراءة على الجدول كله بتتلغي وبترجع على كل الأعمدة ما عدا
-- login_password، فأي حساب مسجل ما يقدرش يقرأ الباسوردات مباشرة.
revoke select on public.profiles from authenticated;
revoke all on public.profiles from anon;
grant select (id, user_id, email, role, name, parent_name, parent_phone,
              show_payment, show_attendance, show_progress, created_at)
  on public.profiles to authenticated;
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
    where p.role in ('student', 'teacher');
end;
$$;
revoke all on function public.get_student_passwords() from public, anon;
grant execute on function public.get_student_passwords() to authenticated;

-- ---------- تأكيد صلاحيات باقي جداول ودوال البورتال ----------
grant all on public.portal_groups, public.enrollments, public.attendance,
             public.portal_messages, public.payments
  to service_role;
grant select, insert, update, delete
  on public.portal_groups, public.enrollments, public.attendance,
     public.portal_messages, public.payments
  to authenticated;
grant execute on function public.is_admin()      to anon, authenticated;
grant execute on function public.my_profile_id() to authenticated;

-- تحديث كاش الـAPI عشان الدالة والعمود يظهروا فورًا
notify pgrst, 'reload schema';

-- خلصنا ✅ ارجع لصفحة الأدمن واعمل تحديث، الباسوردات هتظهر.
-- (طالب اتعمل قبل تحديث دالة create-student باسورده مش متسجل:
--  حدّثه من فورم إنشاء الطالب بنفس الإيميل والباسورد وهيظهر.)
