import Image from "next/image";
import type { CSSProperties } from "react";
import { media } from "@/content/media";
import styles from "./GatewayShowcase.module.css";

/** The tree render (farm-tree.webp, 1200 × 1524): its trunk meets the soil at 95% down. */
const TREE = { aspect: 1200 / 1524, foot: 0.95 } as const;
/** The tower render (gateway-tower-scene.webp, 411 × 2400): the plinth's foot is 91.7% down. */
const TOWER_RENDER = { aspect: 411 / 2400, foot: 0.917, head: 0.09, headX: 0.33 } as const;

type Point = { x: number; y: number };
/** tone: one of a few slight shade variations, so a grove is not one tree repeated. */
type Tree = { x: number; h: number; flip?: boolean; tone: number };
type Farm = {
  /** The field: an ellipse on the ground, seen in perspective. */
  field: { cx: number; cy: number; rx: number; ry: number };
  /** Rows from back to front, each at its own ground line. */
  rows: { base: number; trees: Tree[] }[];
  /** Where the farm's heartbeats leave, above its canopy. */
  from: Point;
};
type Layout = {
  /** The coordinate box; everything else is placed in it. */
  box: { w: number; h: number };
  /** The tower: its centre, the ground line under its plinth, and its height. */
  tower: { x: number; base: number; height: number };
  /** Rows standing further back than this are the far farms (see data-far). */
  far: number;
  /** Radius of the connection points, in box units (about 3px as drawn). */
  dot: number;
  farms: Farm[];
};

/**
 * A grove: trees placed about its centre, back row first. Each tree may sit
 * a little off its row's line (dy), as planted trees do; mirroring and
 * shade alternate along the grove.
 */
function grove(cx: number, rows: { base: number; trees: [dx: number, h: number, dy?: number][] }[]): Farm["rows"] {
  let count = 0;
  return rows.flatMap(({ base, trees }) =>
    trees.map(([dx, h, dy = 0]) => {
      count += 1;
      return { base: base + dy, trees: [{ x: cx + dx, h, flip: count % 2 === 1, tone: count % 3 }] };
    }),
  );
}

/** A farm further back: smaller, higher on the page. */
function farFarm(cx: number): Farm {
  return {
    field: { cx, cy: 574, rx: 148, ry: 24 },
    rows: grove(cx, [
      { base: 560, trees: [[-72, 120, 2], [-2, 134, -3], [66, 126]] },
      { base: 584, trees: [[-38, 146, -2], [37, 140, 3]] },
    ]),
    from: { x: cx, y: 404 },
  };
}

/** A near farm: larger, on the front ground line. */
function nearFarm(cx: number): Farm {
  return {
    field: { cx, cy: 888, rx: 222, ry: 42 },
    rows: grove(cx, [
      { base: 860, trees: [[-112, 214, 3], [-4, 236, -4], [104, 224, 1]] },
      { base: 908, trees: [[-60, 262, -3], [55, 252, 4]] },
    ]),
    from: { x: cx, y: 604 },
  };
}

/**
 * Wide screens: a landscape, the tower tall at the centre and four farms
 * evenly spaced across it, the two beyond the tower set well back. The near
 * farms start lower and further out, so the curves nest and never cross.
 */
const WIDE_CENTRE = 690;
const WIDE_STEP = 232;
const WIDE: Layout = {
  box: { w: 1380, h: 980 },
  tower: { x: WIDE_CENTRE, base: 918, height: 960 },
  far: 700,
  dot: 4.5,
  farms: [
    farFarm(WIDE_CENTRE - WIDE_STEP),
    farFarm(WIDE_CENTRE + WIDE_STEP),
    nearFarm(WIDE_CENTRE - 2 * WIDE_STEP),
    nearFarm(WIDE_CENTRE + 2 * WIDE_STEP),
  ],
};

/**
 * Phones: one calm ground line, the tower at the left and three farms
 * beside it, each a small grove on its own field. Every heartbeat leaves at
 * the same height, so the curves nest one inside the other.
 */
const NARROW_BASE = 680;
const narrowFarm = (cx: number): Farm => ({
  field: { cx, cy: NARROW_BASE + 6, rx: 76, ry: 14 },
  rows: grove(cx, [{ base: NARROW_BASE, trees: [[-24, 146, -2], [22, 154, 2]] }]),
  from: { x: cx, y: 510 },
});
const NARROW: Layout = {
  box: { w: 700, h: 730 },
  tower: { x: 100, base: 700, height: 690 },
  far: 0,
  dot: 6,
  farms: [narrowFarm(276), narrowFarm(446), narrowFarm(616)],
};

const pct = (value: number, of: number) => `${(value / of) * 100}%`;

/**
 * One composition of the scene: the ground, the tower, the trees (far rows
 * first, so nearer trees overlap them) and the heartbeat lines on top.
 */
function Scene({
  layout,
  className,
  sizes,
  name,
}: {
  layout: Layout;
  className: string;
  sizes: { tower: string; tree: string };
  /** Distinguishes this composition's SVG filter id on the page. */
  name: string;
}) {
  const glowFilter = `farms-glow-${name}`;
  const grassFill = `farms-grass-${name}`;
  const soilFill = `farms-soil-${name}`;
  const { box, tower } = layout;
  const towerW = tower.height * TOWER_RENDER.aspect;
  const towerTop = tower.base - TOWER_RENDER.foot * tower.height;
  /** The gateway on the tower's head, where every farm's heartbeat arrives. */
  const head = { x: tower.x - towerW / 2 + TOWER_RENDER.headX * towerW, y: towerTop + TOWER_RENDER.head * tower.height };
  const link = ({ x, y }: Point) => `M ${x} ${y} Q ${x} ${head.y} ${head.x} ${head.y}`;
  const rows = layout.farms.flatMap((farm) => farm.rows).sort((a, b) => a.base - b.base);

  const treeBox = ({ x, h }: Tree, base: number): CSSProperties => {
    const w = h * TREE.aspect;
    return {
      left: pct(x - w / 2, box.w),
      top: pct(base - h * TREE.foot, box.h),
      width: pct(w, box.w),
      height: pct(h, box.h),
      zIndex: base,
    };
  };

  return (
    <div className={`${styles.scene} ${className}`} style={{ aspectRatio: `${box.w} / ${box.h}` }}>
      {/* The ground: each farm a soft patch of grass fading into the page,
          and a patch of bare soil where the tower stands. */}
      <svg className={styles.sceneGround} viewBox={`0 0 ${box.w} ${box.h}`} focusable="false">
        <defs>
          <radialGradient id={grassFill}>
            <stop offset="0" className={styles.grassCore} />
            <stop offset="0.6" className={styles.grassMid} />
            <stop offset="1" className={styles.grassEdge} />
          </radialGradient>
          <radialGradient id={soilFill}>
            <stop offset="0" className={styles.soilCore} />
            <stop offset="0.55" className={styles.soilMid} />
            <stop offset="1" className={styles.soilEdge} />
          </radialGradient>
        </defs>
        {layout.farms.map(({ field }, index) => (
          <ellipse key={index} fill={`url(#${grassFill})`} {...field} />
        ))}
        <ellipse fill={`url(#${soilFill})`} cx={tower.x} cy={tower.base} rx={towerW * 0.85} ry={towerW * 0.16} />
      </svg>

      <div
        className={styles.sceneItem}
        style={{
          left: pct(tower.x - towerW / 2, box.w),
          top: pct(towerTop, box.h),
          width: pct(towerW, box.w),
          height: pct(tower.height, box.h),
          zIndex: tower.base,
        }}
      >
        <Image src={media.gatewayTowerScene.src} alt="" fill sizes={sizes.tower} />
      </div>

      {rows.flatMap(({ base, trees }) =>
        trees.map((item) => (
          <div
            key={`${base}-${item.x}`}
            className={styles.sceneItem}
            data-flip={item.flip ? "" : undefined}
            data-tone={item.tone}
            data-far={base < layout.far ? "" : undefined}
            style={treeBox(item, base)}
          >
            <Image src={media.farmTree.src} alt="" fill sizes={sizes.tree} />
          </div>
        )),
      )}

      {/* Each farm's link: a light grey track that green fills to the
          gateway, farm by farm, with a soft glow only at its moving tip (an
          SVG filter, since browsers do not all blur SVG shapes from CSS). */}
      <svg className={styles.sceneLinks} viewBox={`0 0 ${box.w} ${box.h}`} focusable="false">
        <defs>
          <filter id={glowFilter} filterUnits="userSpaceOnUse" x="0" y="0" width={box.w} height={box.h}>
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>
        {layout.farms.map(({ from }, index) => (
          <g key={index} style={{ "--i": index } as CSSProperties}>
            <path className={styles.link} d={link(from)} />
            <path
              className={`${styles.flow} ${styles.glow}`}
              d={link(from)}
              pathLength={1}
              filter={`url(#${glowFilter})`}
            />
            <path className={styles.flow} d={link(from)} pathLength={1} />
          </g>
        ))}
        {/* Connection points, as in How it works: one where each farm's link
            leaves, and one at the gateway, where every link arrives. */}
        {layout.farms.map(({ from }, index) => (
          <circle key={index} className={styles.end} cx={from.x} cy={from.y} r={layout.dot} />
        ))}
        <circle className={styles.end} cx={head.x} cy={head.y} r={layout.dot} />
      </svg>
    </div>
  );
}

/**
 * One gateway, multiple farms, as a scene: the real gateway tower at the centre
 * and the farms around it, each farm's heartbeats travelling to the one
 * gateway. A landscape on wider screens, a portrait on phones (only the one
 * shown loads its images). Decorative; the heading says the same in words.
 */
export function FarmsScene({ className }: { className?: string }) {
  return (
    <div className={[styles.sceneWrap, className].filter(Boolean).join(" ")} aria-hidden="true">
      <Scene layout={WIDE} name="wide" className={styles.sceneWide} sizes={{ tower: "7vw", tree: "12vw" }} />
      <Scene layout={NARROW} name="narrow" className={styles.sceneNarrow} sizes={{ tower: "16vw", tree: "24vw" }} />
    </div>
  );
}
