"""Builds the SHASTRA sandalwood tree in Blender and exports it as glTF.

Run (from the project directory, with Blender 5.x):

  ~/tools/blender/blender -b --factory-startup --python scripts/tree/build_tree.py -- [--render] [--quick]

Reads   assets-src/tree/textures/   (scripts/tree/prepare_textures.py)
Writes  assets-src/tree/sandalwood-tree.blend
        assets-src/tree/sandalwood-tree.raw.glb   (optimised for the web by scripts/tree/optimize-tree.mjs)
        assets-src/tree/renders/*.png              (with --render: inspection views)

Units and axes are the website scene's (src/components/three/install.config.ts):
1 unit ≈ 14.2 mm; the trunk's axis is the origin's vertical, the installation
height is z = 0 (y = 0 on the site, glTF being y-up), the ground is z = −70.
At the installation height the trunk is exactly 5.5 units in radius and
upright, and the bark is left true where the tracker enters it (facing the
site's ENTRY_NORMAL), so the tracker's sequence fits it unchanged.

The model:
* Skeleton: a straight trunk; eleven slender scaffold limbs placed by hand
  after the owner's reference (assets-src/reference/example_image.png),
  in a broad, layered crown; the finer branches grown into the crown
  by space colonisation (so no two are alike and none are random strays),
  their thickness by the pipe model (a parent carries its children's
  cross-sections).
* Wood: the trunk, roots and limbs as one continuous surface (voxel-remeshed
  union, junctions softened), bark UVs carried over from the source tubes,
  fissures cut from the bark scan's height map, then decimated everywhere
  but the installation band; the fine branches as light tubes.
* Foliage: leafy branchlets of real leaf scans (three variants), instanced
  (EXT_mesh_gpu_instancing); none inside the site's close-up shots of the
  installation, where the fine branches are pruned back too.
* Ground: a low dome of soil with a crumbling edge, surface roots running
  out over it; low plants, grass, fallen leaves and stones (instanced).
"""

import json
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector, kdtree

ROOT = Path(__file__).resolve().parents[2]
TEX = ROOT / "assets-src/tree/textures"
OUT = ROOT / "assets-src/tree"
ARGS = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
RENDER = "--render" in ARGS
QUICK = "--quick" in ARGS

# --- The site's scene -------------------------------------------------------
R = 5.5  # trunk radius at the installation height
GROUND = -70.0
TOP = 204.0
# The site's ENTRY_NORMAL (three.js, y-up) in Blender's axes: three (x, y, z) = Blender (x, z, -y).
ENTRY = Vector((-math.cos(math.pi / 6), -math.sin(math.pi / 6), 0.0))
ENTRY_POINT = ENTRY * R
BARK_SPAN = 46.0  # world size of one bark texture tile (≈ 0.65 m)

rng = random.Random(7)


def smoothstep(x, a, b):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def trunk_radius(z):
    """As the site's: R at the installation, tapering up the leader, flaring at the ground."""
    taper = 1 - 0.0022 * z
    leader = 1 - 0.9 * smoothstep(z, 70, TOP)
    # After the owner's reference (results/treebaseref.jpg): the trunk swells
    # in a long, even cone, then runs out into the earth, ever flatter.
    foot = min(1.0, max(0.0, (-z - 34) / (-GROUND - 34)))
    flare = 0.5 * smoothstep(-z, 14, 74) + 0.5 * foot**2.6
    return R * (taper * leader + flare)


# Root feet: azimuth (radians, Blender: 0 = +x, π/2 = +y = away from the
# viewer), strength, half-width (radians). Short, heavy and uneven, with
# deep folds between them that run up into the trunk.
BUTTRESSES = [
    (0.02, 1.0, 0.36),
    (0.95, 0.7, 0.34),
    (1.95, 0.85, 0.4),
    (2.95, 0.95, 0.34),
    (3.85, 1.0, 0.33),
    (4.72, 0.62, 0.3),
    (5.45, 0.9, 0.32),
]


def buttress(z, azimuth):
    foot = min(1.0, max(0.0, (-z - 30) / (-GROUND - 30)))
    if foot == 0:
        return 1.0
    ridge = 0.0
    for a, w, half in BUTTRESSES:
        d = math.atan2(math.sin(azimuth - a), math.cos(azimuth - a))
        ridge = max(ridge, w * math.exp(-((abs(d) / half) ** 2.2)))
    # The folds deepen first; the feet then reach out near the soil.
    return 1 + 0.2 * smoothstep(foot, 0.1, 0.8) * (ridge - 0.6) + 0.9 * foot**2.7 * ridge


# --- Skeleton -----------------------------------------------------------------


class Node:
    __slots__ = ("co", "parent", "children", "radius", "fixed", "depth", "id")

    def __init__(self, co, parent=None, radius=0.0, fixed=False):
        self.co = Vector(co)
        self.parent = parent
        self.children = []
        self.radius = radius
        self.fixed = fixed  # radius set by hand (the trunk), not by the pipe model
        self.depth = 0
        if parent:
            parent.children.append(self)


def heading_vector(azimuth_deg, rise):
    a = math.radians(azimuth_deg)
    return Vector((math.cos(a) * math.cos(rise), math.sin(a) * math.cos(rise), math.sin(rise)))


# Scaffold limbs: height on the trunk, azimuth (deg; −90 faces the viewer),
# length, initial rise (deg above horizontal), and how much they bend down.
# After the reference (example_image.png): long, slender limbs climbing at
# ≈ 40–50° from a quarter of the height up, spread all round the leader,
# the lowest ones longest. None leaves the trunk below z = 30 on the side
# the close-up looks at (the installation is at z = 0, azimuth −150°).
SCAFFOLDS = [
    (36, 18, 112, 34, 0.5),
    (41, 162, 108, 36, 0.5),
    (48, -36, 98, 40, 0.5),
    (55, -142, 98, 40, 0.5),
    (66, 96, 92, 44, 0.5),
    (78, -96, 84, 46, 0.55),
    (90, 42, 80, 48, 0.55),
    (102, 136, 74, 50, 0.55),
    (118, -58, 62, 54, 0.6),
    (132, -168, 58, 56, 0.6),
    (148, 72, 48, 60, 0.6),
]


# Limbs that reach out past the round of the crown, so its outline is
# branches, not a ball (the owner's wish): the same reach left and right, in
# three tiers, and two climbing pairs below the leader, which rises in one
# peak. Same columns; each is grown to the right and mirrored to the left.
REACHING = [
    (42, 6, 152, 25, 0.7),
    (78, -6, 146, 31, 0.6),
    (114, 8, 125, 41, 0.5),
    (150, -14, 86, 49, 0.35),
    (166, 12, 52, 56, 0.25),
]
# The ends of those limbs: foliage gathers there (see colonise).
REACHING_LIMBS = []


def build_skeleton():
    # Trunk: straight and upright to above the fork, a gently wandering leader above.
    nodes = []
    z = GROUND - 0.4
    prev = None
    while z <= TOP:
        wander = smoothstep(z, 40, 120)
        x = wander * (2.6 * math.sin(z * 0.028 + 0.4) + 0.9 * math.sin(z * 0.077 + 1.3))
        y = wander * (1.6 * math.sin(z * 0.024 + 2.1))
        node = Node((x, y, z), prev, trunk_radius(z), fixed=True)
        nodes.append(node)
        prev = node
        z += 2.0 if z < 40 else 3.0
    trunk = list(nodes)

    def trunk_node_at(height):
        return min(trunk, key=lambda n: abs(n.co.z - height))

    # Roots: each foot runs on into the earth as a broad ridge, sinking as it
    # goes; the longest surface once more further out, as a low mossy back.
    roots = []
    root_rng = random.Random(3)
    for index, (a, w, half) in enumerate(BUTTRESSES):
        prev = trunk_node_at(GROUND + 9)
        long = index in (0, 4)
        start, end = R * 1.9, R * ((6.8 if long else 4.9) + 0.5 * w)
        bend = root_rng.uniform(-0.35, 0.35)
        steps = 16
        for k in range(steps + 1):
            f = k / steps
            angle = a + bend * f * f + 0.05 * math.sin(f * 6 + a * 3)
            at = Vector((math.cos(angle), math.sin(angle), 0)) * (start + (end - start) * f)
            radius = (5.0 * (1 - f) ** 0.8 + 1.0) * (0.55 + 0.45 * w)
            # Its back above the soil: the foot's own slope, then under it.
            crest = 5.6 * w * (1 - f) ** 2.4 + 1.4 * (1 - f) - 0.9 * smoothstep(f, 0.55, 1.0)
            if long:
                crest += 1.9 * math.exp(-(((f - 0.74) / 0.13) ** 2))
            node = Node(at + Vector((0, 0, ground_height(at.x, at.y) + crest - radius)), prev, radius, fixed=True)
            roots.append(node)
            prev = node

    # Scaffold limbs.
    limb_nodes = []
    for height, azimuth, length, rise_deg, droop in SCAFFOLDS:
        start = trunk_node_at(height)
        prev = start
        steps = int(length / 3)
        wander = rng.uniform(0.25, 0.5) * rng.choice((-1, 1))
        kink = rng.uniform(0.35, 0.65)
        phase = rng.uniform(0, 6.28)
        point = start.co.copy()
        for i in range(1, steps + 1):
            s = i / steps
            # Each limb bends where it once changed course, and waves a little.
            rise = math.radians(rise_deg) * (1 - droop * s) + math.radians(9) * math.sin(5.5 * s + phase) * s
            turn = wander * smoothstep(s, kink - 0.15, kink + 0.15) + 0.12 * math.sin(7 * s + phase)
            direction = heading_vector(azimuth + math.degrees(turn), rise)
            point = point + direction * (length / steps)
            node = Node(point, prev)
            limb_nodes.append((node, s, start.radius))
            prev = node
    # The reaching limbs, from their own random numbers: the crown they grow
    # out of stays exactly as it was.
    reach_rng = random.Random(29)
    REACHING_LIMBS.clear()
    for height, azimuth, length, rise_deg, droop in REACHING:
        phase = reach_rng.uniform(0, 6.28)
        for side in (1, -1):
            # Mirrored, but as nature does it: a little apart in height and wave.
            prev = trunk_node_at(height + (0 if side > 0 else 5))
            base = prev.radius
            point = prev.co.copy()
            own = phase + (0 if side > 0 else 0.7)
            # Evened out as the camera sees them (it looks from a little to the left).
            reach = length * (1.05 if side > 0 else 0.95)
            steps = int(reach / 3)
            limb = []
            for i in range(1, steps + 1):
                s = i / steps
                rise = math.radians(rise_deg) * (1 - droop * s) + math.radians(7) * math.sin(5.5 * s + own) * s
                direction = heading_vector(azimuth + math.degrees(0.12 * math.sin(6 * s + own)), rise)
                direction.x *= side
                point = point + direction * (reach / steps)
                prev = Node(point, prev)
                limb.append((prev, s, base))
            REACHING_LIMBS.append(limb)
    return trunk, roots, limb_nodes


# Crown envelope: an oval (lobed) round this centre; flatter below.
# Crown (after the reference): as wide as ≈ 0.78 of the tree's height,
# widest a third of the way up the crown, a full rounded top; its outer
# edges hang low (to ≈ z 8), its underside is raised near the trunk.
CROWN_CENTER = Vector((0, 4, 104))
CROWN_HALF = Vector((106, 82, 0))
CROWN_TOP = TOP + 14
CROWN_WIDEST = 72.0


# Below CLEAR_Z, within CLEAR_R of the trunk, no leaves: the close-up of the
# installation (z ≈ −12…26) stays a clean view of bark, even with the sprays'
# droop and the camera's perspective.
CLEAR_Z = 58.0
CLEAR_R = 58.0


def crown_bottom(rho):
    return 46 - 8 * rho * rho


def in_crown(p):
    """< 1 inside the crown, > 1 outside (a radial measure, not a distance)."""
    d = p - CROWN_CENTER
    a = math.atan2(d.y, d.x)
    lobes = 1 + 0.08 * math.sin(3 * a + 1.1) + 0.06 * math.sin(5 * a + 0.4) + 0.04 * math.sin(p.z * 0.06 + 2 * a)
    # The same reach on both sides: an even, balanced crown (the owner's wish).
    rho = math.hypot(d.x / CROWN_HALF.x, d.y / CROWN_HALF.y) / lobes
    if p.z >= CROWN_WIDEST:
        u = (p.z - CROWN_WIDEST) / (CROWN_TOP - CROWN_WIDEST)
        limit = math.sqrt(max(0.0, 1 - u ** 2.2))
    else:
        u = (CROWN_WIDEST - p.z) / CROWN_WIDEST
        limit = 1 - 0.2 * u * u
    if limit <= 0:
        return 9.0
    q = rho / limit
    if p.z < crown_bottom(min(rho, 1)):
        return 9.0
    # Clear of the close-up: nothing low in front of the trunk.
    if p.z < CLEAR_Z + 8 and math.hypot(p.x, p.y) < CLEAR_R:
        return 9.0
    return q * q


def colonise(trunk, limb_nodes):
    """Space colonisation from the limbs (and upper leader) towards points in the crown."""
    # The foliage hangs in separate masses (as in the reference), with gaps
    # between them where the limbs show: attraction points in clumps.
    # One at each scaffold's end, so no limb ends bare; more round the crown.
    ends = [n for n, s, _ in limb_nodes if s == 1.0]
    # The reference's foliage lies in broad, layered tiers: flattened clumps.
    clumps = [(n.co + Vector((0, 0, 5)), rng.uniform(20, 26)) for n in ends]
    # The leader is clothed to its top: no bare pole above the limbs.
    clumps += [(Vector((x, y, z)), 24.0) for x, y, z in ((10, -12, 150), (-13, -6, 168), (11, 5, 184), (-3, -7, 200))]
    tries = 0
    while len(clumps) < 56 and tries < 20000:
        tries += 1
        p = Vector((rng.uniform(-1, 1) * CROWN_HALF.x, rng.uniform(-1, 1) * CROWN_HALF.y + CROWN_CENTER.y, rng.uniform(0, CROWN_TOP)))
        q = in_crown(p)
        if 0.25 < q < 0.85 and all((p - c).length > 26 for c, _ in clumps):
            clumps.append((p, rng.uniform(19, 27)))
    points = []
    count = 1100 if QUICK else 2500
    while len(points) < count:
        c, radius = clumps[rng.randrange(len(clumps))]
        offset = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 0.62)))
        if offset.length > 1.6:
            continue
        p = c + offset * radius * 0.62
        if in_crown(p) <= 1:
            points.append(p)

    # Foliage along the outer part of each reaching limb, narrowing to its
    # end: a leafy branch, not a pompon.
    reach_rng = random.Random(31)
    for limb in REACHING_LIMBS:
        for _ in range(60 if QUICK else 135):
            f = reach_rng.uniform(0.66, 1.0)
            at = limb[min(len(limb) - 1, int(f * len(limb)))][0].co
            wide = 20 - 8 * (f - 0.66) / 0.34
            p = at + Vector((reach_rng.gauss(0, 0.5), reach_rng.gauss(0, 0.6), reach_rng.gauss(0.12, 0.34))) * wide
            if p.z > CLEAR_Z + 4:
                points.append(p)

    # The leader's own peak, a little off centre.
    for _ in range(70 if QUICK else 190):
        up = reach_rng.random()
        points.append(Vector((4 + reach_rng.gauss(0, 15 - 9 * up), -2 + reach_rng.gauss(0, 15 - 9 * up), 206 + 50 * up)))

    grow_from = [n for limb in REACHING_LIMBS for n, s, _ in limb if s > 0.5]
    grow_from += [n for n, s, _ in limb_nodes if s > 0.25] + [n for n in trunk if n.co.z > 110]
    nodes = list(grow_from)
    influence, kill, step = 26.0, 6.5, 3.0
    alive = points
    for _ in range(70 if QUICK else 110):
        if not alive:
            break
        tree = kdtree.KDTree(len(nodes))
        for i, n in enumerate(nodes):
            tree.insert(n.co, i)
        tree.balance()
        pull = {}
        for p in alive:
            co, i, dist = tree.find(p)
            if dist < influence:
                pull.setdefault(i, Vector()).__iadd__((p - co).normalized())
        if not pull:
            break
        new = []
        for i, direction in pull.items():
            parent = nodes[i]
            d = direction.normalized()
            # The shoots spread outwards, arching over a little at the ends.
            d.z -= 0.08
            d.normalize()
            # One shoot per direction: a node already grown this way stays put.
            if any((c.co - parent.co).normalized().dot(d) > 0.9 for c in parent.children):
                continue
            new.append(Node(parent.co + d * step, parent))
        nodes.extend(new)
        tree = kdtree.KDTree(len(nodes))
        for i, n in enumerate(nodes):
            tree.insert(n.co, i)
        tree.balance()
        alive = [p for p in alive if tree.find(p)[2] > kill]
    return nodes


def assign_radii(root):
    """Pipe model: a node carries the sum of its children's cross-sections."""
    TIP = 0.2
    EXP = 2.4
    order = []
    stack = [root]
    while stack:
        n = stack.pop()
        order.append(n)
        stack.extend(n.children)
    for n in reversed(order):
        if n.fixed:
            continue
        if not n.children:
            n.radius = TIP
        else:
            n.radius = sum(c.radius**EXP for c in n.children) ** (1 / EXP)
    # A limb never outgrows the trunk it leaves.
    for n in order:
        if n.parent and n.parent.fixed and not n.fixed:
            cap = n.parent.radius * 0.58
            if n.radius > cap:
                scale = cap / n.radius
                todo = [n]
                while todo:
                    m = todo.pop()
                    m.radius *= scale
                    todo.extend(c for c in m.children if not c.fixed)


def chains(root):
    """Splits the tree into continuous branches: each follows its thickest child."""
    result = []
    starts = [(root, None)]
    while starts:
        node, attach = starts.pop()
        chain = [attach] if attach else []
        result_attached = attach is not None
        n = node
        while True:
            chain.append(n)
            if not n.children:
                break
            kids = sorted(n.children, key=lambda c: c.radius, reverse=True)
            for k in kids[1:]:
                starts.append((k, n))
            n = kids[0]
        result.append((chain, result_attached))
    return result


# --- Meshes -------------------------------------------------------------------


def tube(bm, uv_layer, chain, sides, ring_step, radius_at=None, bark_span=BARK_SPAN, attached=False):
    """A tube along a chain of nodes (Catmull-Rom smoothed), cylindrical UVs.
    An attached chain starts inside its parent at the parent's node, with its own radius."""
    pts = [n.co for n in chain]
    rad = [n.radius for n in chain]
    if attached and len(rad) > 1:
        rad[0] = rad[1]
    if len(pts) < 2:
        return
    # Resample along the polyline at ring_step(r).
    samples = []
    seg_len = [(pts[i + 1] - pts[i]).length for i in range(len(pts) - 1)]
    total = sum(seg_len)
    s = 0.0
    while True:
        # Locate s.
        acc = 0.0
        for i, L in enumerate(seg_len):
            if acc + L >= s or i == len(seg_len) - 1:
                t = 0 if L == 0 else min(1, (s - acc) / L)
                p0 = pts[max(0, i - 1)]
                p1, p2 = pts[i], pts[i + 1]
                p3 = pts[min(len(pts) - 1, i + 2)]
                # Catmull-Rom
                t2, t3 = t * t, t * t * t
                co = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
                r = rad[i] + (rad[i + 1] - rad[i]) * t
                samples.append((co, r, s))
                break
            acc += L
        if s >= total:
            break
        s = min(total, s + ring_step(samples[-1][1], samples[-1][0]))
    # Frames: parallel transport.
    seam = Vector((0, 1, 0))  # texture seams face away from the viewer (+y)
    rings = []
    tangent_prev = None
    normal = None
    circumference = 2 * math.pi * max(samples[0][1], 0.05)
    for k, (co, r, along) in enumerate(samples):
        nxt = samples[min(k + 1, len(samples) - 1)][0]
        prv = samples[max(k - 1, 0)][0]
        tangent = (nxt - prv).normalized()
        if normal is None:
            normal = (seam - tangent * seam.dot(tangent)).normalized()
            if normal.length < 0.5:
                normal = Vector((1, 0, 0))
        else:
            axis = tangent_prev.cross(tangent)
            if axis.length > 1e-6:
                angle = tangent_prev.angle(tangent)
                normal = (Matrix.Rotation(angle, 3, axis.normalized()) @ normal).normalized()
        binormal = tangent.cross(normal)
        tangent_prev = tangent
        ring = []
        for j in range(sides + 1):
            a = 2 * math.pi * j / sides
            direction = normal * math.cos(a) + binormal * math.sin(a)
            rr = radius_at(co, r, direction) if radius_at else r
            v = bm.verts.new(co + direction * rr)
            ring.append((v, j / sides * circumference / bark_span, along / bark_span))
        rings.append(ring)
    for k in range(len(rings) - 1):
        for j in range(sides):
            a, b = rings[k][j], rings[k][j + 1]
            c, d = rings[k + 1][j + 1], rings[k + 1][j]
            f = bm.faces.new((a[0], b[0], c[0], d[0]))
            for loop, (_, u, v) in zip(f.loops, (a, b, c, d)):
                loop[uv_layer].uv = (u, v)


def new_object(name, mesh, collection=None):
    obj = bpy.data.objects.new(name, mesh)
    (collection or bpy.context.scene.collection).objects.link(obj)
    return obj


def apply_modifiers(obj):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(depsgraph)
    mesh = bpy.data.meshes.new_from_object(evaluated)
    old = obj.data
    obj.modifiers.clear()
    obj.data = mesh
    bpy.data.meshes.remove(old)


def trunk_radius_at(co, r, direction):
    """Trunk rings: the hand profile, with the buttresses towards the ground."""
    azimuth = math.atan2(direction.y, direction.x)
    # × 1.016: the remesh's smoothing pass shrinks the surface by about that much.
    return trunk_radius(co.z) * buttress(co.z, azimuth) * 1.016


def build_wood(chain_list, trunk_root):
    thick = bpy.data.meshes.new("wood-source")
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    thin_bm = bmesh.new()
    thin_uv = thin_bm.loops.layers.uv.new("UVMap")
    for chain, attached in chain_list:
        own = chain[1:] if attached else chain
        r0 = max(n.radius for n in own)
        if chain[0] is trunk_root:
            tube(bm, uv, chain, 160, lambda r, co: 0.4 if -30 < co.z < 42 else 0.7 if co.z < 0 else 1.2, trunk_radius_at)
        elif r0 >= 0.9:
            sides = max(10, min(48, int(2 * math.pi * r0 / 0.45)))
            tube(bm, uv, chain, sides, lambda r, co: max(0.6, min(2.5, r * 0.8)), bark_span=BARK_SPAN * 0.6, attached=attached)
        else:
            sides = 6 if r0 > 0.35 else 4
            tube(thin_bm, thin_uv, chain, sides, lambda r, co: 3.0, bark_span=BARK_SPAN * 0.4, attached=attached)
    # Closed volumes for the remesh: weld each tube's UV seam (its UVs are
    # per face corner, so they survive) and cap its ends.
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    boundary = [e for e in bm.edges if e.is_boundary]
    bmesh.ops.holes_fill(bm, edges=boundary, sides=0)
    bm.to_mesh(thick)
    bm.free()
    thin = bpy.data.meshes.new("twigs")
    thin_bm.to_mesh(thin)
    thin_bm.free()
    source = new_object("wood-source", thick)
    twigs = new_object("twigs", thin)
    return source, twigs


def remesh_wood(source):
    """One continuous surface: union by voxel remesh, junctions softened, bark UVs carried over."""
    mesh = source.data.copy()
    wood = new_object("wood", mesh)
    remesh = wood.modifiers.new("remesh", "REMESH")
    remesh.mode = "VOXEL"
    remesh.voxel_size = 0.6 if QUICK else 0.42
    remesh.adaptivity = 0.0
    smooth = wood.modifiers.new("smooth", "SMOOTH")
    smooth.factor = 0.5
    smooth.iterations = 3
    apply_modifiers(wood)
    wood.data.uv_layers.new(name="UVMap")

    # Weights: relief (none under the tracker), decimation (none in the installation band).
    relief = wood.vertex_groups.new(name="relief")
    decimate = wood.vertex_groups.new(name="decimate")
    for v in wood.data.vertices:
        d = (v.co - ENTRY_POINT).length
        near_trunk = math.hypot(v.co.x, v.co.y) < 12 and v.co.z < 48
        w = smoothstep(d, 0.9, 1.3) * (0.61 if near_trunk else 0.28)
        if v.co.z < -24 and math.hypot(v.co.x, v.co.y) < 5 * R:
            # Coarser plates towards the foot, as on an old trunk.
            w = 0.61 + 0.39 * smoothstep(-v.co.z, 24, 58)
        relief.add([v.index], w, "REPLACE")
        band = near_trunk and -30 < v.co.z < 42
        trunk_part = math.hypot(v.co.x, v.co.y) < 4 * R and v.co.z < 60
        decimate.add([v.index], 0.0 if band else 0.3 if trunk_part else 1.0, "REPLACE")

    transfer = wood.modifiers.new("uv", "DATA_TRANSFER")
    transfer.object = source
    transfer.use_loop_data = True
    transfer.data_types_loops = {"UV"}
    transfer.loop_mapping = "POLYINTERP_NEAREST"

    disp_image = bpy.data.images.load(str(TEX / "bark_disp.png"))
    disp_image.colorspace_settings.name = "Non-Color"
    texture = bpy.data.textures.new("bark-height", "IMAGE")
    texture.image = disp_image
    displace = wood.modifiers.new("relief", "DISPLACE")
    displace.texture = texture
    displace.texture_coords = "UV"
    displace.strength = 0.9
    displace.mid_level = 0.62
    displace.vertex_group = "relief"

    reduce = wood.modifiers.new("decimate", "DECIMATE")
    reduce.decimate_type = "COLLAPSE"
    reduce.ratio = 0.3
    reduce.vertex_group = "decimate"
    reduce.vertex_group_factor = 1.0
    apply_modifiers(wood)

    # The bark exactly true where the tracker enters (as the site's keepTrue).
    for v in wood.data.vertices:
        d = (v.co - ENTRY_POINT).length
        k = 1 - smoothstep(d, 1.3, 1.9)
        if k > 0 and v.co.z > -6 and v.co.z < 6:
            radial = Vector((v.co.x, v.co.y, 0))
            if radial.length > 0:
                target = radial.normalized() * R
                v.co.x += (target.x - v.co.x) * k
                v.co.y += (target.y - v.co.y) * k
    for poly in wood.data.polygons:
        poly.use_smooth = True
    wood.data.name = "wood"
    return wood


ATLAS = json.loads((TEX / "leaf_atlas.json").read_text())


def leaf_outline(cell):
    """The leaf's mesh outline: left, midrib and right (px from the leaf's left
    edge) at its base, middle and tip, just wide enough to cover the scan."""
    rows = cell["rows"]
    last = len(rows) - 1
    knots = [0, last // 2, last]
    left, right = [float(rows[k][0]) for k in knots], [float(rows[k][1]) for k in knots]
    for _ in range(40):
        for k, (lo, hi) in enumerate(rows):
            i = 0 if k <= knots[1] else 1
            t = (k - knots[i]) / (knots[i + 1] - knots[i])
            for side, edge, sign in ((left, lo, 1), (right, hi, -1)):
                over = (side[i] * (1 - t) + side[i + 1] * t - edge) * sign
                if over > 0:
                    side[i] -= sign * over * (1 - t)
                    side[i + 1] -= sign * over * t
    base, tip = sum(rows[0]) / 2, sum(rows[last]) / 2
    return [(left[i] - 2, base + (tip - base) * i / 2, right[i] + 2) for i in range(3)]


OUTLINES = [leaf_outline(cell) for cell in ATLAS["leaves"]]


def new_foliage_mesh():
    """Two UV layers: the atlas, and per-leaf data for the site's shader
    (foliage.ts): x = the leaf's tone (0 = stem, not a leaf), y = how freely
    that point moves in the wind."""
    bm = bmesh.new()
    return bm, bm.loops.layers.uv.new("UVMap"), bm.loops.layers.uv.new("Leaf")


def add_leaf(bm, uv, data, r, base, along, leaf_len, facing=Vector((0, 0, 1)), tone=None, flex=0.5):
    """One leaf scan (8 triangles), its stalk at `base`: folded a little along
    the midrib, arching over towards its tip."""
    index = r.randrange(len(OUTLINES))
    cell, outline = ATLAS["leaves"][index], OUTLINES[index]
    size = ATLAS["size"]
    px = leaf_len / cell["h"]
    across = along.cross(facing)
    across = across.normalized() if across.length > 1e-4 else Vector((1, 0, 0))
    roll = Matrix.Rotation(r.gauss(0, 0.38), 3, along)
    across = (roll @ across).normalized()
    up = across.cross(along).normalized()
    fold, arch = r.uniform(0.12, 0.42), r.uniform(0.08, 0.34)
    tone = r.uniform(0.12, 0.8) if tone is None else tone
    rows = []
    for i, (lo, mid, hi) in enumerate(outline):
        f = i / 2
        row = []
        for x in (lo, mid, hi):
            off = (x - mid) * px
            co = base + along * (f * leaf_len * (1 - 0.25 * arch * f)) + across * off + up * (abs(off) * fold - arch * f * f * leaf_len)
            row.append((bm.verts.new(co), (cell["x"] + x) / size, 1 - (cell["y"] + cell["h"] * (1 - f)) / size, min(1.0, flex + 0.25 * f)))
        rows.append(row)
    for i in range(2):
        for j in range(2):
            quad = (rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j])
            face = bm.faces.new([q[0] for q in quad])
            face.smooth = True
            for loop, q in zip(face.loops, quad):
                loop[uv].uv = (q[1], q[2])
                loop[data].uv = (tone, 1 - q[3])


def add_stem(bm, uv, data, points, r0, r1, flex):
    """A three-sided shoot through `points`, in the atlas's twig bark."""
    x, y, w, h = ATLAS["twig"]
    size = ATLAS["size"]
    rings = []
    for k, p in enumerate(points):
        t = k / (len(points) - 1)
        ahead = (points[min(k + 1, len(points) - 1)] - points[max(k - 1, 0)]).normalized()
        side = ahead.cross(Vector((0, 0, 1)))
        side = side.normalized() if side.length > 1e-3 else Vector((1, 0, 0))
        up = side.cross(ahead)
        radius = r0 + (r1 - r0) * t
        ring = [bm.verts.new(p + (side * math.cos(a) + up * math.sin(a)) * radius) for a in (0.5, 0.5 + 2.094, 0.5 + 4.189)]
        rings.append((ring, t))
    for (ra, ta), (rb, tb) in zip(rings, rings[1:]):
        for j in range(3):
            k = (j + 1) % 3
            face = bm.faces.new((ra[j], ra[k], rb[k], rb[j]))
            face.smooth = True
            for loop, (jj, t) in zip(face.loops, ((j, ta), (j + 1, ta), (j + 1, tb), (j, tb))):
                loop[uv].uv = ((x + w * (0.2 + 0.2 * jj)) / size, 1 - (y + h * (0.1 + 0.8 * t)) / size)
                loop[data].uv = (0.0, 1 - (flex[0] + (flex[1] - flex[0]) * t))


def build_sprays():
    """Four leafy branchlets, each a real little branch: a main twig, shoots
    leaving it to both sides and up and down, and leaves in opposite pairs
    along every shoot (as sandalwood bears them), each pair turned from the
    last, hanging a little, the young ones at the tips."""
    sprays = []
    for variant in range(4):
        r = random.Random(100 + variant)
        bm, uv, data = new_foliage_mesh()
        length = (13.5, 15.0, 12.5, 14.5)[variant]
        sway = r.uniform(-1.6, 1.6)

        def main_at(t):
            return Vector((sway * math.sin(2.4 * t), t * length, 1.4 * math.sin(2.2 * t) - 3.4 * t * t))

        shoots = [(main_at, length, 0.5, 3, 0.0)]
        side = r.choice((-1, 1))
        for start in (0.2, 0.38, 0.56, 0.74):
            side = -side
            yaw = side * math.radians(r.uniform(38, 62))
            rise = math.radians(r.uniform(-22, 34))
            reach = (8.8 - 4.4 * start) * r.uniform(0.9, 1.1)
            origin = main_at(start)
            heading = Vector((math.sin(yaw) * math.cos(rise), math.cos(yaw) * math.cos(rise), math.sin(rise)))

            def shoot_at(t, origin=origin, heading=heading, reach=reach):
                return origin + heading * (t * reach) + Vector((0, 0, -0.16 * reach * t * t))

            shoots.append((shoot_at, reach, 0.36, 2, start))
        for shoot, (at, reach, first, pairs, start) in enumerate(shoots):
            flex = (0.0, 0.7) if shoot == 0 else (0.7 * start, 0.7 * start + 0.35)
            add_stem(bm, uv, data, [at(k / 3) for k in range(4)], 0.17 if shoot == 0 else 0.1, 0.05, flex)
            for i in range(pairs + 1):
                t = first + (1 - first) * i / pairs
                base = at(t)
                ahead = (at(min(1, t + 0.03)) - at(t - 0.03)).normalized()
                sideways = ahead.cross(Vector((0, 0, 1))).normalized()
                over = sideways.cross(ahead)
                turn = (0.25 if i % 2 else 0.95) * r.choice((-1, 1)) + r.uniform(-0.25, 0.25)
                last = i == pairs
                for hand in ((-1, 0, 1) if last else (-1, 1)):
                    spread = math.radians(r.uniform(30, 48) if last else r.uniform(46, 74)) * abs(hand)
                    out = (sideways * math.cos(turn) + over * math.sin(turn) * 0.6) * (hand or 1)
                    along = ahead * math.cos(spread) + out * math.sin(spread)
                    along = (along + Vector((0, 0, -r.uniform(0.1, 0.55)))).normalized()
                    young = last and r.random() < 0.6
                    add_leaf(
                        bm, uv, data, r, base, along,
                        r.uniform(4.6, 6.4) * (0.78 if last else 1 - 0.12 * t),
                        facing=(Vector((0, 0, 1)) + ahead * 0.25).normalized(),
                        tone=r.uniform(0.8, 1.0) if young else None,
                        flex=min(0.75, flex[0] + (flex[1] - flex[0]) * t),
                    )
        mesh = bpy.data.meshes.new(f"spray-{variant}")
        bm.to_mesh(mesh)
        bm.free()
        print(f"spray {variant}: {sum(len(p.vertices) - 2 for p in mesh.polygons)} tris")
        sprays.append(mesh)
    return sprays


GROUND_RADIUS = 86.0


def ground_height(x, y):
    """The soil's surface: a low dome, highest round the trunk, a little uneven."""
    d = math.hypot(x, y)
    f = d / GROUND_RADIUS
    dome = 1.6 * math.exp(-((d / 17) ** 2)) - 9.0 * f * f
    uneven = 0.45 * math.sin(x * 0.19 + 0.7) * math.cos(y * 0.16) + 0.25 * math.sin(x * 0.41 - y * 0.33)
    return GROUND - 0.05 + dome + uneven * min(1.0, d / 20) * (1 - 0.6 * f)


def scatter(name, mesh, count, place, scale, seed):
    """Instances of `mesh` on the soil: `place(r)` gives a distance and an azimuth."""
    r = random.Random(seed)
    holder = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(holder)
    for i in range(count):
        d, a = place(r)
        x, y = d * math.cos(a), d * math.sin(a)
        obj = bpy.data.objects.new(f"{name}.{i}", mesh)
        obj.location = (x, y, ground_height(x, y) - 0.05)
        obj.rotation_euler = (0, 0, r.uniform(0, 2 * math.pi))
        k = r.uniform(*scale)
        obj.scale = (k, k, k)
        obj.parent = holder
        bpy.context.scene.collection.objects.link(obj)


def plain_material(name, color, roughness, double_sided=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    mat.use_backface_culling = not double_sided
    return mat


def build_grass():
    """A tuft: slender blades fanning out of one root, bending over at their
    tips. UV y runs up the blade (the site darkens its foot)."""
    r = random.Random(41)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    for i in range(16):
        yaw = 2 * math.pi * i / 16 + r.uniform(-0.3, 0.3)
        lean = r.uniform(0.15, 0.75)
        height, width = r.uniform(2.4, 5.0), r.uniform(0.16, 0.26)
        out = Vector((math.cos(yaw), math.sin(yaw), 0))
        side = Vector((-math.sin(yaw), math.cos(yaw), 0))
        root = out * r.uniform(0.0, 0.5)
        rows = []
        for f, w in ((0, 1.0), (0.55, 0.8), (1, 0.0)):
            co = root + out * (lean * height * f * f) + Vector((0, 0, height * f * (1 - 0.28 * lean * f)))
            rows.append([(bm.verts.new(co + side * (width * w * s)), 0.5 + 0.5 * s, f) for s in ((-1, 1) if w else (0,))])
        for quad in ((rows[0][0], rows[0][1], rows[1][1], rows[1][0]), (rows[1][0], rows[1][1], rows[2][0])):
            face = bm.faces.new([q[0] for q in quad])
            face.smooth = True
            for loop, q in zip(face.loops, quad):
                loop[uv].uv = (q[1], q[2])
    mesh = bpy.data.meshes.new("grass")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(plain_material("grass", (0.105, 0.19, 0.035), 0.8, double_sided=True))
    return mesh


def build_litter(leaves):
    """Fallen leaves, lying flat; the site browns them."""
    r = random.Random(43)
    bm, uv, data = new_foliage_mesh()
    for _ in range(3):
        yaw = r.uniform(0, 2 * math.pi)
        base = Vector((r.uniform(-4, 4), r.uniform(-4, 4), r.uniform(0.15, 0.4)))
        add_leaf(bm, uv, data, r, base, Vector((math.cos(yaw), math.sin(yaw), 0.06)).normalized(), r.uniform(3.2, 4.6), flex=0.0)
    mesh = bpy.data.meshes.new("litter")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(leaves)
    return mesh


def build_stone():
    r = random.Random(47)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
    lumps = [Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1))).normalized() for _ in range(7)]
    for v in bm.verts:
        n = v.co.normalized()
        v.co *= 0.82 + 0.3 * max(n.dot(l) for l in lumps) ** 3 * r.uniform(0.85, 1.1)
        v.co.z *= 0.62
    mesh = bpy.data.meshes.new("stone")
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.materials.append(plain_material("stone", (0.23, 0.19, 0.155), 0.95))
    return mesh


def dress_ground(leaves):
    """What grows and lies on the soil: a little grass in loose drifts, fallen
    leaves under the crown (most are in the soil's texture; these stand up
    from it), a few half-sunk stones."""
    turn = lambda r: r.uniform(0, 2 * math.pi)
    drifts = [(random.Random(51 + i).uniform(0, 2 * math.pi), random.Random(91 + i).uniform(28, 62)) for i in range(20)]

    def in_drifts(r):
        if r.random() < 0.3:
            return 68 * math.sqrt(r.uniform(0.06, 1)), turn(r)
        a, d = drifts[r.randrange(len(drifts))]
        x, y = d * math.cos(a) + r.gauss(0, 7), d * math.sin(a) + r.gauss(0, 7)
        return min(72.0, max(15.0, math.hypot(x, y))), math.atan2(y, x)

    scatter("grass", build_grass(), 110, in_drifts, (0.5, 1.0), 61)
    scatter("litter", build_litter(leaves), 150, lambda r: (72 * math.sqrt(r.uniform(0.02, 1)), turn(r)), (0.65, 1.1), 62)
    scatter("stone", build_stone(), 18, lambda r: (70 * math.sqrt(r.uniform(0.05, 1)), turn(r)), (0.4, 1.7), 63)


def build_groundcover(leaves):
    """Low plants round the base, as in the reference: rosettes of small leaves
    on the soil, one mesh drawn by instancing."""
    r = random.Random(21)
    bm, uv, data = new_foliage_mesh()
    count = 9
    for i in range(count):
        yaw = 2 * math.pi * i / count + r.uniform(-0.2, 0.2)
        rise = r.uniform(0.25, 0.7)
        along = Vector((math.cos(yaw) * math.cos(rise), math.sin(yaw) * math.cos(rise), math.sin(rise)))
        add_leaf(bm, uv, data, r, Vector((0, 0, 0.1)), along, r.uniform(2.2, 3.4), flex=0.1)
    mesh = bpy.data.meshes.new("groundcover")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(leaves)
    holder = bpy.data.objects.new("groundcover", None)
    bpy.context.scene.collection.objects.link(holder)
    placed = 0
    patches = [(r.uniform(0, 2 * math.pi), 72 * math.sqrt(r.uniform(0.05, 1))) for _ in range(30)]
    while placed < 310:
        if r.random() < 0.7:
            pa, pd = patches[r.randrange(len(patches))]
            x = pd * math.cos(pa) + r.gauss(0, 6)
            y = pd * math.sin(pa) + r.gauss(0, 6)
        else:
            d = 13 + 59 * r.random() ** 0.7
            a = r.uniform(0, 2 * math.pi)
            x, y = d * math.cos(a), d * math.sin(a)
        dist = math.hypot(x, y)
        if dist < 17 or dist > 72:
            continue
        obj = bpy.data.objects.new(f"groundcover.{placed}", mesh)
        obj.location = (x, y, ground_height(x, y) - 0.1)
        obj.rotation_euler = (0, 0, r.uniform(0, 2 * math.pi))
        k = r.uniform(0.6, 1.5)
        obj.scale = (k, k, k)
        obj.parent = holder
        bpy.context.scene.collection.objects.link(obj)
        placed += 1


# The site's close-up cameras (install.framing.ts closeFrame, InstallCanvas
# VIEW), in model coordinates: landscape (span 34, the trunk at 26 % across)
# and portrait (span 39, 10 %). Vertical field of view 26°.
CLOSE_CAMERAS = []
for span, look_x in ((34.0, -34.0 * 2.0 * 0.26), (39.1, -39.1 * 0.6 * 0.1)):
    distance = span / 2 / math.tan(math.radians(13))
    look = Vector((look_x, 0, 6))
    CLOSE_CAMERAS.append((look + Vector((-0.12, -1.0, 0.06)).normalized() * distance, look))


def in_close_up(point):
    """Whether a point is (with a margin) inside either close-up shot."""
    for eye, look in CLOSE_CAMERAS:
        forward = (look - eye).normalized()
        d = point - eye
        depth = d.dot(forward)
        if depth <= 0:
            continue
        right = forward.cross(Vector((0, 0, 1))).normalized()
        up = right.cross(forward)
        if abs(d.dot(up) / depth) < math.tan(math.radians(17)) and abs(d.dot(right) / depth) < math.tan(math.radians(36)):
            return True
    return False


def kept_clear(point):
    """Whether a point (with a spray hanging ≈ 12 below it) must stay empty:
    inside the close-up shots of the installation."""
    return in_close_up(point) or in_close_up(point - Vector((0, 0, 12)))


def bears_leaves(point):
    """Whether a spray may hang here (see place_sprays)."""
    return not kept_clear(point) and not (point.z < CLEAR_Z and math.hypot(point.x, point.y) < CLEAR_R)


def prune_close_up(chain_list):
    """Cuts the fine branches back out of the close-up shots, like a pruned
    tree: a thin branch ends at its last point outside, and the branches
    growing from the part cut away go with it (none float)."""
    removed = set()
    kept = []
    for chain, attached in chain_list:
        own = chain[1:] if attached else chain
        if attached and chain[0] in removed:
            removed.update(own)
            continue
        if max(n.radius for n in own) >= 0.9:
            kept.append((chain, attached))
            continue
        cut = next((i for i, n in enumerate(chain) if (not attached or i > 0) and (in_close_up(n.co) or in_close_up(n.co - Vector((0, 0, 4))))), None)
        # Back to where it can end in leaves: no bare twig is left hanging.
        end = len(chain) if cut is None else cut
        while end > 0 and not bears_leaves(chain[end - 1].co):
            end -= 1
        if end == len(chain):
            kept.append((chain, attached))
            continue
        cut = max(end, 1 if attached else 0)
        removed.update(chain[cut:])
        if cut >= (3 if attached else 2):
            kept.append((chain[:cut], attached))
    print("pruned twig nodes", len(removed))
    return kept


def place_sprays(chain_list, sprays):
    """Sprays at the branch tips and along the last stretch of each fine branch."""
    holder = bpy.data.objects.new("foliage", None)
    bpy.context.scene.collection.objects.link(holder)
    r = random.Random(11)
    count = 0
    for chain, attached in chain_list:
        # Every branch ending in the crown carries leaves at its end, thick
        # branches (the limbs, the leader) included: no bare ends.
        if chain[-1].radius > 2.2 or chain[-1].co.z < GROUND + 40:
            continue
        tip = chain[-1]
        candidates = chain[-6:] if len(chain) > 6 else chain[1:]
        # A leafy clump at each tip (sprays fanned round it), single sprays behind it.
        # Not every one: an airy crown, light and limbs showing between its masses.
        fans = (-0.7, 0.9) if r.random() < 0.42 else (0.1,)
        jobs = [(tip, a) for a in fans] + [(n, 0.0) for n in candidates if n is not tip and r.random() < 0.34]
        for node, fan in jobs:
            # A spray hangs ≈ 12 below its twig and spreads ≈ 8 to the side.
            if not bears_leaves(node.co):
                continue
            parent = node.parent or node
            growth = (node.co - parent.co).normalized() if node is not parent else Vector((0, 0, 1))
            out = Vector((node.co.x - CROWN_CENTER.x, node.co.y - CROWN_CENTER.y, 0))
            out = (out.normalized() if out.length > 0 else Vector((1, 0, 0))) * 0.6 + Vector((growth.x, growth.y, 0)) * 0.4
            out.normalize()
            yaw = math.atan2(out.y, out.x) - math.pi / 2 + fan + r.uniform(-0.6, 0.6)
            pitch = r.uniform(-0.35, 0.5)
            scale = r.uniform(0.82, 1.18)
            obj = bpy.data.objects.new(f"spray.{count}", sprays[r.randrange(len(sprays))])
            obj.location = node.co
            obj.rotation_euler = (pitch, r.uniform(-0.45, 0.45), yaw)
            obj.scale = (scale, scale, scale)
            obj.parent = holder
            bpy.context.scene.collection.objects.link(obj)
            count += 1
    print("sprays", count)
    # The heart of the crown: larger, deeply shaded branches well inside it,
    # so the gaps between the outer leaves open onto foliage, not onto the
    # bare page (white specks all over the crown).
    inner = [n for chain, _ in chain_list for n in chain[1:] if n.radius < 1.2 and n.co.z > CLEAR_Z + 6 and in_crown(n.co) < 0.62 and not kept_clear(n.co)]
    r.shuffle(inner)
    hearts = []
    for node in inner:
        if len(hearts) >= 300:
            break
        if any((node.co - h).length < 9 for h in hearts):
            continue
        hearts.append(node.co)
        obj = bpy.data.objects.new(f"spray.heart.{len(hearts)}", sprays[r.randrange(len(sprays))])
        obj.location = node.co
        obj.rotation_euler = (r.uniform(-0.5, 0.6), r.uniform(-0.5, 0.5), r.uniform(0, 2 * math.pi))
        scale = r.uniform(1.5, 1.8)
        obj.scale = (scale, scale, scale)
        obj.parent = holder
        bpy.context.scene.collection.objects.link(obj)
    print("heart sprays", len(hearts))
    return holder


def build_ground():
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    radius = GROUND_RADIUS
    rings, sides = 30, 72
    verts = []
    for i in range(rings + 1):
        rr = radius * (i / rings) ** 1.35
        row = []
        for j in range(sides):
            a = 2 * math.pi * j / sides
            x, y = rr * math.cos(a), rr * math.sin(a)
            v = bm.verts.new((x, y, ground_height(x, y)))
            row.append((v, 0.5 + x / (2 * radius), 0.5 + y / (2 * radius)))
        verts.append(row)
    for i in range(rings):
        for j in range(sides):
            a, b = verts[i][j], verts[i][(j + 1) % sides]
            c, d = verts[i + 1][(j + 1) % sides], verts[i + 1][j]
            if i == 0:
                quad = (a, c, d)
            else:
                quad = (a, b, c, d)
            try:
                f = bm.faces.new([q[0] for q in quad])
            except ValueError:
                continue
            for loop, q in zip(f.loops, quad):
                loop[uv].uv = (q[1], q[2])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    # Faces up (the site culls back faces).
    for face in bm.faces:
        face.normal_update()
        if face.normal.z < 0:
            face.normal_flip()
    mesh = bpy.data.meshes.new("ground")
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    return new_object("ground", mesh)


# --- Materials ----------------------------------------------------------------


def gltf_output_group():
    """The node group the glTF exporter reads ambient occlusion from."""
    name = "glTF Material Output"
    if name in bpy.data.node_groups:
        return bpy.data.node_groups[name]
    group = bpy.data.node_groups.new(name, "ShaderNodeTree")
    group.interface.new_socket("Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
    group.nodes.new("NodeGroupInput")
    return group


def image_node(nodes, path, non_color=False, alpha=False):
    node = nodes.new("ShaderNodeTexImage")
    node.image = bpy.data.images.load(str(path))
    if non_color:
        node.image.colorspace_settings.name = "Non-Color"
    if alpha:
        node.image.alpha_mode = "STRAIGHT"
    return node


def material(name, color, normal=None, orm=None, alpha=None, roughness=0.9, double_sided=False, normal_strength=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    base = image_node(nodes, color, alpha=alpha is not None)
    links.new(base.outputs["Color"], bsdf.inputs["Base Color"])
    if alpha == "clip":
        # Exported as alphaMode MASK (cutoff 0.5): the exporter reads a Round on the alpha.
        clip = nodes.new("ShaderNodeMath")
        clip.operation = "ROUND"
        links.new(base.outputs["Alpha"], clip.inputs[0])
        links.new(clip.outputs[0], bsdf.inputs["Alpha"])
        mat.surface_render_method = "DITHERED"
    elif alpha == "blend":
        links.new(base.outputs["Alpha"], bsdf.inputs["Alpha"])
        mat.surface_render_method = "BLENDED"
    if normal:
        tex = image_node(nodes, normal, non_color=True)
        nm = nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = normal_strength
        links.new(tex.outputs["Color"], nm.inputs["Color"])
        links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    if orm:
        tex = image_node(nodes, orm, non_color=True)
        split = nodes.new("ShaderNodeSeparateColor")
        links.new(tex.outputs["Color"], split.inputs["Color"])
        links.new(split.outputs["Green"], bsdf.inputs["Roughness"])
        links.new(split.outputs["Blue"], bsdf.inputs["Metallic"])
        out = nodes.new("ShaderNodeGroup")
        out.node_tree = gltf_output_group()
        links.new(split.outputs["Red"], out.inputs["Occlusion"])
    else:
        bsdf.inputs["Roughness"].default_value = roughness
    mat.use_backface_culling = not double_sided
    return mat


# --- Inspection renders -----------------------------------------------------


def setup_render_scene():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24 if QUICK else 64
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("sky")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.92, 0.95, 1.0, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.65
    scene.world = world
    # The site's key light: warm sun from high left front (three (-18, 30, 16) = Blender (-18, -16, 30)).
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 3.2
    sun.color = (1.0, 0.95, 0.88)
    sun.angle = math.radians(3)
    sun_obj = bpy.data.objects.new("sun", sun)
    sun_obj.rotation_euler = Vector((-18, -16, 30)).to_track_quat("Z", "Y").to_euler()
    scene.collection.objects.link(sun_obj)


def render_view(name, look, span, width, height, elevation=0.06):
    scene = bpy.context.scene
    cam_data = bpy.data.cameras.new(name)
    cam_data.lens_unit = "FOV"
    cam_data.sensor_fit = "VERTICAL"
    cam_data.angle = math.radians(26)
    cam_data.clip_start = 1
    cam_data.clip_end = 5000
    cam = bpy.data.objects.new(name, cam_data)
    scene.collection.objects.link(cam)
    view = Vector((-0.12, -1.0, elevation)).normalized()  # the site's VIEW, in Blender axes
    distance = span / 2 / math.tan(math.radians(13))
    cam.location = Vector(look) + view * distance
    cam.rotation_euler = (Vector(look) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.filepath = str(OUT / "renders" / f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print("rendered", name)


# --- Main -----------------------------------------------------------------------


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    trunk, roots, limb_nodes = build_skeleton()
    colonise(trunk, limb_nodes)
    assign_radii(trunk[0])
    # Scaffolds: never thinner than a proper limb's taper (≈ 45 % of the
    # trunk where they leave it, a third of that at their ends).
    for node, s, base in limb_nodes:
        node.radius = max(node.radius, base * 0.42 * (1 - 0.7 * s))
    chain_list = prune_close_up(chains(trunk[0]))
    print("chains", len(chain_list))

    source, twigs = build_wood(chain_list, trunk[0])
    wood = remesh_wood(source)
    bpy.data.objects.remove(source)
    # The trunk's profile must survive the remesh and decimation: its radius
    # (the mean distance of the surface from the axis) at a few heights.
    for z in (-60, -40, -20, 0, 20, 40, 60, 90):
        ring = [math.hypot(v.co.x, v.co.y) for v in wood.data.vertices if abs(v.co.z - z) < 0.6 and math.hypot(v.co.x, v.co.y) < 2 * R]
        mean = sum(ring) / len(ring) if ring else 0
        print(f"trunk z={z:4d} radius {mean:5.2f} (profile {trunk_radius(z):5.2f}, {len(ring)} verts)")
    print("wood tris", sum(len(p.vertices) - 2 for p in wood.data.polygons), "twig tris", sum(len(p.vertices) - 2 for p in twigs.data.polygons))

    bark = material("bark", TEX / "bark_color.png", TEX / "bark_normal.png", TEX / "bark_orm.png", normal_strength=1.2)
    wood.data.materials.append(bark)
    twigs.data.materials.append(bark)

    leaves = material("leaves", TEX / "leaf_color.png", TEX / "leaf_normal.png", alpha="clip", roughness=0.55, double_sided=True)
    sprays = build_sprays()
    for mesh in sprays:
        mesh.materials.append(leaves)
    place_sprays(chain_list, sprays)
    build_groundcover(leaves)
    dress_ground(leaves)

    ground = build_ground()
    ground.data.materials.append(material("soil", TEX / "soil_color.png", alpha="blend", roughness=1.0))

    # The visible extent, for the site's framing (install.framing.ts
    # TREE_EXTENT), in the site's axes: x across, y up (Blender z).
    bpy.context.view_layer.update()
    lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        for corner in obj.bound_box:
            p = obj.matrix_world @ Vector(corner)
            lo = Vector(map(min, lo, p))
            hi = Vector(map(max, hi, p))
    print(f"extent x {lo.x:.1f} … {hi.x:.1f}, up {lo.z:.1f} … {hi.z:.1f}, depth {lo.y:.1f} … {hi.y:.1f}")
    for name in ("spray", "wood"):
        objs = [o for o in bpy.context.scene.objects if o.type == "MESH" and o.name.startswith(name)]
        xs = [(o.matrix_world @ Vector(c)).x for o in objs for c in o.bound_box]
        print(f"  {name}: x {min(xs):.1f} … {max(xs):.1f}")

    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "sandalwood-tree.blend"))
    bpy.ops.export_scene.gltf(
        filepath=str(OUT / "sandalwood-tree.raw.glb"),
        export_format="GLB",
        export_gpu_instances=True,
        export_apply=True,
        export_yup=True,
        export_cameras=False,
        export_lights=False,
        use_selection=False,
    )
    if RENDER:
        setup_render_scene()
        (OUT / "renders").mkdir(exist_ok=True)
        scale = 0.5 if QUICK else 1.0
        w, h = int(900 * scale), int(1200 * scale)
        render_view("whole", (0, 0, 68), 330, w, h, elevation=0.12)
        render_view("crown", (0, 0, 80), 170, w, h, elevation=0.09)
        render_view("base", (0, 0, -58), 95, w, int(h * 0.75), elevation=0.16)
        render_view("close", (-9, 0, 6), 34, int(w * 1.6), int(h * 0.9))


main()
