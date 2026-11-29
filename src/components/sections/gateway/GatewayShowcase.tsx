import Image from "next/image";
import { Section, SectionHeading } from "@/components/ui/Section";
import { SpecTable } from "@/components/ui/SpecTable";
import { media } from "@/content/media";
import { gateway } from "@/content/product";
import styles from "./GatewayShowcase.module.css";

const SECTION_ID = "gateway";

export function GatewayShowcase() {
  const { gatewayTower, gatewayBox } = media;

  return (
    <Section id={SECTION_ID} tone="muted">
      <div className={styles.grid}>
        <figure className={styles.tower}>
          <div className={styles.towerImage}>
            <Image src={gatewayTower.src} alt={gatewayTower.alt} fill sizes="12rem" />
          </div>
          <div className={styles.meter} aria-hidden="true">
            <span className={styles.meterFill} data-grow-y="" />
          </div>
          <figcaption className={styles.height}>
            <span className={styles.heightValue}>~35 ft</span>
            <span className={styles.heightLabel}>Main gateway height</span>
          </figcaption>
        </figure>

        <div className={styles.content}>
          <SectionHeading
            sectionId={SECTION_ID}
            eyebrow={gateway.eyebrow}
            title={gateway.title}
            lead={gateway.lead}
          />

          <ul role="list" className={styles.highlights} data-reveal-stagger="">
            {gateway.highlights.map((item, index) => (
              <li key={item.title} className={styles.highlight}>
                <span className={styles.highlightIndex} aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className={styles.highlightTitle}>{item.title}</h3>
                <p className={styles.highlightText}>{item.text}</p>
              </li>
            ))}
          </ul>

          <figure className={styles.box} data-reveal="">
            <div className={styles.boxImage} data-parallax="6">
              <Image src={gatewayBox.src} alt={gatewayBox.alt} fill sizes="(min-width: 900px) 44rem, 92vw" />
            </div>
          </figure>

          <div data-reveal="">
            <SpecTable title="Gateway specifications" specs={gateway.specs} />
          </div>
        </div>
      </div>
    </Section>
  );
}
