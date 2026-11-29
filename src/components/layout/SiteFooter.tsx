import { qualifierNote, system } from "@/content/product";
import { site } from "@/content/site";
import styles from "./SiteFooter.module.css";

const explore = [
  { label: "Solution", href: "#solution" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Customer value", href: "#value" },
];

/**
 * The ending: a quiet index above, and the SHASTRA name itself as the floor
 * of the page — the official horizontal logo, full width, in light orange.
 */
export function SiteFooter() {
  return (
    <footer className={styles.footer} data-tone="emerald">
      <div className={`container ${styles.inner}`}>
        <div className={styles.index}>
          <div className={styles.brand}>
            <p className={styles.tagline}>A heartbeat for every tree.</p>
            <p className={styles.about}>
              A tree-protection system by {site.company}. A tracker in the trunk, a main gateway about 35 ft up,
              an app on your phone.
            </p>
            <a className={styles.contact} href={site.contact.href}>
              {site.contact.label}
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          </div>

          <nav aria-label="Footer" className={styles.nav}>
            <div className={styles.group}>
              <h2 className={styles.groupTitle}>The system</h2>
              <ul role="list" className={styles.list}>
                {system.map((part) => (
                  <li key={part.href}>
                    <a className={styles.link} href={part.href}>
                      <span className={styles.linkName}>{part.name}</span>
                      <span className={styles.linkMeta}>{part.place}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.group}>
              <h2 className={styles.groupTitle}>Explore</h2>
              <ul role="list" className={styles.list}>
                {explore.map((link) => (
                  <li key={link.href}>
                    <a className={styles.link} href={link.href}>
                      <span className={styles.linkName}>{link.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        </div>

        {/* The official SHASTRA horizontal logo (mark and name), its exact shape
            filled with the official light orange #FF9559. */}
        <div className={styles.nameplate}>
          <span className={styles.logo} role="img" aria-label="SHASTRA" />
        </div>

        <div className={styles.base}>
          <p>
            © {site.copyrightYear} {site.company}
          </p>
          <p className={styles.note}>{qualifierNote}</p>
          <a className={styles.top} href="#top">
            Back to top
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M8 13V3M4 7l4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}
