import Image from "next/image";
import { logos } from "@/content/media";
import { qualifierNote, system } from "@/content/product";
import { site } from "@/content/site";
import styles from "./SiteFooter.module.css";

const explore = [
  { label: "Solution", href: "#solution" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Customer value", href: "#value" },
  { label: site.contact.label, href: site.contact.href },
];

/**
 * The ending of the page, on the same emerald as the closing statement.
 * Three groups — what SHASTRA is, the system's three parts, and the rest of
 * the page — stand on the official logo, set full width at low opacity and
 * cropped by the bottom edge so it reads as part of the page's structure.
 */
export function SiteFooter() {
  return (
    <footer className={styles.footer} data-tone="emerald">
      <div className={`container ${styles.inner}`}>
        <div className={styles.brand}>
          <p className={styles.statement}>A heartbeat for every tree.</p>
          <p className={styles.about}>
            SHASTRA is a tree-protection system by {site.company}: a tracker in the trunk, a main gateway about
            35 ft up and an app on your phone.
          </p>
        </div>

        <nav aria-label="Footer" className={styles.nav}>
          <div className={styles.group}>
            <h2 className={styles.groupTitle}>The system</h2>
            <ul role="list" className={styles.list}>
              {system.map((part) => (
                <li key={part.href}>
                  <a className={styles.systemLink} href={part.href}>
                    <span className={styles.linkName}>{part.name}</span>
                    <span className={styles.linkPlace}>{part.place}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.group}>
            <h2 className={styles.groupTitle}>Explore</h2>
            <ul role="list" className={styles.list}>
              {explore.map((link) => (
                <li key={link.label}>
                  <a className={styles.link} href={link.href}>
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <a className={styles.link} href="#top">
                  Back to top
                </a>
              </li>
            </ul>
          </div>
        </nav>

        <div className={styles.legal}>
          <p>
            © {site.copyrightYear} {site.company}. SHASTRA is a product of {site.company}.
          </p>
          <p>{qualifierNote}</p>
        </div>
      </div>

      {/* Official SHASTRA horizontal logo (white), unaltered: the footer's floor. */}
      <div className={`container ${styles.mark}`} aria-hidden="true">
        <Image
          className={styles.markImage}
          src={logos.horizontalWhite}
          alt=""
          width={1600}
          height={Math.round(1600 / logos.horizontalAspect)}
          unoptimized
        />
      </div>
    </footer>
  );
}
