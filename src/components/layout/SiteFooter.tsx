import { Logo } from "@/components/ui/Logo";
import { navItems, site } from "@/content/site";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer} data-tone="emerald">
      <div className={`container ${styles.inner}`}>
        <div className={styles.brand}>
          <Logo variant="tangerine-arrow" height={26} />
          <p className={styles.tagline}>A heartbeat for every tree.</p>
        </div>

        <nav aria-label="Footer">
          <ul role="list" className={styles.links}>
            {navItems.map((item) => (
              <li key={item.href}>
                <a href={item.href}>{item.label}</a>
              </li>
            ))}
            <li>
              <a href={site.contact.href}>{site.contact.label}</a>
            </li>
          </ul>
        </nav>
      </div>

      <div className={`container ${styles.legal}`}>
        <p>
          SHASTRA is a product of {site.company}. © {site.copyrightYear} {site.company}.
        </p>
      </div>
    </footer>
  );
}
