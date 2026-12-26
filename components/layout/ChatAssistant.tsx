"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import { COURSES } from "@/data/courses";
import { asset } from "@/lib/asset";

/**
 * مساعد Mindivora — شات بوت الموقع (من غير أي إعداد أو مفاتيح).
 * 1) ردود فورية ذكية من بيانات الكورسات نفسها (فهم صيغ مختلفة عربي/إنجليزي).
 * 2) لو السؤال بره المعروف، بيحاول ذكاء اصطناعي مجاني من غير مفتاح
 *    (Pollinations) بمهلة قصيرة، ولو فشل أو بطّأ يرجع لرد جاهز مفيد.
 */

type Msg = { role: "bot" | "user"; text: string };

const KB_AR =
  "Mindivora أكاديمية STEAM أونلاين للأطفال والشباب من 7 إلى 18 سنة. الكورسات: Robotics (5 مستويات)، Game Development (6)، Mobile Development (6)، Web Development (12)، 3D Design (11). المستوى الواحد 8 حصص، الحصة 90 دقيقة، حصتين في الأسبوع (4 أسابيع). المجموعة بحد أقصى 6 طلاب. السعر 980 جنيه للمستوى بدل 1400 بخصم رأس السنة 30%. فيه حصة تجريبية مجانية، وتقارير شهرية لولي الأمر. الحجز من صفحة الحجز في الموقع.";
const KB_EN =
  "Mindivora is an online STEAM academy for ages 7-18. Courses: Robotics (5 levels), Game Development (6), Mobile Development (6), Web Development (12), 3D Design (11). Each level is 8 sessions, 90 minutes each, 2 per week (4 weeks). Max 6 students per group. Price EGP 980 per level instead of 1,400 (30% New Year discount). Free trial session available, monthly parent reports. Booking is on the website booking page.";

function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/[ً-ٰٟ]/g, "")
    .replace(/[إأآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي");
}
const has = (q: string, words: string[]) => words.some((w) => q.includes(normalize(w)));

const COURSE_KEYS: Record<string, string[]> = {
  robotics: ["روبوت", "روبوتيكس", "robot", "arduino", "اردوينو", "الكترونيات", "electronics"],
  "game-development": ["لعبه", "العاب", "جيم", "game", "unity", "scratch", "سكراتش"],
  "mobile-development": ["موبايل", "تطبيق", "ابلكيشن", "mobile", "app", "flutter", "اندرويد", "android"],
  "web-development": ["ويب", "موقع", "برمجه مواقع", "web", "website", "html"],
  "3d-design": ["ثري دي", "ثلاثي", "تصميم", "3d", "tinkercad", "طباعه"],
};

function canned(raw: string, ar: boolean): string | null {
  const q = normalize(raw);
  const price = ar
    ? "سعر المستوى الواحد 980 جنيه بدل 1400 بخصم رأس السنة 30%، والمستوى 8 حصص، الحصة 90 دقيقة، حصتين في الأسبوع."
    : "One level is EGP 980 instead of 1,400 (30% New Year discount): 8 sessions, 90 minutes each, 2 per week.";

  // كورس معين
  for (const c of COURSES) {
    if (has(q, COURSE_KEYS[c.slug] ?? [])) {
      const titles = c.levels.slice(0, 3).map((l) => l.title).join("، ");
      return ar
        ? `كورس ${c.title} عندنا ${c.levels.length} مستويات، بيبدأ بـ ${titles} وبيكمل لحد مشاريع متقدمة. ${price} تحب تحجز حصة تجريبية مجانية الأول؟`
        : `${c.title} has ${c.levels.length} levels, starting with ${titles} and building up to advanced projects. ${price} Would you like a free trial session first?`;
    }
  }
  if (has(q, ["سعر", "بكام", "تكلفه", "فلوس", "خصم", "price", "cost", "much", "discount", "offer", "عرض"]))
    return price + (ar ? " وفيه حصة تجريبية مجانية قبل ما تقرر." : " A free trial session is available before you decide.");
  if (has(q, ["كورس", "كورسات", "course", "عندكم ايه", "بتقدموا", "البرامج"]))
    return ar
      ? `عندنا 5 كورسات أونلاين من سن 7 إلى 18: Robotics، Game Development، Mobile Development، Web Development، و3D Design. ${price} ابنك عنده كام سنة وبيحب إيه؟ وأرشح لك الأنسب.`
      : `We offer 5 online courses for ages 7-18: Robotics, Game Development, Mobile Development, Web Development and 3D Design. ${price} How old is your child and what do they enjoy?`;
  if (has(q, ["تجريبي", "trial", "اجرب", "مجاني", "free"]))
    return ar
      ? "أيوه، فيه حصة تجريبية مجانية. احجزها من صفحة الحجز واختار الكورس المناسب لسن ابنك، وهنتواصل معاك لتأكيد المعاد."
      : "Yes, there is a free trial session. Book it from the booking page, choose the course that fits your child's age, and we will contact you to confirm the time.";
  if (has(q, ["احجز", "حجز", "اشترك", "تسجيل", "book", "join", "register", "enroll"]))
    return ar
      ? "الحجز من صفحة الحجز في الموقع: اختار الكورس والمستوى وسيب بياناتك، وهنكلمك نأكد المعاد. ولو لسه متردد، ابدأ بالحصة التجريبية المجانية."
      : "Booking is on the website booking page: choose the course and level, leave your details, and we will call to confirm. Not sure yet? Start with the free trial.";
  if (has(q, ["معاد", "مواعيد", "امتي", "يوم", "ساعه", "schedule", "when", "time", "days"]))
    return ar
      ? "الحصص أونلاين، حصتين في الأسبوع، الحصة 90 دقيقة، والمستوى بيخلص في 4 أسابيع. المواعيد بتتظبط حسب المجموعة المناسبة لسن ابنك بعد الحجز."
      : "Sessions are online, 2 per week, 90 minutes each, and a level finishes in 4 weeks. Exact days/times are set with the group that fits your child's age after booking.";
  if (has(q, ["سن", "عمر", "سنه", "age", "old", "طفل", "ابني", "بنتي"]))
    return ar
      ? "كورساتنا من سن 7 إلى 18 سنة، وكل كورس متقسم مستويات حسب السن والمستوى. قولي سن ابنك واهتمامه (روبوتات، ألعاب، تطبيقات، مواقع، تصميم) وأقولك يبدأ منين."
      : "Our courses are for ages 7-18, with levels matched to age and experience. Tell me your child's age and interest (robots, games, apps, websites, design) and I will suggest a starting point.";
  if (has(q, ["اونلاين", "online", "حضور", "مكان", "فين", "where"]))
    return ar
      ? "كل الكورسات أونلاين بالكامل، ابنك يحضر من البيت، والمجموعة صغيرة بحد أقصى 6 طلاب عشان المتابعة تبقى قوية."
      : "All courses are fully online from home, in small groups of max 6 students for close follow-up.";
  if (has(q, ["مجموعه", "عدد", "group", "students", "طلاب"]))
    return ar
      ? "المجموعة بحد أقصى 6 طلاب بس، عشان كل طالب ياخد حقه في الشرح والتطبيق والمتابعة."
      : "Groups are capped at 6 students so every student gets proper guidance and hands-on time.";
  if (has(q, ["تقرير", "متابعه", "تقدم", "report", "progress", "ولي الامر"]))
    return ar
      ? "بنبعت لولي الأمر تقرير شهري عن تقدم ابنه ومشاريعه، عشان تبقى شايف هو وصل لفين خطوة بخطوة."
      : "Parents receive a monthly report on their child's progress and projects.";
  if (has(q, ["دفع", "ادفع", "payment", "pay", "كاش", "تحويل"]))
    return ar
      ? `الدفع بيكون بعد تأكيد الحجز والتواصل معاك، و${price}`
      : `Payment is arranged after we confirm your booking and contact you. ${price}`;
  if (has(q, ["مستوي", "ليفل", "level", "حصص", "sessions", "مده", "duration"]))
    return ar
      ? `المستوى الواحد 8 حصص في 4 أسابيع، الحصة 90 دقيقة. Robotics خمسة مستويات، Game وMobile ستة، Web اتناشر، و3D Design حداشر مستوى. ${price}`
      : `Each level is 8 sessions over 4 weeks, 90 minutes each. Robotics has 5 levels, Game and Mobile 6, Web 12, 3D Design 11. ${price}`;
  if (has(q, ["سلام", "اهلا", "هاي", "hello", "hi", "صباح", "مساء"]))
    return ar
      ? "أهلًا بيك في Mindivora 👋 اسألني عن الكورسات والأسعار والمواعيد، أو قولي سن ابنك واهتمامه وأرشح لك الكورس المناسب."
      : "Welcome to Mindivora 👋 Ask me about courses, prices and schedules, or tell me your child's age and interest.";
  if (has(q, ["شكرا", "thanks", "thank"]))
    return ar ? "العفو، تحت أمرك في أي وقت 🌟" : "You are welcome, anytime 🌟";
  if (has(q, ["تواصل", "رقم", "تليفون", "فيسبوك", "facebook", "contact", "phone"]))
    return ar
      ? "تقدر تكلمنا على صفحتنا على فيسبوك من زرار فيسبوك اللي على الشمال، أو احجز من الموقع وهنكلمك إحنا."
      : "You can message us on our Facebook page via the Facebook button on the left, or book on the site and we will contact you.";
  return null;
}

async function askAI(history: Msg[], ar: boolean): Promise<string | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch("https://text.pollinations.ai/openai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: ctrl.signal,
      body: JSON.stringify({
        model: "openai-fast",
        messages: [
          {
            role: "system",
            content:
              (ar
                ? "أنت مساعد Mindivora لولي الأمر. رد بالعربي باختصار وود، فقط من المعلومات دي، وما تخترعش أسعار أو مواعيد، ووجّه للحجز أو الحصة التجريبية. لو السؤال بره الأكاديمية اعتذر بلطف. المعلومات: "
                : "You are the Mindivora assistant for parents. Reply briefly and warmly in English, only from this info, never invent prices/dates, guide to booking/free trial. Politely decline off-topic questions. Info: ") +
              (ar ? KB_AR : KB_EN),
          },
          ...history.slice(-6).map((m) => ({
            role: m.role === "bot" ? "assistant" : "user",
            content: m.text.slice(0, 500),
          })),
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    return typeof text === "string" && text.trim() ? text.trim().slice(0, 900) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export default function ChatAssistant() {
  const pathname = usePathname();
  const { lang } = useApp();
  const ar = lang === "ar";
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const welcome: Msg = {
    role: "bot",
    text: ar
      ? "أهلًا بيك في Mindivora 👋 أنا هنا أساعدك تعرف تفاصيل الكورسات والأسعار والمواعيد، وتحجز حصة تجريبية مجانية لابنك. تحب تبدأ بإيه؟"
      : "Welcome to Mindivora 👋 I can help with courses, prices and schedules, and booking a free trial for your child. Where shall we start?",
  };
  const shown = msgs.length ? msgs : [welcome];
  const chips = ar
    ? ["الكورسات والأسعار", "احجز حصة تجريبية", "المواعيد", "عندي سؤال تاني"]
    : ["Courses & prices", "Book a free trial", "Schedules", "I have another question"];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [shown.length, busy, open]);

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/portal")) return null;

  async function send(raw: string) {
    const text = raw.trim().slice(0, 500);
    if (!text || busy) return;
    setInput("");
    const withUser = [...shown, { role: "user" as const, text }];
    setMsgs(withUser);
    const quick = canned(text, ar);
    if (quick) {
      setMsgs([...withUser, { role: "bot", text: quick }]);
      return;
    }
    setBusy(true);
    const ai = await askAI(withUser, ar);
    setBusy(false);
    setMsgs([
      ...withUser,
      {
        role: "bot",
        text:
          ai ??
          (ar
            ? "سؤال حلو! عشان أجاوبك بدقة، اسألني عن كورس معين أو الأسعار أو المواعيد، أو احجز حصة تجريبية مجانية وهنكلمك نشرح كل حاجة."
            : "Good question! For an accurate answer, ask me about a specific course, prices or schedules, or book a free trial and we will call you with all the details."),
      },
    ]);
  }

  return (
    <div dir={ar ? "rtl" : "ltr"} className="fixed bottom-4 left-4 z-[60] sm:bottom-6 sm:left-6">
      {open && (
        <section
          aria-label={ar ? "مساعد Mindivora" : "Mindivora assistant"}
          className="mb-3 flex h-[min(560px,calc(100dvh-120px))] w-[min(380px,calc(100vw-32px))] flex-col overflow-hidden rounded-3xl bg-[#eef3f8] shadow-2xl ring-1 ring-navy-900/10 [animation:popIn_.3s_ease-out_both]"
        >
          <header className="flex items-center gap-3 bg-navy-900 px-4 py-3 text-white">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset("/logo/mindivora-logo.png")} alt="Mindivora" className="h-9 w-9 object-contain" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-extrabold">{ar ? "مساعد Mindivora" : "Mindivora Assistant"}</p>
              <p className="flex items-center gap-1.5 text-xs text-white/80">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {ar ? "متاح الآن" : "Online now"}
              </p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label={ar ? "إغلاق" : "Close"}
              className="flex h-9 w-9 items-center justify-center rounded-full text-xl hover:bg-white/10">×</button>
          </header>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {shown.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-start" : "flex justify-end"}>
                <p className={
                  "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm font-semibold leading-relaxed shadow-sm " +
                  (m.role === "user" ? "bg-brand-500 text-white" : "bg-white text-navy-900")
                }>{m.text}</p>
              </div>
            ))}
            {busy && (
              <p className="flex justify-end"><span className="rounded-2xl bg-white px-4 py-3 text-sm font-bold text-navy-900 shadow-sm">
                {ar ? "بيكتب…" : "Typing…"}
              </span></p>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {chips.map((c) => (
                <button key={c} type="button" onClick={() => send(c)}
                  className="rounded-full border-2 border-brand-500 bg-white px-3 py-1.5 text-xs font-extrabold text-brand-600 transition hover:bg-brand-500 hover:text-white">
                  {c}
                </button>
              ))}
            </div>
            <Link href="/booking?type=trial"
              className="block rounded-2xl bg-navy-900 px-4 py-3 text-center text-sm font-extrabold text-white transition hover:bg-navy-800">
              {ar ? "احجز حصة تجريبية مجانية" : "Book a free trial session"}
            </Link>
          </div>

          <form className="flex items-center gap-2 bg-white px-3 py-3"
            onSubmit={(e) => { e.preventDefault(); send(input); }}>
            <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={500}
              placeholder={ar ? "اكتب سؤالك هنا…" : "Type your question…"}
              className="min-w-0 flex-1 rounded-full bg-[#eef3f8] px-4 py-3 text-sm font-semibold text-navy-900 outline-none ring-brand-500 focus:ring-2" />
            <button type="submit" disabled={busy || !input.trim()} aria-label={ar ? "إرسال" : "Send"}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white shadow transition hover:bg-brand-600 disabled:opacity-40">
              <svg viewBox="0 0 24 24" className={"h-5 w-5 fill-white " + (ar ? "-scale-x-100" : "")} aria-hidden>
                <path d="M3 11.5 21 3l-6.5 18-2.7-7.3L3 11.5Z" />
              </svg>
            </button>
          </form>
        </section>
      )}

      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="flex items-center gap-2 rounded-full bg-brand-500 px-5 py-3.5 font-extrabold text-white shadow-[0_10px_28px_rgba(255,106,0,.45)] ring-2 ring-white/80 transition hover:scale-105 hover:bg-brand-600 active:scale-95">
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-white" aria-hidden>
          <path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 2-2Z" />
        </svg>
        {ar ? "اسألنا" : "Ask us"}
        {!open && <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-extrabold text-brand-600">1</span>}
      </button>
    </div>
  );
}
