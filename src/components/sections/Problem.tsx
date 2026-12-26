import type { CSSProperties } from "react";
import { headingId, Section } from "@/components/ui/Section";
import { SplitWords } from "@/components/ui/SplitWords";
import { problem } from "@/content/product";
import styles from "./Problem.module.css";

const SECTION_ID = "problem";
/** The deck marks the final point (late discovery) as SHASTRA's focus. */
const FOCUS_INDEX = problem.points.length - 1;
/** One tick for each year in the headline. */
const YEARS = 15;

/**
 * The problem: the headline, then the same idea drawn as a line (fifteen
 * years of growth with one tangerine night at its end), then the deck's four
 * pain points, the last (SHASTRA's focus) on an emerald panel.
 */
export function Problem() {
  const [first, second] = problem.title;
  const { timeline } = problem;
  const points = problem.points.slice(0, FOCUS_INDEX);
  const focus = problem.points[FOCUS_INDEX];

  return (
    <Section id={SECTION_ID} tone="muted">
      <header className={styles.header}>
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
      </header>

      {/* The headline as a line; decorative, since the heading says it. */}
      <div className={styles.timeline} aria-hidden="true" data-reveal="">
        <span className={styles.nightLabel}>{timeline.night}</span>
        <div className={styles.track}>
          <span className={styles.growth} />
          <span className={styles.ticks} style={{ "--years": YEARS } as CSSProperties} />
          <span className={styles.night} />
        </div>
        <div className={styles.ends}>
          <span>{timeline.start}</span>
          <span>{timeline.end}</span>
        </div>
      </div>

      <div className={styles.grid}>
        <ul role="list" className={styles.points} data-reveal-stagger="">
          {points.map((point) => (
            <li key={point.title} className={styles.point}>
              <h3 className={styles.title}>{point.title}</h3>
              <p className={styles.text}>{point.text}</p>
            </li>
          ))}
        </ul>

        <article className={styles.focus} data-reveal="">
          <p className={styles.focusLabel}>
            <span className={styles.focusDot} aria-hidden="true" />
            {problem.focusLabel}
          </p>
          <h3 className={styles.focusTitle}>{focus.title}</h3>
          <p className={styles.focusText}>{focus.text}</p>
        </article>
      </div>
    </Section>
  );
}
