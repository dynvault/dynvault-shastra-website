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
  after the owner's reference (public/assets/images/example_image.png),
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
* Ground: a low mound of soil whose edge dissolves into the page, surface
  roots running out over it, low plants round the base (instanced).
"""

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
    leader = 1 - 0.78 * smoothstep(z, 90, TOP)
    flare = 0.26 * smoothstep(-z, 36, -GROUND)
    return R * (taper * leader + flare)


# Root buttresses: azimuth (radians, Blender: 0 = +x, π/2 = +y = away from the viewer) and strength.
BUTTRESSES = [(0.35, 1.0), (1.35, 0.75), (2.3, 0.95), (3.3, 0.8), (4.25, 0.9), (5.3, 0.85)]


def buttress(z, azimuth):
    strength = smoothstep(-z, 52, -GROUND - 2) ** 1.8 * 0.85
    if strength == 0:
        return 1.0
    lobes = 0.0
    for a, w in BUTTRESSES:
        d = math.atan2(math.sin(azimuth - a), math.cos(azimuth - a))
        lobes += w * math.exp(-((d / 0.36) ** 2))
    return 1 + strength * (lobes - 0.22)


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

    # Roots, continuing the buttresses out under the soil.
    # Surface roots: each buttress runs on as a root that snakes out over the
    # soil, half sunk in it, thinning, and dips under before the soil's edge.
    roots = []
    root_rng = random.Random(3)
    for a, w in BUTTRESSES:
        base = trunk_node_at(GROUND + 12)
        prev = base
        reach_total = R * (3.6 + 1.4 * w)
        bend = root_rng.uniform(-0.35, 0.35)
        steps = 9
        for k in range(1, steps + 1):
            f = k / steps
            angle = a + bend * f + 0.12 * math.sin(f * 7 + a * 3)
            out = Vector((math.cos(angle), math.sin(angle), 0))
            reach = R * 0.9 + (reach_total - R * 0.9) * f
            radius = (2.7 - 2.1 * f ** 0.8) * w
            height = GROUND + 7 * (1 - f) ** 3 + radius * (0.15 - 0.6 * f) - 1.2 * smoothstep(f, 0.8, 1.0)
            node = Node(out * reach + Vector((0, 0, height)), prev, radius, fixed=True)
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
    return 44 - 36 * rho * rho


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
    tries = 0
    while len(clumps) < 46 and tries < 20000:
        tries += 1
        p = Vector((rng.uniform(-1, 1) * CROWN_HALF.x, rng.uniform(-1, 1) * CROWN_HALF.y + CROWN_CENTER.y, rng.uniform(0, CROWN_TOP)))
        q = in_crown(p)
        if 0.25 < q < 0.85 and all((p - c).length > 26 for c, _ in clumps):
            clumps.append((p, rng.uniform(19, 27)))
    points = []
    count = 1100 if QUICK else 2600
    while len(points) < count:
        c, radius = clumps[rng.randrange(len(clumps))]
        offset = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 0.42)))
        if offset.length > 1.6:
            continue
        p = c + offset * radius * 0.62
        if in_crown(p) <= 1:
            points.append(p)

    grow_from = [n for n, s, _ in limb_nodes if s > 0.25] + [n for n in trunk if n.co.z > 110]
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
            tube(bm, uv, chain, 160, lambda r, co: 0.4 if -30 < co.z < 42 else 1.2, trunk_radius_at)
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
        w = smoothstep(d, 0.9, 1.3) * (1.0 if near_trunk else 0.45)
        relief.add([v.index], w, "REPLACE")
        band = near_trunk and -30 < v.co.z < 42
        trunk_part = math.hypot(v.co.x, v.co.y) < 3 * R and v.co.z < 60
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
    displace.strength = 0.55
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


LEAF_BOXES = [(33, 41, 297, 1045), (337, 41, 690, 802), (1059, 101, 1329, 743), (1421, 41, 1670, 847), (35, 1289, 372, 2047), (444, 1180, 726, 2047), (865, 1234, 1149, 2047)]


def add_leaf(bm, uv, r, base, along, leaf_len):
    """One leaf scan on a gently curled card (4 triangles), its stem at `base`."""
    x0, y0, x1, y1 = LEAF_BOXES[r.randrange(len(LEAF_BOXES))]
    leaf_w = leaf_len * (x1 - x0) / (y1 - y0)
    across = along.cross(Vector((0, 0, 1)))
    across = across.normalized() if across.length > 1e-4 else Vector((1, 0, 0))
    up = across.cross(along).normalized()
    roll = r.uniform(-0.6, 0.6)
    across = (Matrix.Rotation(roll, 3, along) @ across).normalized()
    up = (Matrix.Rotation(roll, 3, along) @ up).normalized()
    rows = []
    for fy in (0.0, 0.5, 1.0):
        curl = -0.22 * fy * fy * leaf_len
        cup = 0.08 * leaf_w * (1 - abs(2 * fy - 1))
        row = []
        for fx in (0.0, 1.0):
            co = base + along * (fy * leaf_len) + across * ((fx - 0.5) * leaf_w) + up * (curl + cup)
            row.append((bm.verts.new(co), (x0 + fx * (x1 - x0)) / 2048, 1 - (y1 - fy * (y1 - y0)) / 2048))
        rows.append(row)
    for gy in range(2):
        quad = (rows[gy][0], rows[gy][1], rows[gy + 1][1], rows[gy + 1][0])
        f = bm.faces.new([q[0] for q in quad])
        for loop, q in zip(f.loops, quad):
            loop[uv].uv = (q[1], q[2])


def build_sprays():
    """Three spray variants. Each is a leafy branchlet, as the reference's
    foliage: a main frond with two side fronds, opposite pairs of leaf scans
    along each, smaller towards the tips, the whole spreading out and
    arching down at its end."""
    sprays = []
    for variant in range(3):
        r = random.Random(100 + variant)
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new("UVMap")
        fronds = [(0.0, 0.0, 15 + variant * 2.0), (0.28, 0.62, 10.5), (0.42, -0.58, 9.5)]
        if variant == 2:
            fronds.append((0.55, 0.15, 8.0))
        for start, yaw, length in fronds:
            origin = Vector((0.0, start * 14, -0.6 * start))
            heading = Matrix.Rotation(yaw, 3, "Z") @ Vector((0, 1, 0))

            def stem_at(t):
                return origin + heading * (t * length) + Vector((0, 0, -0.3 * (t * length) ** 1.6 / length ** 0.6))

            pairs = max(4, int(length / 2.2))
            for i in range(pairs + 1):
                t = 0.1 + 0.9 * i / pairs
                base = stem_at(t)
                ahead = (stem_at(min(1, t + 0.02)) - base).normalized()
                for side in ((1,) if i == pairs else (-1, 1)):
                    spread = math.radians(r.uniform(38, 64)) * side if i < pairs else 0.0
                    along = Matrix.Rotation(spread, 3, "Z") @ ahead
                    along = (along + Vector((0, 0, -0.18 - r.random() * 0.3))).normalized()
                    add_leaf(bm, uv, r, base, along, r.uniform(4.4, 5.8) * (1 - 0.3 * t))
        mesh = bpy.data.meshes.new(f"spray-{variant}")
        bm.to_mesh(mesh)
        bm.free()
        for poly in mesh.polygons:
            poly.use_smooth = True
        sprays.append(mesh)
    return sprays


def build_groundcover(leaves):
    """Low plants round the base, as in the reference: rosettes of small leaves
    on the soil, one mesh drawn by instancing."""
    boxes = [(33, 41, 297, 1045), (337, 41, 690, 802), (1059, 101, 1329, 743), (1421, 41, 1670, 847)]
    r = random.Random(21)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    count = 9
    for i in range(count):
        x0, y0, x1, y1 = boxes[i % len(boxes)]
        length = r.uniform(2.4, 3.4)
        width = length * (x1 - x0) / (y1 - y0)
        yaw = 2 * math.pi * i / count + r.uniform(-0.2, 0.2)
        rise = r.uniform(0.25, 0.6)
        along = Vector((math.cos(yaw) * math.cos(rise), math.sin(yaw) * math.cos(rise), math.sin(rise)))
        across = Vector((-math.sin(yaw), math.cos(yaw), 0))
        verts = []
        for fy in (0.0, 0.5, 1.0):
            row = []
            for fx in (0.0, 1.0):
                droop = -0.5 * fy * fy * length * 0.35
                co = along * (fy * length) + across * ((fx - 0.5) * width) + Vector((0, 0, droop + 0.15))
                row.append((bm.verts.new(co), (x0 + fx * (x1 - x0)) / 2048, 1 - (y1 - fy * (y1 - y0)) / 2048))
            verts.append(row)
        for gy in range(2):
            quad = (verts[gy][0], verts[gy][1], verts[gy + 1][1], verts[gy + 1][0])
            f = bm.faces.new([q[0] for q in quad])
            for loop, q in zip(f.loops, quad):
                loop[uv].uv = (q[1], q[2])
    mesh = bpy.data.meshes.new("groundcover")
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.materials.append(leaves)
    holder = bpy.data.objects.new("groundcover", None)
    bpy.context.scene.collection.objects.link(holder)
    placed = 0
    patches = [(r.uniform(0, 2 * math.pi), r.uniform(10, 26)) for _ in range(14)]
    while placed < 340:
        if r.random() < 0.7:
            pa, pd = patches[r.randrange(len(patches))]
            x = pd * math.cos(pa) + r.gauss(0, 4.5)
            y = pd * math.sin(pa) + r.gauss(0, 4.5)
        else:
            d = 8 + 26 * r.random() ** 1.2
            a = r.uniform(0, 2 * math.pi)
            x, y = d * math.cos(a), d * math.sin(a)
        dist = math.hypot(x, y)
        if dist < 8 or dist > 36:
            continue
        obj = bpy.data.objects.new(f"groundcover.{placed}", mesh)
        mound = 1.4 * math.exp(-((dist / 13) ** 2))
        obj.location = (x, y, GROUND - 0.2 + mound)
        obj.rotation_euler = (0, 0, r.uniform(0, 2 * math.pi))
        k = r.uniform(0.55, 1.15)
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
        if cut is None:
            kept.append((chain, attached))
            continue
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
        jobs = [(tip, a) for a in (0.0, 2.1, -2.1)] + [(n, 0.0) for n in candidates if n is not tip and r.random() < 0.75]
        for node, fan in jobs:
            if node.co.z < CLEAR_Z and math.hypot(node.co.x, node.co.y) < CLEAR_R:
                continue
            # A spray hangs ≈ 12 below its twig and spreads ≈ 8 to the side.
            if kept_clear(node.co):
                continue
            parent = node.parent or node
            growth = (node.co - parent.co).normalized() if node is not parent else Vector((0, 0, 1))
            out = Vector((node.co.x - CROWN_CENTER.x, node.co.y - CROWN_CENTER.y, 0))
            out = (out.normalized() if out.length > 0 else Vector((1, 0, 0))) * 0.6 + Vector((growth.x, growth.y, 0)) * 0.4
            out.normalize()
            yaw = math.atan2(out.y, out.x) - math.pi / 2 + fan + r.uniform(-0.6, 0.6)
            pitch = r.uniform(-0.3, 0.35)
            scale = r.uniform(0.85, 1.15)
            obj = bpy.data.objects.new(f"spray.{count}", sprays[r.randrange(len(sprays))])
            obj.location = node.co
            obj.rotation_euler = (pitch, r.uniform(-0.3, 0.3), yaw)
            obj.scale = (scale, scale, scale)
            obj.parent = holder
            bpy.context.scene.collection.objects.link(obj)
            count += 1
    print("sprays", count)
    return holder


def build_ground():
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    radius = 72.0
    rings, sides = 28, 80
    verts = []
    for i in range(rings + 1):
        rr = radius * (i / rings) ** 1.35
        row = []
        for j in range(sides):
            a = 2 * math.pi * j / sides
            x, y = rr * math.cos(a), rr * math.sin(a)
            mound = 1.4 * math.exp(-((rr / 13) ** 2)) + 0.25 * math.sin(x * 0.21) * math.cos(y * 0.17) * (rr / radius)
            v = bm.verts.new((x, y, GROUND - 0.05 + mound))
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
