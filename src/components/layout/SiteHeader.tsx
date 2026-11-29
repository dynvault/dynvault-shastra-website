import { ButtonLink } from "@/components/ui/ButtonLink";
import { Logo } from "@/components/ui/Logo";
import { navItems, site } from "@/content/site";
import { MobileNav } from "./MobileNav";
import { NavLinks } from "./NavLinks";
import styles from "./SiteHeader.module.css";

/**
 * Fixed header. Transparent over the top of the hero, then a quiet white
 * (or emerald, over emerald chapters) bar once the page scrolls. Driven by
 * html[data-scrolled] and html[data-header-tone] (see ScrollEffects).
 */
export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <a href="#top" className={styles.brand} aria-label="SHASTRA, back to top">
          <Logo variant="white" height={20} className={styles.logoOnDark} eager />
          <Logo variant="emerald" height={20} className={styles.logoOnLight} eager />
        </a>

        <nav aria-label="Primary" className={styles.desktopNav}>
          <NavLinks items={navItems} />
        </nav>

        <div className={styles.actions}>
          <ButtonLink href={site.contact.href} className={styles.cta}>
            {site.contact.label}
          </ButtonLink>
          <MobileNav items={navItems} contact={site.contact} company={site.company} />
        </div>
      </div>
    </header>
  );
}
