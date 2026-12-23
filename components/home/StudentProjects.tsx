"use client";
import { useApp } from "@/components/providers/AppProviders";
import { useStore } from "@/lib/services/content";
import ScrollReveal from "@/components/animations/ScrollReveal";

/** مشاريع طلابنا — added dynamically from /admin/bookings (مشاريع طلابنا tab).
 *  The whole section stays hidden until at least one project exists. */
export default function StudentProjects() {
  const { t } = useApp();
  const { store } = useStore();
  const projects = store.studentProjects ?? [];
  if (projects.length === 0) return null;
  return (
    <section id="student-projects" className="bg-[linear-gradient(180deg,#ffffff,#f4f9ff)] py-16">
      <div className="mx-auto max-w-7xl px-6">
        <h2 className="swoosh mx-auto mb-4 block w-fit text-center text-3xl font-extrabold text-navy-900">{t.projects.title}</h2>
        <p className="mb-12 text-center text-navy-700/80">{t.projects.sub}</p>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p, i) => (
            <ScrollReveal key={p.id} delay={i * 0.08}>
              <article className="card-demo flex h-full flex-col overflow-hidden rounded-[1.4rem] bg-white ring-1 ring-navy-100/60 transition hover:-translate-y-1.5">
                {p.media_type === "video" ? (
                  <video src={p.media_url} controls preload="metadata" className="aspect-video w-full bg-navy-900 object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.media_url} alt={p.title} className="aspect-video w-full object-cover" loading="lazy" />
                )}
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-extrabold text-navy-900">{p.title}</h3>
                  {p.description && <p className="mt-1.5 leading-relaxed text-navy-700/85">{p.description}</p>}
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
