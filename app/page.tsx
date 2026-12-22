import Hero from "@/components/home/Hero";
import CourseGrid from "@/components/home/CourseGrid";
import { HowItWorks, NewsSection, PartnersSection, ResultsSection } from "@/components/home/ContentSections";

export default function HomePage() {
  return (
    <main>
      <Hero />
      <CourseGrid />
      <HowItWorks />
      <NewsSection />
      <PartnersSection />
      <ResultsSection />
    </main>
  );
}
