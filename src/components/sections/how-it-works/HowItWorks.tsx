import { Icon } from "@/components/ui/Icon";
import { Section, SectionHeading } from "@/components/ui/Section";
import { howItWorks } from "@/content/product";
import { chapters } from "@/content/site";
import styles from "./HowItWorks.module.css";
import { SignalJourney } from "./SignalJourney";

const SECTION_ID = "how-it-works";

/**
 * From trunk to phone, every minute: tracker → gateway → phone as one live
 * journey. The links draw in on scroll; a heartbeat then travels the whole
 * system, so the direction and rhythm of the data read without words.
 */
export function HowItWorks() {
  const { steps, note } = howItWorks;

  return (
    <Section id={SECTION_ID} tone="mist">
      <div className={styles.head}>
        <SectionHeading
          sectionId={SECTION_ID}
          index={chapters.howItWorks}
          eyebrow={howItWorks.eyebrow}
          title={howItWorks.title}
        />
        <p className={styles.note} data-reveal="">
          <Icon name="signal-off" size={20} className={styles.noteIcon} />
          {note}
        </p>
      </div>

      <SignalJourney steps={[steps[0], steps[1], steps[2]]} links={[steps[0].link!, steps[1].link!]} />
    </Section>
  );
}
