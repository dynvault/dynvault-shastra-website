/**
 * Builds the web copy of the sandalwood tree.
 *
 *   assets-src/tree/sandalwood-tree.raw.glb  (Blender export, scripts/tree/build_tree.py)
 *     → public/assets/models/sandalwood-tree.glb
 *
 * The export is already organised for the web (one wood mesh, one twig mesh,
 * the ground, four leaf sprays drawn by GPU instancing); this step only
 * makes it small:
 *  - the wood and the twigs share the bark material: joined into one mesh;
 *  - geometry quantised and Meshopt-compressed (with its filters);
 *  - what no view along the camera's path ever shows is left out
 *    (find-visible.mjs): sprays hidden in the crown, twigs behind them;
 *  - the sprays' leaves are simplified to what shows at their size;
 *  - instances sorted nearest first, each with its light baked in;
 *  - textures to WebP, each at the size it is seen at (the bark colour stays
 *    2K for the trunk close-up, where the tracker is screwed in).
 *
 * Usage: npm run model:tree
 */
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshGPUInstancing, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, flatten, join, meshopt, prune, quantize, simplifyPrimitive, textureCompress, weldPrimitive } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { findVisible } from "./find-visible.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const source = path.join(root, "assets-src/tree/sandalwood-tree.raw.glb");
const target = path.join(root, "public/assets/models/sandalwood-tree.glb");

/**
 * Texture name (from the Blender image) → [size, WebP quality, effort]. The
 * large bark maps are encoded at the most thorough effort (0–100: smaller at
 * the same quality); the small ones at the encoder's default.
 */
const TEXTURES = {
  bark_color: [2048, 70, 100],
  bark_normal: [1024, 82, 100],
  bark_orm: [512, 80],
  leaf_color: [1024, 86],
  leaf_normal: [512, 80],
  soil_color: [2048, 56, 100],
};

await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const document = await io.read(source);

for (const texture of document.getRoot().listTextures()) {
  if (!(texture.getName() in TEXTURES)) throw new Error(`Unexpected texture "${texture.getName()}"`);
}

/** Every view of the tree looks at it from the front, within a few degrees of this direction (y up). */
const VIEWED_FROM = [-0.12, 0.1, 0.99];
/** Towards the site's sun (Daylight.tsx), half-way to straight up: the sky lights the crown too. */
const LIT_FROM = normalize([-0.25, 0.9, 0.3]);

function normalize(v) {
  const length = Math.hypot(...v);
  return v.map((x) => x / length);
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A repeatable pseudo-random number in 0..1 for a place. */
const hash = (p) => {
  const x = Math.sin(p[0] * 12.9898 + p[1] * 78.233 + p[2] * 37.719) * 43758.5453;
  return x - Math.floor(x);
};

/** The sprays, each where it hangs (its middle is ≈ 6 below its twig). */
const batches = document
  .getRoot()
  .listNodes()
  .map((node) => ({ node, batch: node.getExtension("EXT_mesh_gpu_instancing") }))
  .filter(({ batch }) => batch);
const isSpray = (node) => node.getMesh().getName().startsWith("spray");
const places = (batch) => {
  const translation = batch.getAttribute("TRANSLATION");
  return Array.from({ length: translation.getCount() }, (_, i) => translation.getElement(i, []));
};
const crown = batches.filter(({ node }) => isSpray(node)).flatMap(({ batch }) => places(batch));

/**
 * How much light reaches a spray through the foliage above it: 1 in the
 * open, towards 0 deep in the crown. It gives the crown its depth: bright
 * tops on each mass of leaves, dark hollows between and beneath them.
 */
function openness(at) {
  let cover = 0;
  for (const other of crown) {
    const d = [other[0] - at[0], other[1] - at[1], other[2] - at[2]];
    const along = dot(d, LIT_FROM);
    if (along < 3 || along > 60) continue;
    const aside2 = dot(d, d) - along * along;
    const reach = 7 + along * 0.22;
    if (aside2 < 9 * reach * reach) cover += Math.exp(-aside2 / (reach * reach)) * (1 - along / 75);
  }
  return Math.exp(-cover * 0.17);
}

/** The wood above this height is looked at only from the camera's path; below it, the trunk stays whole. */
const WOOD_KEPT_BELOW = 48;

/** Which sprays (by batch and instance) and which wood triangles are ever seen. */
async function visibility() {
  const leaf = document.getRoot().listTextures().find((texture) => texture.getName() === "leaf_color");
  const { data, info } = await sharp(leaf.getImage()).resize(1024, 1024).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  const parts = [];
  let next = 0;
  const transformed = (matrix, p) => [0, 1, 2].map((r) => matrix[r] * p[0] + matrix[4 + r] * p[1] + matrix[8 + r] * p[2] + matrix[12 + r]);
  const firstSpray = new Map();
  for (const { node, batch } of batches.filter(({ node }) => isSpray(node))) {
    firstSpray.set(node, next);
    const world = node.getWorldMatrix();
    const [t, r, k] = ["TRANSLATION", "ROTATION", "SCALE"].map((name) => batch.getAttribute(name));
    for (const primitive of node.getMesh().listPrimitives()) {
      const index = primitive.getIndices().getArray();
      const position = primitive.getAttribute("POSITION");
      const uv = primitive.getAttribute("TEXCOORD_0");
      const corners = Array.from(index, (i) => position.getElement(i, []));
      const cornerUvs = Float32Array.from(Array.from(index, (i) => uv.getElement(i, [])).flat());
      for (let i = 0; i < t.getCount(); i++) {
        const [x, y, z, w] = r.getElement(i, []);
        const scale = k.getElement(i, []);
        const move = t.getElement(i, []);
        const positions = new Float32Array(corners.length * 3);
        corners.forEach((corner, c) => {
          const v = corner.map((value, axis) => value * scale[axis]);
          // v + 2w(q × v) + 2q × (q × v)
          const q = [y * v[2] - z * v[1], z * v[0] - x * v[2], x * v[1] - y * v[0]];
          const qq = [y * q[2] - z * q[1], z * q[0] - x * q[2], x * q[1] - y * q[0]];
          positions.set(transformed(world, [0, 1, 2].map((a) => v[a] + 2 * (w * q[a] + qq[a]) + move[a])), c * 3);
        });
        parts.push({ positions, uvs: cornerUvs, ids: new Int32Array(index.length / 3).fill(next + i) });
      }
    }
    next += t.getCount();
  }
  const wood = [];
  for (const node of document.getRoot().listNodes()) {
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      if (primitive.getMaterial()?.getName() !== "bark") continue;
      const index = primitive.getIndices().getArray();
      const position = primitive.getAttribute("POSITION");
      const world = node.getWorldMatrix();
      const positions = new Float32Array(index.length * 3);
      index.forEach((i, c) => positions.set(transformed(world, position.getElement(i, [])), c * 3));
      parts.push({ positions, uvs: null, ids: Int32Array.from({ length: index.length / 3 }, (_, i) => next + i) });
      wood.push({ primitive, index, positions, first: next });
      next += index.length / 3;
    }
  }
  return { seen: findVisible(parts, next, { data, size: info.width }), firstSpray, wood };
}

const { seen, firstSpray, wood } = await visibility();

for (const { primitive, index, positions, first } of wood) {
  // Triangles next to a visible one stay as well, so no edge is ever left open.
  const touched = new Set();
  for (let t = 0; t < index.length / 3; t++) if (seen[first + t]) for (let c = 0; c < 3; c++) touched.add(index[t * 3 + c]);
  const kept = [];
  for (let t = 0; t < index.length / 3; t++) {
    const corners = [index[t * 3], index[t * 3 + 1], index[t * 3 + 2]];
    const low = Math.min(positions[t * 9 + 1], positions[t * 9 + 4], positions[t * 9 + 7]) < WOOD_KEPT_BELOW;
    if (low || corners.some((corner) => touched.has(corner))) kept.push(...corners);
  }
  console.log(`  wood: ${kept.length / 3} of ${index.length / 3} triangles are ever seen`);
  primitive.getIndices().setArray(new Uint32Array(kept));
}

for (const { node, batch } of batches) {
  const at = places(batch);
  // Nearest first, so what stands behind fails the depth test before it is shaded.
  const order = at
    .map((_, i) => i)
    .filter((i) => !isSpray(node) || seen[firstSpray.get(node) + i])
    .sort((a, b) => dot(at[b], VIEWED_FROM) - dot(at[a], VIEWED_FROM));
  for (const semantic of batch.listSemantics()) {
    const attribute = batch.getAttribute(semantic);
    attribute.setArray(new Float32Array(order.flatMap((i) => attribute.getElement(i, [])))).setNormalized(false);
  }
  if (isSpray(node)) console.log(`  ${node.getMesh().getName()}: ${order.length} of ${at.length} are ever seen`);
  // One colour per instance (three multiplies it in): r, g, b around 1. For
  // the crown, r carries the light and g the spray's own shade (foliage.ts).
  const colors = new Float32Array(order.length * 3);
  order.forEach((i, k) => {
    const h = hash(at[i]);
    colors.set(isSpray(node) ? [openness(at[i]), h, 0] : [0.78 + 0.44 * h, 0.8 + 0.4 * h, 0.76 + 0.4 * hash([h, 1, 2])], k * 3);
  });
  batch.setAttribute("_COLOR_0", document.createAccessor().setType("VEC3").setArray(colors).setBuffer(document.getRoot().listBuffers()[0]));
}

/**
 * A leaf is a few pixels across over the whole tree, and never fills more
 * than a small part of the frame: fewer folds in the blade are enough. The
 * outline is kept close, as the leaf is cut out of it.
 */
const LEAF_DETAIL = 0.4;
/**
 * The sprays are four shapes, each drawn in one go: nearest first within a
 * shape, but the second shape's sprays would still be painted over much of
 * the first's. Cut into slices by depth, all four shapes of the nearest
 * slice are drawn before the next (SandalwoodTree.tsx orders them by name),
 * and what they hide is never shaded.
 */
const SLICES = 5;
const sprayMeshes = new Set(batches.filter(({ node }) => isSpray(node)).map(({ node }) => node.getMesh()));
const sprayBatches = batches.filter(({ node }) => isSpray(node));
const nearness = sprayBatches.flatMap(({ batch }) => places(batch).map((p) => dot(p, VIEWED_FROM))).sort((a, b) => b - a);
const sliceOf = (p) => {
  const near = dot(p, VIEWED_FROM);
  let slice = 0;
  while (slice < SLICES - 1 && near < nearness[Math.floor(((slice + 1) * nearness.length) / SLICES)]) slice++;
  return slice;
};
for (const { node, batch } of sprayBatches) {
  const at = places(batch);
  const shape = node.getMesh().getName();
  for (let slice = 0; slice < SLICES; slice++) {
    const members = at.map((_, i) => i).filter((i) => sliceOf(at[i]) === slice);
    if (members.length === 0) continue;
    const part = document.createExtension(EXTMeshGPUInstancing).createInstancedMesh();
    for (const semantic of batch.listSemantics()) {
      const attribute = batch.getAttribute(semantic);
      const values = new Float32Array(members.flatMap((i) => attribute.getElement(i, [])));
      part.setAttribute(semantic, document.createAccessor().setType(attribute.getType()).setArray(values).setBuffer(document.getRoot().listBuffers()[0]));
    }
    const sliced = document
      .createNode(`spray-slice${slice}-${shape}`)
      .setMesh(node.getMesh())
      .setMatrix(node.getMatrix())
      .setExtension("EXT_mesh_gpu_instancing", part);
    (node.getParentNode() ?? document.getRoot().listScenes()[0]).addChild(sliced);
  }
  node.dispose();
}

await MeshoptSimplifier.ready;
for (const mesh of sprayMeshes) {
  for (const primitive of mesh.listPrimitives()) {
    weldPrimitive(primitive);
    simplifyPrimitive(primitive, { simplifier: MeshoptSimplifier, ratio: LEAF_DETAIL, error: 0.02 });
  }
}

await document.transform(
  dedup({ keepUniqueNames: true }),
  flatten(),
  join({ keepNamed: false }),
  // The leaves' second UV set is data for the site's shader, not a texture's.
  prune({ keepAttributes: true }),
  ...Object.entries(TEXTURES).map(([name, [size, quality, effort]]) =>
    textureCompress({ encoder: sharp, targetFormat: "webp", pattern: new RegExp(`^${name}$`), resize: [size, size], quality, effort }),
  ),
  quantize(),
  // "high": meshopt's attribute filters on top of quantisation.
  meshopt({ encoder: MeshoptEncoder, level: "high" }),
);
document.createExtension(EXTMeshoptCompression).setRequired(true);

await mkdir(path.dirname(target), { recursive: true });
await io.write(target, document);

const meshes = document.getRoot().listMeshes();
console.log(`${path.relative(root, target)}: ${((await stat(target)).size / 1e6).toFixed(2)} MB, ${meshes.length} meshes`);
for (const mesh of meshes) {
  const triangles = mesh.listPrimitives().reduce((sum, p) => sum + (p.getIndices()?.getCount() ?? 0) / 3, 0);
  console.log(`  ${mesh.getName()}: ${triangles} triangles, ${mesh.listPrimitives().map((p) => p.getMaterial()?.getName()).join(", ")}`);
}
