/**
 * Builds the web copy of the SHASTRA tracker model.
 *
 *   ../shastra/tracker.glb  (read-only original, ~16.9 MB, 769 meshes)
 *     → public/assets/models/tracker.glb
 *
 * Problems in the original export that this fixes:
 *  1. `SH_Cutaway_Cutter` — a Blender boolean helper exported as a solid
 *     box that completely encloses the tracker, so the model renders as a
 *     grey block. It is removed.
 *  2. The device sits ~63 units from the origin under two opposing root
 *     rotations. Transforms are baked and the model is centred on the origin.
 *  3. 769 separate meshes (≈ 770 draw calls). Meshes are grouped into the
 *     tracker's physical assemblies (body, battery, electronics, seal,
 *     antenna, cap) and merged by material within each group, so the site
 *     can animate an exploded view that follows the real assembly order.
 *  4. ~333k triangles of uncompressed float geometry and a 3.8 MB PNG
 *     texture. Geometry is welded, simplified (visually lossless error),
 *     quantised and Meshopt-compressed; textures are resized to WebP.
 *
 * The bark-tone cap material has no texture in the export (it was likely
 * procedural in Blender); the site applies a texture at runtime.
 *
 * Usage: npm run model
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import {
  center,
  clearNodeTransform,
  dedup,
  flatten,
  getBounds,
  join,
  meshopt,
  prune,
  quantize,
  simplify,
  textureCompress,
  weld,
} from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const source = path.resolve(root, "../shastra/tracker.glb");
const target = path.join(root, "public/assets/models/tracker.glb");

/** Assemblies in physical order, from the tip of the body to the cap. */
export const GROUPS = ["body", "battery", "electronics", "seal", "mount", "antenna", "cap"];

/**
 * The bark material is shared by two separate parts. In the source file the
 * threaded cap mount is node `SHASTRA_Prototype_Model_2.001` and the domed
 * cap is `.002` (verified by rendering each in isolation).
 */
const CAP_MOUNT_NODE = "SHASTRA_Prototype_Model_2.001";

const BATTERY_MATERIALS = new Set([
  "SH_Battery_Label_ER14250",
  "SH_Insulator_Ring_Black",
]);

/** Classify a mesh node by name, material and position along the tracker axis (Y). */
function groupFor(nodeName, materialName, centerY) {
  if (materialName === "SH_Bark_Cap_Opaque") return nodeName === CAP_MOUNT_NODE ? "mount" : "cap";
  if (materialName.startsWith("SH_Antenna_")) return "antenna";
  if (materialName === "SH_Housing_PPS_GF40") return "body";
  if (materialName === "Matte Tire Rubber") return "seal";
  if (BATTERY_MATERIALS.has(materialName)) return "battery";
  // Nickel-plated parts span the battery terminals and the PCB contacts.
  if (materialName === "SH_Nickel_Plated_Steel") return centerY < 0 ? "battery" : "electronics";
  // Solder and terminations above the PCB belong to the antenna feed.
  if (centerY > 1.5) return "antenna";
  return "electronics";
}

async function main() {
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  await MeshoptSimplifier.ready;

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

  const document = await io.read(source);
  const docRoot = document.getRoot();
  const scene = docRoot.getDefaultScene() ?? docRoot.listScenes()[0];

  // 1. Remove the cutaway helper box.
  for (const node of docRoot.listNodes()) {
    if (node.getName() === "SH_Cutaway_Cutter") node.dispose();
  }

  // 2. Bake every transform into world space and centre the model.
  await document.transform(flatten());
  for (const node of docRoot.listNodes()) clearNodeTransform(node);
  await document.transform(center({ pivot: "center" }));
  for (const node of scene.listChildren()) clearNodeTransform(node);

  // 3. Group meshes into physical assemblies.
  const groupNodes = new Map(
    GROUPS.map((name) => {
      const node = document.createNode(name);
      scene.addChild(node);
      return [name, node];
    }),
  );

  for (const node of scene.listChildren()) {
    if (groupNodes.has(node.getName()) && !node.getMesh()) continue;
    const mesh = node.getMesh();
    if (!mesh) {
      node.dispose();
      continue;
    }
    const material = mesh.listPrimitives()[0]?.getMaterial()?.getName() ?? "";
    const bounds = getBounds(node);
    const centerY = (bounds.min[1] + bounds.max[1]) / 2;
    scene.removeChild(node);
    groupNodes.get(groupFor(node.getName(), material, centerY)).addChild(node);
  }

  // Unnamed PCB decal layers have no material; give them one shared material.
  const decal = document.createMaterial("SH_PCB_Decal").setBaseColorFactor([0.02, 0.1, 0.03, 1]).setRoughnessFactor(0.6);
  for (const mesh of docRoot.listMeshes()) {
    for (const prim of mesh.listPrimitives()) if (!prim.getMaterial()) prim.setMaterial(decal);
  }

  // 4. Merge, weld, compress.
  await document.transform(
    dedup(),
    join({ keepNamed: false }),
    weld(),
    // Error is relative to the model's size; 0.0005 is visually lossless here.
    simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: 0.0005 }),
    prune({ keepLeaves: false }),
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [1024, 1024] }),
    quantize(),
    meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
  document.createExtension(EXTMeshoptCompression).setRequired(true);

  await mkdir(path.dirname(target), { recursive: true });
  await io.write(target, document);

  const meshes = docRoot.listMeshes().length;
  const triangles = docRoot
    .listMeshes()
    .flatMap((m) => m.listPrimitives())
    .reduce((sum, p) => sum + (p.getIndices()?.getCount() ?? 0) / 3, 0);
  const b = getBounds(scene);
  console.log(`Wrote ${path.relative(root, target)}`);
  console.log(`  meshes: ${meshes}, triangles: ${Math.round(triangles)}`);
  console.log(`  bounds: ${b.min.map((v) => v.toFixed(3))} → ${b.max.map((v) => v.toFixed(3))}`);
  for (const [name, node] of groupNodes) {
    console.log(`  group ${name}: ${node.listChildren().length} mesh node(s)`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
