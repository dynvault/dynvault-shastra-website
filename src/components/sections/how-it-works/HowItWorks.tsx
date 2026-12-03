import { ChapterLabel, headingId } from "@/components/ui/Section";
import { Icon } from "@/components/ui/Icon";
import { howItWorks } from "@/content/product";
import { chapters } from "@/content/site";
import styles from "./HowItWorks.module.css";
import { NetworkStory } from "./NetworkStory";

const SECTION_ID = "how-it-works";

/**
 * From trunk to phone, every minute. One protection network told as a
 * diagonal story — the tree, the tracker in its trunk, the gateway, the
 * phone — joined by lines measured to the real visuals. On desktop the
 * whole section fits the screen below the header.
 */
export function HowItWorks() {
  const [first, second] = howItWorks.title;

  return (
    <section id={SECTION_ID} aria-labelledby={headingId(SECTION_ID)} className={styles.section}>
      <NetworkStory
        steps={howItWorks.steps}
        heading={
          <header className={styles.heading}>
            <ChapterLabel index={chapters.howItWorks}>{howItWorks.eyebrow}</ChapterLabel>
            <h2 id={headingId(SECTION_ID)} className={styles.title}>
              <span className={styles.titleLine}>{first}</span>{" "}
              <span className={`${styles.titleLine} ${styles.titleSoft}`}>{second}</span>
            </h2>
            <p className={styles.note}>
              <Icon name="signal-off" size={18} className={styles.noteIcon} />
              {howItWorks.note}
            </p>
          </header>
        }
      />
    </section>
  );
}
