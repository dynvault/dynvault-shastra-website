"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { NavItem } from "@/content/site";
import styles from "./SiteHeader.module.css";

/**
 * Primary navigation. A soft panel glides to the chapter being read and is
 * always shown: a chapter without a link of its own belongs to the last
 * linked one before it. One IntersectionObserver watches a thin band across
 * the middle of the viewport.
 */
export function NavLinks({ items }: { items: readonly NavItem[] }) {
  const [active, setActive] = useState<string>(items[0].href);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const chapters = [...document.querySelectorAll<HTMLElement>("main section[id], body > footer[id]")];
    const visible = new Set<HTMLElement>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target as HTMLElement);
          else visible.delete(entry.target as HTMLElement);
        }
        // The last chapter (in page order) crossing the band.
        const current = chapters.findLastIndex((chapter) => visible.has(chapter));
        if (current < 0) return;
        const linked = chapters
          .slice(0, current + 1)
          .findLast((chapter) => items.some((item) => item.href === `#${chapter.id}`));
        if (linked) setActive(`#${linked.id}`);
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    chapters.forEach((chapter) => observer.observe(chapter));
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
