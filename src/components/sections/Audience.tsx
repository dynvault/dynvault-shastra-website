import { Section, SectionHeading } from "@/components/ui/Section";
import { audience } from "@/content/product";
import { chapters } from "@/content/site";
import styles from "./Audience.module.css";

const SECTION_ID = "audience";

/** The v2 audience section: a numbered list; the primary segment leads. */
export function Audience() {
  return (
    <Section id={SECTION_ID}>
      <div className={styles.grid}>
        <SectionHeading sectionId={SECTION_ID} index={chapters.audience} eyebrow={audience.eyebrow} title={audience.title} />

        <ol role="list" className={styles.segments} data-reveal-stagger="">
          {audience.segments.map((segment, index) => (
            <li key={segment.name} className={styles.segment}>
              <span className={`${styles.index} numeric`} aria-hidden="true">
                {index + 1}
              </span>
              <span className={styles.name}>{segment.name}</span>
              {segment.primary ? <span className={styles.primary}>Primary focus</span> : null}
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
