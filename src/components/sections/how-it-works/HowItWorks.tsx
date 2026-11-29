import { Section, SectionHeading } from "@/components/ui/Section";
import { howItWorks } from "@/content/product";
import { HowItWorksStory } from "./HowItWorksStory";

const SECTION_ID = "how-it-works";

export function HowItWorks() {
  return (
    <Section id={SECTION_ID} tone="emerald" sheet>
      <SectionHeading sectionId={SECTION_ID} eyebrow={howItWorks.eyebrow} title={howItWorks.title} />
      <HowItWorksStory steps={howItWorks.steps} alert={howItWorks.exampleAlert} note={howItWorks.note} />
    </Section>
  );
}
