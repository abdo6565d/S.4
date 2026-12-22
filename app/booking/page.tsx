"use client";
import { Suspense } from "react";
import Image from "next/image";
import { asset } from "@/lib/asset";
import { useSearchParams } from "next/navigation";
import BookingForm from "@/components/booking/BookingForm";
import { useApp } from "@/components/providers/AppProviders";
import DeliveryBadge from "@/components/ui/DeliveryBadge";

function BookingInner() {
  const { t } = useApp();
  const isTrial = useSearchParams().get("type") === "trial";
  const steps = [
    { n: "1", icon: "👆", title: t.how.step1, sub: t.how.step1Sub, cls: "bg-navy-900" },
    { n: "2", icon: "📅", title: t.how.step2, sub: t.how.step2Sub, cls: "bg-brand-500" },
    { n: "3", icon: "🚀", title: t.how.step3, sub: t.how.step3Sub, cls: "bg-emerald-500" },
  ];
  return (
    <main className="relative overflow-hidden bg-[linear-gradient(180deg,#f4f9ff,#ffffff_60%)] px-4 pb-20 pt-12 sm:px-6">
      <div aria-hidden className="pointer-events-none absolute -start-10 top-16 select-none text-[150px] leading-none text-navy-100/60">⚙</div>
      <div aria-hidden className="dots-bg pointer-events-none absolute end-10 top-24 hidden h-24 w-24 opacity-50 lg:block" />
      <Image src={asset("/images/booking-robot.jpg")} alt="" width={200} height={330} aria-hidden
        className="pointer-events-none absolute bottom-24 start-4 hidden w-24 rounded-3xl opacity-90 xl:block" />
      <div className="relative mx-auto max-w-4xl">
        <div className="text-start">
          <DeliveryBadge className="mb-4" />
          <h1 className="text-[40px] font-extrabold leading-tight tracking-tight text-navy-900 sm:text-6xl">
            {isTrial ? <>🎁 <span className="swoosh">{t.trial.title}</span></> : <span className="swoosh">{t.booking.title}</span>}
          </h1>
          <p className="mt-4 max-w-2xl text-xl leading-relaxed text-navy-800/85">{isTrial ? t.trial.sub : t.booking.sub}</p>
        </div>
        <div className="relative mt-10 grid gap-4 sm:grid-cols-3">
          <div aria-hidden className="absolute inset-x-10 top-1/2 hidden border-t-2 border-dashed border-brand-400/70 sm:block" />
          {steps.map((step) => (
            <div key={step.n} className="card-demo relative flex items-start gap-4 rounded-3xl bg-white p-5 ring-1 ring-navy-100/60">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-extrabold text-white ${step.cls}`}>{step.n}</span>
              <span>
                <strong className="flex items-center gap-2 text-lg text-navy-900"><span aria-hidden>{step.icon}</span>{step.title}</strong>
                <span className="mt-0.5 block text-sm font-medium text-navy-700/85">{step.sub}</span>
              </span>
            </div>
          ))}
        </div>
        <div className="mt-8">
          <BookingForm />
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 font-bold text-navy-800">
          <span>🛡 {t.booking.sessionsInfo}</span>
          <span>👥 {t.hero.smallClasses} · {t.hero.maxSix}</span>
          <span>🏆 {t.hero.showcase}</span>
        </div>
      </div>
    </main>
  );
}
export default function BookingPage() {
  return <Suspense><BookingInner /></Suspense>;
}
