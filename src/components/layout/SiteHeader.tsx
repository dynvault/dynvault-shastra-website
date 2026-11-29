import { ButtonLink } from "@/components/ui/ButtonLink";
import { Logo } from "@/components/ui/Logo";
import { navItems, site } from "@/content/site";
import { MobileNav } from "./MobileNav";
import styles from "./SiteHeader.module.css";

/**
 * Fixed header that adapts to the section beneath it: light-on-emerald over
 * dark sections, emerald-on-white elsewhere (driven by html[data-header-tone]).
 */
export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <a href="#top" className={styles.brand} aria-label="SHASTRA, back to top">
          <Logo variant="white" height={22} className={styles.logoOnDark} />
          <Logo variant="emerald" height={22} className={styles.logoOnLight} />
        </a>

        <nav aria-label="Primary" className={styles.desktopNav}>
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

        <div className={styles.actions}>
          <ButtonLink href={site.contact.href} className={styles.cta}>
            {site.contact.label}
          </ButtonLink>
          <MobileNav items={navItems} contact={site.contact} />
        </div>
      </div>
      <span className={styles.progress} data-scroll-progress="" aria-hidden="true" />
    </header>
  );
}
