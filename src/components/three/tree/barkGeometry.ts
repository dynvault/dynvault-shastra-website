import * as THREE from "three";

export type HeightSampler = (u: number, v: number) => number;

/** Reads a texture's red channel (AO in an ARM map) as a tileable height sampler. */
export function createHeightSampler(image: CanvasImageSource): HeightSampler {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0, size, size);
  const data = context.getImageData(0, 0, size, size).data;
  const at = (x: number, y: number) => data[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255;
  // Bilinear, wrapping; (u, v) in texture space with v = 0 at the image bottom.
  return (u, v) => {
    const fx = (((u % 1) + 1) % 1) * size - 0.5;
    const fy = (1 - (((v % 1) + 1) % 1)) * size - 0.5;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = fx - x0;
    const ty = fy - y0;
    const top = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx;
    const bottom = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx;
    return top * (1 - ty) + bottom * ty;
  };
}

const smoothstep = THREE.MathUtils.smoothstep;

export type BarkTubeOptions = {
  curve: THREE.Curve<THREE.Vector3>;
  /** Radius at t (0 = start of the curve, 1 = end). */
  radius: (t: number) => number;
  segmentsAround: number;
  segmentsAlong: number;
  height: HeightSampler;
  /** World size of one bark texture tile. */
  textureSpan: number;
  /** Depth of the fissures at full radius, scaled down with the radius. */
  fissureDepth: number;
  /** The seam (texture wrap) faces this way: away from the camera. */
  seamToward: THREE.Vector3;
  /** Varies the low-frequency swell between tubes. */
  seed: number;
  /**
   * Keeps the surface true near a point (the installation): relief fades out
   * within `flat`→`blend`, and the low-frequency swell within `calm`.
   */
  keepTrue?: { point: THREE.Vector3; flat: number; blend: number; calm: number };
  /** Sides facing this direction get damper, darker bark (the side away from the sun). */
  shadeToward: THREE.Vector3;
};

/**
 * A bark-covered tube along a curve, for a trunk or a branch. Not a smooth
 * cylinder: the surface is displaced by the bark's own relief (fissures cut
 * in, ridges stand proud, so silhouettes are irregular), swells gently, and
 * carries vertex colours for the patchiness of living bark — lichen-grey
 * patches and a damper, darker side.
 */
export function createBarkTube(options: BarkTubeOptions) {
  const { curve, radius, segmentsAround, segmentsAlong, height, textureSpan, fissureDepth, seamToward, seed } = options;
  const ringSize = segmentsAround + 1;
  const count = (segmentsAlong + 1) * ringSize;
  const positions = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const colors = new Float32Array(count * 3);

  const point = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const across = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const surface = new THREE.Vector3();
  const lichen = new THREE.Color(0.84, 0.89, 0.82);
  const tint = new THREE.Color();
  const shade = options.shadeToward.clone().normalize();
  const length = curve.getLength();
  const baseCircumference = Math.PI * 2 * radius(0);

  for (let i = 0; i <= segmentsAlong; i++) {
    const t = i / segmentsAlong;
    curve.getPointAt(t, point);
    curve.getTangentAt(t, tangent);
    // A stable frame: the seam direction projected off the tangent.
    side.copy(seamToward).addScaledVector(tangent, -seamToward.dot(tangent)).normalize();
    across.crossVectors(tangent, side).normalize();
    const r = radius(t);
    const along = t * length;

    for (let j = 0; j <= segmentsAround; j++) {
      const angle = (j / segmentsAround) * Math.PI * 2;
      direction.copy(side).multiplyScalar(Math.cos(angle)).addScaledVector(across, Math.sin(angle));
      surface.copy(point).addScaledVector(direction, r);

      const u = (j / segmentsAround) * (baseCircumference / textureSpan);
      const v = along / textureSpan;

      let calm = 1;
      let bore = 1;
      if (options.keepTrue) {
        const distance = surface.distanceTo(options.keepTrue.point);
        calm = smoothstep(distance, options.keepTrue.calm * 0.4, options.keepTrue.calm);
        bore = smoothstep(distance, options.keepTrue.flat, options.keepTrue.blend);
      }

      const swell =
        r *
        (0.016 * Math.sin(3 * angle + 0.09 * along + seed) +
          0.01 * Math.sin(5 * angle - 0.21 * along + 1.7 * seed) +
          0.025 * Math.sin(0.07 * along + 0.6 + seed) +
          0.006 * Math.sin(11 * angle + 0.5 * along));
      const relief = height(u, v);
      const fissure = -fissureDepth * Math.min(1, r / 5.5) * Math.pow(1 - relief, 1.3);
      surface.addScaledVector(direction, swell * calm + fissure * bore);

      const index = i * ringSize + j;
      positions.set([surface.x, surface.y, surface.z], index * 3);
      uvs.set([u, v], index * 2);

      // Living bark: lichen-grey patches; the shaded side darker and damper.
      const patch = 0.5 + 0.5 * Math.sin(0.15 * along + 2.1 * angle + seed) * Math.cos(0.11 * along - 1.4 * angle + 0.7);
      const grey = smoothstep(patch, 0.62, 0.92);
      const damp = smoothstep(direction.dot(shade), 0.0, 0.9) * (0.6 + 0.4 * Math.sin(0.09 * along + seed));
      tint.setRGB(1, 1, 1).lerp(lichen, grey * 0.7).multiplyScalar(1 - damp * 0.3);
      colors.set([tint.r, tint.g, tint.b], index * 3);
    }
  }

  const indices: number[] = [];
  for (let i = 0; i < segmentsAlong; i++) {
    for (let j = 0; j < segmentsAround; j++) {
      const a = i * ringSize + j;
      const b = (i + 1) * ringSize + j;
      // Counter-clockwise seen from outside, so normals face out.
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
