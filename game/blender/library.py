"""Turns public NASA models into one light parts library: `parts.glb` and a texture atlas shared by all of them.

    blender -b -P game/blender/library.py -- <folder with models/ and polyhaven/> <work dir>

Every part is centred, in metres and y-up, and stored once; `game/sites.json` says where copies go. All source materials
move into one atlas, so a whole station draws with one material. Flags and agency marks are painted out: the hardware is
real, the operators in this world are not.
"""
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

SRC, OUT = sys.argv[sys.argv.index("--") + 1:][:2]
CELL, COLS, ROWS, PAD = 512, 8, 8, 6
os.makedirs(OUT, exist_ok=True)

# source file: (metres per unit, {part: ([object name prefixes], most triangles)})
SOURCES = {
    "iss": (10.8, {
        "zvezda": (["Zvezda_SM"], 16000), "mlm": (["MLM"], 9000), "zarya": (["Zarya_FGB"], 5000),
        "lab": (["USLab"], 6000), "node": (["Node2"], 9000), "node3": (["Node3"], 8000), "columbus": (["Columbus"], 4000), "pmm": (["PMM"], 3500),
        "jem": (["JEM_PM"], 6000), "truss": (["Truss_S1", "Truss_S1_Details_Misc"], 17000), "spine": (["Truss_S0", "Truss_S0_Details_Misc"], 26000),
        "joint": (["Truss_S3"], 11000), "array": (["S4_Array_3A"], 6000), "irosa": (["IROSA_Deployed_S43A"], 4400), "radiator": (["S1_Radiator"], 3000),
        "rack": (["ELC_4"], 3500), "cupola": (["Cupola"], 6000), "lock": (["Airlock"], 5500), "tower": (["Z1"], 9000), "boom": (["Truss_S1_EIBA"], 800),
        "pallet": (["ESP3"], 2500), "beam": (["BEAM"], 6000), "crate": (["Payload_FHRC"], 1500), "crate2": (["Payload_SASA2"], 2000), "crate3": (["Payload_PM3"], 600),
    }),
    "gateway": (1, {
        "halo": (["NG_HALO.001"], 20000), "ihab": (["I-Hab"], 15000), "bus": (["Maxar_PPE.001"], 12000), "wing": (["Maxar_PPE Array"], 4000), "hangar": (["Airlock"], 18000),
        "engine": (["ERMXL_LoRes"], 6000), "port": (["NDS port active"], 3000), "arm": (["Big Arm_4"], 1200), "ribs": (["I-Hab Radiator"], 1500),
    }),
    "dsn34": (1, {"dish": ([""], 30000)}),
    "dish70": (1, {"bigdish": ([""], 15000)}),
    "sev": (1, {"rover": ([""], 22000)}),
    "hab1": (0.026, {"habitat": ([""], 4000)}),
    "voyager": (1, {"probe": ([""], 14000)}),
    "roman": (0.036, {"telescope": ([""], 30000)}),
    "tdrs": (1, {"relay": ([""], 16000)}),
    # Poly Haven props for the rooms people see from close by.
    "power_box_01": (1, {"fusebox": ([""], 4000)}),
    "utility_box_02": (1, {"cabinet": ([""], 3000)}),
    "vintage_spacecraft_instrument": (1, {"instrument": ([""], 6000)}),
    "security_camera_01": (1, {"camera": ([""], 2500)}),
    "industrial_storage_cart": (1, {"cart": ([""], 5000)}),
    "portable_generator": (1, {"generator": ([""], 9000)}),
    "old_military_compressor": (1, {"compressor": ([""], 9000)}),
    "modular_industrial_pipes_01": (1, {"pipe": (["modular_industrial_pipes_01_pipe02"], 1500), "pipebend": (["modular_industrial_pipes_01_pipe03"], 1500), "valve": (["modular_industrial_pipes_01_pipe04"], 2500)}),
    "modular_airduct_circular_01": (1, {"duct": (["modular_airduct_circular_triple"], 1200), "ductbend": (["modular_airduct_circular_bend_half"], 900), "vent": (["modular_airduct_rectangular_vent_fan"], 1800)}),
}
KEEP_COLOUR = ("portable", "old_mil", "modular", "vintage", "industrial", "security", "utility", "power_box", "array", "IROSA", "solar", "PPE_aux", "MMSEV", "tex_0", "tdrs", "iROSA", "Array")

color = np.zeros((ROWS * CELL, COLS * CELL, 4), np.float32)
normal = np.zeros_like(color)
normal[:] = (0.5, 0.5, 1, 1)
arm = np.zeros_like(color)
arm[:] = (1, 0.6, 0, 1)
cells, swatches, pictures = {}, {}, {}


def pixels(img, size):
    copy = img.copy()
    copy.scale(size, size)
    a = np.empty(size * size * 4, np.float32)
    copy.pixels.foreach_get(a)
    bpy.data.images.remove(copy)
    return a.reshape(size, size, 4)


def put(sheet, k, a):
    y, x = (k // COLS) * CELL, (k % COLS) * CELL
    sheet[y:y + CELL, x:x + CELL] = np.pad(a, ((PAD, PAD), (PAD, PAD), (0, 0)), mode="edge")


def scrub(a):
    """Paints saturated red and blue on pale hull with the grey around it."""
    rgb = a[..., :3]
    hi, lo = rgb.max(-1), rgb.min(-1)
    marked = (hi - lo) > 0.16
    warm = (rgb[..., 0] > rgb[..., 1]) & (rgb[..., 1] > rgb[..., 2] * 1.12) & (rgb[..., 1] > rgb[..., 0] * 0.55)
    marked &= ~warm
    for _ in range(3):
        marked |= np.roll(marked, 1, 0) | np.roll(marked, -1, 0) | np.roll(marked, 1, 1) | np.roll(marked, -1, 1)
    if marked.any() and not marked.all():
        fill = np.median(rgb[~marked], axis=0)
        rgb[marked] = fill
    return a


def follow(socket):
    """The first image feeding a socket."""
    todo = [l.from_node for l in socket.links]
    while todo:
        n = todo.pop()
        if n.type == "TEX_IMAGE" and n.image:
            return n.image
        todo += [l.from_node for i in n.inputs for l in i.links]


def principled(m):
    return next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if m and m.use_nodes else None


def cell_of(m, source):
    """Atlas cell for a material; plain colours share the last cell as swatches."""
    key = (source, m.name if m else "none")
    if key in cells:
        return cells[key]
    p = principled(m)
    img = follow(p.inputs["Base Color"]) if p else None
    if not img:
        c = tuple(p.inputs["Base Color"].default_value[:3]) if p else (0.6, 0.6, 0.6)
        r, me = (p.inputs["Roughness"].default_value, p.inputs["Metallic"].default_value) if p else (0.6, 0)
        i = len(swatches)
        swatches[key] = i
        k, s = COLS * ROWS - 1, 32
        y, x = (k // COLS) * CELL + (i // 16) * s, (k % COLS) * CELL + (i % 16) * s
        # Factors are linear, images are not.
        color[y:y + s, x:x + s, :3] = [min(0.82, v) ** (1 / 2.2) for v in c]
        arm[y:y + s, x:x + s, 1:3] = (max(0.35, r), me)
        cells[key] = (k, ((i % 16) + 0.5) / 16, ((i // 16) + 0.5) / 16)
        return cells[key]
    # Several materials often share one picture.
    twin = (source, img.name, follow(p.inputs["Normal"]) is None)
    if twin in pictures:
        cells[key] = pictures[twin]
        return cells[key]
    k = len(pictures)
    if k >= COLS * ROWS - 1:
        raise SystemExit("atlas is full: " + "; ".join(f"{a} {b}" for a, b in cells))
    size = CELL - 2 * PAD
    a = pixels(img, size)
    if not any(w.lower() in f"{m.name} {img.name}".lower() for w in KEEP_COLOUR):
        a = scrub(a)
    if source == "hab1":
        a[..., :3] = np.clip(a[..., :3].min(-1, keepdims=True) * 0.5 + 0.42, 0, 0.8)
    # Paint in space is grey, not paper white: keeps highlights for the light.
    a[..., :3] = np.minimum(a[..., :3], 0.9) * 0.93
    put(color, k, a)
    n = follow(p.inputs["Normal"])
    if n:
        put(normal, k, pixels(n, size))
    rough = follow(p.inputs["Roughness"])
    if rough and rough != img:
        b = pixels(rough, size)
        metal = follow(p.inputs["Metallic"])
        b[..., 0] = 1
        b[..., 1] = np.clip(b[..., 1], 0.28, 1)
        if not metal:
            b[..., 2] = 0
        put(arm, k, b)
    else:
        b = np.ones((size, size, 4), np.float32)
        b[..., 1], b[..., 2] = 0.62, 0.0
        put(arm, k, b)
    cells[key] = pictures[twin] = (k,)
    return cells[key]


def atlas_uv(ob, source):
    mesh = ob.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv = mesh.uv_layers.active.data
    used = {f.material_index for f in mesh.polygons}
    slots = [cell_of(s.material, source) if i in used else None for i, s in enumerate(ob.material_slots)] or [cell_of(None, source)]
    inner = 1 - 2 * PAD / CELL
    for f in mesh.polygons:
        c = slots[min(f.material_index, len(slots) - 1)]
        x, y = c[0] % COLS, c[0] // COLS
        pts = [uv[i].uv.copy() for i in f.loop_indices]
        if len(c) == 3:
            pts = [Vector((c[1], c[2]))] * len(pts)
        else:
            # Repeating textures: bring the face into the first tile, shrinking the few that span more.
            lo = Vector((math.floor(min(p.x for p in pts) + 1e-4), math.floor(min(p.y for p in pts) + 1e-4)))
            pts = [p - lo for p in pts]
            top = max(1.0, *(max(p.x, p.y) for p in pts))
            pts = [Vector((min(max(p.x / top, 0), 1) * inner + PAD / CELL, min(max(p.y / top, 0), 1) * inner + PAD / CELL)) for p in pts]
        for i, p in zip(f.loop_indices, pts):
            uv[i].uv = ((x + p.x) / COLS, (y + p.y) / ROWS)


done, facts = [], {}
bpy.ops.wm.read_factory_settings(use_empty=True)
for source, (scale, parts) in SOURCES.items():
    before = set(bpy.data.objects)
    path = f"{SRC}/models/{source}/{source}.glb"
    bpy.ops.import_scene.gltf(filepath=path if os.path.exists(path) else f"{SRC}/polyhaven/{source}/{source}.gltf")
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == "MESH"]
    for part, (names, most) in parts.items():
        chosen = [o for o in meshes if any(n == "" or o.name == n or (n.endswith("Misc") and o.name.startswith(n)) for n in names)]
        assert chosen, f"{source}: nothing called {names}"
        bpy.ops.object.select_all(action="DESELECT")
        copies = []
        for o in chosen:
            c = o.copy()
            c.data = o.data.copy()
            c.parent = None
            c.matrix_world = Matrix.Scale(scale, 4) @ o.matrix_world
            bpy.context.collection.objects.link(c)
            atlas_uv(c, source)
            for a in [a for a in c.data.uv_layers if a != c.data.uv_layers.active]:
                c.data.uv_layers.remove(a)
            c.data.uv_layers.active.name = "UVMap"
            c.select_set(True)
            copies.append(c)
        ob = copies[0]
        bpy.context.view_layer.objects.active = ob
        if len(copies) > 1:
            bpy.ops.object.join()
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        ob.name = ob.data.name = part
        mesh = ob.data
        lo = Vector(np.min([v.co for v in mesh.vertices], axis=0))
        hi = Vector(np.max([v.co for v in mesh.vertices], axis=0))
        mesh.transform(Matrix.Translation(-(lo + hi) / 2))
        tris = sum(len(f.vertices) - 2 for f in mesh.polygons)
        if tris > most:
            mod = ob.modifiers.new("d", "DECIMATE")
            mod.ratio = most / tris
            bpy.ops.object.modifier_apply(modifier="d")
        for a in list(mesh.color_attributes):
            mesh.color_attributes.remove(a)
        mesh.color_attributes.new("ao", "BYTE_COLOR", "CORNER")
        size = hi - lo
        facts[part] = {"size": [round(size.x, 1), round(size.z, 1), round(size.y, 1)], "triangles": sum(len(f.vertices) - 2 for f in mesh.polygons)}
        done.append(ob)
    for o in new:
        bpy.data.objects.remove(o, do_unlink=True)

skin = bpy.data.materials.new("parts")
skin.use_nodes = True
for o in done:
    o.data.materials.clear()
    o.data.materials.append(skin)
    for f in o.data.polygons:
        f.material_index = 0

# How much sky each corner sees, one part at a time.
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.samples = 24
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "METAL"
prefs.get_devices()
for d in prefs.devices:
    d.use = True
sc.cycles.device = "GPU"
sc.world = bpy.data.worlds.new("w")
sc.world.light_settings.distance = 6
sc.render.bake.target = "VERTEX_COLORS"
for i, o in enumerate(done):
    o.location = (0, 0, i * 200)
for o in done:
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    o.data.color_attributes.active_color = o.data.color_attributes["ao"]
    bpy.ops.object.bake(type="AO")
    o.location = (0, 0, 0)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=f"{OUT}/parts_raw.glb", use_selection=True, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_image_format="NONE", export_yup=True, export_apply=True)
# Lettering the colour test cannot see: x0, y0, x1, y1 in pixels from the top left of the lower six rows.
for x0, y0, x1, y1 in (
    (950, 2528, 1018, 2553), (1366, 2058, 1392, 2122), (1294, 2327, 1350, 2347), (586, 2802, 640, 2824), (786, 2802, 840, 2824), (80, 3046, 118, 3068),
    (4064, 2570, 4096, 2696), (4018, 2784, 4086, 2850), (2238, 2592, 2264, 2644), (2238, 2740, 2262, 2786), (2244, 2796, 2298, 2822), (2350, 2736, 2396, 2752),
    (2094, 2910, 2132, 2932), (2192, 2900, 2218, 2922), (2192, 3024, 2222, 3058), (3736, 2432, 3782, 2448), (2884, 904, 2918, 1020),
):
    top, bottom = 3072 - y1, 3072 - y0
    edge = np.concatenate([color[top - 2, x0:x1, :3], color[bottom + 1, x0:x1, :3]])
    color[top:bottom, x0:x1, :3] = np.median(edge, axis=0)
# Real paint, foil and cells fade; nothing here is as saturated as its source picture.
grey = color[..., :3].mean(-1, keepdims=True)
sat = color[..., :3].max(-1, keepdims=True) - color[..., :3].min(-1, keepdims=True)
color[..., :3] = grey + (color[..., :3] - grey) * (1 - 0.6 * np.clip((sat - 0.25) / 0.5, 0, 1))
for name, sheet in (("color", color), ("normal", normal), ("arm", arm)):
    img = bpy.data.images.new(name, COLS * CELL, ROWS * CELL)
    img.colorspace_settings.name = "Non-Color"
    sheet[..., 3] = 1
    img.pixels.foreach_set(sheet.ravel())
    img.filepath_raw, img.file_format = f"{OUT}/{name}.png", "PNG"
    img.save()
json.dump(facts, open(f"{OUT}/parts.json", "w"), indent=1)
print("CELLS", len({v[0] for v in cells.values()}), "SWATCHES", len(swatches), "TRIANGLES", sum(f["triangles"] for f in facts.values()))
for k, v in cells.items():
    print("CELL", v[0], *k)
for k, v in facts.items():
    print("PART", k, v)
