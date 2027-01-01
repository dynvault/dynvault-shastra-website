"""Textures for the sandalwood tree model, from CC0 sources.

Sources (assets-src/tree/source/, downloaded from Poly Haven, CC0 1.0):
  bark01_*            "Bark Brown 01" (bark_brown_01), 2K
  island_leaves_*     leaf scans from "Island Tree 01" (island_tree_01), 2K
  soil_forest_ground_06.jpg  "Forest Ground 06" (forest_ground_06), 1K

Writes assets-src/tree/textures/ (inputs to scripts/tree/build_tree.py):
  bark_color.png   bark graded to the owner's reference: warm tan-brown, coarse dark fissures
  bark_normal.png  OpenGL normal map (1K)
  bark_orm.png     R = ambient occlusion, G = roughness, B = metalness (1K)
  bark_disp.png    height, for the modifier that cuts the fissures into the trunk (1K)
  leaf_color.png   the leaf scans in their own natural greens, packed into one atlas, with alpha (2K)
  leaf_normal.png  (1K)
  leaf_atlas.json  where each leaf is in the atlas, and its outline
  soil_color.png   an island of soil with a crumbling edge (alpha), darker round
                   the trunk, strewn with dried leaves, mapped once across the disc (2K)
  grove_ground.png the same for a farm's ground, greener (2K)

Run from the project directory:  python3 scripts/tree/prepare_textures.py
Needs Pillow and NumPy. The sources are never modified.
"""

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "assets-src/tree/source"
OUT = ROOT / "assets-src/tree/textures"


def load(name, mode="RGB"):
    return np.asarray(Image.open(SOURCE / name).convert(mode), np.float32) / 255.0


def save(array, name, size=None):
    image = Image.fromarray((np.clip(array, 0, 1) * 255 + 0.5).astype(np.uint8))
    if size:
        image = image.resize((size, size), Image.LANCZOS)
    image.save(OUT / name, optimize=True)
    print(name, image.size, image.mode)


def srgb_to_linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def linear_to_srgb(c):
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 0), 1 / 2.4) - 0.055)


def grade(rgb, target_mean, saturation):
    """Moves the image's mean colour to `target_mean` (sRGB 0–255), keeping its detail."""
    linear = srgb_to_linear(rgb)
    luma = linear @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    linear = luma[..., None] + (linear - luma[..., None]) * saturation
    mean = linear.reshape(-1, 3).mean(0)
    target = srgb_to_linear(np.array(target_mean, np.float32) / 255.0)
    return linear_to_srgb(linear * (target / mean))


def bark():
    color = load("bark01_diff.jpg")
    # As the reference's trunk: warm tan-brown ridges, the fissures dark,
    # less yellow than the scan.
    graded = grade(color, (126, 104, 83), 0.68)
    save(graded, "bark_color.png")
    save(load("bark01_nor_gl.jpg"), "bark_normal.png", 1024)
    arm = load("bark01_arm.jpg")
    arm[..., 2] = 0.0  # bark is not metal
    save(arm, "bark_orm.png", 1024)
    save(load("bark01_disp.jpg"), "bark_disp.png", 1024)


def rgb_to_hsv(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = rgb.max(-1)
    mn = rgb.min(-1)
    d = mx - mn + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6.0
    s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    return np.stack([h, s, mx], -1)


def hsv_to_rgb(hsv):
    h, s, v = hsv[..., 0] * 6, hsv[..., 1], hsv[..., 2]
    i = np.floor(h).astype(int) % 6
    f = h - np.floor(h)
    p, q, t = v * (1 - s), v * (1 - s * f), v * (1 - s * (1 - f))
    choices = [(v, t, p), (q, v, p), (p, v, t), (p, q, v), (t, p, v), (v, p, q)]
    out = np.zeros(h.shape + (3,), np.float32)
    for k, (a, b, c) in enumerate(choices):
        mask = i == k
        out[mask] = np.stack([a[mask], b[mask], c[mask]], -1)
    return out


# Leaf rectangles in the scan atlas (px of 2048): x0, y0, x1, y1, tip up.
LEAF_BOXES = [(33, 41, 297, 815), (337, 41, 690, 802), (1059, 101, 1329, 743), (1421, 41, 1670, 847), (35, 1289, 372, 1990), (444, 1180, 726, 2047), (865, 1234, 1149, 2047)]
# The packed atlas: four columns, two rows; the eighth cell is twig bark.
ATLAS = 2048
CELL_W, CELL_H = ATLAS // 4, ATLAS // 2
CELL_MARGIN = 28
ROWS = 9  # heights at which each leaf's outline is measured for its mesh


def bleed(rgb, known):
    """Spreads the known colours outwards, so neither edges nor mipmaps fringe."""
    current = np.where(known[..., None], rgb, 0).astype(np.float32)
    known = known.copy()
    for radius in (2, 3, 5, 8, 13, 21, 34, 55):
        weight = Image.fromarray((known * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius))
        blurred = Image.fromarray((np.where(known[..., None], current, 0) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius))
        w = np.asarray(weight, np.float32) / 255
        b = np.asarray(blurred, np.float32) / 255
        fill = (~known) & (w > 0.12)
        current[fill] = np.clip(b[fill] / w[fill][:, None], 0, 1)
        known |= fill
    mean = current[known].mean(0)
    current[~known] = mean
    return current


def leaves():
    """The leaf scans, packed into one atlas with their own natural colours
    (each leaf keeps its veins, blemishes and its own shade of green)."""
    rgb = load("island_leaves_diff.png")
    alpha = load("island_leaves_alpha.png", "L")
    normal = load("island_leaves_nor_gl.png")
    # Stray fragments in the scan are near white; no leaf tissue is.
    alpha = np.where(rgb.min(-1) > 0.66, 0, alpha)

    color = np.zeros((ATLAS, ATLAS, 3), np.float32)
    cover = np.zeros((ATLAS, ATLAS), np.float32)
    normals = np.zeros((ATLAS, ATLAS, 3), np.float32)
    normals[:] = (0.5, 0.5, 1.0)
    known = np.zeros((ATLAS, ATLAS), bool)
    cells = []
    for index, (x0, y0, x1, y1) in enumerate(LEAF_BOXES):
        w, h = x1 - x0, y1 - y0
        scale = min((CELL_W - 2 * CELL_MARGIN) / w, (CELL_H - 2 * CELL_MARGIN) / h)
        size = (round(w * scale), round(h * scale))

        def part(source):
            return np.asarray(Image.fromarray((source[y0:y1, x0:x1] * 255).astype(np.uint8)).resize(size, Image.LANCZOS), np.float32) / 255

        leaf, mask, bumps = part(rgb), part(alpha), part(normal)
        # Trim the scan's bright rim: a little is natural, all of it washes
        # the crown out when a leaf is only a few pixels across.
        trimmed = Image.fromarray(((mask > 0.5) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5))
        inside = np.asarray(trimmed.filter(ImageFilter.MinFilter(5))) > 0
        mask = np.asarray(trimmed.filter(ImageFilter.GaussianBlur(0.9)), np.float32) / 255

        # The scan's relief stands on end at the cut edge, which glints as white
        # dots round every leaf: level it out towards the edge.
        level = np.asarray(trimmed.filter(ImageFilter.MinFilter(15)).filter(ImageFilter.GaussianBlur(5)), np.float32)[..., None] / 255
        bumps = bumps * level + np.array([0.5, 0.5, 1.0], np.float32) * (1 - level)

        hsv = rgb_to_hsv(leaf)
        # The ochre of ageing leaves, part of the way back to a living green;
        # each leaf's own variation stays.
        hsv[..., 0] += (0.275 - hsv[..., 0]) * 0.72
        hsv[..., 1] = np.clip(hsv[..., 1] * 0.94, 0, 0.78)
        leaf = hsv_to_rgb(hsv)
        # Even the scans' exposure out (one is far darker than the others).
        luma = leaf[inside].mean()
        leaf = np.clip(leaf * (0.25 / luma) ** 0.8, 0, 1)

        cx, cy = (index % 4) * CELL_W, (index // 4) * CELL_H
        px, py = cx + (CELL_W - size[0]) // 2, cy + (CELL_H - size[1]) // 2
        region = (slice(py, py + size[1]), slice(px, px + size[0]))
        color[region], cover[region], normals[region], known[region] = leaf, mask, bumps, inside

        # The outline, base (0) to tip (1), for a mesh that hugs the leaf.
        solid = mask > 0.1
        rows = []
        for k in range(ROWS):
            at = 1 - k / (ROWS - 1)
            lo, hi = max(0, int((at - 0.5 / ROWS) * size[1])), min(size[1], int((at + 0.5 / ROWS) * size[1]) + 1)
            columns = np.nonzero(solid[lo:hi].any(0))[0]
            rows.append([int(columns.min()), int(columns.max())] if len(columns) else [size[0] // 2, size[0] // 2])
        cells.append({"x": px, "y": py, "w": size[0], "h": size[1], "rows": rows})

    # Twig bark (the eighth cell): young shoots, green-brown.
    x, y = 3 * CELL_W, CELL_H
    twig = Image.open(SOURCE / "bark01_diff.jpg").convert("RGB").resize((CELL_H, CELL_H), Image.LANCZOS).crop((0, 0, CELL_W, CELL_H))
    twig = grade(np.asarray(twig, np.float32) / 255, (104, 92, 58), 0.6)
    region = (slice(y, y + CELL_H), slice(x, x + CELL_W))

    color = bleed(color, known)
    color[region], cover[region] = twig, 1.0
    save(np.dstack([color, cover]), "leaf_color.png")
    save(normals, "leaf_normal.png", 1024)
    (OUT / "leaf_atlas.json").write_text(json.dumps({"size": ATLAS, "leaves": cells, "twig": [x, y, CELL_W, CELL_H]}, indent=1))


def noise(size, cells, rng):
    """Smooth value noise in 0..1, `cells` features across."""
    grid = Image.fromarray((rng.random((cells, cells)) * 255).astype(np.uint8))
    return np.asarray(grid.resize((size, size), Image.BICUBIC), np.float32) / 255


def fallen_leaves(rgb, alpha, count, length, spread, rng):
    """Scatters dried leaves (the tree's own scans, browned) over an island of
    soil, each with its shadow. They run past the soil's edge, as they do."""
    size = rgb.shape[0]
    atlas = Image.open(OUT / "leaf_color.png").convert("RGBA")
    cells = json.loads((OUT / "leaf_atlas.json").read_text())["leaves"]
    image = Image.fromarray((np.clip(np.dstack([rgb, alpha]), 0, 1) * 255).astype(np.uint8), "RGBA")
    # From the reference's forest floor: grey-brown and umber, a few pale tan and russet.
    palette = [(98, 74, 54), (120, 92, 66), (84, 62, 46), (142, 114, 86), (160, 134, 106), (124, 76, 46), (70, 54, 42)]
    weights = np.array([5, 5, 4, 3, 1.4, 1.6, 3])
    dried = []
    for cell in cells:
        leaf = np.asarray(atlas.crop((int(cell["x"]), int(cell["y"]), int(cell["x"] + cell["w"]), int(cell["y"] + cell["h"]))), np.float32) / 255
        luma = leaf[..., :3] @ np.array([0.3, 0.59, 0.11], np.float32)
        solid = leaf[..., 3] > 0.5
        dried.append((np.clip(luma / max(luma[solid].mean(), 1e-3), 0.35, 1.8), leaf[..., 3]))
    for _ in range(count):
        luma, mask = dried[rng.integers(len(dried))]
        tint = np.array(palette[rng.choice(len(palette), p=weights / weights.sum())], np.float32) / 255 * rng.uniform(0.72, 1.12)
        leaf = Image.fromarray((np.clip(np.dstack([luma[..., None] * tint, mask]), 0, 1) * 255).astype(np.uint8), "RGBA")
        h = length * rng.uniform(0.65, 1.2)
        # Curled and lying at all angles: foreshortened one way or the other.
        w = h * leaf.width / leaf.height * rng.uniform(0.45, 1.0)
        leaf = leaf.resize((max(3, int(w)), max(5, int(h))), Image.LANCZOS).rotate(rng.uniform(0, 360), expand=True, resample=Image.BICUBIC)
        r, a = spread * np.sqrt(rng.uniform(0.004, 1)), rng.uniform(0, 2 * np.pi)
        x = int(size / 2 * (1 + r * np.cos(a)) - leaf.width / 2)
        y = int(size / 2 * (1 + r * np.sin(a)) - leaf.height / 2)
        shade = Image.new("RGBA", leaf.size, (16, 11, 8, 0))
        shade.putalpha(leaf.getchannel("A").point(lambda v: int(v * 0.6)))
        lift = max(1, int(h * 0.07))
        image.alpha_composite(shade, (max(0, x + lift), max(0, y + lift)))
        image.alpha_composite(leaf, (max(0, x), max(0, y)))
    out = np.asarray(image, np.float32) / 255
    return out[..., :3], out[..., 3]


def island(name, seed, mean, tiles, edge_at, moss, leaves_count, leaf_length, trunk_shade):
    """A piece of forest floor: real soil, sharp, its edge crumbling away as
    earth does (not a fog), damp and dry patches, moss, fallen leaves, and a
    faint contact shadow on the page round it."""
    size = 2048
    rng = np.random.default_rng(seed)
    tile = Image.open(SOURCE / "soil_forest_ground_06.jpg").convert("RGB")
    tile_px = int(size / tiles)
    tile = tile.resize((tile_px, tile_px), Image.LANCZOS)
    canvas = Image.new("RGB", (size, size))
    for j, y in enumerate(range(0, size, tile_px)):
        for i, x in enumerate(range(0, size, tile_px)):
            # Turned from tile to tile, so the repeat does not show.
            canvas.paste(tile.rotate(90 * ((i * 2 + j * 3) % 4)), (x, y))
    rgb = grade(np.asarray(canvas, np.float32) / 255, mean, 0.9)

    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    c = (size - 1) / 2
    r = np.hypot(xx - c, yy - c) / c
    patches = 0.6 * noise(size, 9, rng) + 0.4 * noise(size, 26, rng)
    rgb = rgb * (0.66 + 0.68 * patches)[..., None]
    # Moss and short growth, in patches broken up by the soil's own grain.
    grain = rgb @ np.array([0.3, 0.59, 0.11], np.float32)
    grain = grain / grain.mean()
    growth = 0.5 * noise(size, 11, rng) + 0.3 * noise(size, 40, rng) + 0.2 * noise(size, 300, rng)
    cover = np.clip((growth - (0.66 - 0.3 * moss)) / 0.12, 0, 1)[..., None] * min(1.0, 0.45 + moss)
    green = np.array([0.27, 0.32, 0.13], np.float32) * (0.55 + 0.5 * grain)[..., None]
    rgb = rgb * (1 - cover) + green * cover
    if trunk_shade:
        rgb = rgb * (1 - 0.5 * np.exp(-((r / 0.15) ** 2)) - 0.12 * np.exp(-((r / 0.42) ** 2)))[..., None]

    rough = 0.4 * noise(size, 7, rng) + 0.26 * noise(size, 24, rng) + 0.2 * noise(size, 80, rng) + 0.14 * noise(size, 260, rng)
    edge = edge_at + (rough - 0.5) * 0.26
    earth = np.clip((edge - r) / 0.02, 0, 1)
    rgb, earth = fallen_leaves(rgb, earth, leaves_count, leaf_length, edge_at + 0.015, rng)
    shadow = 0.24 * np.clip((0.99 - r) / 0.14, 0, 1) ** 1.6
    alpha = earth + (1 - earth) * shadow
    dark = np.array([0.16, 0.13, 0.11], np.float32)
    rgb = (rgb * earth[..., None] + dark * ((1 - earth) * shadow)[..., None]) / np.maximum(alpha, 1e-3)[..., None]
    save(np.dstack([rgb, alpha]), name)


def soil():
    # Under the tree: the disc is ≈ 172 units (2.4 m) across; the scan covers ≈ 1 m.
    island("soil_color.png", 5, (80, 62, 47), 2.25, 0.88, 0.35, 1900, 55, True)
    # A farm's ground (scripts/tree/render_groves.py): larger, greener.
    island("grove_ground.png", 11, (92, 74, 54), 6.0, 0.88, 1.0, 2600, 15, False)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    bark()
    leaves()
    soil()
