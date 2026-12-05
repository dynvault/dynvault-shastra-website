"use client";

import { useGLTF } from "@react-three/drei";
import { useLayoutEffect, useMemo, type RefObject } from "react";
import * as THREE from "three";
import { BODY_RADIUS, ENTRY_NORMAL, TREE_MODEL_URL, TRUNK_CENTER, TRUNK_RADIUS } from "../install.config";
import { crownPoints } from "./crownPoints";
import { shadeAsCrown } from "./foliage";

/**
 * The bark opened around the threaded body: a thin ring of torn bark and a
 * sliver of wood, bent around the standing trunk's curvature at the entry.
 */
function createEntryRing() {
  const inner = BODY_RADIUS * 0.96;
  const outer = BODY_RADIUS * 1.3;
  const geometry = new THREE.RingGeometry(inner, outer, 64, 4);
  const position = geometry.getAttribute("position");
  // Local frame: x around the trunk (horizontal), y up, z out along the bark normal.
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    position.setZ(i, Math.sqrt(TRUNK_RADIUS ** 2 - x * x) - TRUNK_RADIUS + 0.004);
  }
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, position.getX(i) / (outer * 2) + 0.5, position.getY(i) / (outer * 2) + 0.5);
  }
  const around = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), ENTRY_NORMAL).normalize();
  geometry.applyMatrix4(new THREE.Matrix4().makeBasis(around, new THREE.Vector3(0, 1, 0), ENTRY_NORMAL));

  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  const start = inner / outer;
  // Muted, so it reads as torn bark and a sliver of wood, not as a halo.
  gradient.addColorStop(0, "rgba(40, 28, 20, 1)");
  gradient.addColorStop(start, "rgba(40, 28, 20, 0.95)");
  gradient.addColorStop(start + 0.05, "rgba(146, 114, 82, 0.9)");
  gradient.addColorStop(start + (1 - start) * 0.5, "rgba(98, 74, 54, 0.55)");
  gradient.addColorStop(1, "rgba(70, 52, 38, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.MeshStandardMaterial({
    map: texture,
    transparent: true,
    roughness: 0.95,
    metalness: 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  return { geometry, material };
}

/** Material names in the model (scripts/tree/build_tree.py). */
const MATERIALS = { bark: "bark", leaves: "leaves", soil: "soil" } as const;
/** The low plants round the base share the leaves' texture but not the crown's shading. */
const GROUNDCOVER = "groundcover";

/** The crown as an ellipsoid, in the model's space, for shading the sprays as one mass. */
const CROWN_CENTER = new THREE.Vector3(5, 118, -2);
const CROWN_RADII = new THREE.Vector3(112, 100, 88);

/**
 * Sets the model's materials up for the scene. Idempotent, because useGLTF
 * caches the scene (and what is made here) between mounts.
 */
/** A spray hangs ≈ 12 below its twig: its middle is about half that. */
const SPRAY_MIDDLE = 6;

/** Records where the crown's sprays stand in the scene (crownPoints). */
function recordCrown(scene: THREE.Group) {
  const positions: number[] = [];
  const matrix = new THREE.Matrix4();
  const point = new THREE.Vector3();
  scene.updateMatrixWorld(true);
  scene.traverse((object) => {
    if (!(object instanceof THREE.InstancedMesh) || (object.material as THREE.Material).name !== MATERIALS.leaves) return;
    if ([object.name, object.parent?.name].some((name) => name?.startsWith(GROUNDCOVER))) return;
    for (let i = 0; i < object.count; i++) {
      object.getMatrixAt(i, matrix);
      point.setFromMatrixPosition(matrix).applyMatrix4(object.matrixWorld).add(TRUNK_CENTER);
      positions.push(point.x, point.y - SPRAY_MIDDLE, point.z);
    }
  });
  crownPoints.positions = new Float32Array(positions);
}

function prepareTree(scene: THREE.Group) {
  if (scene.userData.prepared) return;
  scene.userData.prepared = true;
  recordCrown(scene);
  let groundcover: THREE.MeshStandardMaterial | null = null;

  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const material = object.material as THREE.MeshStandardMaterial;

    if (material.name === MATERIALS.bark) {
      for (const map of [material.map, material.normalMap, material.aoMap, material.roughnessMap]) {
        if (map) map.anisotropy = 8;
      }
      material.normalScale.set(1.3, 1.3);
      object.castShadow = true;
      object.receiveShadow = true;
    } else if (material.name === MATERIALS.leaves) {
      if ([object.name, object.parent?.name].some((name) => name?.startsWith(GROUNDCOVER))) {
        if (!groundcover) {
          groundcover = material.clone();
          groundcover.alphaToCoverage = true;
          groundcover.roughness = 0.85;
          groundcover.envMapIntensity = 0.5;
          groundcover.color.setRGB(0.85, 0.9, 0.8);
        }
        object.material = groundcover;
        object.receiveShadow = true;
        return;
      }
      if (!material.userData.crownShaded) {
        material.userData.crownShaded = true;
        material.alphaToCoverage = true;
        // Matte: leaves seen edge-on would otherwise catch a grazing (Fresnel)
        // sheen of the sky and studio lights that greys their green.
        material.roughness = 0.95;
        material.envMapIntensity = 0.15;
        // The texture carries the forest green (a touch warmer here); the
        // shader varies it across the crown (shadeAsCrown).
        material.color.setRGB(1.06, 1, 0.86);
        // Leaf cards are often seen at a grazing angle (sprays lie flat, the
        // camera looks across them): without anisotropic filtering their
        // texture is sampled from far too small a mip level and blurs.
        for (const map of [material.map, material.normalMap]) if (map) map.anisotropy = 16;
        // Light through the leaves: the crown's shaded underside stays green.
        material.emissive.set("#183812");
        shadeAsCrown(material, CROWN_CENTER, CROWN_RADII);
        // Shadows follow the leaves' shapes, not the cards'.
        material.userData.depth = new THREE.MeshDepthMaterial({
          depthPacking: THREE.RGBADepthPacking,
          map: material.map,
          alphaTest: material.alphaTest,
        });
      }
      object.customDepthMaterial = material.userData.depth;
      object.castShadow = true;
      object.receiveShadow = true;
    } else if (material.name === MATERIALS.soil) {
      // The soil patch is drawn after the opaque tree, so the roots sunk in it
      // fade into it, and it never hides what stands on it.
      object.renderOrder = -1;
      object.receiveShadow = true;
    }
    if (object instanceof THREE.InstancedMesh) object.computeBoundingSphere();
  });
}

type SandalwoodTreeProps = {
  /**
   * The entry ring's mesh, faded and scaled by the scene as the screw bites.
   * Only the installation scene has it.
   */
  entryRef?: RefObject<THREE.Mesh | null>;
};

/**
 * One cached model can stand in only one scene at a time: the installation
 * scene shows the cached scene itself, any other its own copy. The copy
 * shares the geometry, the textures and the prepared materials (nothing is
 * fetched or decoded twice); only the depth materials set per mesh are
 * carried over, as Object3D.clone does not copy them.
 */
function copyTree(scene: THREE.Group) {
  const copy = scene.clone(true);
  copy.traverse((object) => {
    if (object instanceof THREE.Mesh) object.customDepthMaterial = (object.material as THREE.Material).userData.depth;
  });
  return copy;
}

/**
 * The whole standing sandalwood, one model from the soil to the crown
 * (public/assets/models/sandalwood-tree.glb, built in Blender by
 * scripts/tree/build_tree.py): a straight trunk with real bark, its root
 * flare spreading into surface roots on a patch of soil, slender limbs
 * climbing into a broad, layered crown of leaf sprays. The camera frames all
 * of it, then moves in to the trunk; the tree itself never changes.
 *
 * The How it works diagram shows the same tree (its own copy of the model).
 *
 * The model's trunk axis is its origin; at the installation height (y = 0)
 * the trunk is upright and TRUNK_RADIUS round, its bark left true where the
 * tracker enters, so the installation fits it as modelled.
 */
export function SandalwoodTree({ entryRef }: SandalwoodTreeProps) {
  const { scene } = useGLTF(TREE_MODEL_URL, false, true);
  // During render, so the materials are final before the scene is prewarmed.
  const tree = useMemo(() => {
    prepareTree(scene);
    return entryRef ? scene : copyTree(scene);
  }, [scene, entryRef]);

  return (
    <group>
      <primitive object={tree} position={TRUNK_CENTER} />
      {entryRef ? <EntryRing entryRef={entryRef} /> : null}
    </group>
  );
}

function EntryRing({ entryRef }: { entryRef: RefObject<THREE.Mesh | null> }) {
  const entry = useMemo(() => createEntryRing(), []);
  useLayoutEffect(
    () => () => {
      entry.geometry.dispose();
      entry.material.map?.dispose();
      entry.material.dispose();
    },
    [entry],
  );
  return <mesh ref={entryRef} geometry={entry.geometry} material={entry.material} receiveShadow />;
}

useGLTF.preload(TREE_MODEL_URL, false, true);
