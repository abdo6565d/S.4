"use client";
/**
 * إدارة بورتال الطلاب من الأدمن: طلاب، جروبات، اشتراكات ودفع،
 * حضور وغياب، ورسائل الطلاب. حساب دخول الطالب بيتنشأ من هنا مباشرة
 * (إيميل + باسورد) عن طريق Edge Function على Supabase، من غير ما
 * تفتح داشبورد Supabase كل مرة (شوف PORTAL-README-AR.md).
 */
import { useCallback, useEffect, useState } from "react";
import {
  fetchStudents, fetchGroups, fetchAllEnrollments, fetchAllAttendance, fetchMessages,
  createStudentAccount, updateStudentVisibility, deleteStudent,
  saveGroup, deleteGroup, createEnrollment, updateEnrollment, deleteEnrollment,
  markAttendance, deleteAttendance, markMessageRead,
  type Profile, type PortalGroup, type Enrollment, type AttendanceRow, type PortalMessage,
} from "@/lib/supabase/portal";

const inputCls = "w-full rounded-xl border border-navy-100 bg-[#fbfdff] px-3.5 py-2.5 font-medium outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100";
const cardCls = "rounded-[1.6rem] bg-white p-6 shadow ring-1 ring-navy-100/70";
const btnCls = "rounded-full bg-brand-500 px-6 py-2.5 font-extrabold text-white transition hover:bg-brand-600 disabled:opacity-50";
const ghostCls = "rounded-full bg-white px-4 py-2 font-bold text-navy-800 ring-1 ring-navy-100 transition hover:ring-brand-400";

export default function PortalManager() {
  const [students, setStudents] = useState<Profile[]>([]);
  const [groups, setGroups] = useState<PortalGroup[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [messages, setMessages] = useState<PortalMessage[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [studentForm, setStudentForm] = useState({
    name: "", email: "", password: "", parent_name: "", parent_phone: "",
    group_id: "", payment_status: "partial" as "full" | "partial",
    amount_paid: "", amount_total: "1400", show_payment: true,
  });
  const [creatingStudent, setCreatingStudent] = useState(false);
  const [groupForm, setGroupForm] = useState({ id: "", name: "", course: "", level: "", days: "", session_time: "", session_link: "" });
  const [enrollForm, setEnrollForm] = useState({ student_id: "", group_id: "", payment_status: "partial" as "full" | "partial", amount_paid: "", amount_total: "1400", show_payment: true });
  const [attForm, setAttForm] = useState({ enrollment_id: "", session_date: new Date().toISOString().slice(0, 10), present: true });

  const load = useCallback(async () => {
    try {
      const [s, g, e, a, m] = await Promise.all([
        fetchStudents(), fetchGroups(), fetchAllEnrollments(), fetchAllAttendance(), fetchMessages(),
      ]);
      setStudents(s); setGroups(g); setEnrollments(e); setAttendance(a); setMessages(m);
      setError("");
    } catch {
      setError("مش قادر أجيب بيانات البورتال. اتأكد إنك شغلت ملف supabase/portal-schema.sql في SQL Editor.");
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function act(fn: () => Promise<void>, ok: string) {
    try { await fn(); setNotice(ok); setError(""); await load(); }
    catch (e) {
      setNotice("");
      setError(e instanceof Error && e.message.includes("duplicate")
        ? "البيانات دي موجودة أصلًا (إيميل أو اشتراك مكرر)."
        : e instanceof Error && /[\u0600-\u06FF]/.test(e.message)
          ? e.message
          : "حصلت مشكلة، جرب تاني.");
    }
  }

  const studentName = (id: string) => students.find((s) => s.id === id)?.name || "طالب";
  const unread = messages.filter((m) => !m.is_read).length;

  return (
    <div className="mt-6 space-y-6">
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
      {notice && <p className="rounded-xl bg-emerald-50 px-4 py-3 font-semibold text-emerald-700">{notice}</p>}

      {/* ---------- الجروبات ---------- */}
      <section className={cardCls}>
        <h2 className="text-xl font-extrabold text-navy-900">👥 الجروبات</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input className={inputCls} placeholder="اسم الجروب (مثال: روبوتكس السبت)" value={groupForm.name}
            onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })} />
          <input className={inputCls} placeholder="الكورس" value={groupForm.course}
            onChange={(e) => setGroupForm({ ...groupForm, course: e.target.value })} />
          <input className={inputCls} placeholder="الليفل" value={groupForm.level}
            onChange={(e) => setGroupForm({ ...groupForm, level: e.target.value })} />
          <input className={inputCls} placeholder="الأيام (مثال: السبت والأربعاء)" value={groupForm.days}
            onChange={(e) => setGroupForm({ ...groupForm, days: e.target.value })} />
          <input className={inputCls} placeholder="الساعة (مثال: 5:00 مساءً)" value={groupForm.session_time}
            onChange={(e) => setGroupForm({ ...groupForm, session_time: e.target.value })} />
          <input className={`${inputCls} text-left`} dir="ltr" placeholder="رابط الجلسة" value={groupForm.session_link}
            onChange={(e) => setGroupForm({ ...groupForm, session_link: e.target.value })} />
        </div>
        <div className="mt-4 flex gap-2">
          <button className={btnCls} disabled={!groupForm.name.trim()}
            onClick={() => void act(async () => {
              await saveGroup({ ...groupForm, id: groupForm.id || undefined });
              setGroupForm({ id: "", name: "", course: "", level: "", days: "", session_time: "", session_link: "" });
            }, "اتحفظ الجروب ✅")}>
            {groupForm.id ? "احفظ التعديل" : "ضيف جروب"}
          </button>
          {groupForm.id && (
            <button className={ghostCls}
              onClick={() => setGroupForm({ id: "", name: "", course: "", level: "", days: "", session_time: "", session_link: "" })}>
              إلغاء
            </button>
          )}
        </div>
        <ul className="mt-4 divide-y divide-navy-100/70">
          {groups.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span className="font-bold text-navy-900">
                {g.name} <span className="font-medium text-navy-700/70">— {g.course} · {g.level} · {g.days} · {g.session_time}</span>
                {g.session_link && <span className="ms-2 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700 ring-1 ring-emerald-200">رابط الجلسة جاهز 🎟️</span>}
              </span>
              <span className="flex gap-2">
                <button className={ghostCls} onClick={() => setGroupForm({ ...g })}>تعديل</button>
                <button className={`${ghostCls} text-red-600`} onClick={() => void act(() => deleteGroup(g.id), "اتمسح الجروب")}>مسح</button>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- الطلاب ---------- */}
      <section className={cardCls}>
        <h2 className="text-xl font-extrabold text-navy-900">🎓 الطلاب ({students.length})</h2>
        <p className="mt-1 font-medium text-navy-700/85">
          فورم واحد يعمل كل حاجة: حساب دخول الطالب بالإيميل والباسورد، وبياناته، واشتراكه في الجروب وحالة الدفع.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input className={inputCls} placeholder="اسم الطالب" value={studentForm.name}
            onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })} />
          <input className={`${inputCls} text-left`} dir="ltr" placeholder="إيميل الدخول" value={studentForm.email}
            onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })} />
          <input className={`${inputCls} text-left`} dir="ltr" type="text" placeholder="باسورد الدخول (6 حروف على الأقل)" value={studentForm.password}
            onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })} />
          <input className={inputCls} placeholder="اسم ولي الأمر (اختياري)" value={studentForm.parent_name}
            onChange={(e) => setStudentForm({ ...studentForm, parent_name: e.target.value })} />
          <input className={`${inputCls} text-left`} dir="ltr" placeholder="موبايل ولي الأمر (اختياري)" value={studentForm.parent_phone}
            onChange={(e) => setStudentForm({ ...studentForm, parent_phone: e.target.value })} />
          <select className={inputCls} value={studentForm.group_id}
            onChange={(e) => setStudentForm({ ...studentForm, group_id: e.target.value })}>
            <option value="">الجروب (اختياري دلوقتي)</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name} — {g.course}</option>)}
          </select>
          <select className={inputCls} value={studentForm.payment_status}
            onChange={(e) => setStudentForm({ ...studentForm, payment_status: e.target.value as "full" | "partial" })}>
            <option value="partial">دفع جزئي</option>
            <option value="full">دفع كامل</option>
          </select>
          <input className={inputCls} type="number" placeholder="المدفوع (ج.م)" value={studentForm.amount_paid}
            onChange={(e) => setStudentForm({ ...studentForm, amount_paid: e.target.value })} />
          <input className={inputCls} type="number" placeholder="الإجمالي (ج.م)" value={studentForm.amount_total}
            onChange={(e) => setStudentForm({ ...studentForm, amount_total: e.target.value })} />
          <label className="flex items-center gap-2 font-bold text-navy-800">
            <input type="checkbox" checked={studentForm.show_payment}
              onChange={(e) => setStudentForm({ ...studentForm, show_payment: e.target.checked })} />
            إظهار الدفع للطالب
          </label>
        </div>
        <button className={`${btnCls} mt-4`}
          disabled={creatingStudent || !studentForm.name.trim() || !studentForm.email.trim() || studentForm.password.length < 6}
          onClick={() => void (async () => {
            setCreatingStudent(true);
            try {
              const msg = await createStudentAccount({
                name: studentForm.name, email: studentForm.email, password: studentForm.password,
                parent_name: studentForm.parent_name, parent_phone: studentForm.parent_phone,
                group_id: studentForm.group_id, payment_status: studentForm.payment_status,
                amount_paid: Number(studentForm.amount_paid) || 0,
                amount_total: Number(studentForm.amount_total) || 0,
                show_payment: studentForm.show_payment,
              });
              setNotice(msg); setError("");
              setStudentForm({
                name: "", email: "", password: "", parent_name: "", parent_phone: "",
                group_id: "", payment_status: "partial", amount_paid: "", amount_total: "1400", show_payment: true,
              });
              await load();
            } catch (e) {
              setNotice("");
              setError(e instanceof Error ? e.message : "حصلت مشكلة، جرب تاني.");
            } finally { setCreatingStudent(false); }
          })()}>
          {creatingStudent ? "بينشئ الحساب…" : "إنشاء حساب الطالب"}
        </button>
        <ul className="mt-4 divide-y divide-navy-100/70">
          {students.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span className="font-bold text-navy-900">
                {s.name} <span dir="ltr" className="font-medium text-navy-700/70">{s.email}</span>
                {!s.user_id && <span className="ms-2 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-extrabold text-amber-700 ring-1 ring-amber-200">لسه ما دخلش أول مرة</span>}
              </span>
              <span className="flex flex-wrap items-center gap-3 font-bold text-navy-800">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={s.show_payment}
                    onChange={(e) => void act(() => updateStudentVisibility(s.id, { show_payment: e.target.checked }), "اتحدثت إعدادات الظهور")} />
                  إظهار الدفع
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={s.show_attendance}
                    onChange={(e) => void act(() => updateStudentVisibility(s.id, { show_attendance: e.target.checked }), "اتحدثت إعدادات الظهور")} />
                  إظهار الحضور
                </label>
                <button className={`${ghostCls} text-red-600`} onClick={() => void act(() => deleteStudent(s.id), "اتمسح الطالب")}>مسح</button>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- الاشتراكات والدفع ---------- */}
      <section className={cardCls}>
        <h2 className="text-xl font-extrabold text-navy-900">🧾 الاشتراكات والدفع</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <select className={inputCls} value={enrollForm.student_id}
            onChange={(e) => setEnrollForm({ ...enrollForm, student_id: e.target.value })}>
            <option value="">اختار الطالب</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select className={inputCls} value={enrollForm.group_id}
            onChange={(e) => setEnrollForm({ ...enrollForm, group_id: e.target.value })}>
            <option value="">اختار الجروب</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name} — {g.course}</option>)}
          </select>
          <select className={inputCls} value={enrollForm.payment_status}
            onChange={(e) => setEnrollForm({ ...enrollForm, payment_status: e.target.value as "full" | "partial" })}>
            <option value="partial">دفع جزئي</option>
            <option value="full">دفع كامل</option>
          </select>
          <input className={inputCls} type="number" placeholder="المدفوع (ج.م)" value={enrollForm.amount_paid}
            onChange={(e) => setEnrollForm({ ...enrollForm, amount_paid: e.target.value })} />
          <input className={inputCls} type="number" placeholder="الإجمالي (ج.م)" value={enrollForm.amount_total}
            onChange={(e) => setEnrollForm({ ...enrollForm, amount_total: e.target.value })} />
          <label className="flex items-center gap-2 font-bold text-navy-800">
            <input type="checkbox" checked={enrollForm.show_payment}
              onChange={(e) => setEnrollForm({ ...enrollForm, show_payment: e.target.checked })} />
            إظهار الدفع للطالب
          </label>
        </div>
        <button className={`${btnCls} mt-4`} disabled={!enrollForm.student_id || !enrollForm.group_id}
          onClick={() => void act(async () => {
            await createEnrollment({
              student_id: enrollForm.student_id, group_id: enrollForm.group_id,
              payment_status: enrollForm.payment_status,
              amount_paid: Number(enrollForm.amount_paid) || 0,
              amount_total: Number(enrollForm.amount_total) || 0,
              show_payment: enrollForm.show_payment,
            });
          }, "اتسجل الاشتراك ✅")}>
          سجل الاشتراك
        </button>
        <ul className="mt-4 divide-y divide-navy-100/70">
          {enrollments.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span className="font-bold text-navy-900">
                {e.profiles?.name || studentName(e.student_id)}
                <span className="font-medium text-navy-700/70"> — {e.portal_groups?.name} · {e.portal_groups?.course}</span>
                <span className={`ms-2 rounded-full px-2.5 py-0.5 text-xs font-extrabold ring-1 ${e.payment_status === "full" ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-amber-50 text-amber-700 ring-amber-200"}`}>
                  {e.payment_status === "full" ? "كامل ✅" : `جزئي ${Number(e.amount_paid)}/${Number(e.amount_total)}`}
                </span>
              </span>
              <span className="flex flex-wrap gap-2">
                <button className={ghostCls}
                  onClick={() => void act(() => updateEnrollment(e.id, {
                    payment_status: e.payment_status === "full" ? "partial" : "full",
                    amount_paid: e.payment_status === "full" ? e.amount_paid : e.amount_total,
                  }), "اتحدثت حالة الدفع")}>
                  {e.payment_status === "full" ? "رجعها جزئي" : "علمها كامل"}
                </button>
                <button className={ghostCls}
                  onClick={() => void act(() => updateEnrollment(e.id, { show_payment: !e.show_payment }), "اتحدثت إعدادات الظهور")}>
                  {e.show_payment ? "اخفي الدفع" : "اظهر الدفع"}
                </button>
                <button className={`${ghostCls} text-red-600`}
                  onClick={() => void act(() => deleteEnrollment(e.id), "اتمسح الاشتراك")}>مسح</button>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- الحضور ---------- */}
      <section className={cardCls}>
        <h2 className="text-xl font-extrabold text-navy-900">✅ الحضور والغياب</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select className={inputCls} value={attForm.enrollment_id}
            onChange={(e) => setAttForm({ ...attForm, enrollment_id: e.target.value })}>
            <option value="">اختار الطالب والجروب</option>
            {enrollments.map((e) => (
              <option key={e.id} value={e.id}>
                {(e.profiles?.name || studentName(e.student_id))} — {e.portal_groups?.name}
              </option>
            ))}
          </select>
          <input className={inputCls} type="date" value={attForm.session_date}
            onChange={(e) => setAttForm({ ...attForm, session_date: e.target.value })} />
          <select className={inputCls} value={attForm.present ? "1" : "0"}
            onChange={(e) => setAttForm({ ...attForm, present: e.target.value === "1" })}>
            <option value="1">حاضر ✅</option>
            <option value="0">غايب ❌</option>
          </select>
          <button className={btnCls} disabled={!attForm.enrollment_id || !attForm.session_date}
            onClick={() => void act(async () => {
              const enr = enrollments.find((e) => e.id === attForm.enrollment_id);
              if (!enr) throw new Error("no-enrollment");
              await markAttendance({
                enrollment_id: enr.id, student_id: enr.student_id,
                session_date: attForm.session_date, present: attForm.present,
              });
            }, "اتسجل الحضور ✅")}>
            سجل
          </button>
        </div>
        <ul className="mt-4 divide-y divide-navy-100/70">
          {attendance.slice(0, 30).map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-2 py-2.5">
              <span className="font-bold text-navy-900">
                {studentName(a.student_id)} <span dir="ltr" className="font-medium text-navy-700/70">{a.session_date}</span>
                <span className={`ms-2 rounded-full px-2.5 py-0.5 text-xs font-extrabold ring-1 ${a.present ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-red-50 text-red-600 ring-red-200"}`}>
                  {a.present ? "حاضر ✅" : "غايب ❌"}
                </span>
              </span>
              <button className={`${ghostCls} text-red-600`}
                onClick={() => void act(() => deleteAttendance(a.id), "اتمسح سجل الحضور")}>مسح</button>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- رسائل الطلاب ---------- */}
      <section className={cardCls}>
        <h2 className="text-xl font-extrabold text-navy-900">
          ✉️ رسائل الطلاب {unread > 0 && <span className="ms-1 rounded-full bg-brand-500 px-3 py-1 text-sm font-extrabold text-white">{unread} جديدة</span>}
        </h2>
        {messages.length === 0 && <p className="mt-3 font-medium text-navy-700/85">ما فيش رسائل لسه.</p>}
        <ul className="mt-4 space-y-3">
          {messages.map((m) => (
            <li key={m.id} className={`rounded-2xl p-4 ring-1 ${m.is_read ? "bg-[#fbfdff] ring-navy-100/70" : "bg-brand-50 ring-brand-100"}`}>
              <p className="font-extrabold text-navy-900">
                {m.profiles?.name || studentName(m.student_id)}
                <span className="ms-2 text-sm font-medium text-navy-700/70">
                  {new Date(m.created_at).toLocaleString("ar-EG")}
                </span>
              </p>
              <p className="mt-1 font-medium text-navy-800">{m.body}</p>
              {!m.is_read && (
                <button className={`${ghostCls} mt-3`}
                  onClick={() => void act(() => markMessageRead(m.id), "اتعلمت كمقروءة")}>
                  علمها كمقروءة
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
