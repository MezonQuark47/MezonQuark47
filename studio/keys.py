"""Keycaps, legends, light and camera. One Blender unit is one centimetre."""

import json
import math
import os

import bmesh
import bpy
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
LEGENDS = json.load(open(os.path.join(HERE, 'legends.json')))
U = 1.905  # distance between two keys
TAU = 2 * math.pi

# The whole page is made of these five colours.
NIGHT, COBALT, IVORY, CORAL, AMBER = '#12173a', '#1747ff', '#fff3df', '#ff4416', '#ffa414'
INK = '#12152c'


def srgb(value):
    c = [int(value[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c] + [1]


def smooth(v):
    v = min(1, max(0, v))
    return v * v * (3 - 2 * v)


def graph(name):
    """An empty material, and a function that adds a node to it. An input is a number, a colour or another node's output."""
    mat = bpy.data.materials.new(name)
    tree = mat.node_tree
    tree.nodes.clear()

    def node(kind, *values, out=0, settings=(), **named):
        made = tree.nodes.new('ShaderNode' + kind)
        for key, value in dict(settings).items():
            setattr(made, key, value)
        label = lambda key: key.replace('_', ' ').title().replace('Ior', 'IOR')
        for socket, value in [*((made.inputs[i], v) for i, v in enumerate(values)), *((made.inputs[label(k)], v) for k, v in named.items())]:
            if isinstance(value, bpy.types.NodeSocket):
                tree.links.new(value, socket)
            elif value is not None:
                socket.default_value = srgb(value) if isinstance(value, str) else value
        return made.outputs[out] if made.outputs else None

    return mat, node


def math_node(node, operation, *values):
    return node('Math', *values, settings={'operation': operation})


def grainy(node, bump, grain):
    if not bump:
        return None
    noise = node('TexNoise', vector=node('TexCoord', out='Object'), scale=grain, detail=3)
    return node('Bump', strength=bump, distance=0.02, height=noise)


def material(name, color='#ffffff', roughness=0.4, bump=0.0, grain=40, glow=0.0, glow_color=None, **more):
    """Plastic by default. With 'glow' the wall is thin enough for the lamp under the key to shine through."""
    mat, node = graph(name)
    normal = grainy(node, bump, grain)
    surface = node('BsdfPrincipled', base_color=color, roughness=roughness, normal=normal, **more)
    if glow:
        surface = node('MixShader', glow, surface, node('BsdfTranslucent', color=glow_color or color))
    node('OutputMaterial', surface)
    return mat


def lamp(name):
    """Colour and strength come from the object, so one material serves every lamp and every lit legend."""
    mat, node = graph(name)
    node('OutputMaterial', node('Emission', node('ObjectInfo', out='Color'), node('ObjectInfo', out='Alpha')))
    return mat


def tint(obj, color, power):
    obj.color = (*(srgb(color) if isinstance(color, str) else color)[:3], power)


def add(name, data, mat=None, at=(0, 0, 0), parent=None):
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location, obj.parent = at, parent
    if mat:
        data.materials.clear()
        data.materials.append(mat)
    return obj


def mesh_from(name, verts, faces, soft=True):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(map(float, v)) for v in verts], [], faces)
    if soft:
        mesh.shade_smooth()
    return mesh


def lofted(loops, first=0):
    """Faces between rings that all have the same number of points."""
    n = len(loops[0])
    return [(first + k * n + i, first + k * n + (i + 1) % n, first + (k + 1) * n + (i + 1) % n, first + (k + 1) * n + i) for k in range(len(loops) - 1) for i in range(n)]


def sheet(name, half_width, half_depth, z=0):
    w, d = half_width, half_depth
    return mesh_from(name, [(-w, -d, z), (w, -d, z), (w, d, z), (-w, d, z)], [(0, 1, 2, 3)], soft=False)


def rounded(half_width, half_depth, radius, corner=9, edge=12):
    """A rounded rectangle, always with 4 * (corner + edge) points and always starting in the same place."""
    r = min(radius, half_width, half_depth)
    arcs = []
    for k, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        turn = [(k + i / corner) * math.pi / 2 for i in range(corner + 1)]
        arcs.append([(sx * (half_width - r) + r * math.cos(a), sy * (half_depth - r) + r * math.sin(a)) for a in turn])
    points = []
    for k, arc in enumerate(arcs):
        (ax, ay), (bx, by) = arc[-1], arcs[(k + 1) % 4][0]
        points += arc + [(ax + (bx - ax) * i / edge, ay + (by - ay) * i / edge) for i in range(1, edge)]
    return np.array(points)


class Cap:
    """A tall sculpted keycap: leaning sides, a soft edge and a dish on top."""

    BACK, EDGE = 0.06, 0.13

    def __init__(self, units=1, height=1.1, tilt=0, dish=0.085, bar=False, taper=0.235):
        self.height, self.lean, self.dish, self.bar = height, math.tan(math.radians(tilt)), dish, bar
        self.low = np.array([units * U - 0.09, U - 0.09]) / 2
        self.high = self.low - taper

    def top(self, x, y):
        w, d = self.high
        y = y - self.BACK
        across = np.maximum(np.abs(x) - (w - d), 0) / d
        curve = -self.dish * (y / d) ** 2 if self.bar else self.dish * (across ** 2 + (y / d) ** 2)
        return self.height + curve + y * self.lean

    def mesh(self, name, closed=False):
        edge, loops = self.EDGE, []
        flat = rounded(*(self.high - edge), 0.24)
        rim = self.top(flat[:, 0], flat[:, 1] + self.BACK) - edge
        for t in np.linspace(0, 1, 16):
            k = 0.62 * t + 0.38 * t * t
            ring = rounded(*(self.low + (self.high - self.low) * k), 0.10 + 0.27 * k) + [0, self.BACK * k]
            loops.append(np.column_stack([ring, t * rim]))
        for a in np.linspace(0, math.pi / 2, 9)[1:]:
            inset = edge * (1 - math.cos(a))
            ring = rounded(*(self.high - inset), 0.37 - inset) + [0, self.BACK]
            loops.append(np.column_stack([ring, rim + edge * math.sin(a)]))
        for s in np.linspace(1, 0, 30)[1:-1]:
            ring = rounded(*((self.high - edge) * s), 0.24 * s + (1 - s) * self.high[1] * s) + [0, self.BACK]
            loops.append(np.column_stack([ring, self.top(ring[:, 0], ring[:, 1])]))
        n, last = len(flat), (len(loops) - 1) * len(flat)
        verts = np.vstack([*loops, [0, self.BACK, self.top(np.array(0.0), np.array(self.BACK))]])
        faces = lofted(loops) + [(last + i, last + (i + 1) % n, len(verts) - 1) for i in range(n)]
        return mesh_from(name, verts, faces + ([tuple(reversed(range(n)))] if closed else []))

    def legend(self, name, size, lift=0.004):
        """The outline of a letter or a logo, laid over the dish."""
        curve = bpy.data.curves.new(name, 'CURVE')
        curve.dimensions, curve.fill_mode = '2D', 'BOTH'
        for ring in LEGENDS[name]['rings']:
            line = curve.splines.new('POLY')
            line.points.add(len(ring) - 1)
            line.points.foreach_set('co', [v for x, y in ring for v in (x * size, y * size, 0, 1)])
            line.use_cyclic_u = True
        flat = add(name, curve)
        mesh = bpy.data.meshes.new_from_object(flat.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(flat)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        reach = max(1, LEGENDS[name]['width']) * size / 2 + 0.05
        for normal in ((1, 0, 0), (0, 1, 0)):
            for cut in np.arange(-reach, reach, 0.07):
                bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=[v * cut for v in normal], plane_no=normal)
        for v in bm.verts:
            v.co.y += self.BACK
            v.co.z = float(self.top(np.array(v.co.x), np.array(v.co.y))) + lift
        bm.normal_update()
        bmesh.ops.reverse_faces(bm, faces=[f for f in bm.faces if f.normal.z < 0])
        bm.to_mesh(mesh)
        bm.free()
        mesh.shade_smooth()
        return mesh


def aim(obj, at, target):
    obj.location = at
    obj.rotation_euler = (Vector(target) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()


def orbit(target, distance, elevation, yaw):
    a, b = math.radians(elevation), math.radians(yaw)
    return Vector(target) + distance * Vector((math.cos(a) * math.sin(b), -math.cos(a) * math.cos(b), math.sin(a)))


def camera(at, target, lens, fstop, focus):
    data = bpy.data.cameras.new('camera')
    data.lens, data.clip_end = lens, 500
    data.dof.use_dof, data.dof.aperture_fstop = True, fstop
    data.dof.focus_distance = (Vector(focus) - Vector(at)).length
    obj = add('camera', data)
    aim(obj, at, target)
    bpy.context.scene.camera = obj
    return obj


def softbox(name, at, target, size, energy, color):
    light = bpy.data.lights.new(name, 'AREA')
    light.shape, light.size, light.size_y = 'RECTANGLE', *size
    light.energy, light.color = energy, srgb(color)[:3]
    obj = add(name, light)
    aim(obj, at, target)
    return obj


def stage(size, scale, samples, view, look='None', exposure=0.0):
    """An empty scene, rendered on the graphics card."""
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj)
    scene = bpy.context.scene
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == 'OPTIX'
    scene.render.engine = 'CYCLES'
    cycles = scene.cycles
    cycles.device, cycles.samples, cycles.adaptive_threshold = 'GPU', samples, 0.02
    cycles.use_denoising, cycles.denoiser = True, 'OPTIX'
    cycles.max_bounces, cycles.transmission_bounces, cycles.transparent_max_bounces = 10, 10, 12
    cycles.sample_clamp_indirect = 6
    cycles.caustics_reflective = cycles.caustics_refractive = False
    scene.render.use_persistent_data = True
    scene.render.resolution_x, scene.render.resolution_y = (round(v * scale) for v in size)
    scene.render.image_settings.file_format = 'PNG'
    scene.view_settings.view_transform, scene.view_settings.look, scene.view_settings.exposure = view, look, exposure
    return scene


def surroundings(color=None, picture=None, seen=0.4, mirrored=None):
    """What the scene is lit by from all sides. Shiny and clear things may see a brighter version of it."""
    world = bpy.context.scene.world or bpy.data.worlds.new('world')
    bpy.context.scene.world = world
    tree = world.node_tree
    tree.nodes.clear()
    back, end = tree.nodes.new('ShaderNodeBackground'), tree.nodes.new('ShaderNodeOutputWorld')
    tree.links.new(back.outputs[0], end.inputs[0])
    back.inputs[1].default_value = seen
    if color:
        back.inputs[0].default_value = srgb(color)
    if picture:
        image = tree.nodes.new('ShaderNodeTexEnvironment')
        image.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'studiolights', 'world', picture))
        tree.links.new(image.outputs[0], back.inputs[0])
    if mirrored:
        path, either, level = (tree.nodes.new('ShaderNode' + n) for n in ('LightPath', 'Math', 'MapRange'))
        either.operation = 'MAXIMUM'
        tree.links.new(path.outputs['Is Glossy Ray'], either.inputs[0])
        tree.links.new(path.outputs['Is Transmission Ray'], either.inputs[1])
        tree.links.new(either.outputs[0], level.inputs['Value'])
        level.inputs['To Min'].default_value, level.inputs['To Max'].default_value = seen, mirrored
        tree.links.new(level.outputs[0], back.inputs[1])


def tap(t, at, down=0.012, up=0.05):
    """How far a key is pressed, 0 to 1, for one tap at the moment 'at' of the loop."""
    d = (t - at) % 1
    if d < down:
        return math.sin(d / down * math.pi / 2)
    d -= down
    return math.exp(-d / up) * math.cos(d / up * 1.3) if d < 0.5 else 0


def hop(t, at, long):
    """A jump that lands with one small bounce."""
    d = ((t - at) % 1) / long
    if d < 1:
        return math.sin(math.pi * d)
    return 0.22 * math.sin(math.pi * (d - 1) / 0.55) if d < 1.55 else 0
