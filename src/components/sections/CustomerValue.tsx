import { FeatureList } from "@/components/ui/FeatureList";
import { Section, SectionHeading } from "@/components/ui/Section";
import { value } from "@/content/product";
import { chapters } from "@/content/site";
import styles from "./CustomerValue.module.css";

const SECTION_ID = "value";

/** The v2 customer value section: the heading beside four icon tiles. */
export function CustomerValue() {
  return (
    <Section id={SECTION_ID} tone="mist" sheet>
      <div className={styles.grid}>
        <SectionHeading sectionId={SECTION_ID} index={chapters.value} eyebrow={value.eyebrow} title={value.title} />
        <FeatureList features={value.features} layout="grid" />
      </div>
    </Section>
  );
}
