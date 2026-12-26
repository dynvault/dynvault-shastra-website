import Image from "next/image";
import type { CSSProperties } from "react";
import { media } from "@/content/media";
import styles from "./GatewayShowcase.module.css";

/** The scene's coordinate box; everything below is placed in it. */
const BOX = { w: 1600, h: 640 } as const;

/**
 * The gateway tower (gateway-tower.webp, 411 × 2400), standing at the centre:
 * the image's height, with the plinth's foot (91.7% down; the cable hangs
 * below it) on the ground line.
 */
const TOWER = { x: 800, base: 560, height: 600, aspect: 411 / 2400 } as const;
const TOWER_W = TOWER.height * TOWER.aspect;
const TOWER_TOP = TOWER.base - 0.917 * TOWER.height;
/** Rows standing further back than this are the far farms (see data-far). */
const FAR = 450;
/** The gateway on the tower's head, where every farm's heartbeat arrives. */
const HEAD = { x: TOWER.x - TOWER_W / 2 + 0.33 * TOWER_W, y: TOWER_TOP + 0.09 * TOWER.height };

/** The tree render (solution-tree.webp, 1200 × 1524): its trunk meets the soil at 95% down. */
const TREE = { aspect: 1200 / 1524, foot: 0.95 } as const;

type Tree = { x: number; h: number; flip?: boolean };
type Farm = {
  /** The field: an ellipse on the ground, seen in perspective. */
  field: { cx: number; cy: number; rx: number; ry: number };
  /** Rows from back to front, each at its own ground line. */
  rows: { base: number; trees: Tree[] }[];
  /** Where the farm's heartbeats leave, above its canopy. */
  from: { x: number; y: number };
};

/**
 * Four neighbouring farms in depth: two near, two beyond the tower. Each is
 * its own field of the site's rendered sandalwood trees; sizes fall away
 * with distance and every other tree is mirrored so the groves read as
 * growing, not repeated.
 */
const FARMS: Farm[] = [
  {
    field: { cx: 470, cy: 402, rx: 150, ry: 26 },
    rows: [
      { base: 392, trees: [{ x: 382, h: 112 }, { x: 448, h: 120, flip: true }, { x: 516, h: 108 }] },
      { base: 414, trees: [{ x: 414, h: 126, flip: true }, { x: 486, h: 132 }, { x: 556, h: 118, flip: true }] },
    ],
    from: { x: 470, y: 280 },
  },
  {
    field: { cx: 1140, cy: 402, rx: 150, ry: 26 },
    rows: [
      { base: 392, trees: [{ x: 1080, h: 110, flip: true }, { x: 1148, h: 120 }, { x: 1214, h: 112, flip: true }] },
      { base: 414, trees: [{ x: 1046, h: 122 }, { x: 1118, h: 132, flip: true }, { x: 1190, h: 124 }] },
    ],
    from: { x: 1140, y: 280 },
  },
  {
    field: { cx: 250, cy: 566, rx: 240, ry: 44 },
    rows: [
      { base: 548, trees: [{ x: 108, h: 178, flip: true }, { x: 214, h: 192 }, { x: 322, h: 184, flip: true }] },
      { base: 590, trees: [{ x: 160, h: 214 }, { x: 274, h: 226, flip: true }, { x: 392, h: 208 }] },
    ],
    from: { x: 260, y: 372 },
  },
  {
    field: { cx: 1350, cy: 566, rx: 240, ry: 44 },
    rows: [
      { base: 548, trees: [{ x: 1278, h: 184 }, { x: 1386, h: 192, flip: true }, { x: 1492, h: 178 }] },
      { base: 590, trees: [{ x: 1208, h: 208, flip: true }, { x: 1326, h: 226 }, { x: 1440, h: 214, flip: true }] },
    ],
    from: { x: 1340, y: 372 },
  },
];

const pct = (value: number, of: number) => `${(value / of) * 100}%`;

/** A tree standing with its trunk's foot at (x, base). */
function treeBox({ x, h }: Tree, base: number): CSSProperties {
  const w = h * TREE.aspect;
  const top = base - h * TREE.foot;
  return { left: pct(x - w / 2, BOX.w), top: pct(top, BOX.h), width: pct(w, BOX.w), height: pct(h, BOX.h) };
}

/** A heartbeat's path: rising from the farm, arriving level at the gateway. */
function link({ x, y }: { x: number; y: number }) {
  return `M ${x} ${y} Q ${x} ${HEAD.y} ${HEAD.x} ${HEAD.y}`;
}

/**
 * Shared by nearby farms, as a scene: the real gateway tower at the centre
 * and the farms around it, each farm's heartbeats travelling to the one
 * gateway. Decorative; the copy beside it says the same in words.
 */
export function FarmsScene({ className }: { className?: string }) {
  const tree = media.solutionTree;
  const tower = media.gatewayTower;
  // Far farms first, so nearer trees overlap them.
  const rows = FARMS.flatMap((farm) => farm.rows).sort((a, b) => a.base - b.base);

  return (
    <div className={[styles.sceneWrap, className].filter(Boolean).join(" ")} aria-hidden="true">
      <div className={styles.scene}>
        <svg className={styles.sceneGround} viewBox={`0 0 ${BOX.w} ${BOX.h}`} focusable="false">
          {FARMS.map(({ field }, index) => (
            <ellipse key={index} className={styles.field} {...field} />
          ))}
          <ellipse className={styles.towerShadow} cx={TOWER.x} cy={TOWER.base} rx={46} ry={8} />
        </svg>

        <div
          className={styles.sceneItem}
          style={{
            left: pct(TOWER.x - TOWER_W / 2, BOX.w),
            top: pct(TOWER_TOP, BOX.h),
            width: pct(TOWER_W, BOX.w),
            height: pct(TOWER.height, BOX.h),
            zIndex: TOWER.base,
          }}
        >
          <Image src={tower.src} alt="" fill sizes="(min-width: 960px) 6vw, 12vw" />
        </div>

        {rows.flatMap(({ base, trees }) =>
          trees.map((item) => (
            <div
              key={`${base}-${item.x}`}
              className={styles.sceneItem}
              data-flip={item.flip ? "" : undefined}
            data-far={base < FAR ? "" : undefined}
              style={{ ...treeBox(item, base), zIndex: base }}
            >
              <Image src={tree.src} alt="" fill sizes="(min-width: 960px) 12vw, 30vw" />
            </div>
          )),
        )}

        <svg className={styles.sceneLinks} viewBox={`0 0 ${BOX.w} ${BOX.h}`} focusable="false">
          {FARMS.map(({ from }, index) => (
            <g key={index} style={{ "--i": index } as CSSProperties}>
              <path className={styles.link} d={link(from)} />
              <path className={styles.beat} d={link(from)} pathLength={100} />
              <circle className={styles.source} cx={from.x} cy={from.y} r={5} />
            </g>
          ))}
          <circle className={styles.headRing} cx={HEAD.x} cy={HEAD.y} r={14} />
          <circle className={styles.head} cx={HEAD.x} cy={HEAD.y} r={5} />
        </svg>
      </div>
    </div>
  );
}
