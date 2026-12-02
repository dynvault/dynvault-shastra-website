import * as THREE from "three";

/** Small deterministic random, so the canopy is the same on every load. */
export function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A sandalwood-style leaf: ovate-elliptic, ≈ 6 × 2.5 cm (4.2 × 1.8 units),
 * folded slightly along the midrib and curling down towards the tip. Lies
 * along +X from the petiole, its face towards +Z.
 */
export function createLeafGeometry() {
  const length = 4.2;
  const width = 1.8;
  const along = 12;
  const across = 4;
  const geometry = new THREE.PlaneGeometry(1, 1, along, across);
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const t = position.getX(i) + 0.5; // 0 petiole → 1 tip
    const s = position.getY(i) * 2; // −1 … 1 across
    const half = (width / 2) * Math.pow(Math.sin(Math.PI * Math.min(t * 1.05, 1)), 0.85) * (1 - 0.2 * t);
    const x = t * length;
    const y = s * half;
    const fold = Math.abs(s) * half * 0.35;
    const curl = -0.55 * t * t;
    position.setXYZ(i, x, y, fold + curl);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** A drooping twig as a curve from where it leaves its branch. */
export type Twig = THREE.Curve<THREE.Vector3>;

const LEAF_GREENS = [new THREE.Color("#3f6436"), new THREE.Color("#4d7440"), new THREE.Color("#5d8549"), new THREE.Color("#33532d")];

/**
 * Leaves in opposite pairs along each twig, each pair turned a quarter turn
 * from the last (decussate), angled forward and drooping, faces towards the
 * sky. Returns instance matrices and colours for one InstancedMesh.
 */
export function placeLeaves(twigs: readonly Twig[], seed: number) {
  const random = createRandom(seed);
  const matrices: THREE.Matrix4[] = [];
  const colors: THREE.Color[] = [];

  const point = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const other = new THREE.Vector3();
  const leafX = new THREE.Vector3();
  const leafY = new THREE.Vector3();
  const leafZ = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const basis = new THREE.Matrix4();
  const scale = new THREE.Matrix4();

  for (const twig of twigs) {
    const nodes = Math.round(twig.getLength() / 1.15);
    for (let n = 1; n <= nodes; n++) {
      const t = Math.min(0.99, 0.12 + (n / nodes) * 0.88);
      twig.getPointAt(t, point);
      twig.getTangentAt(t, tangent);
      side.crossVectors(tangent, up);
      if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
      side.normalize();
      other.crossVectors(tangent, side).normalize();
      const turn = (n % 2) * (Math.PI / 2) + (random() - 0.5) * 0.5;
      const pairSide = side.clone().multiplyScalar(Math.cos(turn)).addScaledVector(other, Math.sin(turn));

      for (const direction of [1, -1]) {
        // Out from the twig, angled towards its tip, drooping.
        leafX
          .copy(pairSide)
          .multiplyScalar(direction)
          .addScaledVector(tangent, 0.75 + random() * 0.4)
          .addScaledVector(up, -0.35 - random() * 0.45)
          .normalize();
        leafZ.copy(up).addScaledVector(leafX, -up.dot(leafX));
        // A little random roll, so the canopy catches light unevenly.
        leafZ.applyAxisAngle(leafX, (random() - 0.5) * 1.1).normalize();
        leafY.crossVectors(leafZ, leafX).normalize();
        basis.makeBasis(leafX, leafY, leafZ).setPosition(point);
        const size = (0.7 + random() * 0.45) * (1 - 0.25 * t);
        scale.makeScale(size, size, size);
        matrices.push(basis.clone().multiply(scale));
        colors.push(LEAF_GREENS[Math.floor(random() * LEAF_GREENS.length)].clone().multiplyScalar(0.92 + random() * 0.16));
      }
    }
  }
  return { matrices, colors };
}
