-- ============================================================
--  Mindivora — بورتال الطلاب (المرحلة 1)
--  بيتلزق مرة واحدة في Supabase > SQL Editor > Run
--  آمن يتشغل أكتر من مرة. الخطوات في supabase/PORTAL-README-AR.md
-- ============================================================

-- ---------- البروفايلات: أدمن أو طالب ----------
create table if not exists public.profiles (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid unique references auth.users(id) on delete set null,
  email          text not null unique,
  role           text not null default 'student' check (role in ('admin','student')),
  name           text not null default '',
  parent_name    text not null default '',
  parent_phone   text not null default '',
  show_payment   boolean not null default true,
  show_attendance boolean not null default true,
  show_progress  boolean not null default true,
  created_at     timestamptz not null default now()
);

-- حساب الأدمن الموجود أصلًا وقت تشغيل الملف يبقى أدمن تلقائيًا.
-- (الطلاب اللي هيتعملوا بعد كده مش هياخدوا الصلاحية دي.)
insert into public.profiles (user_id, email, role, name)
select id, lower(email), 'admin', 'Admin' from auth.users
where email is not null
on conflict (email) do nothing;

-- ---------- الجروبات ----------
create table if not exists public.portal_groups (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  course       text not null default '',
  level        text not null default '',
  days         text not null default '',        -- مثال: السبت والأربعاء
  session_time text not null default '',        -- مثال: 5:00 مساءً
  session_link text not null default '',        -- رابط الجلسة (تيكت الدخول)
  created_at   timestamptz not null default now()
);

-- ---------- اشتراكات الطلاب في الجروبات + الدفع ----------
create table if not exists public.enrollments (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references public.profiles(id) on delete cascade,
  group_id       uuid not null references public.portal_groups(id) on delete cascade,
  payment_status text not null default 'partial' check (payment_status in ('full','partial')),
  amount_paid    numeric not null default 0,
  amount_total   numeric not null default 0,
  show_payment   boolean not null default true,
  created_at     timestamptz not null default now(),
  unique (student_id, group_id)
);

-- ---------- الحضور والغياب ----------
create table if not exists public.attendance (
  id            uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  student_id    uuid not null references public.profiles(id) on delete cascade,
  session_date  date not null,
  present       boolean not null default true,
  created_at    timestamptz not null default now(),
  unique (enrollment_id, session_date)
);

-- ---------- رسائل الطالب للأدمن ----------
create table if not exists public.portal_messages (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  body       text not null,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- دوال مساعدة للصلاحيات ----------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where role = 'admin'
      and (user_id = auth.uid() or lower(email) = lower(coalesce(auth.jwt() ->> 'email','')))
  );
$$;

create or replace function public.my_profile_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.profiles
  where user_id = auth.uid()
     or lower(email) = lower(coalesce(auth.jwt() ->> 'email',''))
  limit 1;
$$;

-- الطالب يربط حسابه بالبروفايل اللي الأدمن عمله بنفس الإيميل (أول دخول).
create or replace function public.claim_profile()
returns void language sql security definer set search_path = public as $$
  update public.profiles set user_id = auth.uid()
  where user_id is null
    and lower(email) = lower(coalesce(auth.jwt() ->> 'email',''));
$$;

-- ---------- تفعيل RLS ----------
alter table public.profiles        enable row level security;
alter table public.portal_groups   enable row level security;
alter table public.enrollments     enable row level security;
alter table public.attendance      enable row level security;
alter table public.portal_messages enable row level security;

-- البروفايلات: الأدمن كل حاجة، والطالب يشوف بروفايله بس (مش يعدل).
drop policy if exists "profiles_admin_all" on public.profiles;
drop policy if exists "profiles_self_read" on public.profiles;
create policy "profiles_admin_all" on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "profiles_self_read" on public.profiles
  for select to authenticated using (id = public.my_profile_id());

-- الجروبات: الأدمن كل حاجة، والطالب يشوف جروباته المشترك فيها بس.
drop policy if exists "groups_admin_all"   on public.portal_groups;
drop policy if exists "groups_member_read" on public.portal_groups;
create policy "groups_admin_all" on public.portal_groups
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "groups_member_read" on public.portal_groups
  for select to authenticated using (
    exists (select 1 from public.enrollments e
            where e.group_id = portal_groups.id
              and e.student_id = public.my_profile_id())
  );

-- الاشتراكات: الأدمن كل حاجة، والطالب يشوف اشتراكاته بس.
drop policy if exists "enrollments_admin_all" on public.enrollments;
drop policy if exists "enrollments_self_read" on public.enrollments;
create policy "enrollments_admin_all" on public.enrollments
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "enrollments_self_read" on public.enrollments
  for select to authenticated using (student_id = public.my_profile_id());

-- الحضور: الأدمن كل حاجة، والطالب يشوف حضوره بس.
drop policy if exists "attendance_admin_all" on public.attendance;
drop policy if exists "attendance_self_read" on public.attendance;
create policy "attendance_admin_all" on public.attendance
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "attendance_self_read" on public.attendance
  for select to authenticated using (student_id = public.my_profile_id());

-- الرسائل: الأدمن كل حاجة، والطالب يبعت ويشوف رسائله بس.
drop policy if exists "messages_admin_all"   on public.portal_messages;
drop policy if exists "messages_self_read"   on public.portal_messages;
drop policy if exists "messages_self_insert" on public.portal_messages;
create policy "messages_admin_all" on public.portal_messages
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "messages_self_read" on public.portal_messages
  for select to authenticated using (student_id = public.my_profile_id());
create policy "messages_self_insert" on public.portal_messages
  for insert to authenticated with check (student_id = public.my_profile_id());

-- ---------- تشديد صلاحيات الجداول القديمة ----------
-- قبل كده أي مستخدم مسجل كان يعتبر أدمن؛ دلوقتي الأدمن بس (role=admin).
-- قراءة المشاريع للزوار وإضافة الحجوزات زي ما هي من غير تغيير.
drop policy if exists "projects_admin_all" on public.student_projects;
create policy "projects_admin_all" on public.student_projects
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "bookings_admin_all" on public.bookings;
create policy "bookings_admin_all" on public.bookings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "project_files_admin_insert" on storage.objects;
drop policy if exists "project_files_admin_update" on storage.objects;
drop policy if exists "project_files_admin_delete" on storage.objects;
create policy "project_files_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'student-projects' and public.is_admin());
create policy "project_files_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'student-projects' and public.is_admin())
  with check (bucket_id = 'student-projects' and public.is_admin());
create policy "project_files_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'student-projects' and public.is_admin());

-- ---------- منح صلاحيات الجداول (GRANTS) ----------
grant select, insert, update, delete on public.profiles        to authenticated;
grant select, insert, update, delete on public.portal_groups   to authenticated;
grant select, insert, update, delete on public.enrollments     to authenticated;
grant select, insert, update, delete on public.attendance      to authenticated;
grant select, insert, update, delete on public.portal_messages to authenticated;
grant execute on function public.is_admin()      to anon, authenticated;
grant execute on function public.my_profile_id() to authenticated;
grant execute on function public.claim_profile() to authenticated;

-- خلصنا ✅ الخطوات اللي بعدها في supabase/PORTAL-README-AR.md
