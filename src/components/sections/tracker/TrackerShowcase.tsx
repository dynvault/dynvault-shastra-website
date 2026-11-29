import { Section, SectionHeading } from "@/components/ui/Section";
import { media, type Media } from "@/content/media";
import { qualifierNote, tracker } from "@/content/product";
import { chapters } from "@/content/site";
import { TrackerScroll } from "./TrackerScroll";

const SECTION_ID = "tracker";

/** Official render for each view in `tracker.views`. */
const viewImages: Record<(typeof tracker.views)[number]["id"], Media> = {
  side: media.trackerSide,
  inside: media.trackerCutaway,
  cap: media.trackerCapMacro,
  exploded: media.trackerExploded,
};

export function TrackerShowcase() {
  const views = tracker.views.map((view) => ({ ...view, image: viewImages[view.id] }));

  return (
    <Section id={SECTION_ID}>
      <TrackerScroll
        views={views}
        highlight={tracker.batteryHighlight}
        highlightNote={qualifierNote}
        specs={tracker.specs}
        intro={
          <SectionHeading
            sectionId={SECTION_ID}
            index={chapters.tracker}
            eyebrow={tracker.eyebrow}
            title={tracker.title}
            lead={tracker.lead}
          />
        }
      />
    </Section>
  );
}
