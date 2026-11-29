import Image from "next/image";
import { ChapterLabel, headingId } from "@/components/ui/Section";
import { Icon } from "@/components/ui/Icon";
import { media } from "@/content/media";
import { solution } from "@/content/product";
import { chapters } from "@/content/site";
import styles from "./Solution.module.css";

const SECTION_ID = "solution";

/**
 * Above and below the bark. One line across the page is the tree's surface:
 * the official side render sits on it so only the bark-tone cap rises above,
 * while the threaded body continues below, into the trunk. The name and the
 * headline live above the line; the explanation lives below it.
 */
export function Solution() {
  const { trackerSide } = media;
  const [nameLine, hiddenLine] = solution.title;

  return (
    <section id={SECTION_ID} aria-labelledby={headingId(SECTION_ID)} className={styles.section}>
      <div className={`container ${styles.above}`}>
        <div className={styles.headline} data-reveal="">
          <ChapterLabel index={chapters.solution}>{solution.eyebrow}</ChapterLabel>
          <h2 id={headingId(SECTION_ID)} className={styles.title}>
            <span className={styles.name}>{nameLine}</span> <span className={styles.hidden}>{hiddenLine}</span>
          </h2>
        </div>
        <p className={styles.noteAbove}>
          <span className={`${styles.noteValue} numeric`}>{solution.cap.dimension}</span>
          <span>
            {solution.cap.name}. {solution.cap.caption}
          </span>
        </p>
      </div>

      {/* The tree surface: a full-width line between the two worlds. */}
      <div className={styles.surface} aria-hidden="true">
        <span className={`container ${styles.surfaceLabel}`}>Bark surface</span>
      </div>

      <div className={styles.trunk}>
        <div className={`container ${styles.below}`}>
          <figure className={styles.tracker}>
            <div className={styles.trackerImage}>
              <Image
                src={trackerSide.src}
                width={trackerSide.width}
                height={trackerSide.height}
                alt={trackerSide.alt}
                sizes="(min-width: 960px) 16rem, 10rem"
              />
            </div>
          </figure>

          <p className={styles.noteBelow}>
            <span className={`${styles.noteValue} numeric`}>{solution.body.dimension}</span>
            <span>{solution.body.caption}</span>
          </p>

          <div className={styles.copy}>
            <p className={styles.lead} data-reveal="">
              {solution.lead}
            </p>
            <ul role="list" className={styles.features} data-reveal-stagger="">
              {solution.features.map((feature) => (
                <li key={feature.title} className={styles.feature}>
                  <Icon name={feature.icon} size={20} className={styles.icon} />
                  <h3 className={styles.featureTitle}>{feature.title}</h3>
                  <p className={styles.featureText}>{feature.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
