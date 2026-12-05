/**
 * Builds the web copy of the sandalwood tree.
 *
 *   assets-src/tree/sandalwood-tree.raw.glb  (Blender export, scripts/tree/build_tree.py)
 *     → public/assets/models/sandalwood-tree.glb
 *
 * The export is already organised for the web (one wood mesh, one twig mesh,
 * the ground, three leaf sprays drawn by GPU instancing); this step only
 * makes it small:
 *  - the wood and the twigs share the bark material: joined into one mesh;
 *  - geometry quantised and Meshopt-compressed (with its filters);
 *  - textures to WebP, each at the size it is seen at (the bark colour stays
 *    2K for the trunk close-up, where the tracker is screwed in).
 *
 * Usage: npm run model:tree
 */
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, flatten, join, meshopt, prune, quantize, textureCompress } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const source = path.join(root, "assets-src/tree/sandalwood-tree.raw.glb");
const target = path.join(root, "public/assets/models/sandalwood-tree.glb");

/**
 * Texture name (from the Blender image) → [size, WebP quality, effort]. The
 * large bark maps are encoded at the most thorough effort (0–100: smaller at
 * the same quality); the small ones at the encoder's default.
 */
const TEXTURES = {
  bark_color: [2048, 80, 100],
  bark_normal: [1024, 82, 100],
  bark_orm: [512, 80],
  leaf_color: [1024, 86],
  leaf_normal: [512, 80],
  soil_color: [512, 80],
};

await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const document = await io.read(source);

for (const texture of document.getRoot().listTextures()) {
  if (!(texture.getName() in TEXTURES)) throw new Error(`Unexpected texture "${texture.getName()}"`);
}

await document.transform(
  dedup(),
  flatten(),
  join({ keepNamed: false }),
  prune(),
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
