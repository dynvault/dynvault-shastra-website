"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { CalloutFrame, CalloutListener, PartAnchor } from "@/components/three/TrackerModel";
import type { TrackerPart } from "@/components/three/tracker.config";
import styles from "./PartCallouts.module.css";

type PartCalloutsProps = {
  parts: readonly { part: TrackerPart; label: string }[];
  /** Filled with this component's layout function; the 3D scene calls it every frame. */
  listenerRef: RefObject<CalloutListener | null>;
  /** True once the 3D model is driving the callouts. */
  ready: boolean;
};

type Size = { w: number; h: number };
type Slot = { index: number; desired: number; size: Size; start: number };

/** Space between a part's outline and its tag: a short, even leader. */
const gapFor = (frame: CalloutFrame) => Math.min(20, Math.max(10, frame.height * 0.016));
const EDGE = 12;
const SPACING = 10;
/** Tags never go under the fixed header. */
const HEADER_CLEAR = 84;

type Side = "above" | "below";

/**
 * The outermost edge, on one side, of every part whose on-screen rectangle
 * overlaps [left, right] horizontally, so a tag placed beyond it covers none.
 * The labelled part itself counts by its round outline (tighter than its box).
 */
function clearance(frame: CalloutFrame, left: number, right: number, side: Side, self?: PartAnchor) {
  let edge = side === "above" ? Infinity : -Infinity;
  for (const anchor of Object.values(frame.anchors)) {
    if (!anchor || anchor.rect.right < left || anchor.rect.left > right) continue;
    const top = anchor === self ? anchor.rim.top : anchor.rect.top;
    const bottom = anchor === self ? anchor.rim.bottom : anchor.rect.bottom;
    edge = side === "above" ? Math.min(edge, top) : Math.max(edge, bottom);
  }
  return Number.isFinite(edge) ? edge : side === "above" ? frame.bounds.top : frame.bounds.bottom;
}

/** Tag top for a tag of height `h` placed just beyond the parts under [left, right]. */
function tagTop(frame: CalloutFrame, left: number, right: number, side: Side, h: number, gap: number, self?: PartAnchor) {
  const edge = clearance(frame, left, right, side, self);
  return side === "above" ? edge - gap - h : edge + gap;
}

/**
 * Spread slots along one axis so none overlap and all stay within [min, max]:
 * a forward pass pushes overlapping slots apart, a backward pass pulls the
 * row back inside the far edge.
 */
function resolve(slots: Slot[], extent: (s: Size) => number, min: number, max: number) {
  slots.sort((a, b) => a.desired - b.desired);
  let cursor = min;
  for (const slot of slots) {
    slot.start = Math.max(slot.desired - extent(slot.size) / 2, cursor);
    cursor = slot.start + extent(slot.size) + SPACING;
  }
  let limit = max;
  for (let i = slots.length - 1; i >= 0; i--) {
    const slot = slots[i];
    slot.start = Math.min(slot.start, limit - extent(slot.size));
    limit = slot.start - SPACING;
  }
}

/**
 * Callouts for the exploded tracker. Each part gets a dot on its silhouette
 * edge, a short leader and a tag (styled as the v2 hero's pill labels). In landscape each tag sits just
 * above or below its own part (alternating), moved past any larger neighbour
 * it would otherwise cover, and kept inside the visible stage; in portrait,
 * in a column to the right of the assembly. Tags never sit on the model.
 */
export function PartCallouts({ parts, listenerRef, ready }: PartCalloutsProps) {
  const list = useRef<HTMLOListElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const sizes = useRef<Size[]>([]);
  const focused = useRef<TrackerPart | null>(null);
  /** Highest a tag may sit: below the header and the "inside" copy block. */
  const topLimit = useRef(HEADER_CLEAR);

  useEffect(() => {
    if (!ready) return;

    const measure = () => {
      sizes.current = items.current.map((item) => {
        const tag = item?.querySelector<HTMLElement>("[data-tag]");
        return { w: tag?.offsetWidth ?? 0, h: tag?.offsetHeight ?? 0 };
      });
      // The stage's "inside" heading and description share this coordinate
      // space (both are positioned in the stage); tags stay below them.
      const copy = list.current?.parentElement?.querySelector<HTMLElement>("[data-inside]");
      topLimit.current = Math.max(HEADER_CLEAR, copy ? copy.offsetTop + copy.offsetHeight + SPACING : 0);
    };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);

    const place = (frame: CalloutFrame) => {
      const gap = gapFor(frame);
      const above: Slot[] = [];
      const below: Slot[] = [];
      const column: Slot[] = [];

      const top = topLimit.current;
      const bottom = frame.height - EDGE;

      parts.forEach(({ part }, index) => {
        const anchor = frame.anchors[part];
        const size = sizes.current[index];
        if (!anchor || !size) return;
        if (frame.layout === "column") {
          column.push({ index, desired: anchor.y, size, start: 0 });
          return;
        }
        // Alternate sides, but use the other side when this one has no room
        // between the parts and the copy above / the bottom of the screen.
        const span: [number, number] = [anchor.x - size.w / 2 - SPACING, anchor.x + size.w / 2 + SPACING];
        const fits = (side: Side) => {
          const y = tagTop(frame, span[0], span[1], side, size.h, gap, anchor);
          return side === "above" ? y >= top : y + size.h <= bottom;
        };
        const preferred: Side = index % 2 === 0 ? "above" : "below";
        const other: Side = preferred === "above" ? "below" : "above";
        const side = fits(preferred) || !fits(other) ? preferred : other;
        (side === "above" ? above : below).push({ index, desired: anchor.x, size, start: 0 });
      });

      const width = (s: Size) => s.w;
      const height = (s: Size) => s.h;
      resolve(above, width, EDGE, frame.width - EDGE);
      resolve(below, width, EDGE, frame.width - EDGE);
      resolve(column, height, top, bottom);

      const draw = (slot: Slot, side: Side | "right") => {
        const item = items.current[slot.index];
        const anchor = frame.anchors[parts[slot.index].part];
        if (!item || !anchor) return;
        const { w, h } = slot.size;

        let tagX: number, tagY: number, toX: number, toY: number, fromX: number, fromY: number;
        if (side === "right") {
          tagX = Math.min(frame.bounds.right + gap, frame.width - EDGE - w);
          tagY = slot.start;
          [fromX, fromY] = [anchor.right, anchor.y];
          [toX, toY] = [tagX, tagY + h / 2];
        } else {
          tagX = slot.start;
          // Just beyond every part under the tag (e.g. the antenna's tag
          // clears the larger cap beside it), kept inside the visible stage.
          tagY = tagTop(frame, tagX - SPACING, tagX + w + SPACING, side, h, gap, anchor);
          tagY = Math.min(Math.max(tagY, top), bottom - h);
          [fromX, fromY] = [anchor.x, side === "above" ? anchor.above : anchor.below];
          [toX, toY] = [tagX + w / 2, side === "above" ? tagY + h : tagY];
        }

        const length = Math.hypot(toX - fromX, toY - fromY);
        const angle = Math.atan2(toY - fromY, toX - fromX);
        const [dot, leader, tag] = item.children as unknown as HTMLElement[];
        dot.style.transform = `translate3d(${fromX.toFixed(1)}px, ${fromY.toFixed(1)}px, 0)`;
        leader.style.transform = `translate3d(${fromX.toFixed(1)}px, ${fromY.toFixed(1)}px, 0) rotate(${angle.toFixed(4)}rad) scaleX(${length.toFixed(1)})`;
        tag.style.transform = `translate3d(${tagX.toFixed(1)}px, ${tagY.toFixed(1)}px, 0)`;
      };

      // The inspected part's label comes forward; set only when it changes.
      if (frame.focus !== focused.current) {
        focused.current = frame.focus;
        if (frame.focus) list.current?.setAttribute("data-focus", "");
        else list.current?.removeAttribute("data-focus");
        parts.forEach(({ part }, index) => items.current[index]?.toggleAttribute("data-focused", part === frame.focus));
      }

      above.forEach((slot) => draw(slot, "above"));
      below.forEach((slot) => draw(slot, "below"));
      column.forEach((slot) => draw(slot, "right"));
    };

    listenerRef.current = place;
    return () => {
      listenerRef.current = null;
      window.removeEventListener("resize", measure);
    };
  }, [ready, parts, listenerRef]);

  return (
    <ol
      ref={list}
      role="list"
      className={styles.callouts}
      data-ready={ready || undefined}
      data-callouts=""
      aria-hidden="true"
    >
      {parts.map((item, index) => (
        <li
          key={item.part}
          ref={(element) => {
            items.current[index] = element;
          }}
          className={styles.callout}
          data-label=""
        >
          <span className={styles.dot} />
          <span className={styles.leader} />
          <span className={styles.tag} data-tag="">
            {item.label}
          </span>
        </li>
      ))}
    </ol>
  );
}
