"use client";

import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * Declarative scroll effects for server-rendered sections. Sections opt in
 * with data attributes; nothing is hidden unless this script runs, so the
 * page stays complete without JavaScript or with reduced motion.
 *
 *   data-reveal              fade + rise when the element enters
 *   data-reveal-stagger      same, applied to each direct child in turn
 *   data-parallax="12"       drift ±N% vertically while crossing the viewport
 *   data-scale-in            grow from 70% to full size while entering
 *   data-words               each [data-word] brightens as it is scrolled past
 *   data-grow-y              scaleY 0 → 1 while its section scrolls through
 *   data-tone="emerald"      header switches to its light-on-dark variant
 *   data-scroll-progress     scaleX bound to overall page progress
 */
export function ScrollEffects() {
  useGSAP(() => {
    // Header tone tracking runs regardless of motion preference.
    const root = document.documentElement;
    const toneTriggers: ScrollTrigger[] = [];
    const updateTone = () => {
      root.dataset.headerTone = toneTriggers.some((trigger) => trigger.isActive) ? "dark" : "light";
    };
    for (const section of gsap.utils.toArray<HTMLElement>('[data-tone="emerald"]')) {
      // Sheets overlap the section before them, so an emerald section hands
      // the header over when the *next* section's top reaches it.
      const next = section.nextElementSibling as HTMLElement | null;
      toneTriggers.push(
        ScrollTrigger.create({
          trigger: section,
          start: "top top+=40",
          ...(next ? { endTrigger: next, end: "top top+=40" } : { end: "bottom top+=40" }),
          onToggle: updateTone,
          onRefresh: updateTone,
        }),
      );
    }

    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      // Reveals animate opacity only (never visibility), so content that has
      // not been scrolled to yet stays in the keyboard tab order.
      const reveals: gsap.core.Tween[] = [];
      const reveal = (targets: Element | HTMLCollection, trigger: Element, vars: gsap.TweenVars) =>
        reveals.push(
          gsap.from(targets, {
            opacity: 0,
            ease: "power3.out",
            scrollTrigger: { trigger, start: "top 86%", once: true },
            ...vars,
          }),
        );

      for (const el of gsap.utils.toArray<HTMLElement>("[data-reveal]")) {
        reveal(el, el, { y: 48, duration: 1.1 });
      }
      for (const group of gsap.utils.toArray<HTMLElement>("[data-reveal-stagger]")) {
        reveal(group.children, group, { y: 40, duration: 0.9, stagger: 0.09 });
      }

      // Keyboard focus landing inside unrevealed content reveals it at once.
      const revealOnFocus = (event: FocusEvent) => {
        for (const tween of reveals) {
          const targets = tween.targets() as Element[];
          if (tween.progress() < 1 && targets.some((t) => t.contains(event.target as Node))) {
            tween.progress(1);
            tween.scrollTrigger?.kill(false, true); // keep the finished tween
          }
        }
      };
      document.addEventListener("focusin", revealOnFocus);

      for (const el of gsap.utils.toArray<HTMLElement>("[data-parallax]")) {
        const amount = Number(el.dataset.parallax) || 10;
        gsap.fromTo(
          el,
          { yPercent: amount },
          {
            yPercent: -amount,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      }

      for (const el of gsap.utils.toArray<HTMLElement>("[data-scale-in]")) {
        gsap.fromTo(
          el,
          { scale: 0.7, rotate: -8 },
          {
            scale: 1,
            rotate: 0,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top bottom", end: "center 55%", scrub: true },
          },
        );
      }

      for (const el of gsap.utils.toArray<HTMLElement>("[data-grow-y]")) {
        gsap.fromTo(
          el,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: el.closest("section") ?? el,
              start: "top 60%",
              end: "bottom 80%",
              scrub: true,
            },
          },
        );
      }

      for (const block of gsap.utils.toArray<HTMLElement>("[data-words]")) {
        gsap.fromTo(
          block.querySelectorAll("[data-word]"),
          { opacity: 0.16 },
          {
            opacity: 1,
            ease: "none",
            stagger: 0.1,
            scrollTrigger: { trigger: block, start: "top 80%", end: "bottom 45%", scrub: true },
          },
        );
      }

      return () => document.removeEventListener("focusin", revealOnFocus);
    });

    for (const bar of gsap.utils.toArray<HTMLElement>("[data-scroll-progress]")) {
      gsap.fromTo(
        bar,
        { scaleX: 0 },
        { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } },
      );
    }

    // Sections hydrate and pin after this runs, and images/fonts settle
    // later still. Re-measure every trigger whenever the page height changes.
    let pending = 0;
    let lastHeight = document.body.scrollHeight;
    const observer = new ResizeObserver(() => {
      const height = document.body.scrollHeight;
      if (height === lastHeight) return;
      lastHeight = height;
      window.clearTimeout(pending);
      pending = window.setTimeout(() => {
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      }, 150);
    });
    observer.observe(document.body);
    const frame = requestAnimationFrame(() => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });

    return () => {
      observer.disconnect();
      window.clearTimeout(pending);
      cancelAnimationFrame(frame);
      mm.revert();
    };
  });

  return null;
}
