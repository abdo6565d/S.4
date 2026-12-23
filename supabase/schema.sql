-- ============================================================
--  MindForge — إعداد Supabase (بيتلزق مرة واحدة في SQL Editor)
--  الخطوات بالعربي في supabase/README-AR.md
--  الكود ده آمن يتشغل أكتر من مرة (مش هيمسح بيانات موجودة).
-- ============================================================

-- ---------- جدول مشاريع طلابنا ----------
create table if not exists public.student_projects (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  description  text not null default '',
  student_name text not null default '',
  course       text not null default '',
  media_type   text not null default 'image' check (media_type in ('image', 'video')),
  media_url    text not null,
  media_path   text not null default '', -- مسار الملف في Storage (فاضي للروابط الخارجية)
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------- جدول الحجوزات ----------
create table if not exists public.bookings (
  id           text primary key, -- نفس رقم الحجز اللي بيروح Google Sheet
  submitted_at timestamptz not null default now(),
  student_name text not null,
  student_age  int  not null default 0,
  course       text not null default '',
  level        text not null default '',
  parent_name  text not null default '',
  phone        text not null default '',
  region       text not null default 'مصر',
  price        text not null default '',
  availability text not null default '',
  notes        text not null default '',
  timezone     text not null default '',
  status       text not null default 'جديد'
               check (status in ('جديد', 'تم التواصل', 'مؤكد', 'ملغي')),
  created_at   timestamptz not null default now()
);

-- ---------- تفعيل حماية الصفوف RLS ----------
alter table public.student_projects enable row level security;
alter table public.bookings         enable row level security;

-- المشاريع: أي زائر يقدر يقرأ بس، والأدمن المسجل دخوله يقدر يعمل كل حاجة.
drop policy if exists "projects_public_read"  on public.student_projects;
drop policy if exists "projects_admin_all"    on public.student_projects;
create policy "projects_public_read" on public.student_projects
  for select to anon, authenticated using (true);
create policy "projects_admin_all" on public.student_projects
  for all to authenticated using (true) with check (true);

-- الحجوزات: الزائر يقدر يضيف حجز جديد بس (مش يقرأ ولا يعدل)،
-- والأدمن المسجل دخوله بس هو اللي يقرأ ويغير الحالة ويمسح.
drop policy if exists "bookings_public_insert" on public.bookings;
drop policy if exists "bookings_admin_all"     on public.bookings;
create policy "bookings_public_insert" on public.bookings
  for insert to anon, authenticated with check (status = 'جديد');
create policy "bookings_admin_all" on public.bookings
  for all to authenticated using (true) with check (true);

-- ---------- Storage: مكان رفع صور وفيديوهات المشاريع ----------
-- Bucket عام للقراءة (عشان الصور تظهر للزوار)، والرفع والحذف للأدمن بس.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'student-projects', 'student-projects', true,
  52428800, -- 50MB حد الملف الواحد في النسخة المجانية
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif',
        'video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "project_files_public_read"  on storage.objects;
drop policy if exists "project_files_admin_insert" on storage.objects;
drop policy if exists "project_files_admin_update" on storage.objects;
drop policy if exists "project_files_admin_delete" on storage.objects;

create policy "project_files_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'student-projects');

create policy "project_files_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'student-projects');

create policy "project_files_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'student-projects')
  with check (bucket_id = 'student-projects');

create policy "project_files_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'student-projects');

-- خلصنا ✅ الخطوة اللي بعدها: اعمل حساب أدمن من Authentication > Users
-- وبعدين انسخ Project URL و anon key وحطهم في config/site.config.ts
