import { SEED } from "@/data/seed";
import NewsPostClient from "./NewsPostClient";

// static export: صفحات الأخبار المعروفة وقت البيلد
export function generateStaticParams() {
  return SEED.posts.map((p) => ({ slug: p.slug }));
}

export default function NewsPostPage({ params }: { params: Promise<{ slug: string }> }) {
  return <NewsPostClient params={params} />;
}
