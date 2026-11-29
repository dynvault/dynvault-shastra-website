"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useState } from "react";
import type { NavItem } from "@/content/site";
import styles from "./MobileNav.module.css";

type MobileNavProps = {
  items: readonly NavItem[];
  contact: { label: string; href: string };
};

export function MobileNav({ items, contact }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    // Close if the viewport grows into the desktop layout.
    const desktop = window.matchMedia("(min-width: 900px)");
    const onResize = () => {
      if (desktop.matches) setOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onResize);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onResize);
    };
  }, [open]);

  const close = () => setOpen(false);
  const offset = reduceMotion ? 0 : 12;

  return (
    <div className={styles.root}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="visually-hidden">{open ? "Close menu" : "Open menu"}</span>
        <span className={styles.bars} data-open={open} aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.nav
            id={panelId}
            aria-label="Mobile"
            className={styles.panel}
            initial={{ opacity: 0, y: -offset }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -offset }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            data-lenis-prevent=""
          >
            <ul role="list" className={styles.links}>
              {items.map((item, index) => (
                <motion.li
                  key={item.href}
                  initial={{ opacity: 0, y: offset }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 * index + 0.06, duration: 0.3 }}
                >
                  <a className={styles.link} href={item.href} onClick={close}>
                    {item.label}
                  </a>
                </motion.li>
              ))}
            </ul>
            <a className={styles.cta} href={contact.href} onClick={close}>
              {contact.label}
            </a>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
