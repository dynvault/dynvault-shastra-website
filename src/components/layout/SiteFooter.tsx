import Image from "next/image";
import { Icon } from "@/components/ui/Icon";
import { contact } from "@/content/product";
import { logos } from "@/content/media";
import { navItems, site } from "@/content/site";
import { BackToDynvault } from "./BackToDynvault";
import styles from "./SiteFooter.module.css";

function Arrow() {
  return (
    <svg
      className={styles.arrow}
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M8 13V3M4 7l4-4 4 4" />
    </svg>
  );
}

/**
 * The footer is the page's close and its contact destination (#contact:
 * every "Get in Touch" on the site lands here). One compact ink band:
 * the closing line and the two ways to reach the team, with the official
 * SHASTRA mark; the page index and back to top; the legal line; then the way
 * back to Dynvault.
 */
export function SiteFooter() {
  const words = contact.title.split(" ");
  const cut = Math.ceil(words.length / 2);
  const [lineOne, lineTwo] = [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];

  return (
    <footer id="contact" className={styles.footer} aria-labelledby="contact-title">
      <div className={`container ${styles.inner}`}>
        <div className={styles.top}>
          {/* The official mark in cornflower (shastra-mark-cornflower), as the file itself. */}
          <span className={styles.mark} aria-hidden="true">
            <Image src={logos.markCornflower} alt="" width={769} height={820} />
          </span>

          <div className={styles.message}>
            <h2 id="contact-title" className={styles.title}>
              {lineOne} <span className={styles.titleSoft}>{lineTwo}</span>
            </h2>
            <p className={styles.lead}>{contact.lead}</p>

            <address className={styles.actions}>
              <a className={`${styles.action} ${styles.actionPrimary}`} href={`mailto:${site.contact.email}`}>
                <Icon name="mail" size={18} />
                <span className={styles.actionValue}>{site.contact.email}</span>
              </a>
              <a className={styles.action} href={site.contact.phone.href}>
                <Icon name="phone" size={18} />
                <span className={`${styles.actionValue} numeric`}>{site.contact.phone.display}</span>
              </a>
            </address>
          </div>
        </div>

        <div className={styles.bar}>
          <nav aria-label="Footer">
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
          <a className={styles.backToTop} href="#top">
            Back to top
            <Arrow />
          </a>
        </div>

        <p className={styles.legal}>
          © {site.copyrightYear} {site.legalName}. All rights reserved.
        </p>
      </div>

      <BackToDynvault />
    </footer>
  );
}
