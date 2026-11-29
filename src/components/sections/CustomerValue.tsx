import { FeatureList } from "@/components/ui/FeatureList";
import { Section, SectionHeading } from "@/components/ui/Section";
import { value } from "@/content/product";
import styles from "./CustomerValue.module.css";

const SECTION_ID = "value";

export function CustomerValue() {
  return (
    <Section id={SECTION_ID} tone="dawn" sheet>
      <div className={styles.grid}>
        <SectionHeading sectionId={SECTION_ID} eyebrow={value.eyebrow} title={value.title} />
        <FeatureList features={value.features} layout="grid" />
      </div>
    </Section>
  );
}
