import Image from "next/image";
import type { CSSProperties } from "react";
import { groves, media, towerGround } from "@/content/media";
import styles from "./GatewayShowcase.module.css";

/** The tower render (gateway-tower-clean.webp, 411 × 2400): the plinth's foot is 91.7% down. */
const TOWER_RENDER = { aspect: 411 / 2400, foot: 0.917, head: 0.09, headX: 0.33 } as const;

type Point = { x: number; y: number };
/** A farm: a real grove on its own ground (scripts/tree/render_groves.py), no two alike. */
type Farm = {
  image: { src: string; width: number; height: number };
  /** Its centre, the lowest edge of its ground, and its width, in box units. */
  cx: number;
  bottom: number;
  width: number;
  /** Further back: seen through a little air (data-far). */
  far?: boolean;
};
type Layout = {
  /** The coordinate box; everything else is placed in it. */
  box: { w: number; h: number };
  /** The tower: its centre, the ground line under its plinth, and its height. */
  tower: { x: number; base: number; height: number };
  /** The width of the ground under the tower. */
  soil: number;
  /** Radius of the connection points, in box units (about 3px as drawn). */
  dot: number;
  farms: Farm[];
};

/**
 * Wide screens: a landscape, the tower tall at the centre and four farms
 * spaced evenly about it, the two beyond it set well back. The near farms
 * stand lower and further out, so the curves nest and never cross.
 */
const WIDE: Layout = {
  box: { w: 1380, h: 980 },
  tower: { x: 690, base: 918, height: 960 },
  soil: 250,
  dot: 4.5,
  farms: [
    { image: groves[2], cx: 470, bottom: 596, width: 336, far: true },
    { image: groves[3], cx: 910, bottom: 596, width: 336, far: true },
    { image: groves[0], cx: 262, bottom: 952, width: 524 },
    { image: groves[1], cx: 1118, bottom: 952, width: 524 },
  ],
};

/**
 * Phones: the tower at the left, two farms set back and one large in front.
 * The near farm's curve rises between the far two.
 */
const NARROW: Layout = {
  box: { w: 700, h: 730 },
  tower: { x: 92, base: 690, height: 680 },
  soil: 180,
  dot: 6,
  farms: [
    { image: groves[2], cx: 322, bottom: 440, width: 226, far: true },
    { image: groves[3], cx: 586, bottom: 440, width: 226, far: true },
    { image: groves[0], cx: 454, bottom: 722, width: 440 },
  ],
};

const pct = (value: number, of: number) => `${(value / of) * 100}%`;

/**
 * One composition of the scene: the tower on its ground, the farms (nearer
 * ones over those behind) and the heartbeat lines on top.
 */
function Scene({
  layout,
  className,
  sizes,
  name,
}: {
  layout: Layout;
  className: string;
  sizes: { tower: string; farm: string };
  /** Distinguishes this composition's SVG filter id on the page. */
  name: string;
}) {
  const glowFilter = `farms-glow-${name}`;
  const { box, tower } = layout;
  const towerW = tower.height * TOWER_RENDER.aspect;
  const towerTop = tower.base - TOWER_RENDER.foot * tower.height;
  /** The gateway on the tower's head, where every farm's heartbeat arrives. */
  const head = { x: tower.x - towerW / 2 + TOWER_RENDER.headX * towerW, y: towerTop + TOWER_RENDER.head * tower.height };
  const link = ({ x, y }: Point) => `M ${x} ${y} Q ${x} ${head.y} ${head.x} ${head.y}`;
  const heightOf = ({ image, width }: Pick<Farm, "image" | "width">) => (width * image.height) / image.width;
  /** Where a farm's heartbeats leave: just above its canopy. */
  const from = (farm: Farm): Point => ({ x: farm.cx, y: farm.bottom - heightOf(farm) - 12 });

  const place = (image: Farm["image"], cx: number, bottom: number, width: number, zIndex: number): CSSProperties => {
    const height = heightOf({ image, width });
    return {
      left: pct(cx - width / 2, box.w),
      top: pct(bottom - height, box.h),
      width: pct(width, box.w),
      height: pct(height, box.h),
      zIndex,
    };
  };
  const soil = towerGround;

  return (
    <div className={`${styles.scene} ${className}`} style={{ aspectRatio: `${box.w} / ${box.h}` }}>
      {/* The ground the tower stands on: its plinth meets it at the middle. */}
      <div
        className={styles.sceneItem}
        style={place(soil, tower.x, tower.base + heightOf({ image: soil, width: layout.soil }) * 0.42, layout.soil, 0)}
      >
        <Image src={soil.src} alt="" fill sizes={sizes.farm} />
      </div>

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
        <Image src={media.gatewayTower.src} alt="" fill sizes={sizes.tower} />
      </div>

      {layout.farms.map((farm) => (
        <div
          key={farm.image.src}
          className={styles.sceneItem}
          data-far={farm.far ? "" : undefined}
          style={place(farm.image, farm.cx, farm.bottom, farm.width, farm.bottom)}
        >
          <Image src={farm.image.src} alt="" fill sizes={sizes.farm} />
        </div>
      ))}

      {/* Each farm's link: a light grey track that green fills to the
          gateway, farm by farm, with a soft glow only at its moving tip (an
          SVG filter, since browsers do not all blur SVG shapes from CSS). */}
      <svg className={styles.sceneLinks} viewBox={`0 0 ${box.w} ${box.h}`} focusable="false">
        <defs>
          <filter id={glowFilter} filterUnits="userSpaceOnUse" x="0" y="0" width={box.w} height={box.h}>
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>
        {layout.farms.map((farm, index) => (
          <g key={index} style={{ "--i": index } as CSSProperties}>
            <path className={styles.link} d={link(from(farm))} />
            <path
              className={`${styles.flow} ${styles.glow}`}
              d={link(from(farm))}
              pathLength={1}
              filter={`url(#${glowFilter})`}
            />
            <path className={styles.flow} d={link(from(farm))} pathLength={1} />
          </g>
        ))}
        {/* Connection points, as in How it works: one where each farm's link
            leaves, and one at the gateway, where every link arrives. */}
        {layout.farms.map((farm, index) => (
          <circle key={index} className={styles.end} cx={from(farm).x} cy={from(farm).y} r={layout.dot} />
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
      <Scene layout={WIDE} name="wide" className={styles.sceneWide} sizes={{ tower: "7vw", farm: "(min-width: 1200px) 27vw, 38vw" }} />
      <Scene layout={NARROW} name="narrow" className={styles.sceneNarrow} sizes={{ tower: "16vw", farm: "62vw" }} />
    </div>
  );
}
