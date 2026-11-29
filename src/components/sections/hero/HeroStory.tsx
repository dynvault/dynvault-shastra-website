"use client";

import Image from "next/image";
import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ModelBoundary, supportsWebGL } from "@/components/three/ModelBoundary";
import type { CalloutListener } from "@/components/three/TrackerModel";
import { createStory } from "@/components/three/tracker.config";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { HeartbeatLine } from "@/components/ui/HeartbeatLine";
import { media } from "@/content/media";
import { hero, trackerStory } from "@/content/product";
import { site } from "@/content/site";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import styles from "./HeroStory.module.css";
import { PartCallouts } from "./PartCallouts";

// three.js only ever loads in the browser, after the page is interactive.
// React.lazy rather than next/dynamic: next/dynamic registers this chunk as a
// startup dependency of the hero's client module, so a blocked, stale or slow
// three.js chunk stalled the whole page (no scroll story, effects or
// selectors). A lazy import is fetched only when the canvas renders, which is
// client-only (use3D is false on the server); Suspense and ModelBoundary
// below handle a slow or failed load.
const TrackerCanvas = lazy(() => import("@/components/three/TrackerCanvas"));

/** Live `prefers-reduced-motion: no-preference`, false during SSR. */
function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(MOTION_OK);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const motionAllowed = () => window.matchMedia(MOTION_OK).matches;

let webglSupport: boolean | undefined;
const noSubscription = () => () => {};
const webglAvailable = () => (webglSupport ??= supportsWebGL());
const onServer = () => false;
const onClient = () => true;

/**
 * How long the hero waits for the first 3D frame before showing the official
 * render instead (stalled network, very slow device). If the model arrives
 * later it still takes over.
 */
const MODEL_TIMEOUT_MS = 8000;

/** Which product visual the hero is showing. */
type VisualState = "pending" | "model" | "fallback";

export function HeroStory() {
  const root = useRef<HTMLElement>(null);
  const story = useRef(createStory());
  const callouts = useRef<CalloutListener | null>(null);
  // Server render assumes no motion and no WebGL; the client upgrades after hydration.
  const animate = useSyncExternalStore(subscribeMotion, motionAllowed, onServer);
  const use3D = useSyncExternalStore(noSubscription, webglAvailable, onServer);
  const hydrated = useSyncExternalStore(noSubscription, onClient, onServer);
  const [modelReady, setModelReady] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  // The static render is a fallback, not a loading placeholder: while the
  // model initialises the stage stays empty (backdrop only), so the render
  // never flashes before the 3D tracker on a normal load.
  let visualState: VisualState = "pending";
  if (modelReady) visualState = "model";
  else if (hydrated && (!use3D || modelFailed || timedOut)) visualState = "fallback";

  useEffect(() => {
    if (!use3D || modelReady || modelFailed) return;
    const timer = window.setTimeout(() => setTimedOut(true), MODEL_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [use3D, modelReady, modelFailed]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(root);

        // Entrance on load.
        gsap.from(q("[data-intro-item]"), {
          y: 36,
          autoAlpha: 0,
          duration: 1.1,
          ease: "power3.out",
          stagger: 0.08,
          delay: 0.1,
        });

        // Pinned scroll story: the tracker turns, then separates into parts.
        const timeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "+=240%",
            pin: q("[data-stage]")[0],
            scrub: 0.6,
            anticipatePin: 1,
            // Measure this pin before ordinary triggers so they see its spacing.
            refreshPriority: 1,
          },
        });
        timeline
          .to(q("[data-intro]"), { autoAlpha: 0, y: -60, duration: 0.18 }, 0)
          .to(q("[data-facts]"), { autoAlpha: 0, y: 24, duration: 0.12 }, 0)
          .to(story.current, { turn: 1, duration: 0.3 }, 0.04)
          .to(story.current, { explode: 1, duration: 0.42 }, 0.26)
          .fromTo(q("[data-inside]"), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.16 }, 0.34)
          .to(q('[data-fallback="intro"]'), { autoAlpha: 0, duration: 0.14 }, 0.22)
          .fromTo(q('[data-fallback="inside"]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.16 }, 0.34)
          .fromTo(q("[data-label]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.08, stagger: 0.03 }, 0.52)
          .to({}, { duration: 0.2 });

        // The callouts belong to the pinned exploded view only. They fade out
        // over the first stretch after the pin releases, before the model can
        // slide under the header or the canvas stops repositioning them, and
        // come back when scrolling up into the pin. Scrubbed, so it reverses.
        gsap.to(q("[data-callouts]"), {
          autoAlpha: 0,
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "bottom bottom", end: "bottom 90%", scrub: true },
        });

        // As the next chapter rises, the stage recedes.
        gsap.to(q("[data-stage-inner]"), {
          scale: 0.92,
          autoAlpha: 0.35,
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "bottom bottom", end: "bottom top", scrub: true },
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const [titleFirst, titleSecond] = hero.title;
  const [insideFirst, insideSecond] = trackerStory.title;

  return (
    <section ref={root} id="top" className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.stage} data-stage="">
        <div className={styles.stageInner} data-stage-inner="">
          <div className={styles.backdrop} aria-hidden="true" />

          <div className={styles.visual} data-state={visualState}>
            {/* Official renders: the complete fallback when the 3D model can't
                be shown (no JS, no WebGL, load error or timeout), upright then
                exploded. Hidden while the model is initialising. */}
            <div className={styles.fallback}>
              <div className={styles.fallbackLayer} data-fallback="intro">
                <Image
                  className={styles.poster}
                  src={media.trackerHero.src}
                  alt={media.trackerHero.alt}
                  fill
                  sizes="(min-width: 900px) 40vw, 80vw"
                  loading="eager"
                />
              </div>
              <div className={`${styles.fallbackLayer} ${styles.fallbackExploded}`} data-fallback="inside">
                <Image
                  className={styles.posterExploded}
                  src={media.trackerExploded.src}
                  alt={media.trackerExploded.alt}
                  fill
                  sizes="90vw"
                  loading="eager"
                />
              </div>
            </div>
            {use3D ? (
              <ModelBoundary
                onError={() => {
                  setModelReady(false);
                  setModelFailed(true);
                }}
              >
                {/* Own boundary for the lazily loaded 3D code. Without it, a chunk
                    that is slow, blocked (e.g. by a content blocker) or stale
                    suspends the whole page: no scroll story, no effects, no
                    fallback. With it, only this canvas waits; a failed load
                    reaches ModelBoundary and a hung one hits MODEL_TIMEOUT_MS. */}
                <Suspense fallback={null}>
                  <TrackerCanvas
                    className={styles.canvas}
                    story={story}
                    callouts={callouts}
                    animate={animate}
                    onReady={() => setModelReady(true)}
                  />
                </Suspense>
              </ModelBoundary>
            ) : null}
          </div>

          <div className={`container ${styles.intro}`} data-intro="">
            <p className={styles.eyebrow} data-intro-item="">
              <span className={styles.eyebrowMark} aria-hidden="true" />
              {hero.eyebrow}
            </p>
            <h1 id="hero-title" className={styles.title} data-intro-item="">
              <span className={styles.titleLine}>{titleFirst}</span>{" "}
              <span className={styles.titleLine}>
                {titleSecond}
                <HeartbeatLine className={styles.pulse} animated />
              </span>
            </h1>
            <p className={styles.lead} data-intro-item="">
              {hero.lead} <strong>{hero.emphasis}</strong>
            </p>
            <div className={styles.actions} data-intro-item="">
              <ButtonLink href={site.contact.href}>{site.contact.label}</ButtonLink>
              <ButtonLink href="#how-it-works" variant="text" arrow="down">
                See how it works
              </ButtonLink>
            </div>
          </div>

          <div className={`container ${styles.factsBar}`} data-facts="">
            <dl className={styles.facts} data-intro-item="">
              {hero.facts.map((fact) => (
                <div key={fact.label} className={styles.fact}>
                  <dt className={styles.factLabel}>{fact.label}</dt>
                  <dd className={`${styles.factValue} numeric`}>{fact.value}</dd>
                </div>
              ))}
            </dl>
            <p className={styles.cue} aria-hidden="true">
              <span className={styles.cueLine} />
              Scroll to look inside
            </p>
          </div>

          <div className={`container ${styles.inside}`} data-inside="">
            <div className={styles.insideHead}>
              <p className={styles.eyebrow}>
                <span className={styles.eyebrowMark} aria-hidden="true" />
                {trackerStory.eyebrow}
              </p>
              <h2 className={styles.insideTitle}>
                {insideFirst} <span className={styles.accent}>{insideSecond}</span>
              </h2>
            </div>
            <p className={styles.insideText}>{trackerStory.text}</p>
          </div>

          {/* Always rendered so the scroll timeline can target them; shown only
              once the 3D model is positioning them. */}
          <PartCallouts parts={trackerStory.parts} listenerRef={callouts} ready={modelReady && animate} />

          <p className={styles.tagline}>{hero.tagline}</p>
        </div>
      </div>
    </section>
  );
}
