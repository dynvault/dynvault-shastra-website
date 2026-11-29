import Image from "next/image";
import { Section, SectionHeading } from "@/components/ui/Section";
import { SpecTable } from "@/components/ui/SpecTable";
import { media } from "@/content/media";
import { gateway } from "@/content/product";
import { chapters } from "@/content/site";
import styles from "./GatewayShowcase.module.css";

const SECTION_ID = "gateway";

/** Detail plates: official close-ups of the tower head and the enclosure. */
const details = [
  { media: media.gatewayHead, caption: "Tower head: solar panel and antennas" },
  { media: media.gatewayBox, caption: "Gateway enclosure on the crossarm" },
];

/**
 * The gateway on emerald, drawn like an elevation: the full tower with a
 * measured height beside it, and the story, details and specifications
 * alongside.
 */
export function GatewayShowcase() {
  const { gatewayTower } = media;

  return (
    <Section id={SECTION_ID} tone="emerald">
      <div className={styles.grid}>
        <figure className={styles.elevation}>
          <div className={styles.tower}>
            <Image src={gatewayTower.src} alt={gatewayTower.alt} fill sizes="(min-width: 960px) 8rem, 5rem" />
          </div>
          <div className={styles.meter} aria-hidden="true">
            <span className={styles.meterFill} data-grow-y="" />
          </div>
          <figcaption className={styles.height}>
            <span className={`${styles.heightValue} numeric`}>~35 ft</span>
            <span className={styles.heightLabel}>Main gateway height</span>
          </figcaption>
        </figure>

        <div className={styles.content}>
          <SectionHeading
            sectionId={SECTION_ID}
            index={chapters.gateway}
            eyebrow={gateway.eyebrow}
            title={gateway.title}
            lead={gateway.lead}
          />

          <ol role="list" className={styles.highlights} data-reveal-stagger="">
            {gateway.highlights.map((item, index) => (
              <li key={item.title} className={styles.highlight}>
                <span className={`${styles.highlightIndex} numeric`} aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className={styles.highlightTitle}>{item.title}</h3>
                <p className={styles.highlightText}>{item.text}</p>
              </li>
            ))}
          </ol>

          <div className={styles.details}>
            {details.map(({ media: image, caption }) => (
              <figure key={image.src} className={styles.detail} data-reveal="">
                <div className={styles.detailImage}>
                  <Image src={image.src} alt={image.alt} fill sizes="(min-width: 960px) 24rem, 46vw" />
                </div>
                <figcaption className={styles.detailCaption}>{caption}</figcaption>
              </figure>
            ))}
          </div>

          <div data-reveal="">
            <SpecTable title="Gateway specifications" specs={gateway.specs} tone="dark" />
          </div>
        </div>
      </div>
    </Section>
  );
}
