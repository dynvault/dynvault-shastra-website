"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { BODY_RADIUS, ENTRY_NORMAL, TREE_MODEL_URL, TRUNK_CENTER, TRUNK_RADIUS } from "../install.config";
import { crownPoints } from "./crownPoints";
import { createAlphaSeal, shadeAsCrown, shadeAsGroundPlant, shadeBarkFoot, type GroundPlant } from "./foliage";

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

/** What a mesh of the model is, by its name there (the loader may put it on the mesh or on its parent). */
function isNamed(object: THREE.Object3D, name: string) {
  return object.name.startsWith(name) || Boolean(object.parent?.name.startsWith(name));
}
/** The crown's branches of leaves. */
const SPRAY = "spray";
/** The plants on the soil; some share the leaves' texture, none the crown's shading. */
const GROUND_PLANTS: readonly GroundPlant[] = ["groundcover", "grass", "litter"];

/** The crown as an ellipsoid, in the model's space, for shading the sprays as one mass. */
const CROWN_CENTER = new THREE.Vector3(0, 129, -4);
const CROWN_RADII = new THREE.Vector3(162, 114, 94);

/** A spray hangs ≈ 12 below its twig: its middle is about half that. */
const SPRAY_MIDDLE = 6;

/** Which slice of the crown a mesh of sprays is, 0 the nearest, by its name in the model. */
function sliceOf(object: THREE.Object3D) {
  const name = /slice(\d)/.exec(object.name) ?? /slice(\d)/.exec(object.parent?.name ?? "");
  return name ? Number(name[1]) : 0;
}

/** Records where the crown's sprays stand in the scene (crownPoints). */
function recordCrown(scene: THREE.Group) {
  const positions: number[] = [];
  const matrix = new THREE.Matrix4();
  const point = new THREE.Vector3();
  scene.updateMatrixWorld(true);
  scene.traverse((object) => {
    if (!(object instanceof THREE.InstancedMesh) || !isNamed(object, SPRAY)) return;
    for (let i = 0; i < object.count; i++) {
      object.getMatrixAt(i, matrix);
      point.setFromMatrixPosition(matrix).applyMatrix4(object.matrixWorld).add(TRUNK_CENTER);
      positions.push(point.x, point.y - SPRAY_MIDDLE, point.z);
    }
  });
  crownPoints.positions = new Float32Array(positions);
}

/** Whether an object is the crown's foliage (not the low plants, which share its texture). */
function isCrownFoliage(object: THREE.Object3D): object is THREE.InstancedMesh {
  return object instanceof THREE.InstancedMesh && object.userData.crown === true;
}

function setVisible(objects: readonly THREE.Object3D[], visible: boolean) {
  for (const object of objects) object.visible = visible;
}

/** The material of the plants on the soil, from the model's own. */
function groundPlantMaterial(source: THREE.MeshStandardMaterial, plant: GroundPlant) {
  const material = source.clone();
  material.alphaToCoverage = material.alphaTest > 0;
  material.roughness = 0.85;
  material.envMapIntensity = 0.5;
  if (plant === "groundcover") material.color.setRGB(0.6, 0.74, 0.55);
  shadeAsGroundPlant(material, plant);
  return material;
}

/**
 * Sets the model's materials up for the scene. Idempotent, because useGLTF
 * caches the scene (and what is made here) between mounts.
 */
function prepareTree(scene: THREE.Group) {
  if (scene.userData.prepared) return;
  scene.userData.prepared = true;
  recordCrown(scene);

  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const material = object.material as THREE.MeshStandardMaterial;
    const plant = GROUND_PLANTS.find((name) => isNamed(object, name));

    if (plant) {
      object.material = groundPlantMaterial(material, plant);
      object.receiveShadow = true;
    } else if (material.name === MATERIALS.bark) {
      for (const map of [material.map, material.normalMap, material.aoMap, material.roughnessMap]) {
        if (map) map.anisotropy = 8;
      }
      if (!material.userData.footShaded) {
        material.userData.footShaded = true;
        material.normalScale.set(1.3, 1.3);
        shadeBarkFoot(material);
      }
      object.castShadow = true;
      object.receiveShadow = true;
    } else if (material.name === MATERIALS.leaves) {
      if (!material.userData.crownShaded) {
        material.userData.crownShaded = true;
        material.alphaToCoverage = true;
        // Waxy, but softly so; the sheen is tuned in the shader (shadeAsCrown).
        material.roughness = 0.62;
        material.envMapIntensity = 0.35;
        // Leaf cards are often seen at a grazing angle: without anisotropic
        // filtering their texture is sampled from far too small a mip level.
        for (const map of [material.map, material.normalMap]) if (map) map.anisotropy = 4;
        shadeAsCrown(material, CROWN_CENTER, CROWN_RADII);
        // Shadows follow the leaves' shapes, not the cards'.
        material.userData.depth = new THREE.MeshDepthMaterial({
          depthPacking: THREE.RGBADepthPacking,
          map: material.map,
          alphaTest: material.alphaTest,
        });
      }
      object.userData.crown = true;
      // The nearest slice of the crown first (scripts/tree/optimize-tree.mjs).
      object.renderOrder = sliceOf(object);
      object.customDepthMaterial = material.userData.depth;
      object.castShadow = true;
      object.receiveShadow = true;
    } else if (material.name === MATERIALS.soil) {
      // The soil patch is drawn after the opaque tree, so the roots sunk in it
      // fade into it, and it never hides what stands on it.
      object.renderOrder = -1;
      object.receiveShadow = true;
      // Seen almost edge-on: sharp only with the most anisotropic filtering.
      if (material.map) material.map.anisotropy = 16;
      material.envMapIntensity = 0.5;
    } else {
      object.receiveShadow = true;
    }
    if (object instanceof THREE.InstancedMesh) object.computeBoundingSphere();
  });
}

type SandalwoodTreeProps = {
  /**
   * The entry ring's mesh, faded and scaled by the scene as the screw bites.
   */
  entryRef: RefObject<THREE.Mesh | null>;
  /**
   * Whether the crown can be in view (read every frame). The close-up of the
   * trunk is modelled clear of leaves, in shot and in shadow, so the scene
   * skips drawing them there: by far the most of the tree's triangles.
   */
  crownInView?: () => boolean;
};

/**
 * The whole standing sandalwood, one model from the soil to the crown
 * (public/assets/models/sandalwood-tree.glb, built in Blender by
 * scripts/tree/build_tree.py): a straight trunk with real bark, its root
 * flare spreading into surface roots on a patch of soil, slender limbs
 * climbing into a broad, layered crown of leaf sprays. The camera frames all
 * of it, then moves in to the trunk; the tree itself never changes.
 *
 * The How it works diagram and narrow screens show a still of it.
 *
 * The model's trunk axis is its origin; at the installation height (y = 0)
 * the trunk is upright and TRUNK_RADIUS round, its bark left true where the
 * tracker enters, so the installation fits it as modelled.
 */
export function SandalwoodTree({ entryRef, crownInView }: SandalwoodTreeProps) {
  const { scene } = useGLTF(TREE_MODEL_URL, false, true);
  // During render, so the materials are final before the scene is prewarmed.
  const tree = useMemo(() => {
    prepareTree(scene);
    return scene;
  }, [scene]);
  const seal = useMemo(() => createAlphaSeal(), []);
  useLayoutEffect(
    () => () => {
      seal.geometry.dispose();
      seal.material.dispose();
    },
    [seal],
  );
  const foliage = useRef<THREE.Object3D[]>([]);
  useLayoutEffect(() => {
    // Without leaves in view there is nothing to seal either.
    foliage.current = [seal];
    tree.traverse((object) => {
      if (isCrownFoliage(object)) foliage.current.push(object);
    });
  }, [tree, seal]);

  useFrame(() => {
    if (!crownInView) return;
    setVisible(foliage.current, crownInView());
  });

  return (
    <group>
      <primitive object={tree} position={TRUNK_CENTER} />
      <primitive object={seal} />
      <EntryRing entryRef={entryRef} />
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
