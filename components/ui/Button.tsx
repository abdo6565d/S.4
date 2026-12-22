import Link from "next/link";
import type { ReactNode } from "react";
export function Button({ href, children, variant = "primary", className = "" }:
  { href: string; children: ReactNode; variant?: "primary" | "outline" | "navy"; className?: string }) {
  const styles = variant === "primary"
    ? "bg-brand-500 text-white hover:bg-brand-600 hover:shadow-glow"
    : variant === "navy" ? "bg-navy-800 text-white hover:bg-navy-700"
    : "border-2 border-navy-800 text-navy-800 hover:bg-navy-50";
  return <Link href={href} className={`inline-flex items-center gap-2 rounded-full px-6 py-3 font-bold transition-all hover:-translate-y-0.5 ${styles} ${className}`}>{children}</Link>;
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold tracking-wide text-brand-600">{children}</span>;
}
export function SectionTitle({ kicker, title, sub }: { kicker?: string; title: string; sub?: string }) {
  return (
    <div className="mb-10 text-center">
      {kicker && <p className="mb-2 text-sm font-extrabold tracking-[.2em] text-brand-500">{kicker}</p>}
      <h2 className="text-3xl font-extrabold text-navy-900 sm:text-4xl">{title}</h2>
      {sub && <p className="mx-auto mt-3 max-w-2xl text-navy-700/80">{sub}</p>}
      <div className="mx-auto mt-4 h-1.5 w-24 rounded-full bg-brand-500" />
    </div>
  );
}
