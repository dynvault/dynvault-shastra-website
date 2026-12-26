"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { createInteraction, PITCH_LIMIT, type TrackerPart } from "./tracker.config";

/** Radians of turn per pixel dragged. */
const YAW_PER_PX = 0.0085;
const PITCH_PER_PX = 0.0065;
/** Movement under this (px) is a tap, not a drag. */
const TAP_SLOP = 6;
const TAU = Math.PI * 2;
/**
 * A hovered part stays named this long after the pointer slips off it, so
 * the thread grooves or a thin edge passing under a still pointer do not
 * flicker the highlight. Moving onto another part switches at once.
 */
const HOVER_GRACE_MS = 160;

type Ndc = { x: number; y: number };

/** What the scene needs from the pointer this frame. */
export type InspectionView = {
  /** Orbit targets (radians). */
  yaw: number;
  pitch: number;
  /** The part being inspected: hovered (mouse, pen) or tapped (touch). */
  focus: TrackerPart | null;
  dragging: boolean;
  /** Time since the last drag or tap (ms). */
  idleMs: number;
  /** Whole turns removed from the yaw this frame (on leaving the view). */
  unwound: number;
};

/**
 * Drag to turn the exploded tracker; hover (mouse, pen) or tap (touch) to
 * pick a part. Listens on the canvas and only reacts while the scene reports
 * the exploded view as active, so scrolling and the pinned story are
 * untouched before that. Touch keeps vertical panning for the page
 * (touch-action: pan-y in CSS): a horizontal swipe turns the tracker, a
 * vertical one scrolls.
 *
 * `step` runs once per frame from the scene: it applies inertia, resolves a
 * pending tap and the hover with the scene's `pick`, and eases the view home
 * once the exploded view is left.
 */
export function useTrackerInteraction(element: HTMLElement) {
  const stateRef = useRef(createInteraction());
  const viewRef = useRef<InspectionView>({ yaw: 0, pitch: 0, focus: null, dragging: false, idleMs: Infinity, unwound: 0 });
  const hoverRef = useRef<{ part: TrackerPart | null; seen: number }>({ part: null, seen: 0 });

  useEffect(() => {
    const s = stateRef.current;

    let pointerId: number | null = null;
    let start = { x: 0, y: 0 };
    let last = { x: 0, y: 0, t: 0 };
    let moved = false;

    const toNdc = (event: PointerEvent): Ndc => {
      const rect = element.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        y: -(((event.clientY - rect.top) / rect.height) * 2 - 1),
      };
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "touch") {
        s.hovering = true;
        s.ndc = toNdc(event);
      }
      if (event.pointerId !== pointerId) return;
      if (!moved && Math.hypot(event.clientX - start.x, event.clientY - start.y) < TAP_SLOP) return;
      if (!moved) {
        moved = true;
        s.dragging = true;
        s.selected = null;
      }
      const dx = event.clientX - last.x;
      const dy = event.clientY - last.y;
      // Touch turns only around the vertical: its vertical motion belongs to the page.
      const turnsPitch = event.pointerType !== "touch";
      s.yaw += dx * YAW_PER_PX;
      if (turnsPitch) s.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, s.pitch + dy * PITCH_PER_PX));
      // Smoothed velocity, carried as inertia on release.
      const dt = Math.max(1, event.timeStamp - last.t) / 1000;
      s.velocity.yaw = s.velocity.yaw * 0.6 + ((dx * YAW_PER_PX) / dt) * 0.4;
      s.velocity.pitch = turnsPitch ? s.velocity.pitch * 0.6 + ((dy * PITCH_PER_PX) / dt) * 0.4 : 0;
      last = { x: event.clientX, y: event.clientY, t: event.timeStamp };
      s.lastInput = performance.now();
    };

    const onDown = (event: PointerEvent) => {
      if (!s.active || pointerId !== null || (event.pointerType === "mouse" && event.button !== 0)) return;
      pointerId = event.pointerId;
      start = { x: event.clientX, y: event.clientY };
      last = { x: event.clientX, y: event.clientY, t: event.timeStamp };
      moved = false;
      s.velocity.yaw = s.velocity.pitch = 0;
      element.setPointerCapture(event.pointerId);
      // No text selection while turning the model.
      if (event.pointerType === "mouse") event.preventDefault();
    };

    const finish = (event: PointerEvent, cancelled: boolean) => {
      if (event.pointerId !== pointerId) return;
      pointerId = null;
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
      // The pointer paused before release, or the browser took the gesture: no inertia.
      if (cancelled || event.timeStamp - last.t > 80) s.velocity.yaw = s.velocity.pitch = 0;
      if (!moved && !cancelled && event.pointerType === "touch") s.tap = toNdc(event);
      s.dragging = false;
      s.lastInput = performance.now();
    };

    const onUp = (event: PointerEvent) => finish(event, false);
    const onCancel = (event: PointerEvent) => finish(event, true);
    const onLeave = (event: PointerEvent) => {
      if (event.pointerType !== "touch") s.hovering = false;
    };

    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerdown", onDown);
    element.addEventListener("pointerup", onUp);
    element.addEventListener("pointercancel", onCancel);
    element.addEventListener("pointerleave", onLeave);
    return () => {
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerdown", onDown);
      element.removeEventListener("pointerup", onUp);
      element.removeEventListener("pointercancel", onCancel);
      element.removeEventListener("pointerleave", onLeave);
      s.dragging = false;
      s.hovering = false;
    };
  }, [element]);

  const step = (active: boolean, dt: number, pick: (ndc: Ndc) => TrackerPart | null): InspectionView => {
    const s = stateRef.current;
    const view = viewRef.current;
    view.unwound = 0;

    if (s.active && !active) {
      // Leaving the exploded view: unwind to the nearest whole turn, then ease home.
      const wrapped = THREE.MathUtils.euclideanModulo(s.yaw + Math.PI, TAU) - Math.PI;
      view.unwound = s.yaw - wrapped;
      s.yaw = wrapped;
      s.selected = null;
      s.tap = null;
    }
    s.active = active;

    if (active) {
      if (!s.dragging) {
        // Inertia after a flick, then rest.
        s.yaw += s.velocity.yaw * dt;
        s.pitch = THREE.MathUtils.clamp(s.pitch + s.velocity.pitch * dt, -PITCH_LIMIT, PITCH_LIMIT);
        s.velocity.yaw *= Math.exp(-4 * dt);
        s.velocity.pitch *= Math.exp(-4 * dt);
      }
      if (s.tap) {
        // Tap a part to name it; tap it again, or anywhere else, to let go.
        const part = pick(s.tap);
        s.selected = part && part !== s.selected ? part : null;
        s.tap = null;
      }
      const hover = hoverRef.current;
      const now = performance.now();
      const under = s.hovering && !s.dragging ? pick(s.ndc) : null;
      if (under) {
        hover.part = under;
        hover.seen = now;
      } else if (!s.hovering || s.dragging || now - hover.seen > HOVER_GRACE_MS) {
        hover.part = null;
      }
      view.focus = hover.part ?? s.selected;
    } else {
      s.yaw = THREE.MathUtils.damp(s.yaw, 0, 4, dt);
      s.pitch = THREE.MathUtils.damp(s.pitch, 0, 4, dt);
      s.velocity.yaw = s.velocity.pitch = 0;
      view.focus = null;
      hoverRef.current.part = null;
    }

    view.yaw = s.yaw;
    view.pitch = s.pitch;
    view.dragging = s.dragging;
    view.idleMs = performance.now() - s.lastInput;
    return view;
  };

  return { step };
}
