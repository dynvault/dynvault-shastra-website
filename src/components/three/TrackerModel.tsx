"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import {
  BARK_TEXTURE_URL,
  CALLOUT_AT_CENTER,
  EXPLODE_OFFSET,
  INTERACTIVE_FROM,
  MODEL_HALF_LENGTH,
  TRACKER_MODEL_URL,
  TRACKER_PARTS,
  type TrackerPart,
  type TrackerStory,
} from "./tracker.config";
import { prepareTrackerScene } from "./trackerMaterials";
import { useBitmapTextures } from "./useBitmapTextures";
import { useTrackerInteraction } from "./useTrackerInteraction";

/**
 * Screen-space data for the part callouts, written every frame. `x`/`y` is
 * the point on the part's silhouette edge facing the callout row (top edge
 * for landscape, right edge for portrait); `bounds` is the extent of the
 * whole assembly, so callouts can be placed clear of it.
 */
export type PartAnchor = {
  x: number;
  y: number;
  /** Where the dot sits: the silhouette edge (or the centre, see CALLOUT_AT_CENTER). */
  above: number;
  below: number;
  right: number;
  /** The part's on-screen extent (as a cylinder along the axis), for keeping tags clear of it. */
  rect: { left: number; right: number; top: number; bottom: number };
  /** The part's own round outline above and below its centre (tighter than `rect`). */
  rim: { top: number; bottom: number };
};
export type CalloutFrame = {
  layout: "row" | "column";
  width: number;
  height: number;
  anchors: Partial<Record<TrackerPart, PartAnchor>>;
  bounds: { top: number; bottom: number; right: number };
  /** The part being inspected (hovered or tapped), if any. */
  focus: TrackerPart | null;
};
export type CalloutListener = (frame: CalloutFrame) => void;

type TrackerModelProps = {
  story: RefObject<TrackerStory>;
  callouts?: RefObject<CalloutListener | null>;
  /** Idle spin around the tracker's own axis. Off for reduced motion. */
  animate: boolean;
  /** Parts that can be picked in the exploded view: those with a name to show. */
  pickable?: ReadonlySet<TrackerPart>;
};

const ASSEMBLED_LENGTH = MODEL_HALF_LENGTH * 2;
const MAX_TRAVEL = EXPLODE_OFFSET.cap;
const CAP_DIAMETER = 2.46;

const damp = THREE.MathUtils.damp;

/** The idle spin rests this long after the last drag or tap. */
const SPIN_RESUME_MS = 2600;

/** Per-instance three.js handles, built once on the first frame. */
type Rig = {
  groups: Map<TrackerPart, THREE.Object3D>;
  centers: Map<TrackerPart, THREE.Vector3>;
  /** Half-width of each part across the tracker axis, in model units. */
  radii: Map<TrackerPart, number>;
  /** Each part's bounding box in the same (assembled) frame as `centers`. */
  boxes: Map<TrackerPart, THREE.Box3>;
  raycaster: THREE.Raycaster;
  ray: THREE.Vector2;
  hits: THREE.Intersection[];
  scratch: THREE.Vector3;
  edge: THREE.Vector3;
  frame: CalloutFrame;
};

function createRig(scene: THREE.Group, bark: THREE.Texture): Rig {
  prepareTrackerScene(scene, bark);
  const groups = new Map<TrackerPart, THREE.Object3D>();
  const centers = new Map<TrackerPart, THREE.Vector3>();
  const radii = new Map<TrackerPart, number>();
  const boxes = new Map<TrackerPart, THREE.Box3>();
  for (const part of TRACKER_PARTS) {
    const group = scene.getObjectByName(part);
    if (!group) continue;
    group.position.y = 0;
    groups.set(part, group);
    const box = new THREE.Box3().setFromObject(group);
    const size = box.getSize(new THREE.Vector3());
    centers.set(part, box.getCenter(new THREE.Vector3()));
    boxes.set(part, box);
    radii.set(part, Math.max(size.x, size.z) / 2);
  }
  return {
    groups,
    centers,
    radii,
    boxes,
    raycaster: new THREE.Raycaster(),
    ray: new THREE.Vector2(),
    hits: [],
    scratch: new THREE.Vector3(),
    edge: new THREE.Vector3(),
    frame: { layout: "row", width: 0, height: 0, anchors: {}, bounds: { top: 0, bottom: 0, right: 0 }, focus: null },
  };
}

/** The pickable part under a point (NDC), if any: the nearest surface decides. */
function pick(
  rig: Rig,
  ndc: { x: number; y: number },
  camera: THREE.Camera,
  root: THREE.Object3D,
  pickable: ReadonlySet<TrackerPart>,
) {
  rig.raycaster.setFromCamera(rig.ray.set(ndc.x, ndc.y), camera);
  rig.hits.length = 0;
  rig.raycaster.intersectObject(root, true, rig.hits);
  const part = rig.hits[0]?.object.userData.part as TrackerPart | undefined;
  return part && pickable.has(part) ? part : null;
}

export function TrackerModel({ story, callouts, animate, pickable }: TrackerModelProps) {
  // Fetch the cap texture alongside the model, not after it.
  useBitmapTextures.preload([BARK_TEXTURE_URL]);
  const { scene } = useGLTF(TRACKER_MODEL_URL, false, true);
  const [bark] = useBitmapTextures([BARK_TEXTURE_URL]);

  const placement = useRef<THREE.Group>(null);
  const orbit = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const axis = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const shift = useRef<THREE.Group>(null);
  const eased = useRef({ turn: 0, explode: 0, px: 0, py: 0, yaw: 0, pitch: 0, spin: 1 });
  // Drag to turn and hover or tap to pick, once the tracker is exploded.
  const inspection = useTrackerInteraction(useThree((three) => three.gl.domElement));
  const rig = useRef<Rig | null>(null);

  // Final materials (the cap's bark, no transmission) before the canvas's
  // Prewarm compiles them, so it compiles the programs the first frame uses.
  useLayoutEffect(() => prepareTrackerScene(scene, bark), [scene, bark]);

  useFrame((state, delta) => {
    const target = story.current;
    if (!target || !placement.current || !orbit.current || !tilt.current || !axis.current || !spin.current || !shift.current) return;

    rig.current ??= createRig(scene, bark);
    const { groups, centers, scratch } = rig.current;

    const { viewport, size, pointer, camera } = state;
    const portrait = size.width / size.height < 0.85;
    const e = eased.current;
    const dt = Math.min(delta, 1 / 10);

    e.turn = damp(e.turn, portrait ? 0 : target.turn, 5, dt);
    e.explode = damp(e.explode, target.explode, 5, dt);
    // --- Inspection: drag to turn, hover or tap to pick (exploded view only) ---
    const active = Boolean(pickable && animate && target.explode >= INTERACTIVE_FROM);
    const view = inspection.step(active, dt, (ndc) =>
      pickable ? pick(rig.current!, ndc, camera, scene, pickable) : null,
    );
    const focus = view.focus;
    // Unwinding to the nearest whole turn on leaving moves the eased angle with it.
    e.yaw = damp(e.yaw - view.unwound, view.yaw, 10, dt);
    e.pitch = damp(e.pitch, view.pitch, 10, dt);
    // Draggable while the exploded view is shown; the default cursor otherwise.
    state.gl.domElement.style.cursor = active ? (view.dragging ? "grabbing" : focus ? "pointer" : "grab") : "";

    // The pointer parallax belongs to the hero pose. While inspecting, the
    // pointer picks parts and must not move them.
    const parallax = animate && !portrait && !active;
    e.px = damp(e.px, parallax ? pointer.x : 0, 3, dt);
    e.py = damp(e.py, parallax ? pointer.y : 0, 3, dt);

    // Fit the tracker to the viewport. Its length grows as it explodes.
    const length = ASSEMBLED_LENGTH + MAX_TRAVEL * e.explode;
    const along = portrait
      ? THREE.MathUtils.lerp(viewport.height * 0.4, viewport.height * 0.56, e.explode)
      : THREE.MathUtils.lerp(viewport.height * 0.68, viewport.width * 0.84, e.turn);
    const across = (portrait ? viewport.width * 0.62 : viewport.height * THREE.MathUtils.lerp(0.5, 0.36, e.explode)) / CAP_DIAMETER;
    const scale = Math.min(along / length, across);
    placement.current.scale.setScalar(scale);

    const x0 = portrait ? 0 : viewport.width * 0.2;
    const y0 = portrait ? -viewport.height * 0.2 : -viewport.height * 0.02;
    placement.current.position.set(
      // Portrait: shift left as it explodes so labels fit on the right.
      portrait ? -viewport.width * 0.12 * e.explode : THREE.MathUtils.lerp(x0, 0, e.turn),
      THREE.MathUtils.lerp(y0, portrait ? -viewport.height * 0.15 : -viewport.height * 0.17, portrait ? e.explode : e.turn),
      0,
    );

    // Upright with the cap tipped toward the viewer, turning into a
    // three-quarter side view like the official exploded render.
    tilt.current.rotation.set(
      THREE.MathUtils.lerp(0.32, 0.12, e.turn) - e.py * 0.08,
      THREE.MathUtils.lerp(0, -0.42, e.turn) + e.px * 0.14,
      0,
    );
    axis.current.rotation.z = (-Math.PI / 2) * e.turn;
    // Turntable: yaw around the screen's vertical, pitch around its horizontal.
    orbit.current.rotation.set(e.pitch, e.yaw, 0, "YXZ");

    // The idle spin rests while a part is inspected and just after a drag or tap.
    const inspecting = active && (view.dragging || focus !== null || view.idleMs < SPIN_RESUME_MS);
    e.spin = damp(e.spin, inspecting ? 0 : 1, 4, dt);
    if (animate) spin.current.rotation.y += dt * THREE.MathUtils.lerp(0.35, 0.15, e.explode) * e.spin;

    // Keep the exploded assembly centred while parts travel along +Y.
    shift.current.position.y = -(MAX_TRAVEL * e.explode) / 2;
    for (const [part, group] of groups) group.position.y = EXPLODE_OFFSET[part] * e.explode;

    // Project each part's silhouette edges for the DOM callouts.
    const listener = callouts?.current;
    if (listener) {
      placement.current.updateMatrixWorld(true);
      const { frame, radii, boxes, edge } = rig.current;
      const worldScale = placement.current.scale.x;
      const toScreenX = (v: THREE.Vector3) => ((v.x + 1) / 2) * size.width;
      const toScreenY = (v: THREE.Vector3) => ((1 - v.y) / 2) * size.height;
      frame.layout = portrait ? "column" : "row";
      frame.focus = focus;
      frame.width = size.width;
      frame.height = size.height;
      frame.bounds.top = Infinity;
      frame.bounds.bottom = -Infinity;
      frame.bounds.right = -Infinity;

      for (const [part, group] of groups) {
        const center = centers.get(part);
        if (!center) continue;
        const r = (radii.get(part) ?? 0) * worldScale;
        scratch.copy(center);
        group.parent?.localToWorld(scratch.add(group.position));

        // Top, bottom and right silhouette points (world up / right offsets).
        const anchor = (frame.anchors[part] ??= {
          x: 0,
          y: 0,
          above: 0,
          below: 0,
          right: 0,
          rect: { left: 0, right: 0, top: 0, bottom: 0 },
          rim: { top: 0, bottom: 0 },
        });
        edge.copy(scratch).project(camera);
        anchor.x = toScreenX(edge);
        anchor.y = toScreenY(edge);
        edge.set(scratch.x, scratch.y + r, scratch.z).project(camera);
        anchor.above = toScreenY(edge);
        edge.set(scratch.x, scratch.y - r, scratch.z).project(camera);
        anchor.below = toScreenY(edge);
        edge.set(scratch.x + r, scratch.y, scratch.z).project(camera);
        anchor.right = toScreenX(edge);
        anchor.rim.top = anchor.above;
        anchor.rim.bottom = anchor.below;

        // On-screen extent of the part as a cylinder along the tracker axis:
        // the segment between its two end centres, widened by its radius.
        // Unlike projected box corners, this does not change as it spins.
        const box = boxes.get(part);
        if (box) {
          const radiusPx = (anchor.rim.bottom - anchor.rim.top) / 2;
          const rect = anchor.rect;
          rect.left = rect.top = Infinity;
          rect.right = rect.bottom = -Infinity;
          for (const y of [box.min.y, box.max.y]) {
            edge.set(center.x, y, center.z);
            group.parent?.localToWorld(edge.add(group.position)).project(camera);
            const sx = toScreenX(edge);
            const sy = toScreenY(edge);
            rect.left = Math.min(rect.left, sx - radiusPx * 0.5);
            rect.right = Math.max(rect.right, sx + radiusPx * 0.5);
            rect.top = Math.min(rect.top, sy - radiusPx);
            rect.bottom = Math.max(rect.bottom, sy + radiusPx);
          }
        }

        frame.bounds.top = Math.min(frame.bounds.top, anchor.above);
        frame.bounds.bottom = Math.max(frame.bounds.bottom, anchor.below);
        frame.bounds.right = Math.max(frame.bounds.right, anchor.right);
        if (CALLOUT_AT_CENTER.has(part)) {
          anchor.above = anchor.below = anchor.y;
          anchor.right = anchor.x;
        }
      }
      listener(frame);
    }


  });

  return (
    <group ref={placement}>
      <group ref={orbit}>
        <group ref={tilt}>
          <group ref={axis}>
            <group ref={spin}>
              <group ref={shift}>
                <primitive object={scene} />
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

useGLTF.preload(TRACKER_MODEL_URL, false, true);
