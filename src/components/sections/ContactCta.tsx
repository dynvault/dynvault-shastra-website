import { ButtonLink } from "@/components/ui/ButtonLink";
import { Logo } from "@/components/ui/Logo";
import { headingId } from "@/components/ui/Section";
import { contact } from "@/content/product";
import { site } from "@/content/site";
import styles from "./ContactCta.module.css";

const SECTION_ID = "contact";

/** Closing chapter: a live heartbeat trace runs behind the call to action. */
export function ContactCta() {
  return (
    <section
      id={SECTION_ID}
      aria-labelledby={headingId(SECTION_ID)}
      className={styles.section}
      data-tone="emerald"
    >
      <svg className={styles.trace} viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true">
        <path
          className={styles.traceBase}
          d="M0 100H470l18-34 24 86 26-120 22 68H1200"
          vectorEffect="non-scaling-stroke"
        />
        <path
          className={styles.tracePulse}
          d="M0 100H470l18-34 24 86 26-120 22 68H1200"
          pathLength={1}
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <div className={`container ${styles.inner}`} data-reveal-stagger="">
        <Logo variant="tangerine-arrow" height={30} className={styles.logo} />
        <p className={styles.eyebrow}>{contact.eyebrow}</p>
        <h2 id={headingId(SECTION_ID)} className={styles.title}>
          {contact.title}
        </h2>
        <p className={styles.lead}>{contact.lead}</p>
        <ButtonLink href={site.contact.href}>{site.contact.label}</ButtonLink>
      </div>
    </section>
  );
}
