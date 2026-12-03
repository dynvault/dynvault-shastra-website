import Image from "next/image";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { contact } from "@/content/product";
import { navItems, site } from "@/content/site";
import styles from "./SiteFooter.module.css";

/**
 * Get in touch only renders as an action once it leads somewhere outside the
 * page (an approved email or form): today `site.contact.href` is "#contact",
 * which is this footer itself.
 */
const contactDestination = site.contact.href.startsWith("#") ? null : site.contact.href;

/**
 * The footer is the page's close and its contact destination (#contact:
 * every "Get in Touch" on the site lands here). One solid emerald
 * composition: the closing message as its focal point, the official mark
 * rising behind it as a single flat shape, and a signature line with the
 * logo, the page index and the copyright.
 */
export function SiteFooter() {
  const words = contact.title.split(" ");
  const cut = Math.ceil(words.length / 2);
  const [lineOne, lineTwo] = [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];

  return (
    <footer id="contact" className={styles.footer} data-tone="emerald" aria-labelledby="contact-title">
      {/* The official SHASTRA mark, as a flat shape: its exact outline, one
          shade lighter than the ground. */}
      <span className={styles.mark} aria-hidden="true" />

      <div className={`container ${styles.inner}`}>
        <div className={styles.message}>
          <p className={styles.label}>
            <span className={styles.labelRule} aria-hidden="true" />
            {contact.eyebrow}
          </p>
          <h2 id="contact-title" className={styles.title}>
            <span className={styles.titleLine}>{lineOne}</span>{" "}
            <span className={`${styles.titleLine} ${styles.titleSoft}`}>{lineTwo}</span>
          </h2>
          <div className={styles.reach}>
            <p className={styles.lead}>{contact.lead}</p>
            {contactDestination ? (
              <ButtonLink href={contactDestination} className={styles.action}>
                {site.contact.label}
              </ButtonLink>
            ) : null}
          </div>
        </div>

        <div className={styles.signature}>
          <a href="#top" className={styles.logo} aria-label="SHASTRA, back to top">
            <Image src="/assets/logos/shastra-horizontal-white.svg" alt="SHASTRA" width={4116} height={820} />
          </a>

          <nav aria-label="Footer" className={styles.nav}>
            <ul role="list" className={styles.links}>
              {navItems.map((item) => (
                <li key={item.href}>
                  <a className={styles.link} href={item.href}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <a className={styles.top} href="#top">
            Back to top
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M8 13V3M4 7l4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>

        <p className={styles.copyright}>
          © {site.copyrightYear} {site.company}
        </p>
      </div>
    </footer>
  );
}
