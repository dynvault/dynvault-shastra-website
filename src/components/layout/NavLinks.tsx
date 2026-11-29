"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { NavItem } from "@/content/site";
import styles from "./SiteHeader.module.css";

/**
 * Primary navigation. A short tangerine bar on the header's lower edge
 * glides to the chapter currently in view. Tracking uses one
 * IntersectionObserver over a thin band across the middle of the viewport.
 */
export function NavLinks({ items }: { items: readonly NavItem[] }) {
  const [active, setActive] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const sections = items
      .map((item) => document.querySelector<HTMLElement>(item.href))
      .filter((el): el is HTMLElement => el !== null);
    const visible = new Set<string>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        // Prefer the last section (in page order) crossing the band.
        const current = [...sections].reverse().find((section) => visible.has(section.id));
        setActive(current ? `#${current.id}` : null);
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [items]);

  return (
    <ul role="list" className={styles.links}>
      {items.map((item) => {
        const isActive = item.href === active;
        return (
          <li key={item.href}>
            <a className={styles.link} href={item.href} aria-current={isActive ? "location" : undefined}>
              {item.label}
              {isActive ? (
                <motion.span
                  layoutId="nav-indicator"
                  className={styles.indicator}
                  aria-hidden="true"
                  transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 40 }}
                />
              ) : null}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
