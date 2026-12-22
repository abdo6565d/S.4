"use client";
import { useApp } from "@/components/providers/AppProviders";
import { useStore } from "@/lib/services/content";
export default function DeliveryBadge({ className = "" }: { className?: string }) {
  const { t } = useApp();
  const { store } = useStore();
  const mode = store.settings.delivery_mode ?? "online";
  const label = mode === "online" ? t.delivery.online : mode === "both" ? t.delivery.both : t.delivery.inPerson;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700 ring-1 ring-emerald-200 ${className}`}>
      💻 {label}
    </span>
  );
}
