"use client";
/**
 * إدارة «مشاريع طلابنا» من الأدمن.
 * المشاريع بتتخزن في متصفح عبد الرحمن (localStorage) وبتظهر على طول
 * في قسم «مشاريع طلابنا» في الصفحة الرئيسية على نفس المتصفح.
 * ملحوظة مهمة: الموقع static على GitHub Pages، فالمشاريع اللي بتتضاف
 * هنا مش بتظهر لزوار الموقع من أجهزة تانية — لنشرها للكل لازم تتحط
 * في الكود وتترفع. الصورة/الفيديو المرفوع بيتحول data URL، ففيه حد
 * لحجم الملف (تخزين المتصفح ~5MB إجمالًا): الأفضل صورة مضغوطة،
 * وللفيديو الكبير استخدم رابط (URL) بدل الرفع.
 */
import { useRef, useState } from "react";
import { useStore } from "@/lib/services/content";
import { saveStore, uid } from "@/lib/store";
import type { StudentProject } from "@/lib/types";

const MAX_FILE_BYTES = 3 * 1024 * 1024; // 3MB — localStorage limit
const inputCls = "w-full rounded-xl border border-navy-100 bg-[#fbfdff] px-4 py-3 font-medium outline-none transition placeholder:text-navy-700/40 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100";

function guessType(url: string): "image" | "video" {
  return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url) || url.startsWith("data:video") ? "video" : "image";
}

export default function StudentProjectsManager() {
  const { store } = useStore();
  const projects = store.studentProjects ?? [];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function reset() {
    setEditingId(null); setTitle(""); setDescription(""); setMediaUrl(""); setMediaType("image"); setError("");
    if (fileRef.current) fileRef.current.value = "";
  }

  function persist(next: StudentProject[]): boolean {
    try {
      saveStore({ ...store, studentProjects: next });
      return true;
    } catch {
      setError("مساحة تخزين المتصفح اتملت. امسح مشروع قديم أو استخدم رابط (URL) بدل رفع ملف كبير.");
      return false;
    }
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(""); setNotice("");
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      setError("الملف لازم يكون صورة أو فيديو."); return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError(`الملف كبير (${(file.size / 1024 / 1024).toFixed(1)}MB). الحد الأقصى للرفع 3MB عشان تخزين المتصفح — اضغط الصورة، أو للفيديو الكبير حط رابط (URL) بدل الرفع.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setMediaUrl(String(reader.result));
      setMediaType(file.type.startsWith("video/") ? "video" : "image");
      setNotice(`اترفع: ${file.name} (${Math.round(file.size / 1024)}KB) — دوس «${editingId ? "حفظ التعديل" : "ضيف المشروع"}» عشان يظهر.`);
    };
    reader.onerror = () => setError("معرفتش أقرأ الملف. جرب تاني.");
    reader.readAsDataURL(file);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setNotice("");
    if (!title.trim()) { setError("اكتب عنوان المشروع."); return; }
    if (!mediaUrl.trim()) { setError("ارفع صورة/فيديو أو حط رابط صورة/فيديو."); return; }
    if (editingId) {
      const next = projects.map((p) => p.id === editingId
        ? { ...p, title: title.trim(), description: description.trim(), media_url: mediaUrl.trim(), media_type: mediaType }
        : p);
      if (persist(next)) { reset(); setNotice("اتحفظ التعديل ✅"); }
    } else {
      const project: StudentProject = {
        id: uid(), title: title.trim(), description: description.trim(),
        media_type: mediaType, media_url: mediaUrl.trim(), created_at: new Date().toISOString(),
      };
      if (persist([project, ...projects])) { reset(); setNotice("اتضاف المشروع وظهر في الصفحة الرئيسية ✅"); }
    }
  }

  function startEdit(p: StudentProject) {
    setEditingId(p.id); setTitle(p.title); setDescription(p.description);
    setMediaUrl(p.media_url); setMediaType(p.media_type); setError(""); setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function remove(p: StudentProject) {
    if (!window.confirm(`تمسح مشروع «${p.title}»؟`)) return;
    if (persist(projects.filter((x) => x.id !== p.id))) {
      if (editingId === p.id) reset();
      setNotice("اتمسح المشروع.");
    }
  }

  return (
    <div dir="rtl">
      <p className="rounded-2xl bg-amber-50 px-5 py-4 font-semibold leading-relaxed text-amber-800 ring-1 ring-amber-200">
        ⚠️ المشاريع هنا بتتخزن في متصفحك وبتظهر في الصفحة الرئيسية على نفس المتصفح.
        الموقع static، فعشان المشاريع تظهر لكل الزوار لازم تتحط في الكود وتترفع على GitHub — قولي وأنا أعملها.
        رفع الملفات لحد 3MB (تخزين المتصفح)، وللفيديو الكبير الأفضل رابط URL.
      </p>

      <form onSubmit={submit} className="mt-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-navy-100/70">
        <h2 className="text-xl font-extrabold text-navy-900">{editingId ? "✏️ تعديل مشروع" : "➕ ضيف مشروع طالب"}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block font-bold text-navy-900">العنوان الرئيسي *</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: روبوت توصيل ذكي — مشروع يوسف" className={inputCls} />
          </label>
          <label className="block">
            <span className="mb-1.5 block font-bold text-navy-900">نوع الميديا</span>
            <select value={mediaType} onChange={(e) => setMediaType(e.target.value as "image" | "video")} className={inputCls}>
              <option value="image">🖼 صورة</option>
              <option value="video">🎬 فيديو</option>
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block font-bold text-navy-900">الوصف (description)</span>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)}
              placeholder="سطرين عن المشروع: الطالب عمل إيه واتعلم إيه؟" className={inputCls} />
          </label>
          <label className="block">
            <span className="mb-1.5 block font-bold text-navy-900">ارفع صورة أو فيديو (لحد 3MB)</span>
            <input ref={fileRef} type="file" accept="image/*,video/*" onChange={onFile} className={`${inputCls} file:me-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-4 file:py-1.5 file:font-bold file:text-brand-600`} />
          </label>
          <label className="block">
            <span className="mb-1.5 block font-bold text-navy-900">أو رابط صورة/فيديو (URL)</span>
            <input dir="ltr" value={mediaUrl.startsWith("data:") ? "" : mediaUrl}
              onChange={(e) => { setMediaUrl(e.target.value); setMediaType(guessType(e.target.value)); }}
              placeholder="https://…" className={`${inputCls} text-left`} />
          </label>
        </div>
        {mediaUrl && (
          <div className="mt-4">
            <p className="mb-2 text-sm font-extrabold text-navy-800">معاينة:</p>
            {mediaType === "video"
              ? <video src={mediaUrl} controls className="aspect-video w-full max-w-md rounded-2xl bg-navy-900 object-cover" />
              : // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaUrl} alt={title} className="aspect-video w-full max-w-md rounded-2xl object-cover" />}
          </div>
        )}
        {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
        {notice && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 font-semibold text-emerald-800">{notice}</p>}
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="rounded-full bg-brand-500 px-8 py-3.5 font-extrabold text-white shadow-glow transition hover:bg-brand-600">
            {editingId ? "حفظ التعديل" : "ضيف المشروع"}
          </button>
          {editingId && (
            <button type="button" onClick={reset} className="rounded-full bg-white px-6 py-3.5 font-bold text-navy-800 ring-1 ring-navy-100">
              إلغاء التعديل
            </button>
          )}
        </div>
      </form>

      <h2 className="mt-10 text-2xl font-extrabold text-navy-900">المشاريع الحالية <span className="text-base font-bold text-navy-700/70">({projects.length})</span></h2>
      {projects.length === 0 ? (
        <p className="mt-4 rounded-3xl bg-white p-10 text-center font-bold text-navy-700 ring-1 ring-navy-100/70">
          لسه مفيش مشاريع — قسم «مشاريع طلابنا» مش ظاهر في الصفحة الرئيسية لحد ما تضيف أول مشروع.
        </p>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <article key={p.id} className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-navy-100/70">
              {p.media_type === "video"
                ? <video src={p.media_url} controls preload="metadata" className="aspect-video w-full bg-navy-900 object-cover" />
                : // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.media_url} alt={p.title} className="aspect-video w-full object-cover" />}
              <div className="p-5">
                <h3 className="font-extrabold text-navy-900">{p.title}</h3>
                {p.description && <p className="mt-1 text-sm leading-relaxed text-navy-700/85">{p.description}</p>}
                <div className="mt-4 flex gap-2">
                  <button onClick={() => startEdit(p)} className="rounded-full bg-brand-50 px-5 py-2 font-bold text-brand-600 ring-1 ring-brand-100 transition hover:bg-brand-100">✏️ تعديل</button>
                  <button onClick={() => remove(p)} className="rounded-full bg-white px-5 py-2 font-bold text-red-600 ring-1 ring-navy-100 transition hover:ring-red-300">🗑 حذف</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
