import Image from "next/image";
import { FeatureList } from "@/components/ui/FeatureList";
import { Section, SectionHeading } from "@/components/ui/Section";
import { media } from "@/content/media";
import { app } from "@/content/product";
import styles from "./MobileApp.module.css";

const SECTION_ID = "app";
/** Each phone drifts at its own depth while the section scrolls by. */
const screens = [
  { media: media.appHome, depth: 8 },
  { media: media.appFarmMap, depth: 18 },
];

export function MobileApp() {
  return (
    <Section id={SECTION_ID} tone="emerald" sheet>
      <div className={styles.grid}>
        <div className={styles.copy}>
          <SectionHeading sectionId={SECTION_ID} eyebrow={app.eyebrow} title={app.title} />
          <FeatureList features={app.features} layout="grid" tone="dark" />
        </div>

        <figure className={styles.screens}>
          <div className={styles.glow} aria-hidden="true" />
          <div className={styles.phones}>
            {screens.map(({ media: screen, depth }) => (
              <div key={screen.src} className={styles.phoneSlot} data-parallax={depth}>
                <div className={styles.phone}>
                  <Image
                    src={screen.src}
                    width={screen.width}
                    height={screen.height}
                    alt={screen.alt}
                    sizes="(min-width: 900px) 17rem, 44vw"
                  />
                </div>
              </div>
            ))}
          </div>
          <figcaption className={styles.caption}>{app.caption}</figcaption>
        </figure>
      </div>
    </Section>
  );
}
