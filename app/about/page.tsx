"use client";
import Image from "next/image";
import { asset } from "@/lib/asset";
import { useApp } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/Button";
export default function AboutPage() {
  const { t } = useApp();
  return (
    <main className="mx-auto max-w-3xl px-6 py-20 text-center">
      <Image src={asset("/logo/mindivora-logo.png")} alt="Mindivora" width={320} height={192} className="mx-auto h-36 w-auto" />
      <p className="mt-8 text-lg leading-relaxed text-navy-700/90">{t.about.body}</p>
      <div className="mt-10 flex justify-center gap-4">
        <Button href="/courses">{t.hero.explore} →</Button>
        <Button href="/booking" variant="outline">{t.nav.bookNow}</Button>
      </div>
    </main>
  );
}
