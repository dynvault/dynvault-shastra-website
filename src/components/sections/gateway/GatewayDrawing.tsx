"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { media } from "@/content/media";
import { gateway } from "@/content/product";
import styles from "./GatewayShowcase.module.css";

/** The drawing's coordinate box; everything below is placed in it. */
const BOX = { w: 920, h: 800 } as const;

/**
 * The tower (gateway-tower-clean.webp, 411 × 2400) standing in the box. Its head,
 * the enclosure and the ground are measured on the render as fractions of
 * its height (and the head's centre across its width).
 */
const TOWER = { x: 104, y: 8, h: 780, aspect: 411 / 2400 } as const;
const TOWER_W = TOWER.h * TOWER.aspect;
const at = (fraction: number) => TOWER.y + fraction * TOWER.h;
/** The plinth's foot, where the tower meets the ground (as in FarmsScene). */
const GROUND_Y = at(0.917);
const GATEWAY_Y = at(0.1425);

/**
 * The head of the tower (solar panel, arms and antennas span 0.11-0.54
 * across and 0.07-0.145 down the render), framed by corner brackets.
 */
const FOCUS = { x: TOWER.x + 0.33 * TOWER_W, y: at(0.104), half: 40, arm: 13 } as const;

/**
 * The detail view: a card to the right, its upper edge just above the head.
 * 6 : 7, ending well above the ground line (GROUND_Y ≈ 723).
 */
const CARD = { x: 300, y: 40, w: 540, h: 630 } as const;

/** The connector, level with the head: from the brackets to the card. */
const LEADER = { x1: FOCUS.x + FOCUS.half + 10, x2: CARD.x, y: FOCUS.y } as const;

/** The four corner brackets around the head, as one path. */
const BRACKETS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
]
  .map(([sx, sy]) => {
    const cx = FOCUS.x + sx * FOCUS.half;
    const cy = FOCUS.y + sy * FOCUS.half;
    return `M ${cx - sx * FOCUS.arm} ${cy} L ${cx} ${cy} L ${cx} ${cy - sy * FOCUS.arm}`;
  })
  .join(" ");

/** One tick per 5 ft, ground to gateway. */
const TICKS = 7;
const DIM_X = 58;

/**
 * The head render (1200 × 1500) sits whole in the card, contained in its
 * inner area (PAD on every side), so a point (u, v) on the render lands at a
 * known percentage of the card. Points measured on gateway-head-detail.webp,
 * in key order.
 */
const PAD = 0.06;
const HEAD_ASPECT = 1200 / 1500;
const INNER = { w: CARD.w * (1 - 2 * PAD), h: CARD.h * (1 - 2 * PAD) };
const FIT =
  INNER.w / INNER.h > HEAD_ASPECT
    ? { w: INNER.h * HEAD_ASPECT, h: INNER.h }
    : { w: INNER.w, h: INNER.w / HEAD_ASPECT };
const onCard = (u: number, v: number) => ({
  x: ((CARD.w * PAD + (INNER.w - FIT.w) / 2 + u * FIT.w) / CARD.w) * 100,
  y: ((CARD.h * PAD + (INNER.h - FIT.h) / 2 + v * FIT.h) / CARD.h) * 100,
});
const PART_AT = [onCard(0.5, 0.58), onCard(0.28, 0.3), onCard(0.4, 0.84)];

const box = (x: number, y: number, w: number, h: number): CSSProperties => ({
  left: `${(x / BOX.w) * 100}%`,
  top: `${(y / BOX.h) * 100}%`,
  width: `${(w / BOX.w) * 100}%`,
  height: `${(h / BOX.h) * 100}%`,
});

/**
 * The gateway as a measured drawing: the whole tower on its ground with its
 * ~35 ft dimension; its head framed by corner brackets, and one level line
 * out to a detail card of the head with the named parts keyed to the list
 * beside it. It draws itself once as it comes into view (the line runs out,
 * the card and its keys follow); without JavaScript, or with reduced
 * motion, it is simply complete.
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
  const dimMid = (GATEWAY_Y + GROUND_Y) / 2;

  return (
    <figure ref={root} className={styles.drawing}>
      <svg className={styles.lines} viewBox={`0 0 ${BOX.w} ${BOX.h}`} aria-hidden="true" focusable="false">
        <line className={styles.ground} x1={DIM_X - 24} y1={GROUND_Y} x2={TOWER.x + TOWER_W + 70} y2={GROUND_Y} />

        <g className={styles.dimension}>
          <line x1={DIM_X} y1={GATEWAY_Y} x2={DIM_X} y2={GROUND_Y} />
          {Array.from({ length: TICKS + 1 }, (_, index) => {
            const y = GROUND_Y - (index / TICKS) * (GROUND_Y - GATEWAY_Y);
            const end = index === 0 || index === TICKS;
            return <line key={index} x1={DIM_X - (end ? 10 : 6)} y1={y} x2={DIM_X + (end ? 10 : 6)} y2={y} />;
          })}
        </g>
        {/* Along its dimension line, read from below, as on a drawing. */}
        <text
          className={styles.dimensionLabel}
          x={DIM_X - 22}
          y={dimMid}
          textAnchor="middle"
          transform={`rotate(-90 ${DIM_X - 22} ${dimMid})`}
        >
          {gateway.height.value}
        </text>
        <circle className={styles.gatewayDot} cx={DIM_X} cy={GATEWAY_Y} r={6} />
      </svg>

      <div className={styles.tower} style={box(TOWER.x, TOWER.y, TOWER_W, TOWER.h)}>
        <Image src={tower.src} alt={tower.alt} fill sizes="(min-width: 960px) 9vw, 16vw" />
      </div>

      {/* Over the tower: the brackets on its head and the line to the card. */}
      <svg className={styles.lines} viewBox={`0 0 ${BOX.w} ${BOX.h}`} aria-hidden="true" focusable="false">
        <path className={styles.brackets} d={BRACKETS} />
        <line className={styles.leader} pathLength={1} x1={LEADER.x1} y1={LEADER.y} x2={LEADER.x2} y2={LEADER.y} />
        <circle className={styles.leaderEnd} cx={LEADER.x1} cy={LEADER.y} r={4} />
      </svg>

      <div className={styles.card} style={box(CARD.x, CARD.y, CARD.w, CARD.h)}>
        <div className={styles.cardImage} style={{ inset: `${PAD * 100}%` }}>
          <Image src={head.src} alt={head.alt} fill sizes="(min-width: 960px) 40vw, 66vw" />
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
