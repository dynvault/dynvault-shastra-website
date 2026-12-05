"""Derivatives of the supplied tree image (public/assets/images/new_tree.png).

The original is never modified. This script writes:

  public/assets/images/shastra-tree.png   the whole tree, standing on a
                                           patch of soil (source for
                                           next/image, which serves it as
                                           AVIF/WebP at the needed widths)
  public/assets/images/shastra-trunk.png  the trunk and lower crown, for
                                           the "How it works" diagram

Two changes to the picture itself:

* Ground. The supplied tree has no ground: it would float on the white
  page. A low, irregular patch of soil is painted under the root flare, lit
  from the left like the scene, with contact shadow where the roots meet it
  and a faint canopy shadow falling to the right.
* Bark tone. The supplied trunk is a light tan; the 3D close-up the view
  zooms into (and the How it works magnifier) shows the site's darker
  sandalwood bark. Only wood pixels (brown, not green) are moved towards
  that tone, so the crossfade between them is seamless. Foliage is untouched.

Run from the project directory:  python3 scripts/tree-images.py
Needs Pillow and NumPy.
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "public/assets/images/new_tree.png"
OUT = ROOT / "public/assets/images"

# Where the root flare meets the ground in the source, and its centre line.
GROUND_Y = 1523
TRUNK_X = 516
# Extra canvas below the source for the soil.
PAD_BOTTOM = 64

# Mean bark colour of the 3D close-up (sRGB) as framed at the crossfade, and
# of the supplied trunk: the wood is scaled channel by channel between them.
BARK_3D = np.array([62.0, 50.0, 40.0])
BARK_SOURCE = np.array([130.0, 102.0, 72.0])


def noise(shape, scale, seed):
    """Smooth value noise in [0, 1] (bicubic-upscaled random grid)."""
    rng = np.random.default_rng(seed)
    h, w = shape
    small = rng.random((max(2, h // scale + 2), max(2, w // scale + 2)))
    img = Image.fromarray((small * 255).astype(np.uint8)).resize((w + scale, h + scale), Image.BICUBIC)
    return np.asarray(img, dtype=np.float32)[:h, :w] / 255.0


def grade_wood(rgb, alpha):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    # Brown (red over green) is wood; green-dominant is foliage. Soft edge.
    wood = np.clip((r / np.maximum(g, 1.0) - 1.0) / 0.12, 0.0, 1.0) * (alpha > 0)
    factor = BARK_3D / BARK_SOURCE
    graded = rgb * (1.0 + (factor - 1.0) * wood[..., None])
    return graded


def soil(width, height, seed=7):
    """The soil patch: RGBA, the ground's top edge at y = GROUND_Y."""
    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)
    # A low ellipse, wider than the root flare, its rim irregular.
    rx, ry = 250.0, 24.0
    cy = GROUND_Y + 5
    angle = np.arctan2((yy - cy) / ry, (xx - TRUNK_X) / rx)
    rim = 1.0 + 0.07 * np.sin(3 * angle + 0.7) + 0.04 * np.sin(5 * angle + 2.1)
    d = np.sqrt(((xx - TRUNK_X) / (rx * rim)) ** 2 + ((yy - cy) / (ry * rim)) ** 2)
    # A long, soft falloff into the page: no hard rim, no smeared edge.
    coverage = np.clip((1.0 - d) / 0.6, 0.0, 1.0) ** 1.4

    # Earth: warm brown, mottled, with fine grain and small crumbs.
    base = np.array([104.0, 82.0, 62.0])
    mottle = noise((height, width), 18, seed + 1) * 0.6 + noise((height, width), 5, seed + 2) * 0.4
    grain = np.random.default_rng(seed + 3).normal(0, 1, (height, width)).astype(np.float32)
    crumbs = (np.random.default_rng(seed + 4).random((height, width)) > 0.985).astype(np.float32)
    crumbs = np.asarray(Image.fromarray((crumbs * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7)), np.float32) / 255
    shade = 0.78 + 0.32 * mottle + 0.05 * grain - 0.25 * crumbs
    # Lit from the left, as the scene's sun.
    shade *= 1.0 + 0.12 * np.clip((TRUNK_X - xx) / rx, -1, 1)
    rgb = base[None, None, :] * shade[..., None]
    return rgb, coverage


def contact_shadow(alpha, width, height):
    """Occlusion where the roots meet the soil, and the canopy's faint shadow."""
    roots = np.zeros((height, width), np.float32)
    band = slice(GROUND_Y - 26, GROUND_Y + 2)
    roots[band] = alpha[band] / 255.0
    near = np.asarray(Image.fromarray((roots * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(7)), np.float32) / 255
    wide = np.asarray(Image.fromarray((roots * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(22)), np.float32) / 255
    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)
    # The crown's shadow: a soft, broad patch reaching right (away from the sun).
    canopy = np.exp(-(((xx - TRUNK_X - 70) / 230) ** 2 + ((yy - GROUND_Y - 10) / 22) ** 2))
    below = (yy >= GROUND_Y - 4).astype(np.float32)
    return np.clip(1.6 * near + 0.9 * wide, 0, 1) * 0.45 * below + 0.2 * canopy * below


def main():
    src = Image.open(SOURCE).convert("RGBA")
    w, h = src.size
    height = h + PAD_BOTTOM
    tree = np.zeros((height, w, 4), np.float32)
    tree[:h] = np.asarray(src, np.float32)
    rgb, alpha = tree[..., :3], tree[..., 3]

    rgb = grade_wood(rgb, alpha)

    soil_rgb, soil_a = soil(w, height)
    shadow = contact_shadow(alpha, w, height)
    soil_rgb = soil_rgb * (1.0 - shadow[..., None])

    # The roots' feet settle into the soil: a few pixels of earth over their base.
    yy = np.mgrid[0:height, 0:w][0].astype(np.float32)
    settle = np.clip((yy - (GROUND_Y - 5)) / 7.0, 0, 1) * soil_a
    a_tree = alpha / 255.0 * (1.0 - 0.85 * settle)

    out_a = a_tree + soil_a * (1.0 - a_tree)
    out_rgb = (rgb * a_tree[..., None] + soil_rgb * (soil_a * (1.0 - a_tree))[..., None]) / np.maximum(out_a, 1e-6)[..., None]
    out = np.dstack([np.clip(out_rgb, 0, 255), np.clip(out_a * 255, 0, 255)]).astype(np.uint8)
    full = Image.fromarray(out, "RGBA")

    # Trim to the visible tree (and soil), keeping a little margin.
    box = full.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox()
    margin = 12
    box = (max(0, box[0] - margin), max(0, box[1] - margin), min(w, box[2] + margin), min(height, box[3] + margin))
    full = full.crop(box)
    full.save(OUT / "shastra-tree.png", optimize=True)
    print("shastra-tree.png", full.size, "crop box", box)

    # The diagram's tree: the trunk on its soil under the lower crown, the
    # tracker's cap seated on it.
    trunk = diagram_tree(full)
    trunk.save(OUT / "shastra-trunk.png", optimize=True)
    print("shastra-trunk.png", trunk.size)


# The diagram's crop of the whole tree (shastra-tree.png pixels): tall and
# narrow, for the diagram's first node; the crown fades out at its top and
# sides.
DIAGRAM_BOX = (292, 700, 740, 1562)
# The installation height (scene y = 0) in shastra-tree.png, and the trunk's
# right flank there: the cap is seated on it, facing the magnifier.
INSTALL_Y = 1130
FLANK_X = 549

# The seated cap in the site's own render of the scene (farm-tree.webp, the
# official tracker.glb in the 3D trunk): its box there, and that render's
# trunk width at the cap (98 px) against this tree's (62 px).
CAP_RENDER = ROOT / "public/assets/images/farm-tree.webp"
CAP_BOX = (393, 643, 411, 668)
CAP_SCALE = 62 / 98


def seat_cap(tree):
    """Copies the rendered cap onto the trunk, scaled to this tree."""
    render = Image.open(CAP_RENDER).convert("RGBA").crop(CAP_BOX)
    w, h = render.size
    # Only the cap: an ellipse round it, feathered.
    mask = Image.new("L", (w * 4, h * 4), 0)
    from PIL import ImageDraw

    ImageDraw.Draw(mask).ellipse((1 * 4, 1 * 4, (w - 1) * 4, (h - 2) * 4), fill=255)
    mask = mask.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6))
    render.putalpha(Image.fromarray(np.minimum(np.asarray(render.getchannel("A")), np.asarray(mask))))
    size = (max(1, round(w * CAP_SCALE)), max(1, round(h * CAP_SCALE)))
    cap = render.resize(size, Image.LANCZOS)
    # Its right edge on the flank, centred on the installation height.
    tree.alpha_composite(cap, (FLANK_X - size[0] + 2, INSTALL_Y - size[1] // 2))
    return tree


def diagram_tree(full):
    crop = seat_cap(full.copy()).crop(DIAGRAM_BOX)
    w, h = crop.size
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # The crown fades out over the top fifth and towards the sides.
    top = np.clip(yy / (0.22 * h), 0, 1) ** 1.5
    side = np.clip(np.minimum(xx, w - 1 - xx) / (0.1 * w), 0, 1)
    alpha = np.asarray(crop.getchannel("A"), np.float32) * top * side
    crop.putalpha(Image.fromarray(alpha.astype(np.uint8)))
    return crop


if __name__ == "__main__":
    main()
