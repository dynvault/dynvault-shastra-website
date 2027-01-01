"""Renders the Gateway section's farms: real groves of the site's own tree.

Each grove is several sandalwoods standing together on one piece of ground,
every one turned a different way and of its own size, so no two look alike;
they shade each other and the ground, as trees on a farm do. Path-traced in
Blender (Cycles) from the model the site shows in 3D, in the site's light.

Run (from the project directory, after scripts/tree/build_tree.py):

  ~/tools/blender/blender -b assets-src/tree/sandalwood-tree.blend --python scripts/tree/render_groves.py -- [--quick]

Writes assets-src/tree/renders/grove-{1..4}.png and tower-ground.png
(transparent); scripts/farms-scene-assets.mjs makes the web images.
"""

import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
TEX = ROOT / "assets-src/tree/textures"
OUT = ROOT / "assets-src/tree/renders"
QUICK = "--quick" in sys.argv
GROUND = -70.0
WIDTH = 700 if QUICK else 1500

scene = bpy.context.scene


def leaf_material(old):
    """The site's foliage shading (foliage.ts) in Cycles: each leaf its own
    green, light passing through the blade."""
    nodes, links = old.node_tree.nodes, old.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    tex = next(n for n in nodes if n.type == "TEX_IMAGE" and bsdf.inputs["Base Color"].links[0].from_node == n)
    out = next(n for n in nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output)
    geo = nodes.new("ShaderNodeNewGeometry")
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.8, 0.84, 0.5, 1)
    ramp.color_ramp.elements[1].color = (1.55, 1.45, 0.72, 1)
    mix = nodes.new("ShaderNodeMix")
    mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
    mix.inputs["Factor"].default_value = 1
    links.new(geo.outputs["Random Per Island"], ramp.inputs["Fac"])
    color_in = [s for s in mix.inputs if s.type == "RGBA"]
    color_out = next(s for s in mix.outputs if s.type == "RGBA")
    links.new(tex.outputs["Color"], color_in[0])
    links.new(ramp.outputs["Color"], color_in[1])
    links.new(color_out, bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.6
    bsdf.inputs["Specular IOR Level"].default_value = 0.25
    for link in list(bsdf.inputs["Alpha"].links):
        links.remove(link)
    through = nodes.new("ShaderNodeBsdfTranslucent")
    links.new(color_out, through.inputs["Color"])
    blade = nodes.new("ShaderNodeMixShader")
    blade.inputs["Fac"].default_value = 0.34
    links.new(bsdf.outputs["BSDF"], blade.inputs[1])
    links.new(through.outputs["BSDF"], blade.inputs[2])
    clear = nodes.new("ShaderNodeBsdfTransparent")
    cut = nodes.new("ShaderNodeMixShader")
    links.new(tex.outputs["Alpha"], cut.inputs["Fac"])
    links.new(clear.outputs["BSDF"], cut.inputs[1])
    links.new(blade.outputs["Shader"], cut.inputs[2])
    links.new(cut.outputs["Shader"], out.inputs["Surface"])


def ground_material(image):
    mat = bpy.data.materials.new("grove-ground")
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(str(image))
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 1
    bsdf.inputs["Specular IOR Level"].default_value = 0.1
    links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    return mat


def hill(f):
    """The ground's height at a fraction of its radius: a low swell."""
    return GROUND - 10 * f * f


def ground(rx, ry, mat):
    rings, sides = 24, 96
    verts = [(0, 0, hill(0))]
    uvs = [(0.5, 0.5)]
    faces = []
    for i in range(1, rings + 1):
        for j in range(sides):
            a, f = 2 * math.pi * j / sides, i / rings
            verts.append((rx * f * math.cos(a), ry * f * math.sin(a), hill(f)))
            uvs.append((0.5 + 0.5 * f * math.cos(a), 0.5 + 0.5 * f * math.sin(a)))
    at = lambda i, j: 1 + (i - 1) * sides + j % sides
    for j in range(sides):
        faces.append((0, at(1, j), at(1, j + 1)))
        for i in range(1, rings):
            faces.append((at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)))
    mesh = bpy.data.meshes.new("grove-ground")
    mesh.from_pydata(verts, [], faces)
    layer = mesh.uv_layers.new()
    for loop in mesh.loops:
        layer.data[loop.index].uv = uvs[loop.vertex_index]
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("grove-ground", mesh)
    scene.collection.objects.link(obj)
    return obj


def collect_tree():
    """The tree without its own ground, as a collection to instance; and the
    meshes of the plants that grow on the ground."""
    tree = bpy.data.collections.new("tree")
    plants = {}
    for obj in list(scene.objects):
        root = obj.name.split(".")[0].split("-")[0]
        if obj.type == "MESH" and root in ("wood", "twigs", "spray"):
            matrix = obj.matrix_world.copy()
            obj.parent = None
            obj.matrix_world = matrix
            tree.objects.link(obj)
        elif obj.type == "MESH" and root in ("groundcover", "grass", "stone"):
            plants[root] = obj.data
        for collection in list(obj.users_collection):
            if collection is not tree:
                collection.objects.unlink(obj)
    return tree, plants


def plant(r, plants, rx, ry, counts, clear=()):
    made = []
    for kind, count in counts.items():
        for _ in range(count):
            f, a = 0.86 * math.sqrt(r.random()), r.uniform(0, 2 * math.pi)
            x, y = rx * f * math.cos(a), ry * f * math.sin(a)
            if any(math.hypot(x - cx, y - cy) < 14 for cx, cy in clear):
                continue
            obj = bpy.data.objects.new(kind, plants[kind])
            obj.location = (x, y, hill(f) - 0.2)
            obj.rotation_euler = (0, 0, r.uniform(0, 2 * math.pi))
            k = r.uniform(0.8, 2.0) if kind != "stone" else r.uniform(0.6, 2.2)
            obj.scale = (k, k, k)
            scene.collection.objects.link(obj)
            made.append(obj)
    return made


def light():
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32 if QUICK else 128
    scene.cycles.use_denoising = True
    scene.cycles.transparent_max_bounces = 24
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("sky")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.9, 0.95, 1.0, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.9
    scene.world = world
    # The site's sun, a little higher, so that it reaches in among the trees.
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 4.4
    sun.color = (1.0, 0.94, 0.85)
    sun.angle = math.radians(2.5)
    obj = bpy.data.objects.new("sun", sun)
    obj.rotation_euler = Vector((-18, -20, 32)).to_track_quat("Z", "Y").to_euler()
    scene.collection.objects.link(obj)


def shoot(name, look, span, aspect, elevation=0.2):
    data = bpy.data.cameras.new(name)
    data.sensor_fit = "VERTICAL"
    data.angle = math.radians(20)
    data.clip_end = 20000
    camera = bpy.data.objects.new(name, data)
    scene.collection.objects.link(camera)
    view = Vector((-0.05, -1.0, elevation)).normalized()
    camera.location = Vector(look) + view * (span / 2 / math.tan(math.radians(10)))
    camera.rotation_euler = (Vector(look) - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = camera
    scene.render.resolution_x = WIDTH
    scene.render.resolution_y = int(WIDTH / aspect)
    scene.render.filepath = str(OUT / f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print("rendered", name)


# Each tree: x, y (away from the viewer), size, turn (degrees).
GROVES = [
    [(-196, 150, 0.92, 40), (8, 190, 1.04, 200), (206, 140, 0.95, 290), (-104, -40, 1.0, 120), (112, -64, 0.9, 335)],
    [(-212, 130, 1.0, 250), (-20, 176, 0.9, 75), (190, 170, 1.05, 160), (-120, -62, 0.88, 20), (96, -30, 1.02, 215)],
    [(-186, 168, 1.03, 310), (22, 150, 0.94, 130), (214, 150, 0.9, 55), (-88, -56, 0.95, 230), (126, -38, 1.0, 100)],
    [(-206, 156, 0.9, 180), (-4, 186, 1.02, 345), (200, 128, 1.0, 20), (-116, -36, 1.03, 275), (100, -66, 0.9, 150)],
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    leaf_material(bpy.data.materials["leaves"])
    tree, plants = collect_tree()
    mat = ground_material(TEX / "grove_ground.png")
    light()
    for index, trees in enumerate(GROVES):
        r = random.Random(70 + index)
        rx, ry = 352, 236
        made = [ground(rx, ry, mat)]
        made[0].rotation_euler = (0, 0, math.pi * index)
        for x, y, size, turn in trees:
            obj = bpy.data.objects.new("tree", None)
            obj.instance_type = "COLLECTION"
            obj.instance_collection = tree
            f = math.hypot(x / rx, y / ry)
            # The model's ground is at GROUND: scaled about its foot.
            obj.location = (x, y, hill(f) - GROUND * size)
            obj.scale = (size, size, size)
            obj.rotation_euler = (0, 0, math.radians(turn))
            scene.collection.objects.link(obj)
            made.append(obj)
        made += plant(r, plants, rx, ry, {"grass": 1500, "groundcover": 900, "stone": 50}, [(t[0], t[1]) for t in trees])
        shoot(f"grove-{index + 1}", (0, 20, 54), 440, 1.85)
        for obj in made:
            bpy.data.objects.remove(obj)
    # Bare ground for the gateway tower to stand on.
    made = [ground(120, 84, ground_material(TEX / "soil_color.png"))]
    plant(random.Random(99), plants, 120, 84, {"grass": 130, "groundcover": 110, "stone": 16}, [(0, 0), (10, -6), (-10, -6)])
    shoot("tower-ground", (0, 0, -72), 96, 2.8)


main()
