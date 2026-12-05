"use client";

import Image from "next/image";
import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { clearSceneCaches, ModelBoundary, supportsWebGL } from "@/components/three/ModelBoundary";
import { media } from "@/content/media";
import styles from "./HowItWorks.module.css";

// Loaded only when the diagram approaches the viewport.
const NetworkTreeCanvas = lazy(() => import("@/components/three/NetworkTreeCanvas"));

let webglSupport: boolean | undefined;
const noSubscription = () => () => {};
const webglAvailable = () => (webglSupport ??= supportsWebGL());
const onServer = () => false;

/**
 * Step 01 of the diagram: the Solution section's 3D tree, the same model.
 * A still of it (rendered from this very view, scripts/network-tree-poster)
 * holds its place until the scene has drawn, and stays without WebGL.
 */
export function NetworkTree() {
  const root = useRef<HTMLDivElement>(null);
  const use3D = useSyncExternalStore(noSubscription, webglAvailable, onServer);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);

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

  return (
    <div ref={root} className={styles.tree} data-node="" data-ready={ready ? "" : undefined}>
      <Image
        className={styles.treePoster}
        src={media.networkTree.src}
        width={media.networkTree.width}
        height={media.networkTree.height}
        alt={media.networkTree.alt}
        sizes="(min-width: 1240px) 20vw, (min-width: 640px) 13rem, 8rem"
      />
      {use3D && near ? (
        <ModelBoundary onRetry={clearSceneCaches}>
          <Suspense fallback={null}>
            <NetworkTreeCanvas className={styles.treeCanvas} onReady={() => setReady(true)} />
          </Suspense>
        </ModelBoundary>
      ) : null}
    </div>
  );
}
