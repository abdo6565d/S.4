"use client";
/**
 * إدارة «مشاريع طلابنا» من الأدمن — وضعين:
 *
 * 1) Supabase متظبط (SUPABASE_URL + SUPABASE_ANON_KEY في config):
 *    المشروع بيترفع على Supabase Storage وبياناته في جدول student_projects،
 *    وبيظهر لكل زوار الموقع من أي جهاز. حد الرفع 50MB للملف.
 *
 * 2) Supabase مش متظبط (الوضع الاحتياطي الحالي):
 *    المشاريع بتتخزن في متصفح عبد الرحمن (localStorage) وبتظهر على
 *    نفس المتصفح بس، وحد الرفع 3MB عشان تخزين المتصفح.
 */
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/services/content";
import { saveStore, uid } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  fetchProjects, uploadProjectMedia, createProject, updateProject, deleteProject,
  MAX_SUPABASE_FILE_BYTES,
} from "@/lib/supabase/projects";
import type { StudentProject } from "@/lib/types";

const MAX_LOCAL_FILE_BYTES = 3 * 1024 * 1024; // 3MB — localStorage limit
const inputCls = "w-full rounded-xl border border-navy-100 bg-[#fbfdff] px-4 py-3 font-medium outline-none transition placeholder:text-navy-700/40 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100";

function guessType(url: string): "image" | "video" {
  return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url) || url.startsWith("data:video") ? "video" : "image";
}

export default function StudentProjectsManager() {
  const supabaseMode = isSupabaseConfigured();
  const { store } = useStore();
  const [remoteProjects, setRemoteProjects] = useState<StudentProject[]>([]);
  const [loading, setLoading] = useState(supabaseMode);
  const projects = supabaseMode ? remoteProjects : (store.studentProjects ?? []);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [studentName, setStudentName] = useState("");
  const [course, setCourse] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaPath, setMediaPath] = useState("");
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // في وضع Supabase: نجيب المشاريع من قاعدة البيانات أول ما التبويب يفتح.
  useEffect(() => {
    if (!supabaseMode) return;
    let alive = true;
    fetchProjects()
      .then((list) => { if (alive) setRemoteProjects(list); })
      .catch(() => { if (alive) setError("مش قادر أجيب المشاريع من Supabase. راجع الإعدادات وإنك مسجل دخولك."); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [supabaseMode]);

  function reset() {
    setEditingId(null); setTitle(""); setDescription(""); setStudentName(""); setCourse("");
    setMediaUrl(""); setMediaPath(""); setMediaType("image"); setPendingFile(null); setError("");
    if (fileRef.current) fileRef.current.value = "";
  }

  function persistLocal(next: StudentProject[]): boolean {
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
    const limit = supabaseMode ? MAX_SUPABASE_FILE_BYTES : MAX_LOCAL_FILE_BYTES;
    if (file.size > limit) {
      setError(supabaseMode
        ? `الملف كبير (${(file.size / 1024 / 1024).toFixed(1)}MB). الحد الأقصى 50MB في النسخة المجانية — اضغط الفيديو أو حط رابط (URL) بدل الرفع.`
        : `الملف كبير (${(file.size / 1024 / 1024).toFixed(1)}MB). الحد الأقصى للرفع 3MB عشان تخزين المتصفح — اضغط الصورة، أو للفيديو الكبير حط رابط (URL) بدل الرفع.`);
      return;
    }
    if (supabaseMode) {
      // الرفع الفعلي على Storage بيحصل وقت الحفظ، دلوقتي معاينة بس.
      setPendingFile(file);
      setMediaPath("");
      setMediaUrl(URL.createObjectURL(file));
      setMediaType(file.type.startsWith("video/") ? "video" : "image");
      setNotice(`جاهز للرفع: ${file.name} (${(file.size / 1024 / 1024).toFixed(1)}MB) — دوس «${editingId ? "حفظ التعديل" : "ضيف المشروع"}» عشان يترفع ويظهر لكل الزوار.`);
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

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setNotice("");
    if (!title.trim()) { setError("اكتب عنوان المشروع."); return; }
    if (!mediaUrl.trim() && !pendingFile) { setError("ارفع صورة/فيديو أو حط رابط صورة/فيديو."); return; }

    if (!supabaseMode) {
      if (editingId) {
        const next = projects.map((p) => p.id === editingId
          ? { ...p, title: title.trim(), description: description.trim(), student_name: studentName.trim(), course: course.trim(), media_url: mediaUrl.trim(), media_type: mediaType }
          : p);
        if (persistLocal(next)) { reset(); setNotice("اتحفظ التعديل ✅"); }
      } else {
        const project: StudentProject = {
          id: uid(), title: title.trim(), description: description.trim(),
          student_name: studentName.trim(), course: course.trim(),
          media_type: mediaType, media_url: mediaUrl.trim(), created_at: new Date().toISOString(),
        };
        if (persistLocal([project, ...projects])) { reset(); setNotice("اتضاف المشروع وظهر في الصفحة الرئيسية ✅"); }
      }
      return;
    }

    setBusy(true);
    try {
      let finalUrl = mediaUrl.trim();
      let finalPath = mediaPath;
      let finalType = mediaType;
      if (pendingFile) {
        const up = await uploadProjectMedia(pendingFile);
        finalUrl = up.mediaUrl; finalPath = up.mediaPath; finalType = up.mediaType;
      }
      const input = {
        title: title.trim(), description: description.trim(),
        student_name: studentName.trim(), course: course.trim(),
        media_type: finalType, media_url: finalUrl, media_path: finalPath,
      };
      if (editingId) {
        const updated = await updateProject(editingId, input);
        setRemoteProjects((list) => list.map((p) => (p.id === editingId ? updated : p)));
        reset(); setNotice("اتحفظ التعديل وظهر لكل الزوار ✅");
      } else {
        const created = await createProject(input);
        setRemoteProjects((list) => [created, ...list]);
        reset(); setNotice("اتضاف المشروع وظهر في الصفحة الرئيسية لكل الزوار ✅");
      }
    } catch {
      setError("حصلت مشكلة وأنا بحفظ على Supabase. راجع النت وإنك مسجل دخولك، وجرب تاني.");
    } finally {
      setBusy(false);
    }
  }

  function startEdit(p: StudentProject) {
    setEditingId(p.id); setTitle(p.title); setDescription(p.description);
    setStudentName(p.student_name ?? ""); setCourse(p.course ?? "");
    setMediaUrl(p.media_url); setMediaPath(p.media_path ?? ""); setMediaType(p.media_type);
    setPendingFile(null); setError(""); setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(p: StudentProject) {
    if (!window.confirm(`تمسح مشروع «${p.title}»؟`)) return;
    if (!supabaseMode) {
      if (persistLocal(projects.filter((x) => x.id !== p.id))) {
        if (editingId === p.id) reset();
        setNotice("اتمسح المشروع.");
      }
      return;
    }
    setBusy(true);
    try {
      await deleteProject(p);
      setRemoteProjects((list) => list.filter((x) => x.id !== p.id));
      if (editingId === p.id) reset();
      setNotice("اتمسح المشروع من الموقع.");
    } catch {
      setError("معرفتش أمسح المشروع من Supabase. جرب تاني.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div dir="rtl">
      {supabaseMode ? (
        <p className="rounded-2xl bg-emerald-50 px-5 py-4 font-semibold leading-relaxed text-emerald-800 ring-1 ring-emerald-200">
          ✅ Supabase شغال: المشاريع اللي تضيفها هنا بتترفع على التخزين السحابي وبتظهر
          لكل زوار الموقع من أي جهاز. رفع الملفات لحد 50MB، وللفيديو الطويل الأفضل تضغطه الأول.
        </p>
      ) : (
        <p className="rounded-2xl bg-amber-50 px-5 py-4 font-semibold leading-relaxed text-amber-800 ring-1 ring-amber-200">
          ⚠️ المشاريع هنا بتتخزن في متصفحك وبتظهر في الصفحة الرئيسية على نفس المتصفح.
          عشان تظهر لكل الزوار، ظبط Supabase من ملف supabase/README-AR.md وحط الرابط
          والمفتاح في config/site.config.ts. رفع الملفات لحد 3MB، وللفيديو الكبير الأفضل رابط URL.
        </p>
      )}

      <form onSubmit={submit} className="mt-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-navy-100/70">
        <h2 className="text-xl font-extrabold text-navy-900">{editingId ? "✏️ تعديل مشروع" : "➕ ضيف مشروع طالب"}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block font-bold text-navy-900">العنوان الرئيسي *</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: روبوت توصيل ذكي" className={inputCls} />
          </label>
          <label className="block">
            <span className="mb-1.5 block font-bold text-navy-900">نوع الميديا</span>
            <select value={mediaType} onChange={(e) => setMediaType(e.target.value as "image" | "video")} className={inputCls}>
              <option value="image">🖼 صورة</option>
              <option value="video">🎬 فيديو</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block font-bold text-navy-900">اسم الطالب (اختياري)</span>
            <input value={studentName} onChange={(e) => setStudentName(e.target.value)} placeholder="مثال: يوسف محمد" className={inputCls} />
          </label>
          <label className="block">
            <span className="mb-1.5 block font-bold text-navy-900">الكورس (اختياري)</span>
            <input value={course} onChange={(e) => setCourse(e.target.value)} placeholder="مثال: Robotics — المستوى الثاني" className={inputCls} />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block font-bold text-navy-900">الوصف (description)</span>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)}
              placeholder="سطرين عن المشروع: الطالب عمل إيه واتعلم إيه؟" className={inputCls} />
          </label>
          <label className="block">
            <span className="mb-1.5 block font-bold text-navy-900">ارفع صورة أو فيديو (لحد {supabaseMode ? "50MB" : "3MB"})</span>
            <input ref={fileRef} type="file" accept="image/*,video/*" onChange={onFile} className={`${inputCls} file:me-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-4 file:py-1.5 file:font-bold file:text-brand-600`} />
          </label>
          <label className="block">
            <span className="mb-1.5 block font-bold text-navy-900">أو رابط صورة/فيديو (URL)</span>
            <input dir="ltr" value={mediaUrl.startsWith("data:") || mediaUrl.startsWith("blob:") ? "" : mediaUrl}
              onChange={(e) => { setMediaUrl(e.target.value); setMediaPath(""); setPendingFile(null); setMediaType(guessType(e.target.value)); }}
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
          <button disabled={busy} className="rounded-full bg-brand-500 px-8 py-3.5 font-extrabold text-white shadow-glow transition hover:bg-brand-600 disabled:opacity-50">
            {busy ? "جاري الحفظ والرفع…" : editingId ? "حفظ التعديل" : "ضيف المشروع"}
          </button>
          {editingId && (
            <button type="button" onClick={reset} className="rounded-full bg-white px-6 py-3.5 font-bold text-navy-800 ring-1 ring-navy-100">
              إلغاء التعديل
            </button>
          )}
        </div>
      </form>

      <h2 className="mt-10 text-2xl font-extrabold text-navy-900">المشاريع الحالية <span className="text-base font-bold text-navy-700/70">({projects.length})</span></h2>
      {loading ? (
        <p className="mt-4 rounded-3xl bg-white p-10 text-center font-bold text-navy-700 ring-1 ring-navy-100/70">جاري تحميل المشاريع من Supabase…</p>
      ) : projects.length === 0 ? (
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
                {(p.student_name || p.course) && (
                  <p className="mt-0.5 text-sm font-bold text-brand-600">{[p.student_name, p.course].filter(Boolean).join(" · ")}</p>
                )}
                {p.description && <p className="mt-1 text-sm leading-relaxed text-navy-700/85">{p.description}</p>}
                <div className="mt-4 flex gap-2">
                  <button onClick={() => startEdit(p)} className="rounded-full bg-brand-50 px-5 py-2 font-bold text-brand-600 ring-1 ring-brand-100 transition hover:bg-brand-100">✏️ تعديل</button>
                  <button disabled={busy} onClick={() => void remove(p)} className="rounded-full bg-white px-5 py-2 font-bold text-red-600 ring-1 ring-navy-100 transition hover:ring-red-300 disabled:opacity-50">🗑 حذف</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
