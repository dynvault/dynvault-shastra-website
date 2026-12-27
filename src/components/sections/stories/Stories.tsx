import { Section, SectionHeading } from "@/components/ui/Section";
import { stories } from "@/content/stories";
import styles from "./Stories.module.css";
import { StoryPlayer } from "./StoryPlayer";

const SECTION_ID = "stories";

/**
 * What sandalwood growers say about SHASTRA ("Stories" in the nav): the
 * growers' own videos. On white, with emerald and tangerine kept small:
 * a compact player on the left; who is speaking and every story on the
 * right. On desktop and laptops it fits one screen under the header.
 */
export function Stories() {
  return (
    <Section id={SECTION_ID} tone="light" className={styles.section}>
      <div className={styles.layout}>
        <SectionHeading
          sectionId={SECTION_ID}
          title={stories.title}
          className={styles.heading}
        />
        <div data-reveal="">
          <StoryPlayer items={stories.items} />
        </div>
      </div>
    </Section>
  );
}
