"use client";
/**
 * الحجوزات على Supabase — نسخة تانية جنب Google Sheet، مش بديل عنها.
 * الحجز بيتبعت للشيت زي ما هو (عشان إيميل النوتيفيكيشن يفضل شغال)،
 * وبيتكتب كمان في جدول bookings هنا عشان الأدمن يقراه ويغير حالته
 * من الموقع على طول بعد تسجيل الدخول.
 * قواعد RLS: الزائر يقدر يضيف حجز بس (مش يقرأ)، والأدمن المسجل
 * دخوله بس هو اللي يقرأ ويعدل.
 */
import { getSupabase } from "@/lib/supabase/client";
import type { BookingRecord } from "@/lib/booking/submit";

interface BookingRow {
  id: string;
  submitted_at: string;
  student_name: string;
  student_age: number;
  course: string;
  level: string;
  parent_name: string;
  phone: string;
  region: string;
  price: string;
  availability: string;
  notes: string;
  status: string;
}

const toRecord = (r: BookingRow): BookingRecord => ({
  id: r.id,
  submittedAt: r.submitted_at,
  studentName: r.student_name,
  studentAge: r.student_age,
  course: r.course,
  level: r.level,
  parentName: r.parent_name,
  phone: r.phone,
  region: r.region,
  price: r.price,
  availability: r.availability,
  notes: r.notes,
  status: r.status,
});

function requireSupabase() {
  const sb = getSupabase();
  if (!sb) throw new Error("supabase-not-configured");
  return sb;
}

/** كتابة حجز جديد (زائر عادي — مسموح بالإضافة بس). */
export async function insertBooking(record: BookingRecord, timezone: string): Promise<void> {
  const { error } = await requireSupabase().from("bookings").insert({
    id: record.id,
    submitted_at: record.submittedAt,
    student_name: record.studentName,
    student_age: Number(record.studentAge) || 0,
    course: record.course,
    level: record.level,
    parent_name: record.parentName,
    phone: record.phone,
    region: record.region,
    price: record.price,
    availability: record.availability,
    notes: record.notes,
    timezone,
    status: record.status || "جديد",
  });
  if (error) throw error;
}

/** قراءة الحجوزات للأدمن المسجل دخوله، الأحدث الأول. */
export async function fetchSupabaseBookings(): Promise<BookingRecord[]> {
  const { data, error } = await requireSupabase()
    .from("bookings")
    .select("*")
    .order("submitted_at", { ascending: false });
  if (error) throw error;
  return (data as BookingRow[]).map(toRecord);
}

/** تغيير حالة حجز (جديد / تم التواصل / مؤكد / ملغي). */
export async function updateSupabaseBookingStatus(id: string, status: string): Promise<void> {
  const { error } = await requireSupabase().from("bookings").update({ status }).eq("id", id);
  if (error) throw error;
}
