"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap";
import styles from "./HowItWorks.module.css";
import { StepVisual } from "./StepVisual";

type Step = { place: string; name: string; text: string; link: string | null };
type Alert = { app: string; title: string; detail: string; triggers: readonly string[] };

type HowItWorksStoryProps = {
  steps: readonly Step[];
  alert: Alert;
  note: string;
};

/** Desktop + motion: the story pins and steps activate as you scroll. */
const PINNED = `${MOTION_OK} and (min-width: 900px)`;

export function HowItWorksStory({ steps, alert, note }: HowItWorksStoryProps) {
  const root = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(PINNED, () => {
        ScrollTrigger.create({
          trigger: root.current,
          start: "top top+=112",
          end: "+=170%",
          pin: true,
          refreshPriority: 1,
          onUpdate: (self) => {
            const index = Math.min(steps.length - 1, Math.floor(self.progress * steps.length));
            setActive((current) => (current === index ? current : index));
            if (progress.current) progress.current.style.transform = `scaleY(${self.progress})`;
          },
        });
        return () => setActive(0);
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [steps.length] },
  );

  return (
    <div ref={root} className={styles.story}>
      <div className={styles.timeline}>
        <span className={styles.track} aria-hidden="true">
          <span ref={progress} className={styles.fill} />
        </span>

        <ol role="list" className={styles.steps}>
          {steps.map((step, index) => (
            <li key={step.name} className={styles.step} data-active={index === active || undefined}>
              <span className={styles.index} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className={styles.stepBody}>
                <p className={styles.place}>{step.place}</p>
                <h3 className={styles.name}>{step.name}</h3>
                <p className={styles.text}>{step.text}</p>
                {step.link ? (
                  <p className={styles.link}>
                    <span aria-hidden="true">↓</span> {step.link}
                  </p>
                ) : null}
              </div>
              <div className={styles.inlineVisual}>
                <StepVisual index={index} alert={alert} />
              </div>
            </li>
          ))}
        </ol>

        <p className={styles.note}>
          <Icon name="signal-off" size={18} />
          {note}
        </p>
      </div>

      {/* Desktop stage: one visual at a time, cross-fading with the active step. */}
      <div className={styles.stage} aria-hidden="true">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            className={styles.stageItem}
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.98 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <StepVisual index={active} alert={alert} />
          </motion.div>
        </AnimatePresence>
        <p className={styles.stageLabel}>
          <span>{String(active + 1).padStart(2, "0")}</span> {steps[active]?.name}
        </p>
      </div>
    </div>
  );
}
