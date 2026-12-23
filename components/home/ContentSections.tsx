"use client";
import Image from "next/image";
import { asset } from "@/lib/asset";
import { HAWA_ENGINE_FACEBOOK } from "@/data/social";
import { useApp } from "@/components/providers/AppProviders";
import { SEED } from "@/data/seed";
import { SectionTitle } from "@/components/ui/Button";
import ScrollReveal from "@/components/animations/ScrollReveal";

export function HowItWorks() {
  const { t } = useApp();
  const steps = [
    ["1", t.how.step1, t.how.step1Sub], ["2", t.how.step2, t.how.step2Sub], ["3", t.how.step3, t.how.step3Sub],
  ];
  return (
    <section className="bg-[linear-gradient(180deg,#ffffff,#f4f9ff)] py-16">
      <div className="mx-auto max-w-7xl px-6">
        <h2 className="mb-10 text-center text-3xl font-extrabold text-navy-900"><span className="swoosh">{t.how.title}</span></h2>
        <div className="grid gap-6 md:grid-cols-3">
          {steps.map(([n, title, sub], i) => (
            <ScrollReveal key={n} delay={i * 0.12}>
              <div className="card-demo flex items-start gap-4 rounded-3xl bg-white p-6 ring-1 ring-navy-100/60 transition hover:-translate-y-1">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xl font-extrabold">{n}</span>
                <div><h3 className="text-xl font-extrabold text-navy-900">{title}</h3><p className="mt-1 text-navy-700/85">{sub}</p></div>
              </div>
            </ScrollReveal>
          ))}
        </div>
        <p className="mt-8 text-center font-bold text-navy-800">👥 {t.hero.smallClasses} · {t.hero.maxSix} &nbsp;·&nbsp; 🏆 {t.hero.showcase}</p>
        <p className="mt-3 text-center text-lg font-extrabold text-brand-600">
          {t.how.priceNote}
        </p>
      </div>
    </section>
  );
}

export function PartnersSection() {
  const { t, lang } = useApp();
  // Partners always render from code/seed — never from localStorage,
  // so a stale saved store can't hide the partner or its logo.
  const partners = SEED.partners.filter((p) => p.active).sort((a, b) => a.sort_order - b.sort_order);
  return (
    <section id="partners" className="bg-[#f4f9ff] py-20">
      <div className="mx-auto max-w-7xl px-6">
        <SectionTitle title={t.partners.title} sub={t.partners.sub} />
        {partners.length === 0 ? <p className="text-center text-navy-700/70">{t.partners.empty}</p> : (
          <div className="flex flex-wrap items-stretch justify-center gap-6">
            {partners.map((p, i) => (
              <ScrollReveal key={p.id} delay={i * 0.08}>
                <article className="flex h-full w-80 max-w-full flex-col items-center gap-3 rounded-3xl bg-white p-6 text-center shadow-card transition hover:-translate-y-1.5 hover:shadow-glow">
                  {p.logo_url
                    ? <Image src={asset(p.logo_url)} alt={p.name} width={240} height={240} className="h-28 w-28 rounded-3xl object-cover" />
                    : <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-3xl">🤝</span>}
                  <span className="text-lg font-extrabold text-navy-900">{p.name}</span>
                  {p.description && <span className="text-sm leading-relaxed text-navy-700/85">{lang === "ar" ? p.description.split("|")[0].trim() : (p.description.split("|")[1]?.trim() ?? p.description)}</span>}
                  <span className="mt-auto flex flex-wrap justify-center gap-2 pt-2">
                    {p.website_url && (
                      <a href={p.website_url} target="_blank" rel="noreferrer"
                         className="rounded-full bg-brand-500 px-5 py-2.5 font-bold text-white shadow-glow transition hover:bg-brand-600">
                        🎮 {t.partners.visitSite}
                      </a>
                    )}
                    {p.id === "partner-hawa-engine" && (
                      <a href={HAWA_ENGINE_FACEBOOK} target="_blank" rel="noreferrer"
                         className="rounded-full border-2 border-navy-900 px-5 py-2.5 font-bold text-navy-900 transition hover:bg-navy-900 hover:text-white">
                        {t.partners.facebook}
                      </a>
                    )}
                  </span>
                </article>
              </ScrollReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

