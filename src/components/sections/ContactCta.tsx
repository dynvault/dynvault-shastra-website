import { ButtonLink } from "@/components/ui/ButtonLink";
import { headingId } from "@/components/ui/Section";
import { contact } from "@/content/product";
import { site } from "@/content/site";
import styles from "./ContactCta.module.css";

const SECTION_ID = "contact";
/** Flat line, one beat, flat line: the heartbeat at the scale of the page. */
const TRACE = "M0 60H760l14-26 18 58 20-84 16 52H1200";

/**
 * The closing statement. A heartbeat trace draws across the page as it
 * arrives and keeps a slow beat; the action sits on the line beneath it and
 * the footer continues on the same emerald.
 */
export function ContactCta() {
  const [lineOne, lineTwo] = splitTitle(contact.title);

  return (
    <section id={SECTION_ID} aria-labelledby={headingId(SECTION_ID)} className={styles.section} data-tone="emerald" data-chapter="">
      <div className={`container ${styles.head}`} data-reveal="">
        <p className={styles.eyebrow}>
          <span className={styles.eyebrowMark} aria-hidden="true" />
          {contact.eyebrow}
        </p>
        <h2 id={headingId(SECTION_ID)} className={styles.title}>
          <span className={styles.line}>{lineOne}</span> <span className={styles.line}>{lineTwo}</span>
        </h2>
      </div>

      <div className={styles.trace} aria-hidden="true">
        <svg className={styles.traceSvg} viewBox="0 0 1200 120" preserveAspectRatio="none" data-draw-x="">
          <path className={styles.traceBase} d={TRACE} vectorEffect="non-scaling-stroke" />
          <path className={styles.tracePulse} d={TRACE} pathLength={1} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>

      <div className={`container ${styles.action}`} data-reveal="">
        <p className={styles.lead}>{contact.lead}</p>
        <ButtonLink href={site.contact.href} className={styles.button}>
          {site.contact.label}
        </ButtonLink>
      </div>
    </section>
  );
}

/** "Protecting what takes decades to grow." → ["Protecting what takes", "decades to grow."] */
function splitTitle(title: string): [string, string] {
  const words = title.split(" ");
  const cut = Math.ceil(words.length / 2);
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
}
