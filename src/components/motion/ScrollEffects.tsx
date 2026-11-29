"use client";

import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { scrollToHash } from "@/lib/scroll";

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
 *   data-draw-x              scaleX 0 → 1 as it crosses the lower viewport
 *   data-chapter             an emerald chapter opens from a slightly inset
 *                            panel to full width as it rises (scrubbed, so
 *                            it reverses exactly when scrolling back up)
 *   data-tone="emerald"      header switches to its light-on-dark variant
 *
 * Also sets html[data-scrolled] once the page leaves the very top, so the
 * header can sit transparently over the hero.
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

    // Driven by the scroll position itself: a start/end range would go
    // inactive at the very bottom of the page and drop the header's ground.
    const setScrolled = (self: ScrollTrigger) => {
      if (self.scroll() > 24) root.dataset.scrolled = "";
      else delete root.dataset.scrolled;
    };
    ScrollTrigger.create({ start: 0, end: "max", onUpdate: setScrolled, onRefresh: setScrolled });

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
        reveal(el, el, { y: 24, duration: 0.9 });
      }
      for (const group of gsap.utils.toArray<HTMLElement>("[data-reveal-stagger]")) {
        reveal(group.children, group, { y: 20, duration: 0.8, stagger: 0.07 });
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

      for (const el of gsap.utils.toArray<HTMLElement>("[data-chapter]")) {
        gsap.fromTo(
          el,
          { clipPath: "inset(0% 2.5% 0% 2.5% round 1.25rem)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 0rem)",
            ease: "none",
            scrollTrigger: { trigger: el, start: "top bottom", end: "top 40%", scrub: true },
          },
        );
      }

      for (const el of gsap.utils.toArray<HTMLElement>("[data-draw-x]")) {
        gsap.fromTo(
          el,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top 92%", end: "top 66%", scrub: 0.4 },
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
      // A deep link (/#gateway) was resolved before the hero pin added its
      // scroll length; land it again now that the layout is final.
      if (location.hash.length > 1) scrollToHash(location.hash, true);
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
