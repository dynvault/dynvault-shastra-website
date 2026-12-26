import { headingId } from "@/components/ui/Section";
import { Icon } from "@/components/ui/Icon";
import { SpecTable } from "@/components/ui/SpecTable";
import { qualifierNote, solution, tracker } from "@/content/product";
import { InstallStage } from "./solution/InstallStage";
import styles from "./Solution.module.css";

const SECTION_ID = "solution";

/** The tracker's own block inside this section; the footer's "Tracker" link lands here. */
const TRACKER_ID = "tracker";

/**
 * The solution: the copy on the left, a standing sandalwood tree on the
 * right, where the real tracker is screwed into the trunk as the page
 * scrolls until only its bark-tone cap remains. Its battery figure and
 * specifications follow the story, in the same section.
 */
export function Solution() {
  const [firstLine, secondLine] = solution.title;
  const battery = tracker.batteryHighlight;

  return (
    <section id={SECTION_ID} aria-labelledby={headingId(SECTION_ID)} className={styles.section}>
      <InstallStage
        intro={
          <h2 id={headingId(SECTION_ID)} className={styles.title}>
            <span className={styles.titleLine}>{firstLine}</span>{" "}
            <span className={`${styles.titleLine} ${styles.titleSoft}`}>{secondLine}</span>
          </h2>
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

      <div id={TRACKER_ID} className={`container ${styles.tracker}`} data-reveal="">
        {/* The battery figure: a target, so its qualifier is part of the figure. */}
        <div className={styles.battery}>
          <p className={styles.batteryHead}>
            <span className={styles.batteryLabel}>{battery.label}</span>
            <span className={styles.batteryTag}>{battery.qualifier}</span>
          </p>
          <p className={`${styles.batteryFigure} numeric`}>
            <span className={styles.batteryValue}>{battery.value}</span>
            <span className={styles.batteryUnit}>{battery.unit}</span>
          </p>
          <p className={styles.batteryNote}>{qualifierNote}</p>
        </div>
        <SpecTable title="Tracker specifications" specs={tracker.specs} className={styles.specTable} />
      </div>
    </section>
  );
}
