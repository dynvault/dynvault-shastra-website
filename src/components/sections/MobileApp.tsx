import Image from "next/image";
import { Section, SectionHeading } from "@/components/ui/Section";
import { media } from "@/content/media";
import { app } from "@/content/product";
import { chapters } from "@/content/site";
import styles from "./MobileApp.module.css";

const SECTION_ID = "app";
/** Each phone drifts at its own depth while the section scrolls by. */
const screens = [
  { media: media.appHome, depth: 4 },
  { media: media.appFarmMap, depth: 10 },
];

/**
 * The app as a software product: two real screens at a generous size,
 * flanked by what the deck says the app does.
 */
export function MobileApp() {
  const [firstPair, secondPair] = [app.features.slice(0, 2), app.features.slice(2)];

  const featureList = (features: typeof app.features, offset: number, className: string) => (
    <ul role="list" className={`${styles.features} ${className}`} data-reveal-stagger="">
      {features.map((feature, index) => (
        <li key={feature.title} className={styles.feature}>
          <span className={`${styles.featureIndex} numeric`} aria-hidden="true">
            {String(index + offset + 1).padStart(2, "0")}
          </span>
          <h3 className={styles.featureTitle}>{feature.title}</h3>
          <p className={styles.featureText}>{feature.text}</p>
        </li>
      ))}
    </ul>
  );

  return (
    <Section id={SECTION_ID} tone="muted">
      <SectionHeading sectionId={SECTION_ID} index={chapters.app} eyebrow={app.eyebrow} title={app.title} />

      <div className={styles.showcase}>
        {featureList(firstPair, 0, styles.left)}

        <figure className={styles.screens}>
          <div className={styles.phones}>
            {screens.map(({ media: screen, depth }) => (
              <div key={screen.src} className={styles.phoneSlot} data-parallax={depth}>
                <div className={styles.phone}>
                  <Image
                    src={screen.src}
                    width={screen.width}
                    height={screen.height}
                    alt={screen.alt}
                    sizes="(min-width: 960px) 16rem, 42vw"
                  />
                </div>
              </div>
            ))}
          </div>
          <figcaption className={styles.caption}>{app.caption}</figcaption>
        </figure>

        {featureList(secondPair, 2, styles.right)}
      </div>
    </Section>
  );
}
