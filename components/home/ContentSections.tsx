"use client";
import Link from "next/link";
import { useApp } from "@/components/providers/AppProviders";
import { useStore } from "@/lib/services/content";
import { SectionTitle } from "@/components/ui/Button";
import ScrollReveal from "@/components/animations/ScrollReveal";

export function HowItWorks() {
  const { t, region } = useApp();
  const steps = [
    ["1", t.how.step1, t.how.step1Sub], ["2", t.how.step2, t.how.step2Sub], ["3", t.how.step3, t.how.step3Sub],
  ];
  return (
    <section className="bg-[linear-gradient(180deg,#ffffff,#f4f9ff)] py-16">
      <div className="mx-auto max-w-7xl px-6">
        <h2 className="swoosh mx-auto mb-10 block w-fit text-center text-3xl font-extrabold text-navy-900">{t.how.title}</h2>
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
        <p className="mt-8 text-center text-lg font-extrabold text-brand-600">
          {region === "egypt" ? t.how.priceNoteEgypt : t.how.priceNoteGulf}
        </p>
      </div>
    </section>
  );
}

export function NewsSection({ limit = 3 }: { limit?: number }) {
  const { t } = useApp();
  const { store } = useStore();
  const posts = store.posts.filter((p) => p.status === "published").slice(0, limit);
  return (
    <section id="news" className="mx-auto max-w-7xl px-6 py-20">
      <SectionTitle title={t.news.title} sub={t.news.sub} />
      {posts.length === 0 ? <p className="text-center text-navy-700/70">{t.news.empty}</p> : (
        <div className="grid gap-6 md:grid-cols-3">
          {posts.map((p, i) => (
            <ScrollReveal key={p.id} delay={i * 0.1}>
              <article className="flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-card transition hover:-translate-y-1.5 hover:shadow-glow">
                {p.cover_url
                  ? // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.cover_url} alt="" className="h-44 w-full object-cover" />
                  : <div className="flex h-44 items-center justify-center bg-gradient-to-br from-navy-800 to-brand-500 text-5xl">📰</div>}
                <div className="flex flex-1 flex-col p-5">
                  <time className="text-xs font-bold text-brand-600">{new Date(p.created_at).toLocaleDateString()}</time>
                  <h3 className="mt-1.5 text-lg font-extrabold text-navy-900">{p.title}</h3>
                  <p className="mt-1.5 flex-1 text-sm text-navy-700/85">{p.excerpt}</p>
                  <Link href={`/news/${p.slug}`} className="mt-4 font-bold text-brand-600 hover:underline">{t.news.readMore} →</Link>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      )}
      <div className="mt-8 text-center"><Link href="/news" className="font-bold text-navy-800 hover:text-brand-600">{t.news.all} →</Link></div>
    </section>
  );
}

export function PartnersSection() {
  const { t } = useApp();
  const { store } = useStore();
  const partners = store.partners.filter((p) => p.active).sort((a, b) => a.sort_order - b.sort_order);
  return (
    <section id="partners" className="bg-[#f4f9ff] py-20">
      <div className="mx-auto max-w-7xl px-6">
        <SectionTitle title={t.partners.title} sub={t.partners.sub} />
        {partners.length === 0 ? <p className="text-center text-navy-700/70">{t.partners.empty}</p> : (
          <div className="flex flex-wrap items-stretch justify-center gap-6">
            {partners.map((p, i) => (
              <ScrollReveal key={p.id} delay={i * 0.08}>
                <a href={p.website_url || "#"} target={p.website_url ? "_blank" : undefined} rel="noreferrer"
                   className="flex h-full w-56 flex-col items-center gap-3 rounded-3xl bg-white p-6 text-center shadow-card transition hover:-translate-y-1.5 hover:shadow-glow">
                  {p.logo_url
                    ? // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.logo_url} alt={p.name} className="h-16 w-auto object-contain" />
                    : <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-3xl">🤝</span>}
                  <span className="font-extrabold text-navy-900">{p.name}</span>
                  {p.description && <span className="text-sm text-navy-700/80">{p.description}</span>}
                </a>
              </ScrollReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function ResultsSection() {
  const { t } = useApp();
  const { store } = useStore();
  const results = store.results.filter((r) => r.status === "published").slice(0, 6);
  return (
    <section id="results" className="mx-auto max-w-7xl px-6 py-20">
      <SectionTitle title={t.results.title} sub={t.results.sub} />
      {results.length === 0 ? <p className="text-center text-navy-700/70">{t.results.empty}</p> : (
        <div className="grid gap-6 md:grid-cols-3">
          {results.map((r, i) => (
            <ScrollReveal key={r.id} delay={i * 0.1}>
              <article className="h-full overflow-hidden rounded-3xl bg-white shadow-card transition hover:-translate-y-1.5 hover:shadow-glow">
                {r.image_url
                  ? // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.image_url} alt="" className="h-44 w-full object-cover" />
                  : <div className="flex h-44 items-center justify-center bg-gradient-to-br from-brand-500 to-amber-400 text-5xl">🏆</div>}
                <div className="p-5">
                  <h3 className="text-lg font-extrabold text-navy-900">{r.title}</h3>
                  {r.student_name && <p className="mt-0.5 text-sm font-bold text-brand-600">{r.student_name}</p>}
                  <p className="mt-1.5 text-sm text-navy-700/85">{r.description}</p>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      )}
    </section>
  );
}
