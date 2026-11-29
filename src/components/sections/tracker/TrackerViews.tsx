"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useId, useState, type KeyboardEvent } from "react";
import type { Media } from "@/content/media";
import styles from "./TrackerShowcase.module.css";

export type TrackerView = { id: string; label: string; image: Media };

/** Accessible tabs (WAI-ARIA pattern) switching between official renders. */
export function TrackerViews({ views }: { views: readonly TrackerView[] }) {
  const [active, setActive] = useState(0);
  const reduceMotion = useReducedMotion();
  const baseId = useId();
  const current = views[active];

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (active + delta + views.length) % views.length;
    setActive(next);
    document.getElementById(`${baseId}-tab-${next}`)?.focus();
  };

  return (
    <div className={styles.viewer}>
      <div role="tablist" aria-label="Tracker views" className={styles.tabs}>
        {views.map((view, index) => {
          const selected = index === active;
          return (
            <button
              key={view.id}
              id={`${baseId}-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={selected ? 0 : -1}
              className={styles.tab}
              onClick={() => setActive(index)}
              onKeyDown={onKeyDown}
            >
              {selected ? (
                <motion.span
                  layoutId={`${baseId}-indicator`}
                  className={styles.tabIndicator}
                  transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }}
                />
              ) : null}
              <span className={styles.tabLabel}>{view.label}</span>
            </button>
          );
        })}
      </div>

      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${active}`}
        className={styles.panel}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.id}
            className={styles.panelImage}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduceMotion ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <Image
              src={current.image.src}
              alt={current.image.alt}
              fill
              sizes="(min-width: 900px) 46vw, 92vw"
            />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
