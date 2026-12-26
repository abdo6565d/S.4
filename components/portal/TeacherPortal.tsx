"use client";
/**
 * بورتال المدرس: جروباته المتعينة له وطلابها، تعليم الحضور والغياب
 * لكل سيشن، ورسائل طلابه والرد عليها. ما يشوفش دفع ولا حجوزات
 * ولا جروبات مش بتاعته. RLS بيقصر المدرس العادي على جروباته،
 * والحساب الأدمن+مدرس بنفلتر له هنا على جروباته هو بس (تحديث 5)
 * عشان بورتال المدرس ما يبقاش نسخة من الأدمن.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  fetchTeacherGroups, fetchTeacherEnrollments, fetchTeacherAttendance,
  fetchTeacherMessages, fetchTeacherReports, markAttendanceBulk, replyAsTeacher, markMessageRead,
  formatTime, groupSchedule, isActiveEnrollment,
  type Profile, type PortalGroup, type Enrollment, type AttendanceRow, type PortalMessage, type StudentReport,
} from "@/lib/supabase/portal";
import { NotificationBell, MessageToast } from "@/components/portal/PortalNotifications";
import TeacherReports from "@/components/portal/TeacherReports";
import StudentProgress from "@/components/portal/StudentProgress";

const inputCls = "w-full rounded-xl border border-navy-100 bg-[#fbfdff] px-4 py-3 font-medium outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100";
const cardCls = "rounded-[1.6rem] bg-white p-6 shadow ring-1 ring-navy-100/70";
const btnCls = "rounded-full bg-brand-500 px-6 py-2.5 font-extrabold text-white transition hover:bg-brand-600 disabled:opacity-50";
const ghostCls = "rounded-full bg-white px-4 py-2 font-bold text-navy-800 ring-1 ring-navy-100 transition hover:ring-brand-400";

export default function TeacherPortal({ profile }: { profile: Profile }) {
  const [groups, setGroups] = useState<PortalGroup[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [messages, setMessages] = useState<PortalMessage[]>([]);
  const [myReports, setMyReports] = useState<StudentReport[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [attGroup, setAttGroup] = useState("");
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attMarks, setAttMarks] = useState<Record<string, boolean>>({});
  const [savingAtt, setSavingAtt] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [toast, setToast] = useState("");
  /** قسم داشبورد المدرس الحالي — كل قسم في عرض لوحده زي الطالب والأدمن. */
  const [section, setSection] = useState<"overview" | "groups" | "attendance" | "reports" | "progress" | "messages">("overview");
  const knownMessageIds = useRef<Set<string> | null>(null);

  const load = useCallback(async () => {
    const [g, e, a, m, reps] = await Promise.allSettled([
      fetchTeacherGroups(), fetchTeacherEnrollments(),
      fetchTeacherAttendance(), fetchTeacherMessages(), fetchTeacherReports(),
    ]);
    if (reps.status === "fulfilled") {
      setMyReports(reps.value.filter((r) => r.teacher_id === profile.id));
    }
    // فلترة على جروباتي أنا بس — مهمة للحساب الأدمن+مدرس لأن
    // صلاحيات الأدمن بتجيب له كل حاجة من الداتابيز.
    const myGroups = g.status === "fulfilled"
      ? g.value.filter((x) => x.teacher_id === profile.id) : [];
    const myGroupIds = new Set(myGroups.map((x) => x.id));
    if (g.status === "fulfilled") setGroups(myGroups);
    const myEnrollments = e.status === "fulfilled"
      ? e.value.filter((x) => myGroupIds.has(x.group_id)) : [];
    if (e.status === "fulfilled") setEnrollments(myEnrollments);
    if (a.status === "fulfilled") {
      const myEnrollmentIds = new Set(myEnrollments.map((x) => x.id));
      setAttendance(a.value.filter((x) =>
        myEnrollmentIds.has(x.enrollment_id) || x.teacher_id === profile.id));
    }
    if (m.status === "fulfilled") {
      const mine = m.value.filter((x) => x.teacher_id === profile.id);
      knownMessageIds.current = new Set(mine.map((x) => x.id));
      setMessages(mine);
    }
    setError([g, e, m].some((r) => r.status === "rejected")
      ? "في بيانات مش قادر أجيبها. جرب تاني، ولو المشكلة فضلت كلم الإدارة."
      : "");
  }, [profile.id]);
  useEffect(() => { void load(); }, [load]);

  // تحديث تلقائي للرسائل كل 5 ثواني والبورتال مفتوح (بيقف والتاب مخفي).
  useEffect(() => {
    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const msgs = (await fetchTeacherMessages())
          .filter((x) => x.teacher_id === profile.id);
        const known = knownMessageIds.current;
        const fresh = known
          ? msgs.filter((m) => m.sender_role !== "teacher" && !known.has(m.id))
          : [];
        knownMessageIds.current = new Set(msgs.map((m) => m.id));
        setMessages(msgs);
        if (fresh.length) {
          const name = fresh[0].profiles?.name;
          setToast(fresh.length === 1
            ? `وصلتك رسالة جديدة${name ? ` من ${name}` : " من طالب"}`
            : `وصلك ${fresh.length} رسائل جديدة من طلابك`);
        }
      } catch { /* هنحاول تاني في اللفة الجاية */ }
    };
    const timer = setInterval(() => void tick(), 5000);
    return () => clearInterval(timer);
  }, [profile.id]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 10000);
    return () => clearTimeout(t);
  }, [toast]);

  const studentsOf = useCallback(
    (groupId: string) => enrollments.filter((e) => e.group_id === groupId && isActiveEnrollment(e)),
    [enrollments],
  );
  const studentName = (id: string) =>
    enrollments.find((e) => e.student_id === id)?.profiles?.name || "طالب";

  const attEnrollments = useMemo(() => studentsOf(attGroup), [studentsOf, attGroup]);
  useEffect(() => {
    const marks: Record<string, boolean> = {};
    for (const e of attEnrollments) {
      const existing = attendance.find(
        (a) => a.enrollment_id === e.id && a.session_date === attDate);
      marks[e.id] = existing ? existing.present : true;
    }
    setAttMarks(marks);
  }, [attGroup, attDate, attendance, attEnrollments]);

  // سيشنز الشهر الحالي اللي علّمها (جروب + تاريخ).
  const month = new Date().toISOString().slice(0, 7);
  const sessionsThisMonth = useMemo(() => {
    const groupOf = new Map(enrollments.map((e) => [e.id, e.group_id]));
    const seen = new Set<string>();
    for (const a of attendance) {
      if (!a.session_date.startsWith(month)) continue;
      const gid = groupOf.get(a.enrollment_id);
      if (gid) seen.add(`${gid}|${a.session_date}`);
    }
    return seen.size;
  }, [attendance, enrollments, month]);

  const unread = messages.filter((m) => m.sender_role !== "teacher" && !m.is_read).length;
  const groupLabel = useCallback((groupId?: string | null) => {
    const g = groups.find((x) => x.id === groupId);
    return g ? `${g.course} · ${g.level} · جروب ${g.name}` : "من غير جروب محدد";
  }, [groups]);
  // الرسائل متجمعة بالطالب والجروب معًا: لو الطالب في أكتر من جروب
  // عند نفس المدرس، كل جروب له خيطه لوحده وباين عليه اسم الجروب.
  const threads = useMemo(() => {
    const byThread = new Map<string, PortalMessage[]>();
    for (const m of [...messages].reverse()) {
      const key = `${m.student_id}|${m.group_id ?? ""}`;
      const list = byThread.get(key) ?? [];
      list.push(m);
      byThread.set(key, list);
    }
    return [...byThread.entries()];
  }, [messages]);

  async function act(fn: () => Promise<void>, ok: string) {
    try { await fn(); setNotice(ok); setError(""); await load(); }
    catch {
      setNotice("");
      setError("حصلت مشكلة والحفظ ما تمش. جرب تاني، ولو فضلت كلم الإدارة.");
    }
  }

  const openMessages = () => {
    setToast("");
    setSection("messages");
    window.scrollTo({ top: 0, behavior: "smooth" });
    const unreadMsgs = messages.filter((m) => m.sender_role !== "teacher" && !m.is_read);
    if (unreadMsgs.length) {
      setMessages(messages.map((m) => ({ ...m, is_read: true })));
      void Promise.all(unreadMsgs.map((m) => markMessageRead(m.id))).catch(() => undefined);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <p className="font-extrabold text-navy-900">👨‍🏫 بورتال المدرس</p>
        <span className="flex items-center gap-2">
          <button type="button" className={btnCls} onClick={() => setSection("reports")}>
            📋 تقارير الطلاب
          </button>
          <NotificationBell unread={unread} onClick={openMessages} />
        </span>
      </div>
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
      {notice && <p className="rounded-xl bg-emerald-50 px-4 py-3 font-semibold text-emerald-700">{notice}</p>}

      <div className="flex flex-col gap-5 md:flex-row md:items-start">
        <aside className="shrink-0 md:sticky md:top-6 md:w-64">
          <nav aria-label="أقسام بورتال المدرس"
            className="flex gap-2 overflow-x-auto rounded-[1.6rem] bg-navy-900 p-3 shadow md:flex-col md:overflow-visible">
            {([
              { key: "overview", label: "📊 نظرة عامة", badge: 0 },
              { key: "groups", label: "👥 جروباتي وطلابي", badge: 0 },
              { key: "attendance", label: "✅ الحضور والغياب", badge: 0 },
              { key: "reports", label: "📋 تقارير الطلاب", badge: 0 },
              { key: "progress", label: "📈 تطور الطالب", badge: 0 },
              { key: "messages", label: "✉️ رسائل الطلاب", badge: unread },
            ] as const).map((item) => (
              <button key={item.key} type="button"
                onClick={() => { if (item.key === "messages") openMessages(); else { setSection(item.key); setToast(""); } }}
                className={`relative flex shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-2xl px-4 py-3 text-start font-extrabold transition md:w-full ${
                  section === item.key ? "bg-brand-500 text-white shadow-glow" : "text-white/85 hover:bg-white/10 hover:text-white"}`}>
                <span>{item.label}</span>
                {item.badge > 0 && (
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-extrabold text-white ring-2 ring-navy-900">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>
        <div className="min-w-0 flex-1 space-y-6">
        {section === "overview" && (<>
          <h2 className="text-2xl font-extrabold text-navy-900">📊 نظرة عامة</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className={cardCls}>
          <p className="text-3xl">👥</p>
          <p className="mt-2 text-3xl font-extrabold text-navy-900">{groups.length}</p>
          <p className="font-extrabold text-navy-800">جروب مسؤول عنه</p>
        </div>
        <div className={cardCls}>
          <p className="text-3xl">🎓</p>
          <p className="mt-2 text-3xl font-extrabold text-navy-900">
            {new Set(enrollments.filter(isActiveEnrollment).map((e) => e.student_id)).size}
          </p>
          <p className="font-extrabold text-navy-800">طالب في جروباتك</p>
        </div>
        <div className={cardCls}>
          <p className="text-3xl">✅</p>
          <p className="mt-2 text-3xl font-extrabold text-navy-900">{sessionsThisMonth}</p>
          <p className="font-extrabold text-navy-800">سيشن علّمت حضورها الشهر ده</p>
        </div>
      </div>

          <div className={cardCls}>
            <p className="text-lg font-extrabold text-navy-900">👥 جروباتك</p>
            {groups.length === 0
              ? <p className="mt-2 font-medium text-navy-700/85">لسه ما فيش جروبات متعينة ليك. كلم الإدارة تعيّنك على جروباتك.</p>
              : <ul className="mt-3 space-y-2">
                  {groups.map((g) => (
                    <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#fbfdff] px-4 py-3 ring-1 ring-navy-100/70">
                      <span className="font-extrabold text-navy-900">{g.course} · {g.level} · جروب {g.name}</span>
                      <span className="font-bold text-navy-700/80">🎓 {studentsOf(g.id).length} طالب</span>
                    </li>
                  ))}
                </ul>}
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={btnCls} onClick={() => setSection("attendance")}>✅ علّم الحضور</button>
              <button type="button" className={btnCls} onClick={() => setSection("reports")}>📋 تقارير الطلاب</button>
              <button type="button" className={ghostCls} onClick={openMessages}>
                ✉️ رسائل الطلاب{unread > 0 ? ` (${unread} جديدة)` : ""}
              </button>
            </div>
          </div>
        </>)}
        {section === "groups" && (<>
          <h2 className="text-2xl font-extrabold text-navy-900">👥 جروباتي وطلابي</h2>
      {/* ---------- جروباتي وطلابها ---------- */}
      <section className={cardCls}>
        <h2 className="text-xl font-extrabold text-navy-900">👥 جروباتي</h2>
        {groups.length === 0 && (
          <p className="mt-3 font-medium text-navy-700/85">
            لسه ما فيش جروبات متعينة ليك. كلم الإدارة تعيّنك على جروباتك.
          </p>
        )}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {groups.map((g) => (
            <div key={g.id} className="rounded-2xl bg-[#fbfdff] p-4 ring-1 ring-navy-100/70">
              <p className="text-lg font-extrabold text-navy-900">{g.course}</p>
              <p className="font-bold text-brand-600">{g.level} · {g.name}</p>
              <p className="mt-2 font-medium text-navy-800">
                📅 {groupSchedule(g).map((s) => `${s.day} ${formatTime(s.time)}`).join(" · ") || "لسه ما فيش مواعيد"}
              </p>
              <p className="mt-2 font-medium text-navy-800">
                🎓 الطلاب: {studentsOf(g.id).length === 0
                  ? "لسه ما فيش طلاب"
                  : studentsOf(g.id).map((e) => e.profiles?.name || "طالب").join("، ")}
              </p>
            </div>
          ))}
        </div>
      </section>

        </>)}
        {section === "attendance" && (<>
          <h2 className="text-2xl font-extrabold text-navy-900">✅ الحضور والغياب</h2>
      {/* ---------- الحضور والغياب ---------- */}
      <section className={cardCls}>
        <h2 className="text-xl font-extrabold text-navy-900">✅ الحضور والغياب</h2>
        <p className="mt-1 font-medium text-navy-700/85">
          اختار الجروب وتاريخ السيشن، علم على كل طالب حاضر ولا غايب، واحفظهم كلهم مرة واحدة.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <select className={inputCls} value={attGroup} onChange={(e) => setAttGroup(e.target.value)}>
            <option value="">اختار الجروب</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name} — {g.course}</option>)}
          </select>
          <input className={inputCls} type="date" value={attDate}
            onChange={(e) => setAttDate(e.target.value)} />
        </div>
        {attGroup && (
          attEnrollments.length === 0
            ? <p className="mt-4 font-medium text-navy-700/85">الجروب ده لسه ما فيهوش طلاب.</p>
            : (
              <>
                <ul className="mt-4 divide-y divide-navy-100/70">
                  {attEnrollments.map((e) => {
                    const present = attMarks[e.id] ?? true;
                    return (
                      <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                        <span className="font-bold text-navy-900">{e.profiles?.name || "طالب"}</span>
                        <span className="flex gap-2">
                          <button type="button"
                            className={`rounded-full px-5 py-2 font-extrabold ring-1 transition ${present ? "bg-emerald-500 text-white ring-emerald-500" : "bg-white text-navy-700 ring-navy-100 hover:ring-emerald-400"}`}
                            onClick={() => setAttMarks({ ...attMarks, [e.id]: true })}>
                            حاضر ✅
                          </button>
                          <button type="button"
                            className={`rounded-full px-5 py-2 font-extrabold ring-1 transition ${!present ? "bg-red-500 text-white ring-red-500" : "bg-white text-navy-700 ring-navy-100 hover:ring-red-400"}`}
                            onClick={() => setAttMarks({ ...attMarks, [e.id]: false })}>
                            غايب ❌
                          </button>
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <button type="button" className={`${btnCls} mt-4`} disabled={!attDate || savingAtt}
                  onClick={() => void (async () => {
                    setSavingAtt(true);
                    await act(async () => {
                      await markAttendanceBulk(attEnrollments.map((e) => ({
                        enrollment_id: e.id, student_id: e.student_id,
                        session_date: attDate, present: attMarks[e.id] ?? true,
                        teacher_id: profile.id,
                      })));
                    }, "اتحفظ حضور الجروب كله ✅");
                    setSavingAtt(false);
                  })()}>
                  {savingAtt ? "بيحفظ…" : "احفظ حضور الجروب كله"}
                </button>
              </>
            )
        )}
      </section>

        </>)}
        {section === "reports" && (<>
          <h2 className="text-2xl font-extrabold text-navy-900">📋 تقارير الطلاب</h2>
      {/* ---------- تقارير الطلاب الشهرية ---------- */}
      <TeacherReports profile={profile} groups={groups} enrollments={enrollments} attendance={attendance} />

        </>)}
        {section === "progress" && (<>
          <h2 className="text-2xl font-extrabold text-navy-900">📈 تطور الطالب</h2>
          <p className="font-medium text-navy-700/85">
            تطور كل طالب في كورسه شهر بشهر: منحنى المهارات، رحلة المستويات، وسجل التقارير.
            السجلات المنشورة ثابتة، والتقرير الجديد بيبقى لشهر جديد من قسم تقارير الطلاب.
          </p>
          <StudentProgress reports={myReports}
            studentNameOf={(id) => studentName(id)}
            teacherNameOf={() => profile.name || "مدرس الكورس"} />
        </>)}
        {section === "messages" && (<>
          <h2 className="text-2xl font-extrabold text-navy-900">✉️ رسائل الطلاب</h2>
      {/* ---------- رسائل الطلاب ---------- */}
      <section id="portal-messages" className={`${cardCls} scroll-mt-6`}>
        <h2 className="text-xl font-extrabold text-navy-900">
          ✉️ رسائل طلابي
          {unread > 0 && <span className="ms-2 rounded-full bg-brand-500 px-3 py-1 text-sm font-extrabold text-white">{unread} جديدة</span>}
        </h2>
        {threads.length === 0 && (
          <p className="mt-3 font-medium text-navy-700/85">ما فيش رسائل من طلابك لسه.</p>
        )}
        <div className="mt-4 space-y-4">
          {threads.map(([threadKey, list]) => {
            const studentId = list[0].student_id;
            const groupId = list.find((m) => m.group_id)?.group_id ?? null;
            return (
              <div key={threadKey} className="rounded-2xl bg-[#fbfdff] p-4 ring-1 ring-navy-100/70">
                <p className="font-extrabold text-navy-900">🎓 {studentName(studentId)}</p>
                <p className="mt-1 inline-block rounded-full bg-brand-50 px-3 py-1 text-sm font-extrabold text-brand-700 ring-1 ring-brand-100">
                  👥 {groupLabel(groupId)}
                </p>
                <ul className="mt-3 space-y-2">
                  {list.map((m) => (
                    <li key={m.id}
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 font-medium ${
                        m.sender_role === "teacher"
                          ? "ms-auto bg-brand-500 text-white"
                          : m.is_read ? "bg-white text-navy-800 ring-1 ring-navy-100/70" : "bg-brand-50 text-navy-900 ring-1 ring-brand-100"
                      }`}>
                      <span className="block text-xs font-bold opacity-75">
                        {m.sender_role === "teacher" ? "أنت" : studentName(studentId)}
                        {" · "}{groupLabel(m.group_id)}
                        {" · "}{new Date(m.created_at).toLocaleString("ar-EG")}
                      </span>
                      {m.body}
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  <input className={`${inputCls} !w-auto min-w-56 flex-1`}
                    placeholder={`رد على ${studentName(studentId)} في ${groupLabel(groupId)}…`}
                    value={replyDrafts[threadKey] ?? ""}
                    onChange={(e) => setReplyDrafts({ ...replyDrafts, [threadKey]: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        (e.currentTarget.nextElementSibling as HTMLButtonElement | null)?.click();
                      }
                    }} />
                  <button type="button" className={btnCls}
                    disabled={!(replyDrafts[threadKey] ?? "").trim()}
                    onClick={() => void act(async () => {
                      await replyAsTeacher({
                        student_id: studentId, teacher_id: profile.id,
                        group_id: groupId, body: (replyDrafts[threadKey] ?? "").trim(),
                      });
                      setReplyDrafts({ ...replyDrafts, [threadKey]: "" });
                    }, "اتبعث الرد ✅")}>
                    ابعت الرد
                  </button>
                  {list.some((m) => m.sender_role !== "teacher" && !m.is_read) && (
                    <button type="button" className={ghostCls}
                      onClick={() => void act(async () => {
                        await Promise.all(list
                          .filter((m) => m.sender_role !== "teacher" && !m.is_read)
                          .map((m) => markMessageRead(m.id)));
                      }, "اتعلمت الرسائل كمقروءة")}>
                      علمها كمقروءة
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
        </>)}
        </div>
      </div>
      <MessageToast text={toast} onClick={openMessages} onDismiss={() => setToast("")} />
    </div>
  );
}
