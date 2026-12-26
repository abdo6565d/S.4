"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import { cannedReply, KB_AR, KB_EN, type ChatContext } from "@/lib/chatbot";
import { asset } from "@/lib/asset";

/**
 * مساعد Mindivora — شات بوت الموقع (من غير أي إعداد أو مفاتيح).
 * 1) ردود فورية ذكية من بيانات الكورسات نفسها (فهم صيغ مختلفة عربي/إنجليزي).
 * 2) لو السؤال بره المعروف، بيحاول ذكاء اصطناعي مجاني من غير مفتاح
 *    (Pollinations) بمهلة قصيرة، ولو فشل أو بطّأ يرجع لرد جاهز مفيد.
 */

type Msg = { role: "bot" | "user"; text: string };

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
  const [ctx, setCtx] = useState<ChatContext>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  const welcome: Msg = {
    role: "bot",
    text: ar
      ? "أهلًا بيك في Mindivora 👋 أنا هنا أساعدك تعرف تفاصيل الكورسات والأسعار والمواعيد، وتحجز حصة تجريبية مجانية لابنك. تحب تبدأ بإيه؟"
      : "Welcome to Mindivora 👋 I can help with courses, prices and schedules, and booking a free trial for your child. Where shall we start?",
  };
  const shown = msgs.length ? msgs : [welcome];
  const chips = ar
    ? ["الكورسات والأسعار", "احجز حصة تجريبية", "المواعيد", "ايه الكورس المناسب لسن ابني؟"]
    : ["Courses & prices", "Book a free trial", "Schedules", "Which course fits my child's age?"];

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
    const quick = cannedReply(text, ar, ctx);
    if (quick) {
      setCtx(quick.context);
      const lastBot = [...shown].reverse().find((m) => m.role === "bot")?.text;
      const reply =
        quick.text === lastBot
          ? ar
            ? "تمام، عشان أرشح لك بدقة أكتر: هو ميال لإيه أكتر (روبوتات، ألعاب، تطبيقات، مواقع، تصميم)؟ أو احجز حصة تجريبية مجانية وهنقيّم مستواه ونبدأ من النقطة الصح."
            : "To recommend more precisely: what are they most into (robots, games, apps, websites, design)? Or book a free trial and we will assess their level."
          : quick.text;
      setMsgs([...withUser, { role: "bot", text: reply }]);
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
