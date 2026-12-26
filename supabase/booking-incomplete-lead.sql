-- Mindivora: حالة «حجز لم يكتمل» لمحاولات الحجز غير المكتملة
-- اختياري: الميزة شغالة من غيره (بتتسجل «جديد» مع علامة في الملاحظات
-- وبتظهر في الأدمن كـ«حجز لم يكتمل»). تشغيل الملف ده بيخلي الحالة
-- نفسها «حجز لم يكتمل» في قاعدة البيانات. آمن يتشغل أكتر من مرة.

alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('جديد', 'حجز لم يكتمل', 'تم التواصل', 'مؤكد', 'ملغي'));

drop policy if exists "bookings_public_insert" on public.bookings;
create policy "bookings_public_insert" on public.bookings
  for insert to anon, authenticated
  with check (status in ('جديد', 'حجز لم يكتمل'));

grant insert on public.bookings to anon, authenticated;
grant select, update, delete on public.bookings to authenticated;
