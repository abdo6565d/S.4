"use client";
import Link from "next/link";
import { use } from "react";
import { useStore } from "@/lib/services/content";
import { useApp } from "@/components/providers/AppProviders";

export default function NewsPostClient({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { store, ready } = useStore();
  const { t } = useApp();
  const post = store.posts.find((p) => p.slug === slug && p.status === "published");
  if (!post) return <main className="mx-auto max-w-3xl px-6 py-24 text-center font-bold">{ready ? "Post not found." : "…"}</main>;
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <Link href="/news" className="font-bold text-brand-600 hover:underline">← {t.news.all}</Link>
      {post.cover_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={post.cover_url} alt="" className="mt-6 h-72 w-full rounded-3xl object-cover shadow-card" />}
      <time className="mt-6 block text-sm font-bold text-brand-600">{new Date(post.created_at).toLocaleDateString()}</time>
      <h1 className="mt-2 text-4xl font-extrabold text-navy-900">{post.title}</h1>
      <div className="mt-6 space-y-4 text-lg leading-relaxed text-navy-800">
        {post.body.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
      </div>
    </main>
  );
}
