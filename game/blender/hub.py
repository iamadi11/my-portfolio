"""The observation deck: panelled shell, window, consoles and chart table, with the light of its own lamps baked in.

    blender -b -P game/blender/hub.py -- <work dir> [light map size] [samples]

Coordinates below are the game's (x right, y up, z towards the open end), metres from the middle of the room, and match
`boxes` in game/world.json. Writes hub_raw.glb, hub_light.png (lamps, divided by 4) and hub_sky.png (openness).
"""
import math
import random
import sys
import time

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

OUT, *rest = sys.argv[sys.argv.index("--") + 1:]
SIZE, SAMPLES = (int(v) for v in (rest + ["2048", "96"][len(rest):]))
rnd = random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
TO_BLENDER = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))

LOOK = {  # name: base colour, emission strength
    "paint": ((0.42, 0.43, 0.43), 0), "dark": ((0.05, 0.055, 0.06), 0), "deck": ((0.14, 0.15, 0.16), 0), "tread": ((0.16, 0.16, 0.17), 0),
    "steel": ((0.35, 0.35, 0.36), 0), "hull": ((0.5, 0.5, 0.49), 0), "accent": ((0.5, 0.2, 0.06), 0),
    "glow": ((1, 0.82, 0.62), 26), "cool": ((0.6, 0.8, 1), 9), "screen": ((0.45, 0.75, 1), 1.6), "glass": ((0, 0, 0), 0),
}
bms = {k: bmesh.new() for k in LOOK}
for b in bms.values():
    b.loops.layers.uv.new("UVMap")


def box(mat, at, size, rot=(0, 0, 0), bevel=0.02, open_side=None, taper=1.0):
    """A bevelled block. `open_side` (axis, sign) drops a face nobody can see."""
    b = bmesh.new()
    bmesh.ops.create_cube(b, size=1)
    if taper != 1:
        for v in b.verts:
            if v.co.y > 0:
                v.co.x *= taper
                v.co.z *= taper
    if open_side:
        axis, sign = open_side
        bmesh.ops.delete(b, geom=[f for f in b.faces if f.normal[axis] * sign > 0.9], context="FACES")
    for v in b.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if bevel and min(size) > bevel * 2.5:
        bmesh.ops.bevel(b, geom=[e for e in b.edges if len(e.link_faces) == 2], offset=bevel, segments=1, affect="EDGES")
    m = Matrix.Translation(at) @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X") @ Matrix.Rotation(rot[2], 4, "Z")
    join(mat, b, m)


def join(mat, b, m):
    b.transform(m)
    mesh = bpy.data.meshes.new("t")
    b.to_mesh(mesh)
    b.free()
    bms[mat].from_mesh(mesh)
    bpy.data.meshes.remove(mesh)


def prism(mat, at, r0, r1, h, sides=8, bevel=0.03, turn=0.0):
    b = bmesh.new()
    bmesh.ops.create_cone(b, cap_ends=True, segments=sides, radius1=r0, radius2=r1, depth=h)
    b.transform(Matrix.Rotation(-math.pi / 2, 4, "X") @ Matrix.Rotation(turn, 4, "Z"))
    if bevel:
        bmesh.ops.bevel(b, geom=list(b.edges), offset=bevel, segments=1, affect="EDGES")
    join(mat, b, Matrix.Translation(at))


def screen(at, size, rot=(0, 0, 0), cell=None):
    """A lit display; `cell` picks one of the 4 x 2 pictures drawn by the page."""
    b = bmesh.new()
    uv = b.loops.layers.uv.new("UVMap")
    w, h = size[0] / 2, size[1] / 2
    f = b.faces.new([b.verts.new(p) for p in ((-w, -h, 0), (w, -h, 0), (w, h, 0), (-w, h, 0))])
    c = rnd.randrange(8) if cell is None else cell
    for l, (u, v) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        l[uv].uv = ((c % 4 + 0.02 + u * 0.96) / 4, (c // 4 + 0.02 + v * 0.96) / 2)
    m = Matrix.Translation(at) @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
    join("screen", b, m)


def split(w, h, most):
    """Cuts a rectangle into uneven plates."""
    todo, out = [(0, 0, w, h)], []
    while todo:
        x, y, a, b = todo.pop()
        if max(a, b) <= most and (max(a, b) < most * 0.55 or rnd.random() < 0.45):
            out.append((x, y, a, b))
        elif a > b:
            k = a * rnd.uniform(0.35, 0.65)
            todo += [(x, y, k, b), (x + k, y, a - k, b)]
        else:
            k = b * rnd.uniform(0.35, 0.65)
            todo += [(x, y, a, k), (x, y + k, a, b - k)]
    return out


def plates(mat, corner, u, v, w, h, most=3.0, thick=0.05, detail=0.25):
    """Covers a flat area with plates of different heights, vents and hatches. u x v points at the viewer."""
    corner, u, v = Vector(corner), Vector(u), Vector(v)
    n = u.cross(v)
    base = Matrix((u, v, n)).transposed().to_4x4()
    for x, y, a, b in split(w, h, most):
        t = thick * rnd.choice((0.6, 1, 1, 1.6))
        at = corner + u * (x + a / 2) + v * (y + b / 2) + n * (t / 2)
        c = bmesh.new()
        bmesh.ops.create_cube(c, size=1)
        bmesh.ops.delete(c, geom=[f for f in c.faces if f.normal.z < -0.9], context="FACES")
        for q in c.verts:
            q.co = Vector((q.co.x * (a - 0.035), q.co.y * (b - 0.035), q.co.z * t))
        bmesh.ops.bevel(c, geom=[e for e in c.edges if len(e.link_faces) == 2], offset=0.014, segments=1, affect="EDGES")
        join("dark" if rnd.random() < 0.06 else mat, c, Matrix.Translation(at) @ base)
        if rnd.random() < detail and min(a, b) > 0.7:
            top = corner + u * (x + a / 2) + v * (y + b / 2) + n * t
            kind = rnd.random()
            if kind < 0.45:  # louvres
                k = max(3, int(b * 3))
                for i in range(k):
                    p = top + v * ((i + 0.5) / k - 0.5) * b * 0.6
                    c = bmesh.new()
                    bmesh.ops.create_cube(c, size=1)
                    c.transform(Matrix.Diagonal((a * 0.55, 0.05, 0.06, 1)))
                    join("dark", c, Matrix.Translation(p) @ base)
            elif kind < 0.8:  # access hatch
                c = bmesh.new()
                bmesh.ops.create_cube(c, size=1)
                c.transform(Matrix.Diagonal((a * 0.5, b * 0.5, 0.07, 1)))
                bmesh.ops.bevel(c, geom=list(c.edges), offset=0.025, segments=1, affect="EDGES")
                join("steel", c, Matrix.Translation(top) @ base)
            else:  # junction box and conduit
                c = bmesh.new()
                bmesh.ops.create_cube(c, size=1)
                c.transform(Matrix.Diagonal((0.32, 0.24, 0.16, 1)))
                bmesh.ops.bevel(c, geom=list(c.edges), offset=0.02, segments=1, affect="EDGES")
                join("dark", c, Matrix.Translation(top + n * 0.05) @ base)
                c = bmesh.new()
                bmesh.ops.create_cone(c, cap_ends=False, segments=8, radius1=0.035, radius2=0.035, depth=b * 0.95)
                c.transform(Matrix.Rotation(math.pi / 2, 4, "X"))
                join("steel", c, Matrix.Translation(top + n * 0.05) @ base)


W, FLOOR, ROOF, FRONT, BACK = 16.0, -4.1, 5.9, -12.2, 13.0
SLOPE_X, SLOPE_Y = 13.0, 3.0
RIBS = [-12.0, -7.85, -3.7, 0.45, 4.6, 8.75, 12.8]

# --- Inside -----------------------------------------------------------------------------------------------------------
# Floor: a walkway of tread plate between plated wings, with light in the joints.
for i in range(13):
    z = FRONT + 1 + i * 1.94
    box("tread", (0, FLOOR - 0.05, z + 0.9), (4.6, 0.12, 1.88), bevel=0.012, open_side=(1, -1))
for side in (-1, 1):
    plates("deck", (3.0 if side > 0 else -W, FLOOR - 0.06, BACK), (1, 0, 0), (0, 0, -1), W - 3.0, BACK - FRONT, most=2.6, thick=0.05, detail=0.08)
    box("dark", (side * 2.65, FLOOR - 0.06, 0.4), (0.62, 0.06, 25), bevel=0)
    box("glow", (side * 2.65, FLOOR - 0.02, 0.4), (0.09, 0.03, 24.4), bevel=0)
    box("steel", (side * 2.42, FLOOR, 0.4), (0.1, 0.1, 25), bevel=0.01)
    box("steel", (side * 2.9, FLOOR, 0.4), (0.1, 0.1, 25), bevel=0.01)

slope = math.atan2(ROOF - SLOPE_Y, W - SLOPE_X)
slope_len = math.hypot(ROOF - SLOPE_Y, W - SLOPE_X)
for s in (-1, 1):
    for z0, z1 in zip(RIBS, RIBS[1:]):
        a, b = z0 + 0.35, z1 - 0.35
        span = b - a
        along = (0, 0, -s)  # u: to the right for someone facing the wall
        start = b if s > 0 else a
        # Lower bulkhead, main wall, upper wall, then the slope up to the roof.
        plates("dark", (s * (W - 0.25), FLOOR, start), along, (0, 1, 0), span, 1.1, most=1.6, thick=0.07, detail=0.5)
        plates("paint", (s * W, FLOOR + 1.35, start), along, (0, 1, 0), span, 3.35, most=2.1, thick=0.09, detail=0.55)
        box("dark", (s * (W - 0.05), 0.82, (a + b) / 2), (0.24, 0.5, span), bevel=0.02)
        box("glow", (s * (W - 0.2), 0.82, (a + b) / 2), (0.05, 0.13, span - 0.3), bevel=0)
        plates("paint", (s * W, 1.15, start), along, (0, 1, 0), span, SLOPE_Y - 1.2, most=1.9, thick=0.08, detail=0.4)
        v = Vector((-s * math.cos(slope), math.sin(slope), 0))
        plates("dark", (s * W, SLOPE_Y, start), along, v, span, slope_len, most=2.4, thick=0.09, detail=0.6)
        # Handrail
        box("steel", (s * (W - 0.55), -2.6, (a + b) / 2), (0.05, 0.05, span), bevel=0.012)
        for e in (a + 0.3, b - 0.3):
            box("steel", (s * (W - 0.32), -2.6, e), (0.5, 0.05, 0.05), bevel=0)

# Ribs follow the section of the room; the light sits in their inner edge.
for z in RIBS:
    d = 0.62
    for s in (-1, 1):
        box("paint", (s * (W - 0.3), (FLOOR + SLOPE_Y) / 2, z), (0.75, SLOPE_Y - FLOOR, d), bevel=0.05)
        box("dark", (s * (W - 0.72), (FLOOR + SLOPE_Y) / 2 - 0.3, z), (0.12, SLOPE_Y - FLOOR - 1.2, 0.24), bevel=0.02)
        mid = ((W + SLOPE_X) / 2 - 0.2, (ROOF + SLOPE_Y) / 2 - 0.2)
        box("paint", (s * mid[0], mid[1], z), (slope_len + 0.5, 0.75, d), rot=(0, 0, -s * slope), bevel=0.05)
        box("accent", (s * (W - 0.71), FLOOR + 0.55, z), (0.05, 0.5, d * 0.7), bevel=0.01)
        box("steel", (s * (W - 0.55), FLOOR + 0.12, z), (0.9, 0.24, d + 0.3), bevel=0.04)
    box("paint", (0, ROOF - 0.25, z), (SLOPE_X * 2 + 0.4, 0.7, d), bevel=0.05)
    box("dark", (0, ROOF - 0.63, z), (SLOPE_X * 2 - 2, 0.1, 0.26), bevel=0.02)
    for x in (-9.5, -4.8, 4.8, 9.5):
        box("glow", (x, ROOF - 0.69, z), (2.6, 0.04, 0.09), bevel=0)

# Roof: plates either side of a service spine full of trunking.
for z0, z1 in zip(RIBS, RIBS[1:]):
    a, b = z0 + 0.35, z1 - 0.35
    for x0, x1 in ((-SLOPE_X, -2.2), (2.2, SLOPE_X)):
        plates("dark", (x0, ROOF, a), (1, 0, 0), (0, 0, 1), x1 - x0, b - a, most=2.8, thick=0.1, detail=0.5)
for x, r in ((-1.5, 0.34), (-0.7, 0.2), (-0.2, 0.2), (0.6, 0.42), (1.6, 0.16)):
    c = bmesh.new()
    bmesh.ops.create_cone(c, cap_ends=False, segments=14, radius1=r, radius2=r, depth=25)
    join("steel" if r > 0.3 else "dark", c, Matrix.Translation((x, ROOF - 0.55, 0.4)))
    for z in range(-11, 13, 2):
        box("dark" if r > 0.3 else "steel", (x, ROOF - 0.55, z + 0.4), (r * 2.15, r * 2.15, 0.14), bevel=0.02)
box("dark", (0, ROOF - 0.05, 0.4), (4.4, 0.12, 25), bevel=0)

# Window wall.
for x in (-14.0, -8.4, -2.8, 2.8, 8.4, 14.0):
    box("paint", (x, 1.05, FRONT + 0.05), (0.34, 7.9, 0.9), bevel=0.06)
    box("dark", (x, 1.05, FRONT + 0.52), (0.16, 7.6, 0.08), bevel=0.02)
    for y in (-1.6, 3.9):
        box("steel", (x, y, FRONT + 0.1), (0.5, 0.22, 1.02), bevel=0.03)
for y, h in ((-3.3, 1.7), (5.35, 1.1)):
    box("paint", (0, y, FRONT), (2 * W, h, 1.0), bevel=0.06)
for x in (-1, 1):
    box("paint", (x * 15.1, 1.05, FRONT), (1.9, 8, 1.0), bevel=0.06)
    # Gussets in the corners.
    box("paint", (x * 13.55, 4.35, FRONT + 0.06), (1.5, 0.3, 0.7), rot=(0, 0, -x * 0.785), bevel=0.04)
    box("paint", (x * 13.55, -2.05, FRONT + 0.06), (1.5, 0.3, 0.7), rot=(0, 0, x * 0.785), bevel=0.04)
box("cool", (0, 4.74, FRONT + 0.42), (27, 0.04, 0.07), bevel=0)
box("cool", (0, -2.4, FRONT + 0.52), (27, 0.03, 0.05), bevel=0)
box("glass", (0, 1.05, FRONT - 0.2), (28, 7.4, 0.04), bevel=0)

# Desks under the window: five stations.
for i, x in enumerate((-11.2, -5.6, 0, 5.6, 11.2)):
    z = FRONT + 1.9
    box("dark", (x, FLOOR + 0.55, z - 0.15), (4.3, 1.1, 0.9), bevel=0.05, taper=0.94)
    box("paint", (x, FLOOR + 1.18, z), (4.9, 0.16, 1.5), rot=(0.12, 0, 0), bevel=0.04)
    box("dark", (x, FLOOR + 1.52, z - 0.55), (4.7, 0.75, 0.14), rot=(-0.35, 0, 0), bevel=0.03)
    for k in (-1, 0, 1):
        screen((x + k * 1.52, FLOOR + 1.54, z - 0.465), (1.4, 0.58), rot=(-0.35, 0, 0))
    for k in range(7):
        box("steel" if k % 3 else "accent", (x - 1.8 + k * 0.6, FLOOR + 1.3, z + 0.22), (0.34, 0.05, 0.42), rot=(0.12, 0, 0), bevel=0.012)
    box("cool", (x, FLOOR + 1.07, z + 0.72), (4.4, 0.025, 0.03), bevel=0)
    # Stool
    prism("steel", (x, FLOOR + 0.35, z + 1.6), 0.06, 0.06, 0.7, sides=10, bevel=0)
    prism("dark", (x, FLOOR + 0.74, z + 1.6), 0.36, 0.3, 0.12, sides=16, bevel=0.02)
    prism("dark", (x, FLOOR + 0.04, z + 1.6), 0.4, 0.3, 0.08, sides=16, bevel=0)

# Chart table.
prism("dark", (0, FLOOR + 0.12, -5), 2.7, 2.55, 0.24, turn=math.pi / 8)
prism("paint", (0, FLOOR + 0.8, -5), 1.5, 1.25, 1.2, turn=math.pi / 8, bevel=0.05)
prism("dark", (0, FLOOR + 1.45, -5), 1.7, 2.3, 0.35, turn=math.pi / 8, bevel=0.04)
prism("steel", (0, FLOOR + 1.68, -5), 2.34, 2.3, 0.12, turn=math.pi / 8, bevel=0.03)
prism("cool", (0, FLOOR + 1.76, -5), 1.95, 1.95, 0.03, sides=48, bevel=0)
prism("dark", (0, FLOOR + 1.77, -5), 1.86, 1.86, 0.04, sides=48, bevel=0)
for i in range(8):
    a = i * math.pi / 4
    p = (math.sin(a) * 2.12, FLOOR + 1.77, -5 + math.cos(a) * 2.12)
    box("accent" if i % 2 else "steel", p, (0.7, 0.06, 0.16), rot=(0, a, 0), bevel=0.015)
    box("glow", (math.sin(a) * 2.6, FLOOR + 0.05, -5 + math.cos(a) * 2.6), (0.5, 0.05, 0.05), rot=(0, a, 0), bevel=0)

# Wall displays and equipment bays.
for s in (-1, 1):
    for z, w, c in ((-5.75, 2.6, 0), (-1.6, 2.2, 5), (2.5, 2.8, 2), (6.7, 2.4, 7)):
        box("dark", (s * (W - 0.2), -0.75, z), (0.24, 1.7, w + 0.24), bevel=0.04)
        screen((s * (W - 0.335), -0.75, z), (w, 1.46), rot=(0, -s * math.pi / 2, 0), cell=c)

# The open end: a heavy portal.
for s in (-1, 1):
    box("hull", (s * 16.6, 0.9, BACK + 0.5), (2.2, 12.4, 1.6), bevel=0.12)
    box("glow", (s * 15.45, 0.9, BACK + 0.9), (0.06, 8.5, 0.12), bevel=0)
for y in (-5.0, 6.9):
    box("hull", (0, y, BACK + 0.5), (35.4, 1.5, 1.6), bevel=0.12)
for i in range(11):
    box("accent" if i % 2 else "dark", (-15 + i * 3, -4.2, BACK + 1.31), (1.5, 0.12, 0.04), bevel=0)

# --- Outside ----------------------------------------------------------------------------------------------------------
L = BACK - FRONT + 0.8
plates("hull", (-17.4, 7.5, BACK), (1, 0, 0), (0, 0, -1), 34.8, L, most=4.2, thick=0.12, detail=0.6)
plates("hull", (-17.4, -5.7, FRONT - 0.6), (1, 0, 0), (0, 0, 1), 34.8, L, most=4.2, thick=0.12, detail=0.6)
for s in (-1, 1):
    plates("hull", (s * 17.4, -5.7, BACK if s > 0 else FRONT - 0.6), (0, 0, -s), (0, 1, 0), L, 13.2, most=3.8, thick=0.14, detail=0.7)
plates("hull", (17.4, 5.9, FRONT - 0.62), (-1, 0, 0), (0, 1, 0), 34.8, 1.6, most=3.0, thick=0.12, detail=0.6)
plates("hull", (17.4, -5.7, FRONT - 0.62), (-1, 0, 0), (0, 1, 0), 34.8, 3.1, most=3.0, thick=0.12, detail=0.6)
for s in (-1, 1):
    plates("hull", (17.4 if s > 0 else -14.2, -2.6, FRONT - 0.62), (-1, 0, 0), (0, 1, 0), 3.2, 8.5, most=2.4, thick=0.12, detail=0.5)
# Solid core so no light or view leaks between plates.
box("dark", (0, 7.2, 0.4), (34.9, 0.5, L - 0.1), bevel=0)
box("dark", (0, -5.1, 0.4), (34.9, 1.1, L - 0.1), bevel=0)
box("dark", (0, 6.5, 0.4), (32, 1.0, L - 0.1), bevel=0)
for s in (-1, 1):
    box("dark", (s * 16.8, 0.9, 0.4), (1.1, 13, L - 0.1), bevel=0)

obs = []
for name, b in bms.items():
    col, power = LOOK[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*col, 1)
    p.inputs["Roughness"].default_value = 0.6
    if power:
        p.inputs["Emission Color"].default_value = (*col, 1)
        p.inputs["Emission Strength"].default_value = power
    b.transform(TO_BLENDER)
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=0.0005)
    mesh = bpy.data.meshes.new(name)
    b.to_mesh(mesh)
    b.free()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    mesh.materials.append(m)
    obs.append(o)

lit = [o for o in obs if o.name not in ("glow", "cool", "screen", "glass")]
for o in lit:
    # Metres from the nearest axis for tiling materials, then a second unwrap for light.
    uv = o.data.uv_layers["UVMap"].data
    for f in o.data.polygons:
        n = [abs(c) for c in f.normal]
        for i in f.loop_indices:
            p = o.data.vertices[o.data.loops[i].vertex_index].co
            uv[i].uv = (p.x, p.y) if n[2] >= max(n[:2]) else (p.y, p.z) if n[0] >= n[1] else (p.x, p.z)
    o.data.uv_layers.active = o.data.uv_layers.new(name="light")
bpy.ops.object.select_all(action="DESELECT")
for o in lit:
    o.select_set(True)
bpy.context.view_layer.objects.active = lit[0]
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0006, scale_to_bounds=False)
bpy.ops.object.mode_set(mode="OBJECT")

sc = bpy.context.scene
sc.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "METAL"
prefs.get_devices()
for d in prefs.devices:
    d.use = True
sc.cycles.device = "GPU"
sc.cycles.max_bounces = 4
print("READY", flush=True)
sc.world = bpy.data.worlds.new("w")
sc.world.use_nodes = True
sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
sc.world.light_settings.distance = 9
bpy.data.objects["glass"].hide_render = True
sc.render.bake.margin = 3


bpy.ops.object.select_all(action="DESELECT")
copies = []
for o in lit:
    c = o.copy()
    c.data = o.data.copy()
    bpy.context.collection.objects.link(c)
    c.select_set(True)
    o.hide_render = True
    copies.append(c)
bpy.context.view_layer.objects.active = copies[0]
bpy.ops.object.join()
whole = copies[0]


def bake(name, kind, samples, **how):
    sc.cycles.samples = samples
    img = bpy.data.images.new(name, SIZE, SIZE, float_buffer=True)
    for m in whole.data.materials:
        nodes = m.node_tree.nodes
        node = nodes.get("target") or nodes.new("ShaderNodeTexImage")
        node.name = "target"
        node.image = img
        nodes.active = node
    t = time.time()
    bpy.ops.object.bake(type=kind, use_clear=True, **how)
    print("BAKED", name, round(time.time() - t), "s", flush=True)
    a = np.empty(SIZE * SIZE * 4, np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(SIZE, SIZE, 4)


def smooth(a):
    """Two small blurs that ignore empty texels take the grain off."""
    for _ in range(2):
        full = (a[..., :3].sum(-1, keepdims=True) > 0).astype(np.float32)
        total, weight = a[..., :3] * full * 2, full * 2
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            q, w = np.roll(a[..., :3], (dy, dx), (0, 1)), np.roll(full, (dy, dx), (0, 1))
            near = w * (np.abs(q - a[..., :3]).max(-1, keepdims=True) < 0.35 * (a[..., :3].max(-1, keepdims=True) + 0.02))
            total, weight = total + q * near, weight + near
        a[..., :3] = np.where(full > 0, total / np.maximum(weight, 1), a[..., :3])
    return a


def save(name, a):
    img = bpy.data.images.new(name + "_out", SIZE, SIZE)
    img.colorspace_settings.name = "Non-Color"
    a[..., 3] = 1
    img.pixels.foreach_set(a.ravel())
    img.filepath_raw, img.file_format = f"{OUT}/{name}.png", "PNG"
    img.save()


if SIZE:
    light = smooth(bake("light", "DIFFUSE", SAMPLES, pass_filter={"DIRECT", "INDIRECT"}))
    v = np.clip(light / 4, 0, 1)
    save("hub_light", np.where(v < 0.0031308, v * 12.92, 1.055 * np.power(np.maximum(v, 1e-6), 1 / 2.4) - 0.055))
    save("hub_sky", bake("sky", "AO", 48))
bpy.data.objects.remove(whole, do_unlink=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=f"{OUT}/hub_raw.glb", use_selection=True, export_image_format="NONE", export_yup=True)
print("HUB triangles", sum(len(f.vertices) - 2 for o in obs for f in o.data.polygons))
