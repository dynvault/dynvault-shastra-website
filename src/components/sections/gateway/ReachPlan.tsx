"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap";
import styles from "./GatewayShowcase.module.css";

type Point = readonly [number, number];

/** The tower at the centre of a 600 × 600 plan. */
const TOWER: Point = [300, 300];

/** Example farm parcels around one tower: irregular, as real plots are. */
const FARMS: readonly (readonly Point[])[] = [
  [[92, 84], [228, 62], [252, 168], [152, 204], [80, 160]],
  [[334, 58], [470, 92], [458, 192], [352, 204]],
  [[486, 248], [562, 228], [576, 362], [472, 382]],
  [[384, 420], [522, 434], [500, 542], [372, 522]],
  [[142, 404], [280, 420], [258, 542], [122, 512]],
  [[38, 252], [152, 232], [172, 342], [50, 354]],
];

function inside([x, y]: Point, polygon: readonly Point[]) {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

const centroid = (polygon: readonly Point[]): Point => [
  polygon.reduce((sum, [x]) => sum + x, 0) / polygon.length,
  polygon.reduce((sum, [, y]) => sum + y, 0) / polygon.length,
];

/** Trees as points on a planting grid, inset from each parcel's edge. */
const PLOTS = FARMS.map((polygon) => {
  const xs = polygon.map(([x]) => x);
  const ys = polygon.map(([, y]) => y);
  const trees: Point[] = [];
  for (let x = Math.min(...xs) + 12; x < Math.max(...xs) - 8; x += 17) {
    for (let y = Math.min(...ys) + 12; y < Math.max(...ys) - 8; y += 17) {
      const point: Point = [x, y];
      const nudged: Point[] = [
        [x - 8, y],
        [x + 8, y],
        [x, y - 8],
        [x, y + 8],
      ];
      if (inside(point, polygon) && nudged.every((p) => inside(p, polygon))) trees.push(point);
    }
  }
  return { outline: polygon.map((p) => p.join(",")).join(" "), center: centroid(polygon), trees };
});

/**
 * One tower, many farms: a plan of example parcels around a single
 * gateway. While in view, heartbeats travel in from each farm in turn and
 * the tower acknowledges each one; off-screen and under reduced motion the
 * plan is still.
 */
export function ReachPlan({ className }: { className?: string }) {
  const root = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      const svg = root.current!;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const beats = [...svg.querySelectorAll<SVGCircleElement>("[data-beat]")];
        const ack = svg.querySelector<SVGCircleElement>("[data-ack]")!;
        const loop = gsap.timeline({ repeat: -1, paused: true });
        PLOTS.forEach((plot, index) => {
          const start = index * 0.7;
          loop
            .fromTo(
              beats[index],
              { attr: { cx: plot.center[0], cy: plot.center[1] }, autoAlpha: 0 },
              { attr: { cx: TOWER[0], cy: TOWER[1] }, autoAlpha: 1, duration: 1.3, ease: "power1.in" },
              start,
            )
            .to(beats[index], { autoAlpha: 0, duration: 0.15 }, start + 1.3)
            .fromTo(ack, { attr: { r: 12 }, autoAlpha: 0.7 }, { attr: { r: 46 }, autoAlpha: 0, duration: 0.9, ease: "power2.out" }, start + 1.3);
        });
        loop.to({}, { duration: 0.8 });

        const trigger = ScrollTrigger.create({
          trigger: svg,
          start: "top 90%",
          end: "bottom 10%",
          onToggle: (self) => (self.isActive ? loop.play() : loop.pause()),
        });
        return () => {
          trigger.kill();
          loop.kill();
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <svg ref={root} className={className} viewBox="0 0 600 600" role="img" aria-label="Illustration: six example farms around one gateway tower, each sending its heartbeat to it.">
      <circle className={styles.planRing} cx={TOWER[0]} cy={TOWER[1]} r="110" />
      <circle className={styles.planRingFar} cx={TOWER[0]} cy={TOWER[1]} r="230" />
      {PLOTS.map((plot, index) => (
        <g key={index}>
          <line className={styles.planLink} x1={plot.center[0]} y1={plot.center[1]} x2={TOWER[0]} y2={TOWER[1]} />
          <polygon className={styles.planFarm} points={plot.outline} />
          {plot.trees.map(([x, y]) => (
            <circle key={`${x}-${y}`} className={styles.planTree} cx={x} cy={y} r="2.2" />
          ))}
        </g>
      ))}
      {PLOTS.map((plot, index) => (
        <circle key={index} className={styles.planBeat} data-beat="" cx={plot.center[0]} cy={plot.center[1]} r="4.5" />
      ))}
      <circle className={styles.planAck} data-ack="" cx={TOWER[0]} cy={TOWER[1]} r="12" />
      <g className={styles.planTower}>
        <circle cx={TOWER[0]} cy={TOWER[1]} r="15" />
        {/* A mast with radio waves. */}
        <path d="M300 296v14M295 310h10M295.5 295.5a6.4 6.4 0 0 1 9 0M291.8 291.8a11.6 11.6 0 0 1 16.4 0" />
      </g>
    </svg>
  );
}
