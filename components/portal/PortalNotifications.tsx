"use client";
/** جرس إشعارات البورتال + تنبيه فوري لما توصل رسالة جديدة والبورتال مفتوح. */
export function NotificationBell({
  unread, onClick,
}: {
  unread: number;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} aria-label="الإشعارات"
      className="relative rounded-full bg-white px-5 py-2.5 font-extrabold text-navy-900 ring-1 ring-navy-100 transition hover:ring-brand-400">
      🔔 الإشعارات
      {unread > 0 && (
        <span className="absolute -top-2 -start-2 min-w-6 rounded-full bg-red-500 px-1.5 py-0.5 text-center text-xs font-extrabold text-white shadow">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </button>
  );
}

export function MessageToast({
  text, onClick, onDismiss,
}: {
  text: string;
  onClick: () => void;
  onDismiss: () => void;
}) {
  if (!text) return null;
  return (
    <div dir="rtl" role="status"
      className="fixed bottom-5 start-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl bg-navy-900 px-5 py-4 font-bold text-white shadow-2xl ring-1 ring-white/20">
      <button type="button" onClick={onClick} className="text-start">
        🔔 {text}
        <span className="block text-sm font-semibold text-white/75">دوس هنا عشان تشوف الرسالة</span>
      </button>
      <button type="button" onClick={onDismiss} aria-label="اقفل التنبيه"
        className="rounded-full bg-white/15 px-2.5 py-1 font-extrabold transition hover:bg-white/25">
        ✕
      </button>
    </div>
  );
}

/** يروح لقسم الرسائل بنعومة. */
export function scrollToPortalMessages() {
  document.getElementById("portal-messages")?.scrollIntoView({ behavior: "smooth", block: "start" });
}
