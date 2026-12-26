-- ============================================================
--  Mindivora — تحديث البورتال (6): إخراج طالب من جروب مع حفظ السجل
--  بيتلزق مرة واحدة في Supabase > SQL Editor > Run
--  آمن يتشغل أكتر من مرة، وإضافي بس: ما بيمسحش أي بيانات.
--
--  الفكرة: الطالب اللي خلص المستوى ورفض المستوى اللي بعده
--  بيخرج من الجروب من غير ما اشتراكه يتمسح: الاشتراك بيبقى
--  «منتهي» بتاريخ وشهر وسبب الخروج، والحضور والدفع بتوعه
--  بيفضلوا محفوظين، والسجل بيبين دخل الجروب إمتى وخرج منه
--  في شهر إيه. ولو رجع للجروب تاني الاشتراك بيتنشط من جديد.
-- ============================================================

-- ---------- حالة الاشتراك وتاريخ الخروج ----------
alter table public.enrollments
  add column if not exists status text not null default 'active';
alter table public.enrollments
  add column if not exists ended_at timestamptz;
alter table public.enrollments
  add column if not exists ended_month text;
alter table public.enrollments
  add column if not exists end_reason text not null default '';

-- قيود الحالة والشهر (تتضاف مرة واحدة بس)
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'enrollments_status_check'
  ) then
    alter table public.enrollments
      add constraint enrollments_status_check
      check (status in ('active', 'ended'));
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'enrollments_ended_month_check'
  ) then
    alter table public.enrollments
      add constraint enrollments_ended_month_check
      check (ended_month is null or ended_month ~ '^\d{4}-\d{2}$');
  end if;
end $$;

-- ---------- سجل الدخول والخروج من الجروبات ----------
create table if not exists public.enrollment_events (
  id            uuid primary key default gen_random_uuid(),
  enrollment_id uuid references public.enrollments(id) on delete set null,
  student_id    uuid not null references public.profiles(id) on delete cascade,
  group_id      uuid references public.portal_groups(id) on delete set null,
  group_name    text not null default '',
  course        text not null default '',
  level         text not null default '',
  event_type    text not null check (event_type in ('joined', 'exited', 'rejoined')),
  event_month   text not null check (event_month ~ '^\d{4}-\d{2}$'),
  reason        text not null default '',
  created_at    timestamptz not null default now()
);

alter table public.enrollment_events enable row level security;

drop policy if exists "enrollment_events_admin_all" on public.enrollment_events;
create policy "enrollment_events_admin_all" on public.enrollment_events
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "enrollment_events_self_read" on public.enrollment_events;
create policy "enrollment_events_self_read" on public.enrollment_events
  for select to authenticated using (student_id = public.my_profile_id());

-- الاشتراكات الموجودة أصلًا: حدث «دخل الجروب» بشهر إنشاء الاشتراك
insert into public.enrollment_events
  (enrollment_id, student_id, group_id, group_name, course, level,
   event_type, event_month, created_at)
select e.id, e.student_id, e.group_id,
       coalesce(g.name, ''), coalesce(g.course, ''), coalesce(g.level, ''),
       'joined', to_char(e.created_at, 'YYYY-MM'), e.created_at
from public.enrollments e
left join public.portal_groups g on g.id = e.group_id
where not exists (
  select 1 from public.enrollment_events ev
  where ev.enrollment_id = e.id and ev.event_type = 'joined'
);

-- ---------- تسجيل تلقائي لأي دخول/خروج/رجوع ----------
create or replace function public.log_enrollment_event()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  g_name text := '';
  g_course text := '';
  g_level text := '';
begin
  select name, course, level into g_name, g_course, g_level
  from public.portal_groups where id = new.group_id;

  if tg_op = 'INSERT' then
    insert into public.enrollment_events
      (enrollment_id, student_id, group_id, group_name, course, level,
       event_type, event_month)
    values (new.id, new.student_id, new.group_id,
            coalesce(g_name, ''), coalesce(g_course, ''), coalesce(g_level, ''),
            'joined', to_char(now(), 'YYYY-MM'));
  elsif tg_op = 'UPDATE' and old.status is distinct from new.status then
    if new.status = 'ended' then
      insert into public.enrollment_events
        (enrollment_id, student_id, group_id, group_name, course, level,
         event_type, event_month, reason)
      values (new.id, new.student_id, new.group_id,
              coalesce(g_name, ''), coalesce(g_course, ''), coalesce(g_level, ''),
              'exited', coalesce(new.ended_month, to_char(now(), 'YYYY-MM')),
              coalesce(new.end_reason, ''));
    elsif new.status = 'active' then
      insert into public.enrollment_events
        (enrollment_id, student_id, group_id, group_name, course, level,
         event_type, event_month)
      values (new.id, new.student_id, new.group_id,
              coalesce(g_name, ''), coalesce(g_course, ''), coalesce(g_level, ''),
              'rejoined', to_char(now(), 'YYYY-MM'));
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists enrollments_log_event on public.enrollments;
create trigger enrollments_log_event
  after insert or update of status on public.enrollments
  for each row execute function public.log_enrollment_event();

-- ---------- منح الصلاحيات ----------
grant select, insert, update, delete
  on public.enrollments, public.enrollment_events
  to authenticated;
grant all on public.enrollments, public.enrollment_events to service_role;
grant execute on function public.is_admin()      to anon, authenticated;
grant execute on function public.my_profile_id() to authenticated;

notify pgrst, 'reload schema';

-- خلصنا ✅ ارجع حدّث صفحة الأدمن: جنب كل جروب للطالب هتلاقي
-- زرار «إخراج من الجروب»، وسجل الطالب بيبين الدخول والخروج والدفع والحضور.
