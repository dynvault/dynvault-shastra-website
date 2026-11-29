import { Section, SectionHeading } from "@/components/ui/Section";
import { SpecTable } from "@/components/ui/SpecTable";
import { media } from "@/content/media";
import { tracker } from "@/content/product";
import styles from "./TrackerShowcase.module.css";
import { TrackerViews, type TrackerView } from "./TrackerViews";

const SECTION_ID = "tracker";

const views: TrackerView[] = [
  { id: "side", label: "Side view", image: media.trackerSide },
  { id: "inside", label: "Inside", image: media.trackerCutaway },
  { id: "cap", label: "Cap & antenna", image: media.trackerCapMacro },
  { id: "exploded", label: "Exploded", image: media.trackerExploded },
];

export function TrackerShowcase() {
  return (
    <Section id={SECTION_ID} sheet>
      <SectionHeading sectionId={SECTION_ID} eyebrow={tracker.eyebrow} title={tracker.title} lead={tracker.lead} />

      <div className={styles.layout}>
        <div data-reveal="">
          <TrackerViews views={views} />
        </div>

        <div className={styles.side}>
          <dl className={styles.highlights} data-reveal-stagger="">
            {tracker.highlights.map((item) => (
              <div key={item.label} className={styles.highlight}>
                <dt className={styles.highlightLabel}>{item.label}</dt>
                <dd className={styles.highlightValue}>{item.value}</dd>
              </div>
            ))}
          </dl>
          <div data-reveal="">
            <SpecTable title="Tracker specifications" specs={tracker.specs} />
          </div>
        </div>
      </div>
    </Section>
  );
}
