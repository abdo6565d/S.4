import Hero from "@/components/home/Hero";
import CourseGrid from "@/components/home/CourseGrid";
import { HowItWorks, PartnersSection } from "@/components/home/ContentSections";
import { OfferBanner, FaqSection } from "@/components/home/Faq";
import StudentProjects from "@/components/home/StudentProjects";

export default function HomePage() {
  return (
    <main>
      <OfferBanner />
      <Hero />
      <CourseGrid />
      <HowItWorks />
      <StudentProjects />
      <FaqSection />
      <PartnersSection />
    </main>
  );
}
