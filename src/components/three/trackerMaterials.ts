import * as THREE from "three";
import { TRACKER_PARTS, type TrackerPart } from "./tracker.config";

/** The cap's material name in the optimised GLB (it has no texture of its own). */
const BARK_MATERIAL = "SH_Bark_Cap_Opaque";

/**
 * Prepares the GLB's materials for real-time rendering. Idempotent, because
 * useGLTF caches the scene between mounts.
 */
export function prepareTrackerScene(scene: THREE.Group, bark: THREE.Texture) {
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

  tagParts(scene);
}

/** Tags each mesh with its part, so the pointer can tell which part it is over. */
function tagParts(scene: THREE.Group) {
  for (const part of TRACKER_PARTS) {
    scene.getObjectByName(part)?.traverse((object) => {
      if (object instanceof THREE.Mesh) object.userData.part = part satisfies TrackerPart;
    });
  }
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
