"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import { useStore } from "@/lib/services/content";
import { submitBooking, submitIncompleteLead, normalizeEgyptianPhone, type BookingData } from "@/lib/booking/submit";
import { formatPrice } from "@/data/pricing";
import { PriceLabel } from "@/components/ui/Price";
import type { AvailabilitySlot } from "@/lib/types";

const inputCls = "w-full rounded-xl border border-navy-100 bg-[#fbfdff] px-4 py-3.5 font-medium outline-none transition placeholder:text-navy-700/40 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100";
const DAYS_EN = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const AGE_FILTERED_COURSES = new Set(["web-development", "3d-design"]);

function trackIncludesAge(track: string | undefined, age: number) {
  const match = track?.match(/Ages\s+(\d+)\s*[–-]\s*(\d+)/i);
  if (!match) return true;
  return age >= Number(match[1]) && age <= Number(match[2]);
}

export default function BookingForm() {
  const { t, lang } = useApp();
  const { store } = useStore();
  const params = useSearchParams();
  const courses = useMemo(() => [...store.courses].filter((c) => c.active).sort((a, b) => a.sort_order - b.sort_order), [store.courses]);
  const [type, setType] = useState<"trial" | "level">(params.get("type") === "trial" ? "trial" : "level");
  const [courseSlug, setCourseSlug] = useState(params.get("course") || "robotics");
  const course = courses.find((c) => c.slug === courseSlug) ?? courses[0];
  const [level, setLevel] = useState(params.get("level") || "");
  const [studentName, setStudentName] = useState("");
  const [parentName, setParentName] = useState("");
  const [notes, setNotes] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [slots, setSlots] = useState<AvailabilitySlot[]>([
    { day: "Saturday", from: "16:00", to: "18:00" },
    { day: "Monday", from: "16:00", to: "18:00" },
  ]);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const studentAge = Number(age);
  const ageFilteredCourse = AGE_FILTERED_COURSES.has(course?.slug ?? "");
  const needsAgeForLevels = type === "level" && ageFilteredCourse && !studentAge;
  const visibleLevels = useMemo(() => {
    const levels = (course?.levels ?? []).map((item, index) => ({ item, index }));
    if (!ageFilteredCourse) return levels;
    if (!studentAge) return [];
    return levels.filter(({ item }) => trackIncludesAge(item.track, studentAge));
  }, [ageFilteredCourse, course?.levels, studentAge]);
  const selectedLevel = visibleLevels.find(({ item }) => item.title === level)?.item;
  const levelTitle = type === "trial" ? "Free trial session" : (selectedLevel?.title || visibleLevels[0]?.item.title || "");

  useEffect(() => {
    if (!needsAgeForLevels && level && !visibleLevels.some(({ item }) => item.title === level)) setLevel("");
  }, [level, needsAgeForLevels, visibleLevels]);
  const timezone = useMemo(() => {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; }
  }, []);
  const setSlot = (i: number, k: keyof AvailabilitySlot, v: string) =>
    setSlots((s) => s.map((slot, j) => (j === i ? { ...slot, [k]: v } : slot)));

  /* محاولة حجز لم تكتمل: لو كتب اسم الطالب وولي الأمر ورقم تليفون مصري
     صالح وبعدين وقف 45 ثانية أو ساب الصفحة، بنبعت الرقم لعبد الرحمن
     (مرة واحدة لكل رقم في اليوم) عشان يكلمهم بنفسه. */
  const leadSentRef = useRef(false);
  const completedRef = useRef(false);
  const leadDataRef = useRef<BookingData | null>(null);
  leadDataRef.current = {
    studentName: studentName.trim(),
    parentName: parentName.trim(),
    phone: phone.trim(),
    studentAge: Number(age) || 0,
    courseTitle: course?.title ?? courseSlug,
    levelTitle,
    bookingType: type,
    priceLabel: type === "trial" ? "مجاني (سيشن تجريبية)" : formatPrice(store.settings, lang),
    availability: slots.filter((s) => s.day && s.from && s.to),
    notes,
    timezone,
  };
  const leadEligible =
    studentName.trim().length >= 2 &&
    parentName.trim().length >= 2 &&
    normalizeEgyptianPhone(phone) !== "";

  useEffect(() => {
    if (!leadEligible || leadSentRef.current || completedRef.current) return;
    const sendLead = () => {
      if (leadSentRef.current || completedRef.current || !leadDataRef.current) return;
      if (submitIncompleteLead(leadDataRef.current)) leadSentRef.current = true;
    };
    const timer = setTimeout(sendLead, 45_000);
    const onHide = () => { if (document.visibilityState === "hidden") sendLead(); };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", sendLead);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", sendLead);
    };
  }, [leadEligible, studentName, parentName, phone, age, courseSlug, level, type, notes, slots]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const cleanSlots = slots.filter((s) => s.day && s.from && s.to);
    if (cleanSlots.length < 1) {
      setState("error"); setErrorMsg(t.trial.availabilityHint); return;
    }
    setState("sending"); setErrorMsg("");
    const data: BookingData = {
      studentName: studentName.trim(),
      parentName: parentName.trim(),
      phone: phone.trim(),
      studentAge: Number(age),
      courseTitle: course?.title ?? courseSlug,
      levelTitle,
      bookingType: type,
      priceLabel: type === "trial" ? "مجاني (سيشن تجريبية)" : formatPrice(store.settings, lang),
      availability: cleanSlots,
      notes,
      timezone,
    };
    try {
      await submitBooking(data);
      completedRef.current = true;
      setState("done");
    } catch {
      setState("error");
      setErrorMsg(t.booking.error);
    }
  }

  if (state === "done") {
    return (
      <div className="card-demo mx-auto max-w-xl rounded-[1.8rem] bg-white p-10 text-center ring-1 ring-navy-100/70">
        <div className="text-6xl">{type === "trial" ? "🎁" : "🎉"}</div>
        <h2 className="mt-4 text-3xl font-extrabold text-navy-900">{t.booking.successTitle}</h2>
        <p className="mt-2 text-navy-700/85">{type === "trial" ? t.trial.sub : t.booking.successSub}</p>
        <div className="mt-6 space-y-1.5 rounded-2xl bg-navy-50 p-5 text-start font-semibold text-navy-800">
          <p>📚 {course?.title}{type === "level" ? ` — ${levelTitle}` : ` — ${t.trial.typeTrial}`}</p>
          {slots.filter((s) => s.from).map((s, i) => (
            <p key={i}>🕐 {t.trial.days[DAYS_EN.indexOf(s.day)] ?? s.day}: <span dir="ltr">{s.from}–{s.to}</span></p>
          ))}
          <p>🏷 {t.booking.total}: {type === "trial"
            ? <strong className="text-emerald-600">{t.trial.free}</strong>
            : <PriceLabel />}</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card-demo mx-auto max-w-4xl rounded-[1.8rem] bg-white p-6 ring-1 ring-navy-100/70 sm:p-10">
      <div className="mb-6 grid grid-cols-2 gap-2 rounded-full bg-navy-50 p-1.5">
        {(["trial", "level"] as const).map((k) => (
          <button type="button" key={k} onClick={() => setType(k)}
            className={`rounded-full py-3 font-extrabold transition ${type === k
              ? k === "trial" ? "bg-emerald-500 text-white shadow" : "bg-brand-500 text-white shadow-glow"
              : "text-navy-800 hover:bg-white"}`}>
            {k === "trial" ? `🎁 ${t.trial.typeTrial}` : `📚 ${t.trial.typeLevel}`}
          </button>
        ))}
      </div>
      {type === "trial" && (
        <p className="mb-6 rounded-2xl bg-emerald-50 px-5 py-4 font-semibold text-emerald-800 ring-1 ring-emerald-200">
          🎁 {t.trial.sub}
        </p>
      )}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-extrabold text-brand-600">
          🏷 {type === "trial" ? t.trial.free : <PriceLabel />}
        </span>
      </div>

      <label className="mb-2 block font-extrabold text-navy-900">
        {type === "trial" ? t.trial.courseInterest : t.booking.chooseCourse}
      </label>
      <div className="mb-6 flex flex-wrap gap-2">
        {courses.map((c) => (
          <button type="button" key={c.slug} onClick={() => { setCourseSlug(c.slug); setLevel(""); }}
            className={`rounded-xl px-4 py-3 font-bold ring-1 transition ${c.slug === courseSlug
              ? "bg-brand-500 text-white shadow-glow ring-brand-500" : "bg-white text-navy-800 ring-navy-100 hover:ring-brand-400"}`}>
            {c.title} {c.slug === courseSlug ? "✓" : ""}
          </button>
        ))}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block font-bold text-navy-900" htmlFor="student">{t.booking.studentName}</label>
          <input id="student" required value={studentName} onChange={(e) => setStudentName(e.target.value)} placeholder={t.booking.studentNamePh} className={inputCls} />
        </div>
        <div>
          <label className="mb-1.5 block font-bold text-navy-900" htmlFor="parent">{t.booking.parentName}</label>
          <input id="parent" required value={parentName} onChange={(e) => setParentName(e.target.value)} placeholder={t.booking.parentNamePh} className={inputCls} />
        </div>
        <div>
          <label className="mb-1.5 block font-bold text-navy-900" htmlFor="phone">{t.booking.phone}</label>
          <input id="phone" required dir="ltr" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+20 1XX XXX XXXX" className={`${inputCls} text-left`} />
        </div>
        <div>
          <label className="mb-1.5 block font-bold text-navy-900" htmlFor="age">{t.booking.studentAge}</label>
          <select id="age" required value={age} onChange={(e) => setAge(e.target.value)} className={inputCls}>
            <option value="">{t.booking.selectAge}</option>
            {Array.from({ length: 12 }, (_, i) => i + 7).map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        {type === "level" && (
          <div>
            <label className="mb-1.5 block font-bold text-navy-900" htmlFor="level">{t.booking.chooseLevel}</label>
            <select id="level" dir="ltr" required disabled={needsAgeForLevels} value={levelTitle} onChange={(e) => setLevel(e.target.value)} className={`${inputCls} text-left disabled:cursor-not-allowed disabled:opacity-60`}>
              {needsAgeForLevels && <option value="">{t.booking.selectAgeFirst}</option>}
              {visibleLevels.map(({ item: l, index: i }) => (
                <option key={`${l.title}-${i}`} value={l.title}>Level {i + 1} — {l.title}{l.track ? ` (${l.track})` : ""}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="mt-7 rounded-3xl bg-[#f4f9ff] p-5 ring-1 ring-navy-100/70">
        <h3 className="font-extrabold text-navy-900">🕐 {t.trial.availability}{type === "level" ? " *" : ""}</h3>
        <p className="mt-1 text-sm font-medium text-navy-700/80">{t.trial.availabilityHint}</p>
        <div className="mt-4 space-y-3">
          {slots.map((slot, i) => (
            <div key={i} className="grid grid-cols-[1fr_auto_auto_auto] items-end gap-2 sm:gap-3">
              <label className="block">
                <span className="mb-1 block text-xs font-extrabold text-navy-800">{t.trial.day}</span>
                <select value={slot.day} onChange={(e) => setSlot(i, "day", e.target.value)} className={inputCls}>
                  {DAYS_EN.map((d, di) => <option key={d} value={d}>{t.trial.days[di]}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-extrabold text-navy-800">{t.trial.from}</span>
                <input type="time" required={type === "trial"} value={slot.from} onChange={(e) => setSlot(i, "from", e.target.value)} className={inputCls} dir="ltr" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-extrabold text-navy-800">{t.trial.to}</span>
                <input type="time" required={type === "trial"} value={slot.to} onChange={(e) => setSlot(i, "to", e.target.value)} className={inputCls} dir="ltr" />
              </label>
              <button type="button" disabled={slots.length <= 1}
                onClick={() => setSlots((s) => s.filter((_, j) => j !== i))}
                className="rounded-xl bg-white px-3 py-3 font-bold text-red-600 shadow-sm transition hover:bg-red-50 disabled:opacity-40"
                aria-label={t.trial.remove}>✕</button>
            </div>
          ))}
        </div>
        <button type="button" disabled={slots.length >= 6}
          onClick={() => setSlots((s) => [...s, { day: "Wednesday", from: "16:00", to: "18:00" }])}
          className="mt-4 rounded-full border-2 border-dashed border-navy-100 bg-white px-5 py-2.5 font-bold text-navy-800 transition hover:border-brand-500 disabled:opacity-40">
          {t.trial.addSlot}
        </button>
        {timezone && <p className="mt-3 text-xs font-semibold text-navy-700/70">🌍 {t.trial.timezone}: <span dir="ltr">{timezone}</span></p>}
      </div>

      <div className="peach mt-6 flex items-center justify-between gap-3 rounded-2xl px-5 py-4 font-extrabold text-navy-900 ring-1 ring-brand-100">
        <span>{t.booking.summary}: {course?.title}{type === "level" ? ` · ${levelTitle || t.booking.selectAgeFirst}` : ` · ${t.trial.typeTrial}`}</span>
        <span>{type === "trial" ? t.trial.free : <PriceLabel />}</span>
      </div>
      <div className="mt-5">
        <label className="mb-1.5 block font-bold text-navy-900" htmlFor="notes">{t.booking.notes}</label>
        <textarea id="notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t.booking.notesPh} className={inputCls} />
      </div>
      <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">✅ {t.booking.submitHint}</p>
      {state === "error" && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{errorMsg}</p>}
      <button disabled={state === "sending"}
        className="mt-6 w-full rounded-full bg-brand-500 py-5 text-xl font-extrabold text-white shadow-glow transition hover:-translate-y-0.5 hover:bg-brand-600 disabled:opacity-60">
        {state === "sending" ? t.booking.sending : type === "trial" ? `🎁 ${t.trial.cta}` : `${t.booking.confirm} →`}
      </button>
    </form>
  );
}
