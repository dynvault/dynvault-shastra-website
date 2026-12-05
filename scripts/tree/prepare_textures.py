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
  leaf_color.png   the leaf scans in a rich forest green, their pale rims trimmed, with alpha (2K)
  leaf_normal.png  (1K)
  soil_color.png   soil patch with its edge dissolving into the page, darker
                   round the trunk (alpha), mapped once across the ground disc (1K)

Run from the project directory:  python3 scripts/tree/prepare_textures.py
Needs Pillow and NumPy. The sources are never modified.
"""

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
    graded = grade(color, (116, 94, 74), 0.7)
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


# Leaf rectangles in the scan atlas (px of 2048), as build_tree.py's LEAF_BOXES.
LEAF_BOXES = [(33, 41, 297, 1045), (337, 41, 690, 802), (1059, 101, 1329, 743), (1421, 41, 1670, 847), (35, 1289, 372, 2047), (444, 1180, 726, 2047), (865, 1234, 1149, 2047)]


def leaves():
    rgb = load("island_leaves_diff.png")
    alpha = load("island_leaves_alpha.png", "L")
    # Only the leaves the model maps (build_tree.py LEAF_BOXES); the scan's
    # stray twig fragments are cut out.
    used = np.zeros_like(alpha, bool)
    for x0, y0, x1, y1 in LEAF_BOXES:
        used[y0 : y1 + 1, x0 : x1 + 1] = True
    alpha = np.where(used, alpha, 0)
    # The fragments are near white; no leaf tissue is.
    alpha = np.where(rgb.min(-1) > 0.66, 0, alpha)
    # The scans have a bright yellow-green rim round every leaf, inside the
    # alpha mask. At the site's distance a leaf is only ~12 px across and
    # that rim washes the crown out pale: shrink the mask inside it, and
    # refill the edge with the leaf's own interior colour.
    mask = Image.fromarray(((alpha > 0.5) * 255).astype(np.uint8))
    eroded = mask.filter(ImageFilter.MinFilter(7))  # ≈ 3 px at 2K
    interior = np.asarray(eroded.filter(ImageFilter.MinFilter(9))) > 0
    alpha = np.asarray(eroded.filter(ImageFilter.GaussianBlur(0.8)), np.float32) / 255

    hsv = rgb_to_hsv(rgb)
    # Rich forest green (as the owner asked): keep each leaf's own light and
    # dark, pull yellowed or browned areas to the green, deepen it.
    target = 0.27
    hsv[..., 0] = hsv[..., 0] + (target - hsv[..., 0]) * 0.8
    hsv[..., 1] = np.clip(hsv[..., 1] * 1.12 + 0.04, 0, 0.86)
    hsv[..., 2] = np.clip(hsv[..., 2] * 0.84, 0, 1)
    green = hsv_to_rgb(hsv)

    # Everything outside the leaves' interiors takes the nearest interior
    # colour (bleeding outwards), so neither the rim nor mipmaps fringe.
    image = Image.fromarray((green * 255).astype(np.uint8))
    known = interior.copy()
    current = np.where(known[..., None], green, 0).astype(np.float32)
    for radius in (2, 3, 5, 8, 13, 21, 34):
        weight = Image.fromarray((known * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius))
        blurred = Image.fromarray((current * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius))
        w = np.asarray(weight, np.float32) / 255
        b = np.asarray(blurred, np.float32) / 255
        fill = (~known) & (w > 0.12)
        current[fill] = np.clip(b[fill] / w[fill][:, None], 0, 1)
        known = known | fill
    out = np.dstack([current, alpha])
    save(out, "leaf_color.png")
    save(load("island_leaves_nor_gl.png"), "leaf_normal.png", 1024)


def soil():
    size = 1024
    tile = Image.open(SOURCE / "soil_forest_ground_06.jpg").convert("RGB")
    # The disc is ≈ 120 units (1.7 m) across; the scan covers ≈ 1 m: tile it 1.7×.
    tiles = 1.7
    tile_px = int(size / tiles)
    tile = tile.resize((tile_px, tile_px), Image.LANCZOS)
    canvas = Image.new("RGB", (size, size))
    for y in range(0, size, tile_px):
        for x in range(0, size, tile_px):
            canvas.paste(tile, (x, y))
    rgb = np.asarray(canvas, np.float32) / 255
    rgb = grade(rgb, (96, 78, 62), 0.85)

    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    c = (size - 1) / 2
    dx, dy = (xx - c) / c, (yy - c) / c
    r = np.sqrt(dx * dx + dy * dy)
    angle = np.arctan2(dy, dx)
    # Irregular edge: low-frequency wobble of the fade radius.
    rng = np.random.default_rng(5)
    wobble = sum(a * np.sin(k * angle + p) for k, a, p in zip((3, 5, 8, 13), (0.022, 0.016, 0.01, 0.006), rng.random(4) * 6.28))
    edge = 0.95 + wobble
    alpha = np.clip((edge - r) / 0.5, 0, 1) ** 1.5
    # Darker towards the trunk (where the roots and the crown shade it).
    shade = 1 - 0.38 * np.exp(-((r / 0.16) ** 2)) - 0.12 * np.exp(-((r / 0.4) ** 2))
    rgb = rgb * shade[..., None]
    save(np.dstack([rgb, alpha]), "soil_color.png")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    bark()
    leaves()
    soil()
