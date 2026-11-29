import { Section, SectionHeading } from "@/components/ui/Section";
import { audience } from "@/content/product";
import styles from "./Audience.module.css";

const SECTION_ID = "audience";

export function Audience() {
  return (
    <Section id={SECTION_ID} tone="muted">
      <div className={styles.grid}>
        <SectionHeading sectionId={SECTION_ID} eyebrow={audience.eyebrow} title={audience.title} />

        <ol role="list" className={styles.segments} data-reveal-stagger="">
          {audience.segments.map((segment, index) => (
            <li key={segment.name} className={styles.segment}>
              <span className={styles.index} aria-hidden="true">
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
