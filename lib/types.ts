export type Lang = "en" | "ar";

export interface Level {
  title: string;
  description: string;
  description_ar?: string;
  final_project: string;
  final_project_ar?: string; // what the project does, in Arabic
  track?: string; // age-track name for Web / 3D courses
  track_ar?: string;
}
export interface Course {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  tagline_ar: string;
  ages: string;
  color: string; // tailwind gradient classes
  accent: string; // hex for SVG/glow
  animation: "robotics" | "game" | "mobile" | "web" | "design3d";
  levels: Level[];
  active: boolean;
  sort_order: number;
}
export interface Post {
  id: string; title: string; slug: string; excerpt: string; body: string;
  cover_url: string; status: "draft" | "published"; created_at: string;
}
export interface Partner {
  id: string; name: string; logo_url: string; website_url: string;
  description: string; sort_order: number; active: boolean;
}
export interface ResultItem {
  id: string; title: string; student_name: string; course_slug: string;
  description: string; image_url: string; status: "draft" | "published"; created_at: string;
}
export type BookingStatus = "new" | "contacted" | "confirmed" | "cancelled";
export interface AvailabilitySlot { day: string; from: string; to: string; }
export interface Booking {
  id: string; parent_name: string; phone: string; student_age: number;
  course_slug: string; level_title: string; currency: string;
  price_snapshot: number; status: BookingStatus; created_at: string;
  booking_type: "trial" | "level";
  availability: AvailabilitySlot[];
  timezone: string;
  confirmed_time: string;
}
export interface Settings {
  sessions_per_level: number; sessions_per_week: number; session_minutes: number;
  price_egypt: number; currency_egypt: string; price_per_session_egypt: number;
  contact_email: string; contact_phone: string;
  delivery_mode: "online" | "in-person" | "both";
  default_group_capacity?: number; // max students per group (confirmed: 6)
}
export interface MediaItem { id: string; name: string; url: string; created_at: string; }
export interface StudentProject {
  id: string; title: string; description: string;
  student_name?: string; // اسم الطالب (اختياري)
  course?: string; // اسم الكورس (اختياري)
  media_type: "image" | "video";
  media_url: string; // رابط الميديا: Supabase Storage أو رابط خارجي أو data URL في الوضع المحلي
  media_path?: string; // مسار الملف جوه Supabase Storage (للحذف)، فاضي للروابط الخارجية
  created_at: string;
}
export interface StoreShape {
  posts: Post[]; partners: Partner[]; courses: Course[];
  results: ResultItem[]; bookings: Booking[]; media: MediaItem[]; settings: Settings;
  studentProjects: StudentProject[];
}

/* ---------- Operations (Phase 2: schedule / students / instructors / payments) ---------- */
export type Weekday = "sat" | "sun" | "mon" | "tue" | "wed" | "thu" | "fri";
export interface Instructor {
  id: string; name: string; phone: string; email: string;
  specialties: string[]; // course slugs
  status: "active" | "inactive"; notes: string; created_at: string;
}
export interface Student {
  id: string; name: string; age: number; parent_name: string; phone: string;
  status: "active" | "paused" | "inactive"; notes: string; created_at: string;
}
export interface ClassGroup {
  id: string; name: string; course_slug: string; level_title: string;
  instructor_id: string; weekdays: Weekday[]; start_time: string; // "17:00"
  duration_minutes: number; capacity: number; start_date: string;
  status: "planned" | "active" | "completed" | "cancelled"; notes: string; created_at: string;
}
export interface Enrollment {
  id: string; student_id: string; group_id: string; // "" = not assigned to a group yet
  course_slug: string; level_title: string;
  price: number; currency: string; // price snapshot in EGP
  status: "active" | "completed" | "dropped"; start_date: string; notes: string; created_at: string;
}
export interface AttendanceRecord {
  id: string; // deterministic: `${enrollment_id}-s${session_number}`
  enrollment_id: string; session_number: number; // 1..8
  status: "attended" | "absent"; session_date: string; notes: string;
}
export interface Payment {
  id: string; enrollment_id: string; student_id: string;
  amount: number; currency: string; paid_at: string; // date
  method: "cash" | "transfer" | "instapay" | "card" | "other"; notes: string; created_at: string;
}
export interface OpsStoreShape {
  instructors: Instructor[]; students: Student[]; groups: ClassGroup[];
  enrollments: Enrollment[]; attendance: AttendanceRecord[]; payments: Payment[];
}
