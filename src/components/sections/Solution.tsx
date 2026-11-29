import Image from "next/image";
import { FeatureList } from "@/components/ui/FeatureList";
import { Section, SectionHeading } from "@/components/ui/Section";
import { media } from "@/content/media";
import { solution } from "@/content/product";
import styles from "./Solution.module.css";

const SECTION_ID = "solution";

export function Solution() {
  return (
    <Section id={SECTION_ID} tone="dawn" sheet>
      <div className={styles.grid}>
        <div className={styles.copy}>
          <SectionHeading
            sectionId={SECTION_ID}
            eyebrow={solution.eyebrow}
            title={solution.title}
            lead={solution.lead}
          />
          <FeatureList features={solution.features} />
        </div>

        <figure className={styles.visual}>
          <div className={styles.rings} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className={styles.cap} data-scale-in="">
            <Image
              src={media.trackerCapTop.src}
              width={media.trackerCapTop.width}
              height={media.trackerCapTop.height}
              alt={media.trackerCapTop.alt}
              sizes="(min-width: 900px) 32rem, 80vw"
            />
          </div>
          <figcaption className={styles.caption}>
            <strong>Bark-tone cap</strong> — the only part of the tracker that shows on the tree.
          </figcaption>
        </figure>
      </div>

      <dl className={styles.facts} data-reveal-stagger="">
        {solution.facts.map((fact) => (
          <div key={fact.label} className={styles.fact}>
            <dt className={styles.factLabel}>{fact.label}</dt>
            <dd className={styles.factValue}>{fact.value}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
