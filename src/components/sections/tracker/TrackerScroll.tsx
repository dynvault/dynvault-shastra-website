"use client";

import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useRef, useState, type ReactNode } from "react";
import type { Media } from "@/content/media";
import type { Spec } from "@/content/product";
import { SpecTable } from "@/components/ui/SpecTable";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap";
import styles from "./TrackerScroll.module.css";

export type TrackerScrollView = {
  id: string;
  label: string;
  caption: string;
  image: Media;
};

type TrackerScrollProps = {
  /** Section heading and description. */
  intro: ReactNode;
  views: readonly TrackerScrollView[];
  highlight: { value: string; label: string };
  specs: readonly Spec[];
  /** Qualifier shown under the highlight (e.g. that a figure is a target). */
  highlightNote?: string;
};

/**
 * Scroll story mode: the whole composition is sticky and scrolling steps
 * through the views. Only where the composition fits the screen and motion
 * is allowed; everywhere else it sits in normal flow and selectors switch
 * views directly.
 */
const STORY_QUERY = `${MOTION_OK} and (min-width: 1200px) and (min-height: 700px)`;

type Position = "before" | "active" | "after";
const positionOf = (index: number, active: number): Position =>
  index < active ? "before" : index > active ? "after" : "active";

/**
 * Tracker showcase: heading, official renders, view selectors, the active
 * view's caption, battery highlight and specifications as one composition.
 *
 * Views are state-driven: scrolling (story mode) or a selector sets the
 * active view, and CSS transitions move between renders — side → inside
 * dissolves the shell, inside → cap pushes in, cap → exploded pulls back.
 * Selecting never scrolls the page.
 */
export function TrackerScroll({ intro, views, highlight, specs, highlightNote }: TrackerScrollProps) {
  const root = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const [story, setStory] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const reduceMotion = useReducedMotion();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(STORY_QUERY, () => {
        setStory(true);
        let lastScrollIndex = -1;
        ScrollTrigger.create({
          trigger: root.current,
          // Matches the sticky offset in CSS: header height + 1rem.
          start: "top top+=88",
          end: "bottom bottom",
          onUpdate: (self) => {
            const index = Math.min(views.length - 1, Math.floor(self.progress * views.length));
            // Only a change in scroll position moves the view, so a view
            // picked with a selector stays until the visitor scrolls on.
            if (index !== lastScrollIndex) {
              lastScrollIndex = index;
              setActive(index);
            }
            if (progress.current) progress.current.style.transform = `scaleX(${self.progress})`;
          },
        });
        return () => setStory(false);
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [views.length] },
  );

  const select = (index: number) => {
    const view = views[index];
    setActive(index);
    setAnnouncement(`${view.label}: ${view.caption}`);
  };

  const fill = story ? undefined : { transform: `scaleX(${active / (views.length - 1)})` };
  const current = views[active];

  return (
    <>
      <div ref={root} className={styles.experience} data-story={story || undefined}>
        <div className={styles.composition}>
          <div className={styles.intro}>{intro}</div>

          <div className={styles.stage}>
            {views.map((view, index) => {
              const position = positionOf(index, active);
              return (
                <figure
                  key={view.id}
                  className={styles.frame}
                  data-frame={view.id}
                  data-position={position}
                  aria-hidden={position === "active" ? undefined : true}
                >
                  <div className={styles.image}>
                    <Image src={view.image.src} alt={view.image.alt} fill sizes="(min-width: 1200px) 50vw, 92vw" />
                  </div>
                  <figcaption className={styles.frameCaption}>
                    <span className={styles.frameLabel}>{view.label}</span>
                    {view.caption}
                  </figcaption>
                </figure>
              );
            })}

          </div>

          <p className={styles.caption} aria-hidden="true">
            <span className={`${styles.captionLabel} numeric`}>
              {String(active + 1).padStart(2, "0")} {current.label}
            </span>
            {/* Keyed so each new caption fades in. */}
            <span key={current.id} className={styles.captionText}>
              {current.caption}
            </span>
          </p>

          <div className={styles.index}>
            <span className={styles.track} aria-hidden="true">
              <span ref={progress} className={styles.fill} style={fill} />
            </span>
            <div role="group" aria-label="Tracker views" className={styles.selectors}>
              {views.map((view, index) => {
                const isActive = index === active;
                return (
                  <button
                    key={view.id}
                    type="button"
                    className={styles.selector}
                    aria-pressed={isActive}
                    onClick={() => select(index)}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="tracker-view"
                        className={styles.selectorMark}
                        transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 40 }}
                      />
                    ) : null}
                    <span className={styles.thumb} aria-hidden="true">
                      <Image src={view.image.src} alt="" fill sizes="7rem" />
                    </span>
                    <span className={styles.selectorText}>
                      <span className={`${styles.selectorIndex} numeric`} aria-hidden="true">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className={styles.selectorLabel}>{view.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Announces a view chosen with the selectors (not every scroll step). */}
          <p className="visually-hidden" aria-live="polite">
            {announcement}
          </p>
        </div>
      </div>

      <div className={styles.specs} data-reveal="">
        <div className={styles.highlight}>
          <span className={`${styles.highlightValue} numeric`}>{highlight.value}</span>
          <span className={styles.highlightLabel}>{highlight.label}</span>
          {highlightNote ? <span className={styles.highlightNote}>{highlightNote}</span> : null}
        </div>
        <SpecTable title="Tracker specifications" specs={specs} className={styles.specTable} />
      </div>
    </>
  );
}
