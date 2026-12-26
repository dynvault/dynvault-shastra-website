"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { media } from "@/content/media";
import { gateway } from "@/content/product";
import styles from "./GatewayShowcase.module.css";

/** The drawing's coordinate box; everything below is placed in it. */
const BOX = { w: 1000, h: 640 } as const;

/**
 * The tower (gateway-tower.webp, 411 × 2400) standing in the box. Its head,
 * the enclosure and the ground are measured on the render as fractions of
 * its height (and the head's centre across its width).
 */
const TOWER = { x: 210, y: 6, h: 624, aspect: 411 / 2400 } as const;
const TOWER_W = TOWER.h * TOWER.aspect;
const at = (fraction: number) => TOWER.y + fraction * TOWER.h;
const GROUND_Y = at(0.98);
const GATEWAY_Y = at(0.1425);

/** The detail circle on the tower's head, and the detail view it opens into. */
const MARK = { x: TOWER.x + 0.33 * TOWER_W, y: at(0.085), r: 36 } as const;
const DISC = { x: 700, y: 330, r: 280 } as const;

/** The two outer tangents joining the circles, as in a drawing's detail view. */
function tangents() {
  const dx = DISC.x - MARK.x;
  const dy = DISC.y - MARK.y;
  const base = Math.atan2(dy, dx);
  const spread = Math.acos((MARK.r - DISC.r) / Math.hypot(dx, dy));
  return [base + spread, base - spread].map((angle) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      x1: MARK.x + MARK.r * cos,
      y1: MARK.y + MARK.r * sin,
      x2: DISC.x + DISC.r * cos,
      y2: DISC.y + DISC.r * sin,
    };
  });
}
const TANGENTS = tangents();

/** One tick per 5 ft, ground to gateway. */
const TICKS = 7;
const DIM_X = 150;

/**
 * The head render sits whole in the disc: contained in its middle 92%, so a
 * point (u, v) on the render lands at (13.2 + 73.6u, 4 + 92v) percent.
 * Points measured on gateway-head-detail.webp, in key order.
 */
const onDisc = (u: number, v: number) => ({ x: 13.2 + 73.6 * u, y: 4 + 92 * v });
const PART_AT = [onDisc(0.5, 0.58), onDisc(0.28, 0.3), onDisc(0.4, 0.84)];

const box = (x: number, y: number, w: number, h: number): CSSProperties => ({
  left: `${(x / BOX.w) * 100}%`,
  top: `${(y / BOX.h) * 100}%`,
  width: `${(w / BOX.w) * 100}%`,
  height: `${(h / BOX.h) * 100}%`,
});

/**
 * The gateway as a measured drawing: the whole tower on its ground with its
 * ~35 ft dimension, and a detail view of its head with the named parts keyed
 * to the list beside it. It draws itself once as it comes into view (the
 * tangents run out to the detail view, the markers follow); without
 * JavaScript, or with reduced motion, it is simply complete.
 */
export function GatewayDrawing() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    element.setAttribute("data-armed", "");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        element.setAttribute("data-shown", "");
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const head = media.gatewayHeadDetail;
  const tower = media.gatewayTower;

  return (
    <figure ref={root} className={styles.drawing}>
      <svg className={styles.lines} viewBox={`0 0 ${BOX.w} ${BOX.h}`} aria-hidden="true" focusable="false">
        <line className={styles.ground} x1={100} y1={GROUND_Y} x2={TOWER.x + TOWER_W + 60} y2={GROUND_Y} />

        <g className={styles.dimension}>
          <line x1={DIM_X} y1={GATEWAY_Y} x2={DIM_X} y2={GROUND_Y} />
          {Array.from({ length: TICKS + 1 }, (_, index) => {
            const y = GROUND_Y - (index / TICKS) * (GROUND_Y - GATEWAY_Y);
            const end = index === 0 || index === TICKS;
            return <line key={index} x1={DIM_X - (end ? 10 : 6)} y1={y} x2={DIM_X + (end ? 10 : 6)} y2={y} />;
          })}
        </g>
        <text className={styles.dimensionLabel} x={DIM_X - 18} y={(GATEWAY_Y + GROUND_Y) / 2} textAnchor="end">
          {gateway.height.value}
        </text>

        {TANGENTS.map((line, index) => (
          <line key={index} className={styles.tangent} pathLength={1} {...line} />
        ))}
        <circle className={styles.markCircle} cx={MARK.x} cy={MARK.y} r={MARK.r} />
        <circle className={styles.gatewayDot} cx={DIM_X} cy={GATEWAY_Y} r={6} />
      </svg>

      <div className={styles.tower} style={box(TOWER.x, TOWER.y, TOWER_W, TOWER.h)}>
        <Image src={tower.src} alt={tower.alt} fill sizes="(min-width: 960px) 7vw, 12vw" />
      </div>

      <div className={styles.disc} style={box(DISC.x - DISC.r, DISC.y - DISC.r, DISC.r * 2, DISC.r * 2)}>
        <div className={styles.discImage}>
          <Image src={head.src} alt={head.alt} fill sizes="(min-width: 960px) 36vw, 56vw" />
        </div>
        {PART_AT.map((point, index) => (
          <span
            key={gateway.parts[index].name}
            className={`${styles.marker} numeric`}
            style={{ left: `${point.x}%`, top: `${point.y}%`, "--i": index } as CSSProperties}
            aria-hidden="true"
          >
            {index + 1}
          </span>
        ))}
      </div>
    </figure>
  );
}
