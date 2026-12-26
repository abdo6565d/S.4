-- ============================================================
--  Mindivora — تحديث البورتال (7): الدفع بالسيشن أو شهري
--  بيتلزق مرة واحدة في Supabase > SQL Editor > Run
--  آمن يتشغل أكتر من مرة، وإضافي بس: ما بيمسحش أي بيانات.
--
--  كل دفعة مربوطة بجروب وكورس معين (عن طريق الاشتراك)،
--  ونوعها: شهري (اشتراك الشهر) أو بالسيشن (دفع جلسات معينة).
--  السجلات الشهرية الموجودة بتفضل زي ما هي ونوعها شهري.
-- ============================================================

alter table public.payments
  add column if not exists payment_type text not null default 'monthly';
alter table public.payments
  add column if not exists session_date date;
alter table public.payments
  add column if not exists sessions_count integer not null default 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'payments_payment_type_check'
  ) then
    alter table public.payments
      add constraint payments_payment_type_check
      check (payment_type in ('monthly', 'session'));
  end if;
end $$;

-- القيد القديم (دفعة واحدة لكل اشتراك في الشهر) بيمنع دفعات
-- السيشن المتعددة في نفس الشهر، فبيتشال ويتحط بداله قيد جزئي:
-- دفعة شهرية واحدة بس لكل اشتراك في الشهر، ودفعات السيشن براحتها.
do $$
declare
  c text;
begin
  select conname into c
  from pg_constraint
  where conrelid = 'public.payments'::regclass
    and contype = 'u'
    and pg_get_constraintdef(oid) ilike '%(enrollment_id, month)%';
  if c is not null then
    execute format('alter table public.payments drop constraint %I', c);
  end if;
end $$;

create unique index if not exists payments_monthly_unique
  on public.payments (enrollment_id, month)
  where payment_type = 'monthly';

-- السجلات القديمة كلها دفع شهري
update public.payments set payment_type = 'monthly'
where payment_type is null or payment_type = '';

grant select, insert, update, delete on public.payments to authenticated;
grant all on public.payments to service_role;

notify pgrst, 'reload schema';

-- خلصنا ✅ ارجع حدّث صفحة الأدمن: قسم الاشتراكات والدفع بقى
-- عرض شهري واضح، وكل دفعة باين نوعها وجروبها وكورسها،
-- وتقدر تضيف وتعدل دفعات بالسيشن أو شهري بنفسك.
