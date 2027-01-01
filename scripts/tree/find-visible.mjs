/**
 * Finds what of the tree can ever be seen. The Solution section's camera
 * follows one path (install.framing.ts), so much of the crown — the sprays
 * deep inside it and behind it — is never on screen. This draws the tree
 * into an id buffer from along that path, and from the sun (what casts the
 * outermost shadow must stay too), on the CPU, leaves cut out as on the
 * site. optimize-tree.mjs leaves out what no view shows.
 */
import { openingView, TRUNK_AXIS_X, TRUNK_RADIUS, ENTRY_ANGLE } from "../../src/components/three/install.framing.ts";

const TAN = Math.tan((13 * Math.PI) / 180); // InstallCanvas's FOV, halved
/** The model's origin in the scene (install.config.ts TRUNK_CENTER). */
const ORIGIN = [TRUNK_AXIS_X, 0, -TRUNK_RADIUS * Math.sin(ENTRY_ANGLE)];
const SUN = [-18, 30, 16]; // Daylight.tsx SUN_POSITION

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => {
  const l = Math.hypot(...v);
  return v.map((x) => x / l);
};

/** A camera at `eye` (model space) looking against `back`; perspective unless `half` (orthographic half-height) is given. */
function camera(eye, back, aspect, height, half) {
  const right = unit(cross([0, 1, 0], back));
  return { eye, back, right, up: cross(back, right), width: Math.round(height * aspect), height, aspect, half };
}

function views() {
  const list = [];
  const along = (overview, aspect, portrait, copyRight, pan) => {
    const { x, y, span, wideness } = openingView(overview, aspect, portrait, copyRight);
    const back = unit([-0.12, 0.06 + 0.11 * wideness, 1]);
    const distance = span / 2 / TAN;
    const eye = sub([x - pan + back[0] * distance, y + back[1] * distance, back[2] * distance], ORIGIN);
    // Sharper than any screen shows it over the whole tree.
    list.push(camera(eye, back, aspect * 1.25, overview > 0.8 ? 1500 : 1000));
  };
  for (let overview = 1; overview > 0.05; overview -= 0.075) {
    // The pan that keeps the crown clear of the copy (panClearOfCopy) moves the camera left.
    for (const pan of overview > 0.95 ? [0] : [0, 30, 65]) along(overview, 2, false, 0.46, pan);
    along(overview, 1.4, false, 0.5, 20);
  }
  along(1, 0.64, true, 0, 0);
  const back = unit(SUN);
  list.push(camera([back[0] * 320, 75 + back[1] * 320, back[2] * 320], back, 1, 1400, 175));
  return list;
}

/**
 * parts: [{ positions (world, xyz per corner), uvs | null, ids (per triangle) }]
 * alpha: { data, size } of the leaf texture. Returns a Uint8Array: 1 for each id some view shows.
 */
export function findVisible(parts, idCount, alpha) {
  const seen = new Uint8Array(idCount);
  for (const view of views()) {
    const { width, height, eye, right, up, back, half, aspect } = view;
    const depth = new Float32Array(width * height); // 1/distance (perspective) or closeness
    const shown = new Int32Array(width * height).fill(-1);
    for (const { positions, uvs, ids } of parts) {
      const s = new Float64Array(9);
      for (let t = 0; t < ids.length; t++) {
        let behind = false;
        for (let c = 0; c < 3; c++) {
          const k = (t * 3 + c) * 3;
          const dx = positions[k] - eye[0];
          const dy = positions[k + 1] - eye[1];
          const dz = positions[k + 2] - eye[2];
          const far = -(dx * back[0] + dy * back[1] + dz * back[2]);
          if (far < 2) {
            behind = true;
            break;
          }
          const reach = half ?? far * TAN;
          s[c * 3] = ((dx * right[0] + dy * right[1] + dz * right[2]) / (reach * aspect) / 2 + 0.5) * width;
          s[c * 3 + 1] = (0.5 - (dx * up[0] + dy * up[1] + dz * up[2]) / reach / 2) * height;
          s[c * 3 + 2] = half ? 1 - far / 1000 : 1 / far;
        }
        if (behind) continue;
        const x0 = Math.max(0, Math.ceil(Math.min(s[0], s[3], s[6]) - 0.5));
        const x1 = Math.min(width - 1, Math.floor(Math.max(s[0], s[3], s[6]) - 0.5));
        const y0 = Math.max(0, Math.ceil(Math.min(s[1], s[4], s[7]) - 0.5));
        const y1 = Math.min(height - 1, Math.floor(Math.max(s[1], s[4], s[7]) - 0.5));
        if (x0 > x1 || y0 > y1) continue;
        const area = (s[3] - s[0]) * (s[7] - s[1]) - (s[6] - s[0]) * (s[4] - s[1]);
        if (area === 0) continue;
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const px = x + 0.5;
            const py = y + 0.5;
            const b = ((px - s[0]) * (s[7] - s[1]) - (s[6] - s[0]) * (py - s[1])) / area;
            const c = ((s[3] - s[0]) * (py - s[1]) - (px - s[0]) * (s[4] - s[1])) / area;
            const a = 1 - b - c;
            if (a < 0 || b < 0 || c < 0) continue;
            const z = a * s[2] + b * s[5] + c * s[8];
            const at = y * width + x;
            if (z <= depth[at]) continue;
            if (uvs) {
              const k = t * 6;
              const u = a * uvs[k] + b * uvs[k + 2] + c * uvs[k + 4];
              const v = a * uvs[k + 1] + b * uvs[k + 3] + c * uvs[k + 5];
              const tx = Math.min(alpha.size - 1, Math.max(0, Math.floor(u * alpha.size)));
              const ty = Math.min(alpha.size - 1, Math.max(0, Math.floor(v * alpha.size)));
              if (alpha.data[ty * alpha.size + tx] < 128) continue;
            }
            depth[at] = z;
            shown[at] = ids[t];
          }
        }
      }
    }
    for (const id of shown) if (id >= 0) seen[id] = 1;
  }
  return seen;
}
