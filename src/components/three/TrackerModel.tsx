"use client";

import { useGLTF, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import * as THREE from "three";
import {
  BARK_TEXTURE_URL,
  CALLOUT_AT_CENTER,
  EXPLODE_OFFSET,
  MODEL_HALF_LENGTH,
  TRACKER_MODEL_URL,
  TRACKER_PARTS,
  type TrackerPart,
  type TrackerStory,
} from "./tracker.config";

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
};
export type CalloutListener = (frame: CalloutFrame) => void;

type TrackerModelProps = {
  story: RefObject<TrackerStory>;
  callouts?: RefObject<CalloutListener | null>;
  /** Idle spin around the tracker's own axis. Off for reduced motion. */
  animate: boolean;
  onReady?: () => void;
};

const ASSEMBLED_LENGTH = MODEL_HALF_LENGTH * 2;
const MAX_TRAVEL = EXPLODE_OFFSET.cap;
const CAP_DIAMETER = 2.46;
const BARK_MATERIAL = "SH_Bark_Cap_Opaque";

/**
 * Prepares the GLB's materials for real-time rendering. Idempotent, because
 * useGLTF caches the scene between mounts.
 */
function prepareScene(scene: THREE.Group, bark: THREE.Texture) {
  if (scene.userData.prepared) return;
  scene.userData.prepared = true;

  bark.colorSpace = THREE.SRGBColorSpace;
  bark.wrapS = bark.wrapT = THREE.RepeatWrapping;
  bark.anisotropy = 8;
  bark.needsUpdate = true;

  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const material = object.material as THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;

    if (material.name === BARK_MATERIAL) {
      // The export has no bark texture: map the official cap render onto it.
      projectBarkUVs(object.geometry);
      const barkMaterial = material.clone();
      barkMaterial.map = bark;
      barkMaterial.color.set("#ffffff");
      barkMaterial.roughness = 0.88;
      barkMaterial.metalness = 0;
      object.material = barkMaterial;
    }

    // Transmission forces an extra full-scene render pass; the antenna flex
    // reads the same as an opaque, slightly glossy film at this scale.
    if (material instanceof THREE.MeshPhysicalMaterial && material.transmission > 0) {
      material.transmission = 0;
      material.roughness = Math.min(material.roughness, 0.45);
    }
  });
}

/**
 * Planar UVs on faces that point along the axis (cap top/underside) and
 * cylindrical UVs on the sides, scaled so the bark grain stays consistent.
 */
function projectBarkUVs(geometry: THREE.BufferGeometry) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const size = box.getSize(new THREE.Vector3());
  const span = Math.max(size.x, size.z) || 1;
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = new Float32Array(position.count * 2);

  for (let i = 0; i < position.count; i++) {
    const x = (position.getX(i) - box.min.x) / span;
    const y = (position.getY(i) - box.min.y) / span;
    const z = (position.getZ(i) - box.min.z) / span;
    const facesAxis = normal ? Math.abs(normal.getY(i)) > 0.55 : true;
    if (facesAxis) {
      uv[i * 2] = x;
      uv[i * 2 + 1] = z;
    } else {
      const angle = Math.atan2(position.getZ(i) - (box.min.z + size.z / 2), position.getX(i) - (box.min.x + size.x / 2));
      uv[i * 2] = (angle / (Math.PI * 2) + 0.5) * Math.PI;
      uv[i * 2 + 1] = y;
    }
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

const damp = THREE.MathUtils.damp;

/** Per-instance three.js handles, built once on the first frame. */
type Rig = {
  groups: Map<TrackerPart, THREE.Object3D>;
  centers: Map<TrackerPart, THREE.Vector3>;
  /** Half-width of each part across the tracker axis, in model units. */
  radii: Map<TrackerPart, number>;
  /** Each part's bounding box in the same (assembled) frame as `centers`. */
  boxes: Map<TrackerPart, THREE.Box3>;
  scratch: THREE.Vector3;
  edge: THREE.Vector3;
  frame: CalloutFrame;
};

function createRig(scene: THREE.Group, bark: THREE.Texture): Rig {
  prepareScene(scene, bark);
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
    scratch: new THREE.Vector3(),
    edge: new THREE.Vector3(),
    frame: { layout: "row", width: 0, height: 0, anchors: {}, bounds: { top: 0, bottom: 0, right: 0 } },
  };
}

export function TrackerModel({ story, callouts, animate, onReady }: TrackerModelProps) {
  const { scene } = useGLTF(TRACKER_MODEL_URL, false, true);
  const bark = useTexture(BARK_TEXTURE_URL);

  const placement = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const axis = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const shift = useRef<THREE.Group>(null);
  const eased = useRef({ turn: 0, explode: 0, px: 0, py: 0 });
  const rig = useRef<Rig | null>(null);

  useFrame((state, delta) => {
    const target = story.current;
    if (!target || !placement.current || !tilt.current || !axis.current || !spin.current || !shift.current) return;

    const isFirstFrame = rig.current === null;
    rig.current ??= createRig(scene, bark);
    const { groups, centers, scratch } = rig.current;

    const { viewport, size, pointer, camera } = state;
    const portrait = size.width / size.height < 0.85;
    const e = eased.current;
    const dt = Math.min(delta, 1 / 10);

    e.turn = damp(e.turn, portrait ? 0 : target.turn, 5, dt);
    e.explode = damp(e.explode, target.explode, 5, dt);
    e.px = damp(e.px, animate && !portrait ? pointer.x : 0, 3, dt);
    e.py = damp(e.py, animate && !portrait ? pointer.y : 0, 3, dt);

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
    if (animate) spin.current.rotation.y += dt * THREE.MathUtils.lerp(0.35, 0.15, e.explode);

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

    if (isFirstFrame) onReady?.();
  });

  return (
    <group ref={placement}>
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
  );
}

useGLTF.preload(TRACKER_MODEL_URL, false, true);
