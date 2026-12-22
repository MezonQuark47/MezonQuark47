"""A one-key device on coloured paper, and the materials its keys are made of."""

import random

from keys import *


def shape(name, solid, mat, at=(0, 0, 0), parent=None, soft=True, **size):
    """One of Blender's own solids: 'cube', 'cone', 'uvsphere' or 'icosphere'."""
    bm = bmesh.new()
    getattr(bmesh.ops, 'create_' + solid)(bm, **size)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if soft:
        mesh.shade_smooth()
    return add(name, mesh, mat, at, parent)


def ball(name, mat, radius, at=(0, 0, 0), parent=None, fine=32):
    return shape(name, 'uvsphere', mat, at, parent, u_segments=fine, v_segments=fine // 2, radius=radius)


def drum(name, mat, low, high, depth, at=(0, 0, 0), parent=None, sides=48, soft=True):
    return shape(name, 'cone', mat, at, parent, soft, segments=sides, cap_ends=True, radius1=low, radius2=high, depth=depth)


def empty(name, at=(0, 0, 0), parent=None):
    return add(name, None, at=at, parent=parent)


def bevel(obj, width, segments=3):
    edge = obj.modifiers.new('bevel', 'BEVEL')
    edge.width, edge.segments, edge.limit_method = width, segments, 'ANGLE'
    return obj


def tube(name, points, radius, mat, parent=None):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = '3D', radius, 6, True
    line = curve.splines.new('POLY')
    line.points.add(len(points) - 1)
    line.points.foreach_set('co', [v for p in points for v in (*p, 1)])
    line.use_smooth = True
    return add(name, curve, mat, parent=parent)


def resin(name, color='#ffffff', bend=1.12, shine=1.7, glow=1.5):
    """Clear casting resin. It bends light less than the real thing and only once, so what is inside stays readable."""
    mat, node = graph(name)
    front = node('MixShader', node('Fresnel', ior=shine), node('BsdfRefraction', color=color, ior=bend, roughness=0), node('BsdfAnisotropic', roughness=0.09))
    outline = math_node(node, 'POWER', node('LayerWeight', blend=0.5, out='Facing'), 5)
    front = node('AddShader', front, node('Emission', color, math_node(node, 'MULTIPLY', outline, glow)))
    body = node('MixShader', node('NewGeometry', out='Backfacing'), front, node('BsdfTransparent', color=color))
    node('OutputMaterial', see_through(node, body, color))
    return mat


def see_through(node, surface, color):
    """Lets light reach what is behind a clear surface, which plain glass would keep in the dark."""
    straight = math_node(node, 'MAXIMUM', node('LightPath', out='Is Shadow Ray'), node('LightPath', out='Is Diffuse Ray'))
    return node('MixShader', straight, surface, node('BsdfTransparent', color=color))


def crystal(tones, turns=2.7, solid=0.62):
    """Every facet takes its tone from the way it points, so the stone flashes as it turns."""
    mat, node = graph('crystal')
    points = node('VectorMath', node('NewGeometry', out='True Normal'), (0.55, -0.50, 0.67), out='Value', settings={'operation': 'DOT_PRODUCT'})
    tone = node('ValToRGB', math_node(node, 'PINGPONG', math_node(node, 'MULTIPLY', points, turns), 1))
    ramp = tone.node.color_ramp
    while len(ramp.elements) < len(tones):
        ramp.elements.new(0.5)
    for i, (stop, color) in enumerate(zip(ramp.elements, tones)):
        stop.position, stop.color = i / (len(tones) - 1), srgb(color)
    light = node('Emission', tone, 0.9)
    front = node('MixShader', node('Fresnel', ior=1.5), node('MixShader', solid, node('BsdfRefraction', ior=1.4, roughness=0), light), node('BsdfAnisotropic', roughness=0.02))
    back = node('MixShader', 0.85, node('BsdfTransparent'), light)
    node('OutputMaterial', node('MixShader', node('NewGeometry', out='Backfacing'), front, back))
    return mat


def model(name, height, color, at=(0, 0, 0), turn=0.0, parent=None):
    """A Poly Haven scan in one plain colour, scaled to a height and standing on 'at'. See models.js."""
    before = set(bpy.context.scene.objects)
    folder = os.path.join(HERE, 'models', name)
    bpy.ops.import_scene.gltf(filepath=os.path.join(folder, next(f for f in os.listdir(folder) if f.endswith('.gltf'))))
    parts = [o for o in bpy.context.scene.objects if o not in before]
    bpy.context.view_layer.update()
    corners = [o.matrix_world @ Vector(c) for o in parts if o.type == 'MESH' for c in o.bound_box]
    low, high = (Vector([pick(c[i] for c in corners) for i in range(3)]) for pick in (min, max))
    root = empty(name, at, parent)
    for mat in {s.material for o in parts for s in o.material_slots if s.material}:
        paint = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color']
        for link in paint.links:
            mat.node_tree.links.remove(link)
        paint.default_value = srgb(color)
    for o in parts:
        if o.parent is None:
            o.parent = root
            o.location -= Vector(((low.x + high.x) / 2, (low.y + high.y) / 2, low.z))
    root.scale, root.rotation_euler.z = [height / (high.z - low.z)] * 3, math.radians(turn)
    return root


def body(units, color):
    """The device itself: a soft-edged block with a well for the key."""
    wide, deep, high, soft, lip = units * U / 2 + 0.62, U / 2 + 0.62, 0.95, 0.2, 0.07
    quarter = lambda n: np.linspace(0, math.pi / 2, n)
    rings = [(-0.12 * (1 - math.sin(a)), 0.52 + 0.10 * math.sin(a), 0.12 * (1 - math.cos(a))) for a in quarter(7)]
    rings += [(-soft * (1 - math.cos(a)), 0.62 - 0.8 * soft * (1 - math.cos(a)), high - soft + soft * math.sin(a)) for a in quarter(12)]
    loops = [np.column_stack([rounded(wide + d, deep + d, r), np.full(84, z)]) for d, r, z in rings]
    for a in quarter(7):
        out = lip * (1 - math.sin(a))
        loops.append(np.column_stack([rounded(wide - 0.55 + out, deep - 0.55 + out, 0.22 + out), np.full(84, high - lip * (1 - math.cos(a)))]))
    loops.append(np.column_stack([loops[-1][:, :2], np.full(84, high - 0.55)]))
    last = (len(loops) - 1) * 84
    mesh = mesh_from('body', np.concatenate(loops), lofted(loops) + [tuple(range(last, last + 84))])
    return add('body', mesh, material('body', color, roughness=0.32, coat_weight=0.4, coat_roughness=0.1))


class Set:
    """The device on dark paper, a warm light on the left, a blue one behind it, and a lamp under the key."""

    def __init__(self, size, scale, samples, glow, target, distance, power=3.0, units=1, elevation=31, turn=-27, focus=(0, -0.7, 1.7), fstop=0.10, room=(0.18, 1.0), place='studio.exr'):
        stage(size, scale, samples, 'Khronos PBR Neutral')
        surroundings(picture=place, seen=room[0], mirrored=room[1])
        bend = [(9 + 12 * math.sin(a), 12 - 12 * math.cos(a)) for a in np.linspace(0, math.pi / 2, 24)]
        sweep = [(-60, 0), *bend, (21, 60)]
        mesh = mesh_from('paper', [(x, y, z) for y, z in sweep for x in (-80, 80)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(sweep) - 1)])
        add('paper', mesh, material('paper', '#1a2150', roughness=0.8, specular_ior_level=0.2))
        table = empty('table')
        table.rotation_euler.z = math.radians(turn)
        body(units, '#0c1030').parent = table
        self.glow, self.power = glow, power
        self.led = add('led', sheet('led', units * U / 2 + 0.05, U / 2 + 0.05), lamp('led'), (0, 0, 0.44), table)
        self.cap = empty('cap', (0, 0, 0.72), table)
        self.press(0)
        camera(orbit(target, distance, elevation, 0), target, 135, fstop, focus)
        softbox('sun', (-9, -5.5, 11), (0, 0, 1), (3, 3), 3900, '#ffe9cf')
        softbox('sky', (10, 9, 8), (0, 0, 1.2), (4, 7), 1900, '#4a6bff')
        softbox('fill', (7, -12, 6), (0, 0, 1), (8, 6), 260, '#dfe5ff')

    def press(self, down):
        self.cap.location.z = 0.72 - 0.24 * down
        tint(self.led, self.glow, self.power * (1 + 2.5 * max(0, down)))
