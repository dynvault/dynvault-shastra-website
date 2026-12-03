import Image from "next/image";
import { ChapterLabel, headingId } from "@/components/ui/Section";
import { media } from "@/content/media";
import { gateway } from "@/content/product";
import { chapters } from "@/content/site";
import { GatewayMotion } from "./GatewayMotion";
import { ReachPlan } from "./ReachPlan";
import styles from "./GatewayShowcase.module.css";

const SECTION_ID = "gateway";

/**
 * Measured on the official elevation render (gateway-tower.webp): the
 * ground at the plinth's foot and the gateway enclosure, as fractions of
 * the image height from its top. A person (≈ 1.7 m) against the ~35 ft
 * (≈ 10.7 m) to the enclosure sets the figure's height.
 */
const ELEVATION = { ground: 0.982, gateway: 0.1425 } as const;
const PERSON_FRACTION = ((ELEVATION.ground - ELEVATION.gateway) * 1.7) / 10.67;
/** One tick per 5 ft, ground to gateway. */
const TICKS = 7;

/** Callout positions on the angled head render (gateway-head-angle.webp). */
const PART_AT = [
  { x: 47.6, y: 40 },
  { x: 84.5, y: 39 },
  { x: 55.8, y: 60 },
] as const;

/**
 * 05 — The gateway. A hardware story in three movements on the emerald
 * chapter: the tower drawn as a measured elevation (its height made
 * tangible against a person), the head in detail with its named parts, and
 * the reach — one tower that nearby farms share.
 */
export function GatewayShowcase() {
  const { gatewayTower, gatewayHeadAngle } = media;
  const [titleFirst, titleSecond] = gateway.title;

  return (
    <section
      id={SECTION_ID}
      aria-labelledby={headingId(SECTION_ID)}
      className={styles.section}
      data-tone="emerald"
      data-chapter=""
    >
      <GatewayMotion>
        {/* --- Scale: the tower as an elevation ------------------------------ */}
        <div className={`container ${styles.scale}`}>
          <header className={styles.intro} data-reveal="">
            <ChapterLabel index={chapters.gateway} className={styles.label}>
              {gateway.eyebrow}
            </ChapterLabel>
            <h2 id={headingId(SECTION_ID)} className={styles.title}>
              <span className={styles.titleLine}>{titleFirst}</span>{" "}
              <span className={`${styles.titleLine} ${styles.titleSoft}`}>{titleSecond}</span>
            </h2>
            <p className={styles.lead}>{gateway.lead}</p>
          </header>

          <figure
            className={styles.elevation}
            style={
              {
                "--ground": ELEVATION.ground,
                "--gateway": ELEVATION.gateway,
                "--person": PERSON_FRACTION,
              } as React.CSSProperties
            }
          >
            <div className={styles.drawing}>
              <div className={styles.tower}>
                <Image src={gatewayTower.src} alt={gatewayTower.alt} fill sizes="(min-width: 960px) 14rem, 9rem" />
              </div>

              {/* Measure: ground to the gateway, one tick per 5 ft. */}
              <div className={styles.measure} aria-hidden="true">
                <span className={styles.measureLine} data-measure-line="" />
                {Array.from({ length: TICKS + 1 }, (_, index) => (
                  <span
                    key={index}
                    className={styles.tick}
                    data-measure-tick=""
                    style={{ "--at": index / TICKS } as React.CSSProperties}
                  />
                ))}
              </div>
              <span className={styles.gatewayMark} data-measure-mark="" aria-hidden="true" />

              <svg className={styles.person} viewBox="0 0 20 60" aria-hidden="true" focusable="false">
                <circle cx="10" cy="5.2" r="4.2" />
                <path d="M10 10.5c-3.9 0-6.2 2.4-6.2 6.3V32c0 1.3 1 2.2 2.2 2.2h.4L7 58c0 1.1.9 2 2 2h2c1.1 0 2-.9 2-2l.6-23.8h.4c1.2 0 2.2-.9 2.2-2.2V16.8c0-3.9-2.3-6.3-6.2-6.3Z" />
              </svg>
              <span className={styles.ground} aria-hidden="true" />
            </div>

            <figcaption className={styles.heightCaption} data-measure-caption="">
              <span className={`${styles.heightValue} numeric`}>{gateway.height.value}</span>
              <span className={styles.heightLabel}>{gateway.height.label}</span>
              <span className={styles.heightNote}>{gateway.height.scaleNote}</span>
            </figcaption>
          </figure>
        </div>

        {/* --- Detail: the head and its named parts -------------------------- */}
        <div className={`container ${styles.detail}`}>
          <figure className={styles.head}>
            <div className={styles.headImage}>
              <Image
                src={gatewayHeadAngle.src}
                width={gatewayHeadAngle.width}
                height={gatewayHeadAngle.height}
                alt={gatewayHeadAngle.alt}
                sizes="(min-width: 960px) 34rem, 90vw"
              />
              {PART_AT.map((point, index) => (
                <span
                  key={index}
                  className={`${styles.marker} numeric`}
                  style={{ left: `${point.x}%`, top: `${point.y}%` }}
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
              ))}
            </div>
          </figure>

          <ol role="list" className={styles.parts} data-reveal-stagger="">
            {gateway.parts.map((part, index) => (
              <li key={part.name} className={styles.part}>
                <span className={`${styles.partIndex} numeric`} aria-hidden="true">
                  {index + 1}
                </span>
                <h3 className={styles.partName}>{part.name}</h3>
                <p className={styles.partText}>{part.text}</p>
              </li>
            ))}
          </ol>
        </div>

        {/* --- Reach: one tower, many farms ----------------------------------- */}
        <div className={`container ${styles.reach}`}>
          <div className={styles.reachCopy} data-reveal="">
            <h3 className={styles.reachTitle}>{gateway.reach.title}</h3>
            <p className={styles.reachText}>{gateway.reach.text}</p>
            <p className={styles.reachCaption}>{gateway.reach.caption}</p>
          </div>
          <ReachPlan className={styles.plan} />
        </div>

        {/* --- Specifications ------------------------------------------------- */}
        <div className={`container ${styles.specs}`}>
          <h3 className={styles.specsTitle}>Gateway specifications</h3>
          <dl className={styles.specList} data-reveal-stagger="">
            {gateway.specs.map((spec) => (
              <div key={spec.label} className={styles.spec}>
                <dt className={styles.specLabel}>{spec.label}</dt>
                <dd className={styles.specValue}>{spec.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </GatewayMotion>
    </section>
  );
}
