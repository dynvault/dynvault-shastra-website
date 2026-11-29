import { ChapterLabel, headingId, Section } from "@/components/ui/Section";
import { SplitWords } from "@/components/ui/SplitWords";
import { problem } from "@/content/product";
import { chapters } from "@/content/site";
import styles from "./Problem.module.css";

const SECTION_ID = "problem";
/** The deck marks the final point — late discovery — as SHASTRA's focus. */
const FOCUS_INDEX = problem.points.length - 1;
/** One tick per year of the headline's fifteen. */
const YEARS = 15;

/**
 * Night: the emerald chapter between the white product studio above and the
 * daylight of the solution below. Typography carries it; the scale graphic
 * only restates the headline's proportion.
 */
export function Problem() {
  const [first, second] = problem.title;

  return (
    <Section id={SECTION_ID} tone="emerald">
      <div className={styles.head}>
        <div data-reveal="">
          <ChapterLabel index={chapters.problem}>{problem.eyebrow}</ChapterLabel>
        </div>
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
      </div>

      <div className={styles.scale} aria-hidden="true">
        <div className={styles.years}>
          <span className={styles.yearsBar} data-draw-x="">
            {Array.from({ length: YEARS }, (_, year) => (
              <span key={year} className={styles.tick} />
            ))}
          </span>
          <span className={styles.scaleLabel}>{problem.scale.grow}</span>
        </div>
        <div className={styles.night}>
          <span className={styles.nightBar} />
          <span className={styles.scaleLabel}>{problem.scale.lose}</span>
        </div>
      </div>

      <ol role="list" className={styles.points} data-reveal-stagger="">
        {problem.points.map((point, index) => {
          const isFocus = index === FOCUS_INDEX;
          return (
            <li key={point.title} className={styles.point} data-focus={isFocus || undefined}>
              <p className={styles.meta}>
                <span className="numeric">{String(index + 1).padStart(2, "0")}</span>
                {isFocus ? <span className={styles.focus}>Our focus</span> : null}
              </p>
              <h3 className={styles.title}>{point.title}</h3>
              <p className={styles.text}>{point.text}</p>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
