"use client";
import { Suspense } from "react";
import Image from "next/image";
import { asset } from "@/lib/asset";
import { useSearchParams } from "next/navigation";
import BookingForm from "@/components/booking/BookingForm";
import { useApp } from "@/components/providers/AppProviders";

function BookingInner() {
  const { t } = useApp();
  const isTrial = useSearchParams().get("type") === "trial";
  return (
    <main className="relative overflow-hidden bg-[linear-gradient(180deg,#f4f9ff,#ffffff_60%)] px-4 pb-20 pt-12 sm:px-6">
      <div aria-hidden className="pointer-events-none absolute -start-10 top-16 select-none text-[150px] leading-none text-navy-100/60">⚙</div>
      <div aria-hidden className="dots-bg pointer-events-none absolute end-10 top-24 hidden h-24 w-24 opacity-50 lg:block" />
      <Image src={asset("/images/booking-robot.jpg")} alt="" width={200} height={330} aria-hidden
        className="pointer-events-none absolute bottom-24 start-4 hidden w-24 rounded-3xl opacity-90 xl:block" />
      <div className="relative mx-auto max-w-4xl">
        <div className="text-start">
          <h1 className="text-[40px] font-extrabold leading-tight tracking-tight text-navy-900 sm:text-6xl">
            {isTrial ? <>🎁 <span className="swoosh">{t.trial.title}</span></> : <span className="swoosh">{t.booking.title}</span>}
          </h1>
          <p className="mt-4 max-w-2xl text-xl leading-relaxed text-navy-800/85">{isTrial ? t.trial.sub : t.booking.sub}</p>
        </div>
        <div className="mt-10">
          <BookingForm />
        </div>
      </div>
    </main>
  );
}
export default function BookingPage() {
  return <Suspense><BookingInner /></Suspense>;
}
