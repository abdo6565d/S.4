-- ============================================================
--  Mindivora — إحصائيات زوار الموقع (من غير أي خدمة خارجية)
--  بيتلزق مرة واحدة في Supabase > SQL Editor > Run
--  آمن يتشغل أكتر من مرة، وإضافي بس: ما بيمسحش أي بيانات.
--
--  - كل زيارة صفحة عامة بتتسجل هنا: الصفحة، جاي منين، نوع الجهاز
--  - صفحات الأدمن والبورتال ما بتتسجلش
--  - الزائر يقدر يضيف زيارته بس، ما يقدرش يقرأ أي إحصائيات
--  - الأدمن بس هو اللي يقرأ الأرقام في صفحة إحصائيات الموقع
-- ============================================================

create table if not exists public.page_views (
  id         uuid primary key default gen_random_uuid(),
  path       text not null,
  referrer   text not null default '',
  source     text not null default 'مباشر',
  device     text not null default 'desktop',
  session_id text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists page_views_created_idx on public.page_views (created_at desc);
create index if not exists page_views_path_idx on public.page_views (path);

alter table public.page_views enable row level security;

-- إضافة زيارة: أي زائر، بس لصفحات عامة وبقيم معقولة الطول.
drop policy if exists "page_views_public_insert" on public.page_views;
create policy "page_views_public_insert" on public.page_views
  for insert to anon, authenticated
  with check (
    length(path) between 1 and 300
    and path like '/%'
    and path not like '/admin%'
    and path not like '/portal%'
    and length(referrer) <= 500
    and length(source) <= 120
    and device in ('mobile', 'tablet', 'desktop')
    and length(session_id) <= 80
  );

-- القراءة للأدمن بس.
drop policy if exists "page_views_admin_read" on public.page_views;
create policy "page_views_admin_read" on public.page_views
  for select to authenticated
  using (public.is_admin());

-- ---------- الصلاحيات ----------
revoke all on public.page_views from anon;
grant insert on public.page_views to anon;
grant insert, select on public.page_views to authenticated;
grant all on public.page_views to service_role;
grant execute on function public.is_admin() to anon, authenticated;

notify pgrst, 'reload schema';

-- خلصنا ✅ بعدها أرقام الزوار هتظهر في الأدمن > إحصائيات الموقع.
