import { Section, SectionHeading } from "@/components/ui/Section";
import { audience } from "@/content/product";
import { chapters } from "@/content/site";
import styles from "./Audience.module.css";

const SECTION_ID = "audience";

/** Who it is for, set as one typographic run; the primary segment leads. */
export function Audience() {
  return (
    <Section id={SECTION_ID} className={styles.section}>
      <div className={styles.inner}>
        <SectionHeading sectionId={SECTION_ID} index={chapters.audience} eyebrow={audience.eyebrow} title={audience.title} />

        <ul role="list" className={styles.segments} data-reveal="">
          {audience.segments.map((segment) => (
            <li key={segment.name} className={styles.segment} data-primary={segment.primary || undefined}>
              <span className={styles.name}>{segment.name}</span>
              {segment.primary ? <span className={styles.primary}>Primary focus</span> : null}
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
