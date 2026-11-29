import { Section, SectionHeading } from "@/components/ui/Section";
import { value } from "@/content/product";
import { chapters } from "@/content/site";
import styles from "./CustomerValue.module.css";

const SECTION_ID = "value";

/** An editorial index of the four benefits: one statement per line. */
export function CustomerValue() {
  return (
    <Section id={SECTION_ID}>
      <div className={styles.grid}>
        <div className={styles.aside}>
          <SectionHeading sectionId={SECTION_ID} index={chapters.value} eyebrow={value.eyebrow} title={value.title} />
        </div>

        <ol role="list" className={styles.list} data-reveal-stagger="">
          {value.features.map((feature, index) => (
            <li key={feature.title} className={styles.item}>
              <span className={`${styles.index} numeric`} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className={styles.title}>{feature.title}</h3>
              <p className={styles.text}>{feature.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
