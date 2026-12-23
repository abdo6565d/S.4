"use client";
import CourseGrid from "@/components/home/CourseGrid";
import { useApp } from "@/components/providers/AppProviders";
import { SectionTitle } from "@/components/ui/Button";
export default function CoursesPage() {
  const { t } = useApp();
  return (
    <main className="pt-14">
      <SectionTitle title={t.courses.choosePath} sub={t.courses.chooseSub} />
      <CourseGrid showTitle={false} />
    </main>
  );
}
