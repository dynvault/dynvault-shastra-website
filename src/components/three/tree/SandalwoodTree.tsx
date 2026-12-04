"use client";

import { useTexture } from "@react-three/drei";
import { use, useLayoutEffect, useMemo, type RefObject } from "react";
import * as THREE from "three";
import {
  BARK_TEXTURES,
  BARK_TEXTURE_SPAN,
  BODY_RADIUS,
  ENTRY_NORMAL,
  TRUNK_BOTTOM,
  TRUNK_CENTER,
  TRUNK_RADIUS,
} from "../install.config";
import { useBitmapTextures } from "../useBitmapTextures";
import { createBarkTube, createHeightSampler, type HeightSampler } from "./barkGeometry";
import { createLeafGeometry, createRandom, placeLeaves, type Twig } from "./foliage";

/** Away from the camera: texture seams hide on the far side. */
const SEAM_TOWARD = new THREE.Vector3(0.2, 0, -1).normalize();
/** Away from the sun (high, left, front): the damper side of the bark. */
const SHADE_TOWARD = new THREE.Vector3(1, -0.2, -0.7).normalize();

const at = (x: number, y: number, z: number) => new THREE.Vector3(TRUNK_CENTER.x + x, y, TRUNK_CENTER.z + z);
const curve = (points: THREE.Vector3[]) => new THREE.CatmullRomCurve3(points, false, "centripetal");

/**
 * The tree's structure, around the installation point (world origin). The
 * trunk passes through TRUNK_CENTER at y = 0 with a near-vertical tangent,
 * so the bark there is exactly one radius from the axis; it leans a little,
 * tapers upward and flares towards the ground. Above the installation it
 * divides into a leader and two branches whose twigs droop into frame.
 */
const TRUNK = curve([
  at(-4.2, TRUNK_BOTTOM, 1.2),
  at(-1.6, -35, 0.45),
  at(0, 0, 0),
  at(1.4, 32, -0.5),
  at(4.8, 66, -1.4),
  at(9.5, 120, -2.4),
]);
const TRUNK_SPAN = 120 - TRUNK_BOTTOM;
/** Radius by height: ≈ 1.4 R at the root flare, R at the installation, ≈ 0.65 R high up. */
const trunkRadius = (t: number) => {
  const y = TRUNK_BOTTOM + t * TRUNK_SPAN;
  const flare = 0.22 * THREE.MathUtils.smoothstep(-y, 30, -TRUNK_BOTTOM);
  return TRUNK_RADIUS * (1 - 0.003 * y + flare);
};

/**
 * Four branches, crooked rather than arced: sandalwood's ascending limbs
 * that level out and droop at their ends. They start inside the trunk so
 * the joints read as growth, and taper quickly.
 */
const BRANCHES: { path: THREE.CatmullRomCurve3; from: number; to: number; seed: number }[] = [
  {
    path: curve([at(0.8, 19, 0), at(5.5, 23.5, 1), at(9.5, 28.5, 2.4), at(14.5, 30.5, 1.8), at(20.5, 34.5, 3), at(26.5, 35.2, 4), at(32.5, 33.4, 4.6)]),
    from: 2.1,
    to: 0.32,
    seed: 1.3,
  },
  {
    path: curve([at(1.4, 34, -0.4), at(6.5, 41.5, 0.2), at(11.5, 46.5, 1.6), at(18.5, 51.5, 0.9), at(25, 52.6, 2)]),
    from: 1.7,
    to: 0.28,
    seed: 2.1,
  },
  {
    path: curve([at(-0.4, 27, 0.2), at(-4, 34, -1.2), at(-7.2, 41.5, -2.2), at(-11, 47.5, -3.8), at(-16.5, 51.5, -4.4)]),
    from: 1.9,
    to: 0.32,
    seed: 2.9,
  },
  {
    path: curve([at(2.2, 47, -1.1), at(-2, 56, -2.8), at(-7.5, 62.5, -4.6), at(-12, 65, -5)]),
    from: 1.3,
    to: 0.26,
    seed: 3.7,
  },
  // A lower limb on the right, its shoots hanging beside the trunk.
  {
    path: curve([at(1.2, 9.5, 0.2), at(5.5, 13, 1.6), at(10.5, 16, 2.8), at(16.5, 16.8, 3.4), at(22, 15.2, 3.8)]),
    from: 1.35,
    to: 0.24,
    seed: 4.4,
  },
];

/**
 * Drooping branchlets, as sandalwood carries them: generated along each
 * branch and the leader (alternating sides, longer towards the tips), each
 * with a side shoot, so the leaves gather into a canopy over the right of
 * the frame. Seeded, so the tree is the same on every load.
 */
function createTwigs(): Twig[] {
  const random = createRandom(11);
  const twigs: Twig[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const point = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();

  const grow = (start: THREE.Vector3, out: THREE.Vector3, length: number, droop: number) => {
    const end = start.clone().addScaledVector(out, length).addScaledVector(up, -droop);
    const mid = start.clone().addScaledVector(out, length * 0.5).addScaledVector(up, -droop * 0.15);
    const twig = curve([start, mid, end]);
    twigs.push(twig);
    return twig;
  };

  const sprout = (path: THREE.Curve<THREE.Vector3>, from: number, step: number, reach: number) => {
    let flip = 1;
    for (let t = from; t <= 1.001; t += step * (0.8 + random() * 0.4)) {
      path.getPointAt(Math.min(t, 1), point);
      path.getTangentAt(Math.min(t, 1), tangent);
      side.crossVectors(tangent, up).normalize().multiplyScalar(flip);
      flip = -flip;
      // Out to the side and along the branch, towards or away from the viewer.
      const out = side
        .clone()
        .addScaledVector(tangent, 0.6)
        .add(new THREE.Vector3(0, 0, (random() - 0.35) * 1.4))
        .normalize();
      const length = reach * (0.55 + 0.6 * t) * (0.8 + random() * 0.4);
      const twig = grow(point.clone(), out, length, length * (0.7 + random() * 0.5));
      // A side shoot from the twig's middle.
      const fork = twig.getPointAt(0.45 + random() * 0.2);
      const shoot = out.clone().applyAxisAngle(up, (random() - 0.5) * 1.6).normalize();
      grow(fork, shoot, length * 0.55, length * 0.5);
    }
  };

  sprout(BRANCHES[0].path, 0.25, 0.05, 7.5);
  sprout(BRANCHES[1].path, 0.25, 0.055, 7);
  sprout(BRANCHES[2].path, 0.3, 0.055, 7);
  sprout(BRANCHES[3].path, 0.3, 0.06, 6.5);
  sprout(BRANCHES[4].path, 0.3, 0.06, 6);
  sprout(TRUNK, 0.6, 0.02, 7);
  return twigs;
}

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

/** Lets the browser handle input and paint between build steps. */
const nextTask = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0));

/**
 * Builds the tree in three steps (trunk; branches; twigs and leaves), each
 * in its own task, instead of one long task that stalled scrolling while the
 * scene was prepared in the background. Every part has its own fixed seed,
 * so the result is identical to building it in one go.
 */
async function buildTree(height: HeightSampler) {
  const trunk = createBarkTube({
    curve: TRUNK,
    radius: trunkRadius,
    segmentsAround: 200,
    segmentsAlong: 300,
    height,
    textureSpan: BARK_TEXTURE_SPAN,
    fissureDepth: 0.36,
    seamToward: SEAM_TOWARD,
    shadeToward: SHADE_TOWARD,
    seed: 0.4,
    // Bark relief is flattened only under the body, fading before the cap's edge (r 1.23).
    keepTrue: { point: new THREE.Vector3(0, 0, 0), flat: 0.9, blend: 1.3, calm: 3.5 },
  });
  await nextTask();
  const branches = BRANCHES.map(({ path, from, to, seed }) =>
    createBarkTube({
      curve: path,
      radius: (t) => THREE.MathUtils.lerp(from, to, Math.pow(t, 0.65)),
      segmentsAround: 40,
      segmentsAlong: 90,
      height,
      textureSpan: BARK_TEXTURE_SPAN * 0.6,
      fissureDepth: 0.2,
      seamToward: SEAM_TOWARD,
      shadeToward: SHADE_TOWARD,
      seed,
    }),
  );
  await nextTask();
  const twigCurves = createTwigs();
  const twigs = twigCurves.map((path, index) =>
    createBarkTube({
      curve: path,
      radius: (t) => THREE.MathUtils.lerp(0.2, 0.06, t),
      segmentsAround: 6,
      segmentsAlong: 16,
      height: () => 1,
      textureSpan: BARK_TEXTURE_SPAN,
      fissureDepth: 0,
      seamToward: SEAM_TOWARD,
      shadeToward: SHADE_TOWARD,
      seed: index,
    }),
  );
  return { trunk, branches, twigs, leaves: placeLeaves(twigCurves, 7) };
}

type Tree = Awaited<ReturnType<typeof buildTree>>;

/** One build per bark texture, shared by remounts (use() needs a stable promise). */
const treeBuilds = new WeakMap<THREE.Texture, Promise<Tree>>();
function treeFor(arm: THREE.Texture) {
  let build = treeBuilds.get(arm);
  if (!build) {
    // The ARM map's red channel (ambient occlusion) doubles as the bark's height.
    build = buildTree(createHeightSampler(arm.image as HTMLImageElement));
    treeBuilds.set(arm, build);
  }
  return build;
}

function configureBark(textures: THREE.Texture | THREE.Texture[]) {
  for (const texture of Array.isArray(textures) ? textures : [textures]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
  }
}

/** Colour (sRGB) and normal maps: decoded off the main thread as bitmaps. */
function configureBarkMaps(textures: THREE.Texture[]) {
  textures[0].colorSpace = THREE.SRGBColorSpace;
  configureBark(textures);
}

export const BARK_MAPS = [BARK_TEXTURES.color, BARK_TEXTURES.normal];

type SandalwoodTreeProps = {
  /** The entry ring's mesh, faded and scaled by the scene as the screw bites. */
  entryRef: RefObject<THREE.Mesh | null>;
};

/**
 * A standing, living sandalwood: a bark-relief trunk with a slight lean,
 * taper and root flare, two branches, drooping twigs and leaves in opposite
 * pairs. Built once from the bark textures; nothing in it animates.
 */
export function SandalwoodTree({ entryRef }: SandalwoodTreeProps) {
  // All three load in parallel; the ARM map stays an <img> texture because
  // the trunk's relief is read from its pixels (createHeightSampler).
  useBitmapTextures.preload(BARK_MAPS);
  useTexture.preload(BARK_TEXTURES.arm);
  const [color, normal] = useBitmapTextures(BARK_MAPS, configureBarkMaps);
  const arm = useTexture(BARK_TEXTURES.arm, configureBark);
  const tree = use(treeFor(arm));
  const entry = useMemo(() => createEntryRing(), []);
  const leafGeometry = useMemo(() => createLeafGeometry(), []);
  const leaves = useMemo(() => {
    const mesh = new THREE.InstancedMesh(
      leafGeometry,
      new THREE.MeshStandardMaterial({ roughness: 0.48, metalness: 0, side: THREE.DoubleSide }),
      tree.leaves.matrices.length,
    );
    tree.leaves.matrices.forEach((matrix, index) => {
      mesh.setMatrixAt(index, matrix);
      mesh.setColorAt(index, tree.leaves.colors[index]);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }, [leafGeometry, tree]);

  useLayoutEffect(
    () => () => {
      tree.trunk.dispose();
      for (const geometry of [...tree.branches, ...tree.twigs]) geometry.dispose();
      leafGeometry.dispose();
      (leaves.material as THREE.Material).dispose();
      leaves.dispose();
      entry.geometry.dispose();
      entry.material.map?.dispose();
      entry.material.dispose();
    },
    [tree, leafGeometry, leaves, entry],
  );

  return (
    <group>
      <mesh geometry={tree.trunk} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={color}
          normalMap={normal}
          normalScale={[1.2, 1.2]}
          aoMap={arm}
          roughnessMap={arm}
          roughness={1}
          metalness={0}
        />
      </mesh>
      {tree.branches.map((geometry, index) => (
        <mesh key={index} geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial vertexColors map={color} normalMap={normal} aoMap={arm} roughnessMap={arm} roughness={1} />
        </mesh>
      ))}
      {tree.twigs.map((geometry, index) => (
        <mesh key={index} geometry={geometry} castShadow>
          <meshStandardMaterial vertexColors color="#4a3d33" roughness={0.9} />
        </mesh>
      ))}
      <primitive object={leaves} />
      <mesh ref={entryRef} geometry={entry.geometry} material={entry.material} receiveShadow />
    </group>
  );
}
