"use client";

import Image from "next/image";
import { useRef } from "react";
import { DeviceFrame } from "@/components/ui/DeviceFrame";
import { HeartbeatLine } from "@/components/ui/HeartbeatLine";
import { media } from "@/content/media";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap";
import styles from "./HowItWorks.module.css";

type Step = { place: string; name: string; text: string };

type SignalJourneyProps = {
  steps: readonly [Step, Step, Step];
  /** Labels for the two links: tracker → gateway, gateway → phone. */
  links: readonly [string, string];
};

type Point = { x: number; y: number };

/**
 * Points on each visual, as fractions of the rendered image (measured on the
 * official renders): where the signal leaves the tracker (its cap, which
 * carries the antenna), arrives at and leaves the gateway enclosure, and
 * reaches the phone.
 */
const ANCHOR = {
  trackerOut: { x: 0.62, y: 0.15 },
  gatewayIn: { x: 0.24, y: 0.8 },
  /** The right-hand antenna: the gateway transmits onward from its mast. */
  gatewayOut: { x: 0.86, y: 0.47 },
  gatewayOutStacked: { x: 0.24, y: 0.88 },
  phoneIn: { x: 0, y: 0.32 },
  phoneInStacked: { x: 0, y: 0.18 },
} as const;

/** One heartbeat's journey, shown at film pace; it repeats while in view. */
const CYCLE = 6.2;
/** The rail's distance from the journey's left edge in the stacked layout. */
const RAIL_X = 10;
const CORNER = 18;

const at = (box: DOMRect, origin: DOMRect, fraction: Point): Point => ({
  x: box.left - origin.left + box.width * fraction.x,
  y: box.top - origin.top + box.height * fraction.y,
});

/** A gentle arc, rising between the two points (side-by-side layout). */
function arc(a: Point, b: Point) {
  const dx = b.x - a.x;
  const lift = Math.max(36, Math.abs(dx) * 0.2);
  const top = Math.min(a.y, b.y) - lift;
  return `M${a.x},${a.y} C${a.x + dx * 0.3},${top} ${b.x - dx * 0.3},${top} ${b.x},${b.y}`;
}

/** Out to the rail, down it, and in to the next visual (stacked layout). */
function rail(a: Point, b: Point) {
  const x = RAIL_X;
  return [
    `M${a.x},${a.y}`,
    `H${x + CORNER}`,
    `Q${x},${a.y} ${x},${a.y + CORNER}`,
    `V${b.y - CORNER}`,
    `Q${x},${b.y} ${x + CORNER},${b.y}`,
    `H${b.x}`,
  ].join(" ");
}

/**
 * Tracker → gateway → phone, as one journey. The links draw in as the
 * section scrolls into view; then, while it is in view, a heartbeat leaves
 * the tracker, travels to the gateway, is acknowledged, travels on to the
 * phone and lights the app's status. Geometry follows the real positions
 * of the visuals at every width; motion pauses off-screen and under
 * reduced motion the links are simply drawn.
 */
export function SignalJourney({ steps, links }: SignalJourneyProps) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const container = root.current!;
      const q = gsap.utils.selector(container);
      const svg = container.querySelector<SVGSVGElement>("[data-paths]")!;
      const paths = [...container.querySelectorAll<SVGPathElement>("[data-path]")];
      const labels = q("[data-link-label]") as HTMLElement[];
      const tracker = q("[data-tracker-art]")[0] as HTMLElement;
      const gateway = q("[data-gateway-art]")[0] as HTMLElement;
      const phone = q("[data-phone-art]")[0] as HTMLElement;
      const markers = { pulse: q("[data-pulse]")[0] as HTMLElement, ack: q("[data-ack]")[0] as HTMLElement };

      // --- Geometry: anchors on the real visuals, recomputed on any resize.
      const layout = () => {
        const origin = container.getBoundingClientRect();
        if (origin.width === 0) return;
        const stacked = !window.matchMedia("(min-width: 960px)").matches;
        const trackerBox = tracker.getBoundingClientRect();
        const gatewayBox = gateway.getBoundingClientRect();
        const phoneBox = phone.getBoundingClientRect();

        const a = at(trackerBox, origin, ANCHOR.trackerOut);
        const b = at(gatewayBox, origin, ANCHOR.gatewayIn);
        const c = at(gatewayBox, origin, stacked ? ANCHOR.gatewayOutStacked : ANCHOR.gatewayOut);
        const d = at(phoneBox, origin, stacked ? ANCHOR.phoneInStacked : ANCHOR.phoneIn);

        svg.setAttribute("viewBox", `0 0 ${origin.width} ${origin.height}`);
        paths[0].setAttribute("d", stacked ? rail(a, b) : arc(a, b));
        paths[1].setAttribute("d", stacked ? rail(c, d) : arc(c, d));

        // Labels sit at each link's midpoint: above the arc, or beside the rail.
        paths.forEach((path, index) => {
          const mid = path.getPointAtLength(path.getTotalLength() / 2);
          const label = labels[index];
          label.dataset.layout = stacked ? "rail" : "arc";
          label.style.transform = stacked
            ? `translate(${RAIL_X + 14}px, ${mid.y}px) translateY(-50%)`
            : `translate(${mid.x}px, ${mid.y}px) translate(-50%, -150%)`;
        });

        markers.pulse.style.transform = `translate(${a.x}px, ${a.y}px)`;
        markers.ack.style.transform = `translate(${b.x}px, ${b.y}px)`;
      };
      layout();
      const observer = new ResizeObserver(layout);
      observer.observe(container);
      for (const image of [tracker, gateway, phone]) observer.observe(image);

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        // The links draw in as the journey scrolls into view (scrubbed, so they reverse).
        gsap.fromTo(
          paths,
          { strokeDashoffset: 1 },
          {
            strokeDashoffset: 0,
            ease: "none",
            stagger: 0.35,
            scrollTrigger: { trigger: container, start: "top 80%", end: "top 30%", scrub: true },
          },
        );

        // One heartbeat's journey, repeating while the journey is on screen.
        const dots = [...container.querySelectorAll<SVGGElement>("[data-dot]")];
        const travel = (dot: SVGGElement, path: SVGPathElement) => {
          const state = { t: 0 };
          return gsap.fromTo(
            state,
            { t: 0 },
            {
              t: 1,
              duration: 1.5,
              ease: "power1.inOut",
              onStart: () => gsap.set(dot, { autoAlpha: 1 }),
              onUpdate: () => {
                const length = path.getTotalLength();
                const point = path.getPointAtLength(length * state.t);
                dot.setAttribute("transform", `translate(${point.x} ${point.y})`);
              },
              onComplete: () => gsap.to(dot, { autoAlpha: 0, duration: 0.2 }),
            },
          );
        };

        const loop = gsap.timeline({ repeat: -1, paused: true, defaults: { ease: "power2.out" } });
        gsap.set(dots, { autoAlpha: 0 });
        loop
          // Lub-dub: two soft rings from the cap.
          .fromTo(markers.pulse, { "--ring": 0 }, { "--ring": 1, duration: 1.1 }, 0)
          .fromTo(markers.pulse, { "--ring-2": 0 }, { "--ring-2": 1, duration: 1.1 }, 0.22)
          .add(travel(dots[0], paths[0]), 0.35)
          // The gateway acknowledges.
          .fromTo(markers.ack, { "--ring": 0 }, { "--ring": 1, duration: 1 }, 1.85)
          .fromTo(gateway, { "--lit": 0 }, { "--lit": 1, duration: 0.35, yoyo: true, repeat: 1 }, 1.85)
          .add(travel(dots[1], paths[1]), 2.2)
          // The phone shows the farm's live status.
          .fromTo(phone, { "--lit": 0 }, { "--lit": 1, duration: 0.45, ease: "power1.out" }, 3.7)
          .to(phone, { "--lit": 0, duration: 0.9, ease: "power1.in" }, 5)
          .to({}, { duration: CYCLE - 5.9 }, 5.9);

        const trigger = ScrollTrigger.create({
          trigger: container,
          start: "top 85%",
          end: "bottom 10%",
          onToggle: (self) => (self.isActive ? loop.play() : loop.pause()),
        });

        return () => {
          trigger.kill();
          loop.kill();
        };
      });

      return () => {
        observer.disconnect();
        mm.revert();
      };
    },
    { scope: root },
  );

  const [tracker, gateway, app] = steps;

  return (
    <div ref={root} className={styles.journey}>
      <ol role="list" className={styles.nodes}>
        <li className={styles.node} data-node="tracker">
          <div className={styles.visual}>
            <div className={styles.trackerArt} data-tracker-art="">
              <Image
                src={media.trackerHero.src}
                width={media.trackerHero.width}
                height={media.trackerHero.height}
                alt={media.trackerHero.alt}
                sizes="(min-width: 960px) 12rem, 7rem"
              />
            </div>
          </div>
          <div className={styles.copy}>
            <p className={styles.place}>
              <span className="numeric">01</span>
              {tracker.place}
            </p>
            <h3 className={styles.name}>{tracker.name}</h3>
            <p className={styles.text}>{tracker.text}</p>
            <HeartbeatLine className={styles.beat} animated />
            <p className={styles.linkInline}>
              <span className="visually-hidden">Sends to the gateway over </span>
              {links[0]}
            </p>
          </div>
        </li>

        <li className={styles.node} data-node="gateway">
          <div className={styles.visual}>
            <div className={styles.gatewayArt} data-gateway-art="">
              <Image
                src={media.gatewayHead.src}
                width={media.gatewayHead.width}
                height={media.gatewayHead.height}
                alt={media.gatewayHead.alt}
                sizes="(min-width: 960px) 22rem, 12rem"
              />
            </div>
          </div>
          <div className={styles.copy}>
            <p className={styles.place}>
              <span className="numeric">02</span>
              {gateway.place}
            </p>
            <h3 className={styles.name}>{gateway.name}</h3>
            <p className={styles.text}>{gateway.text}</p>
            <p className={styles.linkInline}>
              <span className="visually-hidden">Sends to the phone over </span>
              {links[1]}
            </p>
          </div>
        </li>

        <li className={styles.node} data-node="app">
          <div className={styles.visual}>
            <div className={styles.phoneArt} data-phone-art="">
              <DeviceFrame screen={media.appHome} sizes="(min-width: 960px) 18rem, 13rem">
                {/* The app's own status: its "All trees protected" card and
                    Live indicator light as the heartbeat arrives. */}
                <span className={styles.statusGlow} aria-hidden="true" />
                <span className={styles.liveGlow} aria-hidden="true" />
              </DeviceFrame>
            </div>
          </div>
          <div className={styles.copy}>
            <p className={styles.place}>
              <span className="numeric">03</span>
              {app.place}
            </p>
            <h3 className={styles.name}>{app.name}</h3>
            <p className={styles.text}>{app.text}</p>
          </div>
        </li>
      </ol>

      {/* The links: drawn paths, travelling signals and their labels. */}
      <svg className={styles.paths} data-paths="" aria-hidden="true" focusable="false">
        <path className={styles.path} data-path="" pathLength={1} />
        <path className={styles.path} data-path="" pathLength={1} />
        {[0, 1].map((index) => (
          <g key={index} data-dot="" className={styles.dot}>
            <circle r="11" className={styles.dotHalo} />
            <circle r="4.5" className={styles.dotCore} />
          </g>
        ))}
      </svg>
      <span className={styles.pulse} data-pulse="" aria-hidden="true" />
      <span className={styles.ack} data-ack="" aria-hidden="true" />
      {links.map((label) => (
        <p key={label} className={styles.linkLabel} data-link-label="">
          <span className="visually-hidden">Sends to the next step over </span>
          {label}
        </p>
      ))}
    </div>
  );
}
