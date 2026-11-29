import { headingId, Section } from "@/components/ui/Section";
import { SplitWords } from "@/components/ui/SplitWords";
import { problem } from "@/content/product";
import styles from "./Problem.module.css";

const SECTION_ID = "problem";
/** The deck marks the final point — late discovery — as SHASTRA's focus. */
const FOCUS_INDEX = problem.points.length - 1;

export function Problem() {
  const [first, second] = problem.title;

  return (
    // Night: the one emerald chapter between the white product studio above and
    // the daylight of the solution below.
    <Section id={SECTION_ID} tone="emerald" sheet>
      <p className={styles.eyebrow} data-reveal="">
        {problem.eyebrow}
      </p>
      <h2 id={headingId(SECTION_ID)} className={styles.statement} data-words="">
        <span className={styles.line}>
          <SplitWords text={first} />
        </span>{" "}
        <span className={`${styles.line} ${styles.accent}`}>
          <SplitWords text={second} />
        </span>
      </h2>
      <p className={styles.lead} data-reveal="">
        {problem.lead}
      </p>

      <ol role="list" className={styles.points} data-reveal-stagger="">
        {problem.points.map((point, index) => {
          const isFocus = index === FOCUS_INDEX;
          return (
            <li key={point.title} className={styles.point} data-focus={isFocus || undefined}>
              <span className={styles.number} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className={styles.title}>
                {point.title}
                {isFocus ? <span className={styles.badge}>Our focus</span> : null}
              </h3>
              <p className={styles.text}>{point.text}</p>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
