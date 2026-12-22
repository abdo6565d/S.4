"use client";
import Image from "next/image";
import { asset } from "@/lib/asset";
import { useApp } from "@/components/providers/AppProviders";
import DeliveryBadge from "@/components/ui/DeliveryBadge";
import { Button } from "@/components/ui/Button";
export default function AboutPage() {
  const { t } = useApp();
  return (
    <main className="mx-auto max-w-3xl px-6 py-20 text-center">
      <Image src={asset("/logo/mindforge-logo.png")} alt="MindForge" width={320} height={192} className="mx-auto h-36 w-auto" />
      <h1 className="mt-8 text-4xl font-extrabold text-navy-900">{t.about.title}</h1>
      <div className="mt-4"><DeliveryBadge /></div>
      <p className="mt-6 text-lg leading-relaxed text-navy-700/90">{t.about.body}</p>
      <div className="mt-10 flex justify-center gap-4">
        <Button href="/courses">{t.hero.explore} →</Button>
        <Button href="/booking" variant="outline">{t.nav.bookNow}</Button>
      </div>
    </main>
  );
}
