"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import type { NavItem } from "@/content/site";
import { scrollToHash, setScrollLocked } from "@/lib/scroll";
import styles from "./MobileNav.module.css";

type MobileNavProps = {
  items: readonly NavItem[];
  contact: { label: string; href: string };
  company: string;
};

const DESKTOP = "(min-width: 960px)";
const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Mobile and tablet navigation: a full-height white panel under the header.
 * While open, the page behind is inert (so focus stays in the header and
 * panel) and does not scroll.
 */
export function MobileNav({ items, contact, company }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;

    const root = document.documentElement;
    const behind = [document.getElementById("main"), document.querySelector("body > footer")].filter(
      (el): el is HTMLElement => el instanceof HTMLElement,
    );
    root.dataset.menuOpen = "";
    behind.forEach((el) => (el.inert = true));
    setScrollLocked(true);
    firstLink.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    // Close if the viewport grows into the desktop layout.
    const desktop = window.matchMedia(DESKTOP);
    const onResize = () => {
      if (desktop.matches) setOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onResize);
    return () => {
      delete root.dataset.menuOpen;
      behind.forEach((el) => (el.inert = false));
      setScrollLocked(false);
      document.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onResize);
    };
  }, [open]);

  // The page is scroll-locked while the menu is open, so navigate only after
  // the menu has closed and unlocked (two frames: commit, then cleanup).
  const navigate = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    setOpen(false);
    if (!href.startsWith("#")) return; // external or mailto: let the browser handle it
    event.preventDefault();
    requestAnimationFrame(() => requestAnimationFrame(() => scrollToHash(href)));
  };
  const rise = reduceMotion ? 0 : 16;

  return (
    <div className={styles.root}>
      <button
        ref={toggle}
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className={styles.toggleLabel}>{open ? "Close" : "Menu"}</span>
        <span className={styles.bars} data-open={open} aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.nav
            id={panelId}
            aria-label="Mobile"
            className={styles.panel}
            initial={{ opacity: 0, clipPath: reduceMotion ? "inset(0 0 0 0)" : "inset(0 0 100% 0)" }}
            animate={{ opacity: 1, clipPath: "inset(0 0 0% 0)" }}
            exit={{ opacity: 0, clipPath: reduceMotion ? "inset(0 0 0 0)" : "inset(0 0 100% 0)" }}
            transition={{ duration: 0.42, ease: EASE }}
            data-lenis-prevent=""
          >
            <ul role="list" className={styles.links}>
              {items.map((item, index) => (
                <motion.li
                  key={item.href}
                  initial={{ opacity: 0, y: rise }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 + 0.045 * index, duration: 0.45, ease: EASE }}
                >
                  <a
                    ref={index === 0 ? firstLink : undefined}
                    className={styles.link}
                    href={item.href}
                    onClick={(event) => navigate(event, item.href)}
                  >
                    <span className={`${styles.index} numeric`} aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {item.label}
                  </a>
                </motion.li>
              ))}
            </ul>

            <motion.div
              className={styles.footer}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.36, duration: 0.4 }}
            >
              <a className={styles.cta} href={contact.href} onClick={(event) => navigate(event, contact.href)}>
                {contact.label}
                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
              <p className={styles.company}>SHASTRA by {company}</p>
            </motion.div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
