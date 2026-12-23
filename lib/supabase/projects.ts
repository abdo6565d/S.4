"use client";
/**
 * مشاريع طلابنا على Supabase.
 *  - القراءة عامة: أي زائر يشوف المشاريع (قاعدة RLS بتسمح بالقراءة بس).
 *  - الكتابة والحذف ورفع الملفات للأدمن المسجل دخوله بس.
 *  - الملفات بتترفع على Storage bucket اسمه student-projects،
 *    وبيانات المشروع (عنوان/وصف/طالب/كورس/رابط الميديا) في جدول student_projects.
 * لو Supabase مش متظبط، الدوال دي مش بتتنده أصلًا والموقع بيستخدم localStorage.
 */
import { getSupabase } from "@/lib/supabase/client";
import type { StudentProject } from "@/lib/types";

export const PROJECTS_BUCKET = "student-projects";
/** حد الرفع في النسخة المجانية 50MB للملف — بنسيب هامش أمان. */
export const MAX_SUPABASE_FILE_BYTES = 50 * 1024 * 1024;

interface ProjectRow {
  id: string;
  title: string;
  description: string;
  student_name: string;
  course: string;
  media_type: "image" | "video";
  media_url: string;
  media_path: string;
  created_at: string;
}

const toProject = (r: ProjectRow): StudentProject => ({
  id: r.id,
  title: r.title,
  description: r.description ?? "",
  student_name: r.student_name ?? "",
  course: r.course ?? "",
  media_type: r.media_type,
  media_url: r.media_url,
  media_path: r.media_path ?? "",
  created_at: r.created_at,
});

function requireSupabase() {
  const sb = getSupabase();
  if (!sb) throw new Error("supabase-not-configured");
  return sb;
}

/** كل المشاريع، الأحدث الأول — للصفحة الرئيسية وللأدمن. */
export async function fetchProjects(): Promise<StudentProject[]> {
  const { data, error } = await requireSupabase()
    .from("student_projects")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as ProjectRow[]).map(toProject);
}

/**
 * رفع صورة/فيديو على Storage وإرجاع الرابط العام + المسار الداخلي
 * (المسار بيتحفظ عشان نقدر نمسح الملف لما المشروع يتمسح).
 */
export async function uploadProjectMedia(
  file: File,
): Promise<{ mediaUrl: string; mediaPath: string; mediaType: "image" | "video" }> {
  const sb = requireSupabase();
  const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const mediaPath = `${new Date().getFullYear()}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb.storage
    .from(PROJECTS_BUCKET)
    .upload(mediaPath, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  const { data } = sb.storage.from(PROJECTS_BUCKET).getPublicUrl(mediaPath);
  return {
    mediaUrl: data.publicUrl,
    mediaPath,
    mediaType: file.type.startsWith("video/") ? "video" : "image",
  };
}

export interface ProjectInput {
  title: string;
  description: string;
  student_name: string;
  course: string;
  media_type: "image" | "video";
  media_url: string;
  media_path: string;
}

export async function createProject(input: ProjectInput): Promise<StudentProject> {
  const { data, error } = await requireSupabase()
    .from("student_projects")
    .insert(input)
    .select()
    .single();
  if (error) throw error;
  return toProject(data as ProjectRow);
}

export async function updateProject(id: string, input: ProjectInput): Promise<StudentProject> {
  const { data, error } = await requireSupabase()
    .from("student_projects")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return toProject(data as ProjectRow);
}

/** حذف المشروع، ومسح ملفه من Storage لو كان مرفوع عندنا (مش رابط خارجي). */
export async function deleteProject(project: StudentProject): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from("student_projects").delete().eq("id", project.id);
  if (error) throw error;
  if (project.media_path) {
    await sb.storage.from(PROJECTS_BUCKET).remove([project.media_path]).catch(() => undefined);
  }
}
