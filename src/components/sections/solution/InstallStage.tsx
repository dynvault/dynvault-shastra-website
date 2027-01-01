"use client";

import Image from "next/image";
import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { clearSceneCaches, ModelBoundary } from "@/components/three/ModelBoundary";
import { createInstallStory, SCROLL_LENGTH } from "@/components/three/install.story";
import { prefetchModel, whenHeroSettled } from "@/components/three/sceneQueue";
import { TREE_MODEL_URL } from "@/components/three/tree/tree.config";
import { media } from "@/content/media";
import { solution } from "@/content/product";
import { IMMERSIVE_MEDIA, useImmersive } from "@/lib/experience";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import styles from "./InstallStage.module.css";

// Loaded only when the section approaches the viewport (see `near` below).
const InstallCanvas = lazy(() => import("@/components/three/InstallCanvas"));

const noSubscription = () => () => {};
const onServer = () => false;
const onClient = () => true;

/** Show the official render instead if the scene has not drawn by then. */
const MODEL_TIMEOUT_MS = 10000;

type VisualState = "pending" | "model" | "fallback";

type InstallStageProps = {
  /** The chapter label, headline and description. */
  intro: ReactNode;
  /** The benefits: beside the intro on wide screens, after the stage on narrow ones. */
  details: ReactNode;
};

/**
 * "Hidden in the trunk": the whole standing tree first; scrolling moves the
 * camera in to its trunk (the same 3D tree throughout), where the real
 * tracker is screwed in. One scrubbed timeline drives both (the opening,
 * then the installation), so the scene follows
 * the scroll position exactly and reverses when scrolling up. Reduced
 * motion shows the installed state without pinning; without WebGL the
 * official side render stands in.
 *
 * Wide screens: one two-column composition, the copy (intro and benefits)
 * on the left, the tree on the right. Narrow screens: the intro above the
 * tree in the pinned stage, the benefits after it in the page flow. The
 * benefits exist in both places; the unused copy is display:none, so it is
 * neither shown nor read twice.
 */
export function InstallStage({ intro, details }: InstallStageProps) {
  const root = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const story = useRef(createInstallStory());
  const invalidate = useRef<(() => void) | null>(null);
  const use3D = useImmersive();
  const hydrated = useSyncExternalStore(noSubscription, onClient, onServer);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  let visualState: VisualState = "pending";
  if (ready) visualState = "model";
  else if (hydrated && (!use3D || failed || timedOut)) visualState = "fallback";

  // Build the 3D scene (and fetch its textures) once the page is idle after
  // the hero has settled, so it is ready before a visitor arrives, even by
  // the Solution link, without slowing the hero's first frame; or at once,
  // if the section comes close first.
  useEffect(() => {
    const node = root.current;
    if (!node || !use3D) return;
    // The tree's download (the largest file) starts once the hero has
    // settled, while the scene waits for the page to be idle.
    const cancelPrefetch = prefetchModel(TREE_MODEL_URL);
    const start = () => setNear(true);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) start();
      },
      { rootMargin: "150% 0px" },
    );
    observer.observe(node);
    const hasIdle = typeof window.requestIdleCallback === "function";
    let idle: number | undefined;
    const cancelWait = whenHeroSettled(() => {
      idle = hasIdle ? window.requestIdleCallback(start, { timeout: 4000 }) : window.setTimeout(start, 2500);
    });
    return () => {
      observer.disconnect();
      cancelWait();
      cancelPrefetch();
      if (idle === undefined) return;
      if (hasIdle) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, [use3D]);

  // Measures the copy: on narrow screens the scene starts where the copy
  // ends (CSS reads --copy-bottom); on wide screens the tracker starts just
  // right of the copy column (story.copyRight).
  useEffect(() => {
    const stage = root.current;
    const copy = copyRef.current;
    if (!stage || !copy) return;
    const update = () => {
      const stageBox = stage.getBoundingClientRect();
      const copyBox = copy.getBoundingClientRect();
      stage.style.setProperty("--copy-bottom", `${Math.round(copyBox.bottom - stageBox.top)}px`);
      // For the scene: where the copy column ends, so the tree and the
      // tracker stay clear of it.
      if (stageBox.width > 0) story.current.copyRight = (copyBox.right - stageBox.left) / stageBox.width;
      invalidate.current?.();
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(copy);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near || ready || failed) return;
    const timer = window.setTimeout(() => setTimedOut(true), MODEL_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [near, ready, failed]);

  useGSAP(
    () => {
      // Redraw the scene and expose the state for tests (DOM writes, not
      // React state).
      const redraw = () => {
        invalidate.current?.();
        if (!root.current) return;
        const { overview } = story.current;
        // The stage's lower edge fades only once the view leaves the soil (CSS).
        root.current.style.setProperty("--trunk-fade", Math.min(1, Math.max(0, (0.6 - overview) * 10)).toFixed(2));
        root.current.dataset.progress = story.current.progress.toFixed(3);
        root.current.dataset.overview = story.current.overview.toFixed(3);
      };
      const mm = gsap.matchMedia();

      // The pinned, scrubbed story exists only with the 3D scene (wide
      // screens with WebGL). Narrow screens show stills of the same tree in
      // the page flow; wide screens without WebGL, the official render.
      mm.add(`${MOTION_OK} and ${IMMERSIVE_MEDIA}`, () => {
        if (!use3D) return;
        story.current.progress = 0;
        story.current.overview = 1;
        redraw();
        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: root.current,
              start: "top top",
              end: `+=${Math.round((SCROLL_LENGTH.opening + SCROLL_LENGTH.installation) * 100)}%`,
              pin: true,
              scrub: 0.4,
              anticipatePin: 1,
              invalidateOnRefresh: true,
            },
          })
          // The whole tree, then in to the trunk.
          .fromTo(story.current, { overview: 1 }, { overview: 0, duration: SCROLL_LENGTH.opening, onUpdate: redraw }, 0)
          // The installation (0 → 1).
          .to(story.current, { progress: 1, duration: SCROLL_LENGTH.installation, onUpdate: redraw }, SCROLL_LENGTH.opening);
      });

      // Reduced motion: no pinned sequence, the tracker is shown installed.
      mm.add("(prefers-reduced-motion: reduce)", () => {
        story.current.progress = 1;
        story.current.overview = 0;
        redraw();
      });

      return () => mm.revert();
    },
    { scope: root, dependencies: [use3D], revertOnUpdate: true },
  );

  return (
    <>
      <div ref={root} className={styles.stage} data-install-stage="">
        <div className={styles.visual} data-state={visualState}>
          {/* The tree and the installation: the 3D scene, or the official renders without it. */}
          <div className={styles.scene}>
            {/* The official side render entering a strip of real bark: the
                complete fallback without JS, WebGL, or when the scene fails. */}
            <div className={styles.fallback}>
              <div className={styles.bark} />
              <div className={styles.fallbackTracker}>
                <Image
                  src={media.trackerSide.src}
                  width={media.trackerSide.width}
                  height={media.trackerSide.height}
                  alt={media.trackerSide.alt}
                  sizes="(min-width: 960px) 14rem, 9rem"
                />
              </div>
            </div>

            {use3D && near ? (
              <ModelBoundary onRetry={clearSceneCaches} onError={() => setFailed(true)}>
                <Suspense fallback={null}>
                  <InstallCanvas
                    className={styles.canvas}
                    story={story}
                    invalidateRef={invalidate}
                    onReady={() => setReady(true)}
                  />
                </Suspense>
              </ModelBoundary>
            ) : null}
          </div>

          {/* Narrow screens: stills of the same 3D tree, rendered from the
              scene itself (scripts/solution-stills.mjs): the whole tree, then
              the tracker entering its trunk and installed. */}
          <div className={styles.stills}>
            <figure className={styles.stillTree}>
              <Image
                src={media.treeWhole.src}
                width={media.treeWhole.width}
                height={media.treeWhole.height}
                alt={media.treeWhole.alt}
                sizes="100vw"
              />
            </figure>
            <div className={styles.stillPair}>
              {[media.solutionEntering, media.solutionInstalled].map((still, index) => (
                <figure key={still.src} className={styles.stillClose}>
                  <Image src={still.src} width={still.width} height={still.height} alt={still.alt} sizes="50vw" />
                  <figcaption className={styles.stillCaption}>{solution.stills[index]}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>

        <div className={`container ${styles.overlay}`}>
          <div ref={copyRef} className={styles.copy}>
            <div className={styles.intro}>{intro}</div>
            <div className={styles.detailsBeside}>{details}</div>
          </div>
        </div>
      </div>

      <div className={`container ${styles.detailsAfter}`}>{details}</div>
    </>
  );
}
