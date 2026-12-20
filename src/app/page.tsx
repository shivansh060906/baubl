import { FeatureTabs } from "@/components/landing/feature-tabs";
import { Hero } from "@/components/landing/hero";
import { Intro } from "@/components/landing/intro";
import { ScrollProgress } from "@/components/landing/scroll-progress";
import { StarSnow } from "@/components/landing/star-snow";
import { VendorShowcase } from "@/components/landing/vendor-showcase";

export default function HomePage() {
  return (
    <div className="winter-page relative overflow-hidden">
      <StarSnow />
      <div className="relative z-10">
        <ScrollProgress />
        <Hero />
        <Intro />
        <FeatureTabs />
        <VendorShowcase />
      </div>
    </div>
  );
}
