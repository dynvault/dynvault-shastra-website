"use client";

import Image from "next/image";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { clearSceneCaches, ModelBoundary } from "@/components/three/ModelBoundary";
import type { TreeSnapshot } from "@/components/three/NetworkTreeCanvas";
import { media } from "@/content/media";
import { useImmersive } from "@/lib/experience";
import styles from "./HowItWorks.module.css";

// Loaded only when the diagram approaches the viewport, on wide screens.
const NetworkTreeCanvas = lazy(() => import("@/components/three/NetworkTreeCanvas"));

/** Re-render the tree when its box changes by more than this (CSS px). */
const RESIZE_TOLERANCE = 2;

/**
 * Step 01 of the diagram: the Solution section's 3D tree, the same model.
 * The view is fixed, so the scene renders once at this box's size, keeps
 * that frame as an image and then releases its WebGL context (and its copy
 * of the tree in GPU memory); it renders again only when the box resizes.
 * A still of it (rendered from this very view, scripts/network-tree-poster)
 * holds its place until then, and is all narrow screens or no WebGL show.
 */
export function NetworkTree() {
  const root = useRef<HTMLDivElement>(null);
  const use3D = useImmersive();
  const [near, setNear] = useState(false);
  const [snapshot, setSnapshot] = useState<TreeSnapshot | null>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  // Start when the diagram comes within a screen of the viewport (by then
  // the model is usually cached: the Solution section loads it first).
  useEffect(() => {
    const node = root.current;
    if (!node || !use3D) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "100% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [use3D]);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize((current) =>
        current && Math.abs(current.width - width) <= RESIZE_TOLERANCE && Math.abs(current.height - height) <= RESIZE_TOLERANCE
          ? current
          : { width, height },
      );
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Free the image when it is replaced or the tree unmounts.
  useEffect(() => (snapshot ? () => URL.revokeObjectURL(snapshot.url) : undefined), [snapshot]);

  const current =
    snapshot &&
    size &&
    Math.abs(snapshot.width - size.width) <= RESIZE_TOLERANCE &&
    Math.abs(snapshot.height - size.height) <= RESIZE_TOLERANCE;
  const render = use3D && near && !current;
  const shown = use3D && snapshot;

  return (
    <div ref={root} className={styles.tree} data-node="" data-ready={shown ? "" : undefined}>
      <Image
        className={styles.treePoster}
        src={media.networkTree.src}
        width={media.networkTree.width}
        height={media.networkTree.height}
        alt={media.networkTree.alt}
        sizes="(min-width: 1240px) 20vw, (min-width: 640px) 13rem, 8rem"
      />
      {shown ? (
        // A frame of the live scene (a blob URL): next/image does not apply.
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.treeCanvas} src={snapshot.url} alt="" aria-hidden="true" />
      ) : null}
      {render ? (
        <ModelBoundary onRetry={clearSceneCaches}>
          <Suspense fallback={null}>
            <NetworkTreeCanvas className={styles.treeRender} onSnapshot={setSnapshot} />
          </Suspense>
        </ModelBoundary>
      ) : null}
    </div>
  );
}
