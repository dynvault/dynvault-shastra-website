import { ButtonLink } from "@/components/ui/ButtonLink";
import { Logo } from "@/components/ui/Logo";
import { navItems, site } from "@/content/site";
import { MobileNav } from "./MobileNav";
import { NavLinks } from "./NavLinks";
import styles from "./SiteHeader.module.css";

/** The floating bar, the same on every chapter. */
export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <a href="#top" className={styles.brand} aria-label="SHASTRA, back to top">
          <Logo height={20} eager />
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
