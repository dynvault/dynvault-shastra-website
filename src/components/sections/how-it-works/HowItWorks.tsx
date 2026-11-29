import { Icon } from "@/components/ui/Icon";
import { Section, SectionHeading } from "@/components/ui/Section";
import { howItWorks } from "@/content/product";
import { chapters } from "@/content/site";
import styles from "./HowItWorks.module.css";
import { StepVisual } from "./StepVisual";

const SECTION_ID = "how-it-works";

/**
 * The whole system in one view: tracker → gateway → phone, joined by the
 * radio links the deck names. A signal travels each link in turn, so the
 * direction of the data flow reads without any text.
 */
export function HowItWorks() {
  const { steps, exampleAlert, note } = howItWorks;

  return (
    <Section id={SECTION_ID} tone="muted">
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

      <ol role="list" className={styles.flow}>
        {steps.map((step, index) => (
          <li key={step.name} className={styles.step} data-step={index}>
            <div className={styles.node} data-reveal="">
              <div className={styles.visual} data-visual={index}>
                <StepVisual index={index} alert={exampleAlert} />
              </div>
              <div className={styles.copy}>
                <p className={styles.place}>
                  <span className="numeric">{String(index + 1).padStart(2, "0")}</span>
                  {step.place}
                </p>
                <h3 className={styles.name}>{step.name}</h3>
                <p className={styles.text}>{step.text}</p>
              </div>
            </div>

            {step.link ? (
              <div className={styles.link}>
                <p className={styles.linkLabel}>
                  <span className="visually-hidden">Sends to the next step over </span>
                  {step.link}
                </p>
                <span className={styles.wire} aria-hidden="true">
                  <span className={styles.wireLine} data-draw-x="" />
                  <span className={styles.signal} />
                </span>
              </div>
            ) : null}
          </li>
        ))}
      </ol>
    </Section>
  );
}
