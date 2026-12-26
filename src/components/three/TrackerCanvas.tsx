"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState, type RefObject } from "react";
import { Prewarm } from "./Prewarm";
import { TrackerModel, type CalloutListener } from "./TrackerModel";
import type { TrackerPart, TrackerStory } from "./tracker.config";

type TrackerCanvasProps = {
  story: RefObject<TrackerStory>;
  callouts?: RefObject<CalloutListener | null>;
  animate: boolean;
  /** Parts the visitor can pick in the exploded view (those with a name to show). */
  pickable?: ReadonlySet<TrackerPart>;
  onReady?: () => void;
  className?: string;
};

/**
 * WebGL stage for the tracker. Lighting is generated locally (no HDR
 * download), rendering pauses while the canvas is off-screen, and the device
 * pixel ratio is capped to keep mobile GPUs comfortable.
 */
export default function TrackerCanvas({ story, callouts, animate, pickable, onReady, className }: TrackerCanvasProps) {
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const node = container.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: "100px",
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={container} className={className}>
      <Canvas
        dpr={[1, 1.75]}
        // Every frame only while it moves (the idle spin, pointer and scroll
        // story need motion). Reduced motion holds one still pose, drawn on
        // demand (first frame, resize); off-screen, nothing.
        frameloop={!visible ? "never" : animate ? "always" : "demand"}
        camera={{ position: [0, 0, 14], fov: 28, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        aria-hidden="true"
      >
        <ambientLight intensity={0.35} />
        <directionalLight position={[5, 7, 8]} intensity={2.4} />
        {/* Tangerine rim light: the brand accent, separating the dark body from the emerald stage. */}
        <directionalLight position={[-7, 3, -5]} intensity={3.2} color="#ff9559" />
        <directionalLight position={[6, -4, -6]} intensity={1.4} color="#ffffff" />

        <Suspense fallback={null}>
          <Prewarm onReady={onReady}>
            <TrackerModel
              story={story}
              callouts={callouts}
              animate={animate}
              pickable={pickable}
            />
          </Prewarm>
          <Environment resolution={256} frames={1}>
            <Lightformer form="rect" intensity={2.2} position={[0, 6, 4]} scale={[12, 4, 1]} />
            <Lightformer form="rect" intensity={1.2} position={[-6, 0, 3]} scale={[3, 10, 1]} />
            <Lightformer form="rect" intensity={1.6} position={[6, 1, 2]} scale={[3, 10, 1]} />
            <Lightformer form="ring" intensity={1.4} color="#ff9559" position={[0, -4, -6]} scale={5} />
          </Environment>
        </Suspense>
      </Canvas>
    </div>
  );
}
