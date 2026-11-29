import { HeartbeatLine } from "@/components/ui/HeartbeatLine";
import { Logo } from "@/components/ui/Logo";
import { navItems, site } from "@/content/site";
import styles from "./SiteFooter.module.css";

/** Closing brand chapter: official logo, navigation and legal line. */
export function SiteFooter() {
  return (
    <footer className={styles.footer} data-tone="emerald">
      <div className={`container ${styles.inner}`}>
        <div className={styles.brand}>
          {/* Official SHASTRA horizontal logo (white wordmark, tangerine mark), unaltered. */}
          <Logo variant="tangerine-arrow" height={44} className={styles.logo} />
          <p className={styles.tagline}>
            <HeartbeatLine className={styles.pulse} />
            A heartbeat for every tree.
          </p>
        </div>

        <nav aria-labelledby="footer-nav-title" className={styles.nav}>
          <p id="footer-nav-title" className={styles.navTitle}>
            Explore
          </p>
          <ul role="list" className={styles.links}>
            {navItems.map((item) => (
              <li key={item.href}>
                <a className={styles.link} href={item.href}>
                  {item.label}
                </a>
              </li>
            ))}
            <li>
              <a className={`${styles.link} ${styles.contact}`} href={site.contact.href}>
                {site.contact.label}
              </a>
            </li>
          </ul>
        </nav>
      </div>

      <div className={`container ${styles.legal}`}>
        <p>SHASTRA is a product of {site.company}.</p>
        <p>
          © {site.copyrightYear} {site.company}.
        </p>
      </div>
    </footer>
  );
}
