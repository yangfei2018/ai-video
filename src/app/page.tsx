import { HeroBanner } from "@/components/home/HeroBanner";
import { FeatureShowcase } from "@/components/home/FeatureShowcase";
import { TemplateGrid } from "@/components/home/TemplateGrid";
import { UserTargetSection } from "@/components/home/UserTargetSection";
import { FAQSection } from "@/components/home/FAQSection";
import { CTASection } from "@/components/home/CTASection";

export default function HomePage() {
  return (
    <>
      <HeroBanner />
      <TemplateGrid />
      <FeatureShowcase />
      <UserTargetSection />
      <FAQSection />
      <CTASection />
    </>
  );
}
