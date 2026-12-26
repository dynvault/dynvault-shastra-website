import { headingId } from "@/components/ui/Section";
import { SpecTable } from "@/components/ui/SpecTable";
import { gateway } from "@/content/product";
import { GatewayDrawing } from "./GatewayDrawing";
import { FarmsScene } from "./FarmsScene";
import styles from "./GatewayShowcase.module.css";

const SECTION_ID = "gateway";

/**
 * The gateway, as a clean measured drawing: the tower with its ~35 ft and a
 * detail view of its head, keyed to the named parts beside it. Then the
 * reach — the real tower among the farms that share it — and the specs.
 */
export function GatewayShowcase() {
  const [titleFirst, titleSecond] = gateway.title;

  return (
    <section id={SECTION_ID} aria-labelledby={headingId(SECTION_ID)} className={styles.section}>
      <div className={`container ${styles.layout}`}>
        <header className={styles.intro} data-reveal="">
          <h2 id={headingId(SECTION_ID)} className={styles.title}>
            <span className={styles.titleLine}>{titleFirst}</span>{" "}
            <span className={`${styles.titleLine} ${styles.titleSoft}`}>{titleSecond}</span>
          </h2>
        </header>

        <GatewayDrawing />

        <div className={styles.key}>
          <p className={styles.height}>
            <span className={`${styles.heightValue} numeric`}>{gateway.height.value}</span>
            <span className={styles.heightLabel}>{gateway.height.label}</span>
          </p>
          <ol role="list" className={styles.parts}>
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
      </div>

      {/* --- Reach: one tower, many farms ----------------------------------- */}
      <div className={`container ${styles.reach}`}>
        {/* Set as the section's other headings are: two lines, the second softer. */}
        <h3 className={`${styles.title} ${styles.reachTitle}`} data-reveal="">
          <span className={styles.titleLine}>{gateway.reach.title[0]}</span>{" "}
          <span className={`${styles.titleLine} ${styles.titleSoft}`}>{gateway.reach.title[1]}</span>
        </h3>
        <FarmsScene className={styles.reachScene} />
        {/* Below the scene; on large screens, in the left column beside it. */}
        <SpecTable title="Gateway specifications" specs={gateway.specs} stackOnWide className={styles.specs} />
      </div>
    </section>
  );
}
