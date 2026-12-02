import { ChapterLabel, headingId } from "@/components/ui/Section";
import { Icon } from "@/components/ui/Icon";
import { solution } from "@/content/product";
import { chapters } from "@/content/site";
import { InstallStage } from "./solution/InstallStage";
import styles from "./Solution.module.css";

const SECTION_ID = "solution";

/**
 * 02 — The solution. Meet SHASTRA: the copy on the left, a standing
 * sandalwood tree on the right, where the real tracker is screwed into the
 * trunk as the page scrolls until only its bark-tone cap remains.
 */
export function Solution() {
  const [nameLine, hiddenLine] = solution.title;

  return (
    <section id={SECTION_ID} aria-labelledby={headingId(SECTION_ID)} className={styles.section}>
      <InstallStage
        intro={
          <>
            <ChapterLabel index={chapters.solution}>{solution.eyebrow}</ChapterLabel>
            <h2 id={headingId(SECTION_ID)} className={styles.title}>
              <span className={styles.name}>{nameLine}</span> <span className={styles.hidden}>{hiddenLine}</span>
            </h2>
            <p className={styles.lead}>{solution.lead}</p>
          </>
        }
        details={
          <ul role="list" className={styles.features}>
            {solution.features.map((feature) => (
              <li key={feature.title} className={styles.feature}>
                <span className={styles.iconWrap} aria-hidden="true">
                  <Icon name={feature.icon} size={18} />
                </span>
                <h3 className={styles.featureTitle}>{feature.title}</h3>
                <p className={styles.featureText}>{feature.text}</p>
              </li>
            ))}
          </ul>
        }
      />
    </section>
  );
}
