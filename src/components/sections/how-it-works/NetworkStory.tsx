"use client";

import Image from "next/image";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { DeviceFrame } from "@/components/ui/DeviceFrame";
import { media } from "@/content/media";
import styles from "./HowItWorks.module.css";
import { NETWORK_TREE_ASPECT, networkTreeFrame } from "@/components/three/tree/networkTree.framing";
import { NetworkTree } from "./NetworkTree";

type Step = { place: string; name: string; text: string };

type NetworkStoryProps = {
  steps: readonly Step[];
  heading: ReactNode;
};

type Point = { x: number; y: number };

/**
 * Where a link meets a visual. `box`: a point of the visual's rendered box
 * (fractions), leaving in direction `dx, dy`. `lens`: the point on the
 * magnifier's rim that faces the other end of the link, leaving outwards.
 * `rim`: a fixed point on the magnifier's rim, at `angle` degrees (0 is
 * right, 90 is down), leaving outwards.
 */
type Anchor =
  | { kind: "box"; x: number; y: number; dx: number; dy: number }
  | { kind: "lens" }
  | { kind: "rim"; angle: number };

const box = (x: number, y: number, dx: number, dy: number): Anchor => ({ kind: "box", x, y, dx, dy });
const LENS: Anchor = { kind: "lens" };
const rim = (angle: number): Anchor => ({ kind: "rim", angle });

/**
 * Where the links meet the visuals: the tracker's cap on the trunk (the
 * Solution section's 3D tree, framed whole so its installation point lands
 * here; see networkTree.framing); measured on the images: the gateway enclosure's left side, the tip of its
 * right-hand antenna, the top of its tallest antenna and the foot of its
 * mast; the phone's edges.
 */
const TRUNK = networkTreeFrame(NETWORK_TREE_ASPECT).cap;
const ENCLOSURE = { x: 0.23, y: 0.85 };
const ANTENNA_SIDE = { x: 0.94, y: 0.47 };
const ANTENNA_TOP = { x: 0.71, y: 0.02 };
const MAST_FOOT = { x: 0.5, y: 0.99 };

type Layout = "stage" | "zigzag" | "column";

/** The three links (tree → lens, lens → gateway, gateway → phone) per layout. */
const LINKS: Record<Layout, readonly [Anchor, Anchor][]> = {
  // Desktop: one rising diagonal, left to right.
  stage: [
    // The trunk and the lens sit level, so the link enters the lens at its
    // lower left: a curve like the others rather than a straight line.
    [box(TRUNK.x, TRUNK.y, 1, 0), rim(140)],
    [LENS, box(ENCLOSURE.x, ENCLOSURE.y, -1, 0)],
    [box(ANTENNA_SIDE.x, ANTENNA_SIDE.y, 1, -0.4), box(0, 0.45, -1, 0)],
  ],
  // Tablet: visuals alternate sides; links cross between the rows.
  zigzag: [
    [box(TRUNK.x, TRUNK.y, 1, 0), LENS],
    [LENS, box(ANTENNA_TOP.x, ANTENNA_TOP.y, 0, -1)],
    [box(MAST_FOOT.x, MAST_FOOT.y, 0, 1), box(0.5, 0, 0, -1)],
  ],
  // Phone: every visual in the left column, links run down it.
  column: [
    [box(TRUNK.x, TRUNK.y, 1, 0.6), LENS],
    [LENS, box(ANTENNA_TOP.x, ANTENNA_TOP.y, 0, -1)],
    [box(MAST_FOOT.x, MAST_FOOT.y, 0, 1), box(0.5, 0, 0, -1)],
  ],
};

type End = { point: Point; out: Point };

function resolve(anchor: Anchor, rect: DOMRect, origin: DOMRect, toward: Point): End {
  if (anchor.kind === "box") {
    const length = Math.hypot(anchor.dx, anchor.dy) || 1;
    return {
      point: { x: rect.left - origin.left + rect.width * anchor.x, y: rect.top - origin.top + rect.height * anchor.y },
      out: { x: anchor.dx / length, y: anchor.dy / length },
    };
  }
  const radius = rect.width / 2;
  const center = { x: rect.left - origin.left + radius, y: rect.top - origin.top + rect.height / 2 };
  if (anchor.kind === "rim") {
    const angle = (anchor.angle * Math.PI) / 180;
    const out = { x: Math.cos(angle), y: Math.sin(angle) };
    return { point: { x: center.x + out.x * radius, y: center.y + out.y * radius }, out };
  }
  const length = Math.hypot(toward.x - center.x, toward.y - center.y) || 1;
  const out = { x: (toward.x - center.x) / length, y: (toward.y - center.y) / length };
  return { point: { x: center.x + out.x * radius, y: center.y + out.y * radius }, out };
}

const centerOf = (rect: DOMRect, origin: DOMRect): Point => ({
  x: rect.left - origin.left + rect.width / 2,
  y: rect.top - origin.top + rect.height / 2,
});

const fixed = (value: number) => value.toFixed(1);

/** A smooth curve leaving each end along its own direction. */
function curve(a: End, b: End) {
  const reach = Math.hypot(b.point.x - a.point.x, b.point.y - a.point.y) * 0.42;
  const c1 = { x: a.point.x + a.out.x * reach, y: a.point.y + a.out.y * reach };
  const c2 = { x: b.point.x + b.out.x * reach, y: b.point.y + b.out.y * reach };
  return `M${fixed(a.point.x)},${fixed(a.point.y)} C${fixed(c1.x)},${fixed(c1.y)} ${fixed(c2.x)},${fixed(c2.y)} ${fixed(b.point.x)},${fixed(b.point.y)}`;
}

/** The fixed end of a link, used to aim a lens end at it. */
function aim(anchor: Anchor, rect: DOMRect, origin: DOMRect): Point {
  return anchor.kind === "lens" ? centerOf(rect, origin) : resolve(anchor, rect, origin, { x: 0, y: 0 }).point;
}

/** Seconds for the green to fill one link; the next starts as it arrives. */
const FLOW_SECONDS = 1.5;

/**
 * The network as one visual story: tree → tracker in its trunk (shown in a
 * magnifier) → gateway → phone. Geometry is computed only when the layout
 * changes: each link is drawn between the real positions of its two
 * visuals, so the lines end exactly on them at every size. Motion is CSS:
 * each link is a light grey track that green fills from end to end,
 * one link after the next like water through a pipe; under reduced motion
 * the links are simply green.
 */
export function NetworkStory({ steps, heading }: NetworkStoryProps) {
  const board = useRef<HTMLDivElement>(null);
  const glowFilter = `${useId()}-glow`;

  useEffect(() => {
    const root = board.current;
    if (!root) return;
    const nodes = [...root.querySelectorAll<HTMLElement>("[data-node]")];
    const paths = [...root.querySelectorAll<SVGPathElement>("[data-link]")];
    const flows = [...root.querySelectorAll<SVGPathElement>("[data-flow]")];
    const glows = [...root.querySelectorAll<SVGPathElement>("[data-glow]")];
    const ends = [...root.querySelectorAll<SVGCircleElement>("[data-end]")];
    const origin = root.querySelector<HTMLElement>("[data-stage]")!;
    const svg = root.querySelector<SVGSVGElement>("[data-links]")!;

    const layout = () => {
      const frame = origin.getBoundingClientRect();
      if (frame.width === 0) return;
      const mode = (getComputedStyle(root).getPropertyValue("--layout").trim() || "column") as Layout;
      const links = LINKS[mode] ?? LINKS.column;
      svg.setAttribute("viewBox", `0 0 ${fixed(frame.width)} ${fixed(frame.height)}`);

      paths.forEach((path, index) => {
        const fromRect = nodes[index].getBoundingClientRect();
        const toRect = nodes[index + 1].getBoundingClientRect();
        const [fromAnchor, toAnchor] = links[index];
        const a = resolve(fromAnchor, fromRect, frame, aim(toAnchor, toRect, frame));
        const b = resolve(toAnchor, toRect, frame, aim(fromAnchor, fromRect, frame));
        const d = curve(a, b);
        path.setAttribute("d", d);
        flows[index].setAttribute("d", d);
        glows[index].setAttribute("d", d);
        for (const [end, at] of [
          [ends[index * 2], a.point],
          [ends[index * 2 + 1], b.point],
        ] as const) {
          end.setAttribute("cx", fixed(at.x));
          end.setAttribute("cy", fixed(at.y));
        }
      });
      root.dataset.ready = "";
    };

    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(origin);
    for (const node of nodes) observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const links = steps.slice(0, -1);

  return (
    <div ref={board} className={`container ${styles.board}`}>
      <div className={styles.stage} data-stage="">
        {heading}

        <ol role="list" className={styles.nodes}>
          {steps.map((step, index) => (
            <li key={step.name} className={styles.node} data-step={index}>
              <div className={styles.visual}>
                {index === 0 ? (
                  <NetworkTree />
                ) : index === 1 ? (
                  <div className={styles.lens} data-node="">
                    <Image
                      className={styles.lensImage}
                      src={media.trackerInTrunk.src}
                      width={media.trackerInTrunk.width}
                      height={media.trackerInTrunk.height}
                      alt={media.trackerInTrunk.alt}
                      sizes="(min-width: 1240px) 20vw, (min-width: 640px) 34vw, 46vw"
                    />
                  </div>
                ) : index === 2 ? (
                  <Image
                    className={styles.gatewayImage}
                    data-node=""
                    src={media.gatewayHead.src}
                    width={media.gatewayHead.width}
                    height={media.gatewayHead.height}
                    alt={media.gatewayHead.alt}
                    sizes="(min-width: 1240px) 16vw, (min-width: 640px) 30vw, 40vw"
                  />
                ) : (
                  <div className={styles.phone} data-node="">
                    <DeviceFrame screen={media.appHome} sizes="(min-width: 1240px) 17vw, (min-width: 640px) 28vw, 40vw" />
                  </div>
                )}
              </div>
              <div className={styles.caption}>
                <p className={styles.place}>
                  <span className={`${styles.index} numeric`}>{String(index + 1).padStart(2, "0")}</span>
                  <span className={styles.dash} aria-hidden="true" />
                  {step.place}
                </p>
                <h3 className={styles.name}>{step.name}</h3>
                <p className={styles.text}>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>

        {/* The links: light grey tracks that green flows along, with
            small connection points, measured to the visuals. */}
        <svg className={styles.links} data-links="" aria-hidden="true" focusable="false">
          {links.map((step) => (
            <path key={step.name} className={styles.link} data-link="" />
          ))}
          {/* A soft glow under each flow, filling in step with it. An SVG
              filter, since browsers do not all blur SVG shapes from CSS. */}
          <defs>
            <filter id={glowFilter} filterUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
              <feGaussianBlur stdDeviation="3" />
            </filter>
          </defs>
          {links.map((step, index) => (
            <path
              key={`${step.name}-glow`}
              className={`${styles.flow} ${styles.glow}`}
              data-glow=""
              filter={`url(#${glowFilter})`}
              pathLength={1}
              style={{ animationDelay: `${index * FLOW_SECONDS}s` }}
            />
          ))}
          {links.map((step, index) => (
            <path
              key={`${step.name}-flow`}
              className={styles.flow}
              data-flow=""
              pathLength={1}
              style={{ animationDelay: `${index * FLOW_SECONDS}s` }}
            />
          ))}
          {links.flatMap((step) => [
            <circle key={`${step.name}-a`} className={styles.end} data-end="" r="3" />,
            <circle key={`${step.name}-b`} className={styles.end} data-end="" r="3" />,
          ])}
        </svg>
      </div>
    </div>
  );
}
