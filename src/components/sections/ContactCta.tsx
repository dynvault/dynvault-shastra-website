import { ButtonLink } from "@/components/ui/ButtonLink";
import { headingId } from "@/components/ui/Section";
import { contact } from "@/content/product";
import { site } from "@/content/site";
import styles from "./ContactCta.module.css";

const SECTION_ID = "contact";
/** The closing statement and its action; the footer follows directly. */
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
