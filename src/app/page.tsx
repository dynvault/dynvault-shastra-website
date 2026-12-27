import { ScrollEffects } from "@/components/motion/ScrollEffects";
import { Audience } from "@/components/sections/Audience";
import { CustomerValue } from "@/components/sections/CustomerValue";
import { GatewayShowcase } from "@/components/sections/gateway/GatewayShowcase";
import { HeroStory } from "@/components/sections/hero/HeroStory";
import { HowItWorks } from "@/components/sections/how-it-works/HowItWorks";
import { MobileApp } from "@/components/sections/MobileApp";
import { Problem } from "@/components/sections/Problem";
import { Solution } from "@/components/sections/Solution";
import { Stories } from "@/components/sections/stories/Stories";

export default function HomePage() {
  return (
    <>
      <HeroStory />
      <Problem />
      <Solution />
      <HowItWorks />
      <GatewayShowcase />
      <MobileApp />
      <CustomerValue />
      <Audience />
      <Stories />
      {/* Last, so it runs after every section above has hydrated. */}
      <ScrollEffects />
    </>
  );
}
