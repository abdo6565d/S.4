"use client";
import CourseGrid from "@/components/home/CourseGrid";
import { useApp } from "@/components/providers/AppProviders";
import { SectionTitle } from "@/components/ui/Button";
import DeliveryBadge from "@/components/ui/DeliveryBadge";
export default function CoursesPage() {
  const { t } = useApp();
  return (
    <main className="pt-14">
      <SectionTitle kicker={t.courses.ourCourses} title={t.courses.choosePath} sub={t.courses.chooseSub} />
      <div className="-mt-4 text-center"><DeliveryBadge /></div>
      <CourseGrid showTitle={false} />
    </main>
  );
}
