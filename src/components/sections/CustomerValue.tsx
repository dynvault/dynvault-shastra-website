import { FeatureList } from "@/components/ui/FeatureList";
import { Section, SectionHeading } from "@/components/ui/Section";
import { value } from "@/content/product";
import styles from "./CustomerValue.module.css";

const SECTION_ID = "value";

/** What the customer gets, on the sky: the heading beside four icon tiles. */
export function CustomerValue() {
  return (
    <Section id={SECTION_ID} tone="sky">
      <div className={styles.grid}>
        <SectionHeading sectionId={SECTION_ID} title={value.title} />
        <FeatureList features={value.features} layout="grid" />
      </div>
    </Section>
  );
}
