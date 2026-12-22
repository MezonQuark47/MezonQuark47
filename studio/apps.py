"""Seven apps, one key each. Every function builds its scene and returns the function that moves it."""

from sets import *

SMALL, WIDE = (406, 300), (846, 330)


def hushcurve(scale, samples):
    """You can see the coins. You cannot see who holds them."""
    kit = Set(SMALL, scale, samples, AMBER, (0.05, 0, 1.52), 25.5, focus=(0, -0.3, 2.4))
    add('key', Cap(height=0.95, taper=0.17).mesh('key'), material('ivory', IVORY, roughness=0.38, bump=0.08, glow=0.18, glow_color='#ffe2bd'), parent=kit.cap)
    bust = model('marble_bust_01', 1.9, '#fbf1e2', (-0.05, 0.10, 0.93), 14, kit.cap)
    band = shape('band', 'cube', material('band', CORAL, roughness=0.35), parent=kit.cap, soft=False, size=1)
    band.scale = (0.98, 0.05, 0.23)
    gold, rng, coins = material('gold', '#ffb52e', roughness=0.2, metallic=1.0), random.Random(3), []
    for x, y, count in ((0.58, -0.38, 5), (0.36, -0.60, 2), (-0.60, -0.50, 3)):
        for i in range(count):
            coin = drum('coin', gold, 0.17, 0.17, 0.05, (x + rng.uniform(-0.02, 0.02), y + rng.uniform(-0.02, 0.02), 0), kit.cap, soft=False)
            coins.append((bevel(coin, 0.012, 2), i))

    def at(t):
        kit.press(tap(t, 0.12))
        bust.location.z = 0.93 + 0.13 * hop(t, 0.145, 0.10)
        bust.rotation_euler.z = math.radians(14 + 13 * math.sin(TAU * t))
        band.location = (-0.03 + 0.045 * math.sin(TAU * t - 0.3), -0.42, 2.335 + 0.13 * hop(t, 0.155, 0.12))
        band.rotation_euler = (0, 0.05 * math.sin(TAU * t + 0.8), math.radians(14))
        for coin, i in coins:
            coin.location.z = 1.02 + 0.058 * i + 0.075 * (i + 1) ** 0.8 * hop(t, 0.145 + 0.004 * i, 0.085 + 0.012 * i)
    return at


def ciphervale(scale, samples):
    """A village cast in resin. At night the windows go dark, and one of them out there has a lantern."""
    kit = Set(SMALL, scale, samples, AMBER, (0.05, 0, 1.38), 24.5, room=(0.18, 1.4))
    cap = Cap(height=1.85, taper=0.12, dish=0.05)
    add('resin', cap.mesh('resin', closed=True), resin('resin', '#e4ecff'), parent=kit.cap)
    hill = lambda x, y: 0.42 + 0.26 * math.exp(-((x - 0.1) ** 2 + (y - 0.4) ** 2) / 0.25) + 0.025 * math.sin(5 * x) * math.cos(4 * y)
    on_hill = lambda x, y, up=0.0: Vector((x, y, hill(x, y) + up))
    sides = [np.column_stack([rounded(*(cap.low - 0.05 - 0.12 * 0.8 * z / cap.height), 0.12), np.full(84, z)]) for z in np.linspace(0.03, 0.3, 4)]
    rim = sides[-1][:, :2]
    loops = sides + [np.array([(*p, hill(*p)) for p in rim * s]) for s in np.linspace(1, 0.02, 40)]
    ends = [tuple(reversed(range(84))), tuple(range(84 * (len(loops) - 1), 84 * len(loops)))]
    add('ground', mesh_from('ground', np.concatenate(loops), lofted(loops) + ends), material('snow', '#8fa6e8', roughness=0.9, bump=0.4, grain=16), parent=kit.cap)

    wall, roof, light, panes = material('wall', '#5b3d33', roughness=0.8), material('roof', '#d23a17', roughness=0.7), lamp('light'), []
    for x, y, s, turn in ((-0.48, 0.12, 1.75, 0.45), (0.12, 0.50, 1.9, 0.2), (0.55, 0.0, 1.6, 0.1)):
        home = empty('house', on_hill(x, y, -0.02), kit.cap)
        home.rotation_euler.z = turn
        w, d, h, r, e = 0.15 * s, 0.13 * s, 0.17 * s, 0.13 * s, 0.05 * s
        box = [(-w, -d, 0), (w, -d, 0), (w, d, 0), (-w, d, 0), (-w, -d, h), (w, -d, h), (w, d, h), (-w, d, h), (-w, 0, h + r), (w, 0, h + r)]
        add('walls', mesh_from('walls', box, [(0, 1, 5, 4), (1, 2, 6, 9, 5), (2, 3, 7, 6), (3, 0, 4, 8, 7)], soft=False), wall, parent=home)
        low, top = h - 0.4 * e, h + r + 0.4 * e
        slopes = [(-w - e, -d - e, low), (w + e, -d - e, low), (w + e, 0, top), (-w - e, 0, top), (w + e, d + e, low), (-w - e, d + e, low)]
        tiles = add('roof', mesh_from('roof', slopes, [(0, 1, 2, 3), (3, 2, 4, 5)], soft=False), roof, parent=home)
        tiles.modifiers.new('thick', 'SOLIDIFY').thickness = 0.03 * s
        for side in (-0.5, 0.5):
            pw, ph, cx, cz = 0.032 * s, 0.045 * s, side * w, h * 0.52
            pane = mesh_from('pane', [(cx - pw, -d - 0.004, cz - ph), (cx + pw, -d - 0.004, cz - ph), (cx + pw, -d - 0.004, cz + ph), (cx - pw, -d - 0.004, cz + ph)], [(0, 1, 2, 3)], soft=False)
            panes.append(add('pane', pane, light, parent=home))
    pine = material('pine', '#1d3b9c', roughness=0.9)
    for x, y, s in ((-0.62, 0.62, 2.0), (-0.24, 0.70, 1.6), (0.66, 0.62, 2.2), (0.68, -0.48, 1.3), (-0.70, -0.40, 1.5)):
        for k in range(3):
            drum('pine', pine, (0.10 - 0.025 * k) * s, 0, 0.15 * s, on_hill(x, y, (0.10 + 0.085 * k) * s), kit.cap, sides=14)

    robe, who = material('robe', '#0d1230', roughness=0.75), empty('who', on_hill(-0.02, -0.42, -0.02), kit.cap)
    drum('robe', robe, 0.19, 0.075, 0.56, (0, 0, 0.28), who)
    ball('hood', robe, 0.13, (0, 0, 0.60), who)
    for side in (-0.036, 0.036):
        tint(ball('eye', light, 0.016, (side, -0.122, 0.60), who, fine=12), '#ffc46b', 9)
    lantern = ball('lantern', light, 0.065, parent=who, fine=24)
    spark = bpy.data.lights.new('spark', 'POINT')
    spark.color, spark.shadow_soft_size = srgb('#ffa040')[:3], 0.04
    add('spark', spark, parent=lantern)
    tint(ball('moon', light, 0.15, (-0.30, 0.45, 1.52), kit.cap), '#ffe6ad', 1.5)
    rng = random.Random(4)
    motes = [(ball('mote', light, 0.011, parent=kit.cap, fine=10), rng.uniform(-0.55, 0.55), rng.uniform(-0.5, 0.5), rng.uniform(0, TAU)) for _ in range(18)]

    def at(t):
        kit.press(tap(t, 0.10))
        flicker = 1 + 0.12 * math.sin(TAU * 5 * t) + 0.08 * math.sin(TAU * 11 * t + 1)
        tint(lantern, '#ffb04d', 14 * flicker)
        spark.energy = 1.6 * flicker
        swing = 0.03 * math.sin(TAU * 2 * t)
        lantern.location = (0.25 + swing, -0.10, 0.30 + 0.3 * abs(swing))
        for i, pane in enumerate(panes):
            home = i // 2
            tint(pane, '#ffb24a', 0.05 + 5.5 * (1 - smooth((t - 0.34 - 0.05 * home) / 0.012) + smooth((t - 0.70 - 0.06 * home) / 0.012)))
        for i, (mote, x, y, turn) in enumerate(motes):
            rise = (t + i / len(motes)) % 1
            mote.location = (x + 0.05 * math.sin(TAU * t + turn), y + 0.05 * math.cos(TAU * t + turn), 0.75 + 0.85 * rise)
            tint(mote, '#9fd0ff', 7 * math.sin(math.pi * rise) ** 2)
    return at


def veiling(scale, samples):
    """The key stays under the silk. The light below finds the price one bit at a time."""
    kit = Set(SMALL, scale, samples, AMBER, (0.05, 0, 1.18), 24.5)
    cap = Cap(height=1.35, taper=0.17)
    high, bits = cap.height + 0.05, '1011001011'
    flat = rounded(*(cap.high + 0.05), 0.36, corner=44, edge=44)
    n = len(flat)
    along = np.roll(flat, -1, axis=0) - np.roll(flat, 1, axis=0)
    out = np.column_stack([along[:, 1], -along[:, 0]]) / np.linalg.norm(along, axis=1)[:, None]
    side = np.column_stack([-out[:, 1], out[:, 0]])
    walked = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(flat, axis=0), axis=1))])
    s = TAU * walked / (walked[-1] + np.linalg.norm(flat[0] - flat[-1]))
    corner = np.exp(-((np.abs(np.abs(out[:, 0]) - np.abs(out[:, 1]))) / 0.62) ** 2)
    fall = 1.02 + 0.42 * corner + 0.05 * np.cos(5 * s + 1)

    def drape(t, flare):
        sway = 0.35 * np.sin(TAU * t + s)
        fold = 0.55 * np.cos(13 * s + 1.3 * np.sin(2 * s) + sway) + 0.30 * np.cos(21 * s + 2.0 + 1.1 * np.sin(3 * s) - sway) + 0.15 * np.cos(34 * s + 0.7 + sway)
        fold = np.sign(fold) * np.abs(fold) ** 0.8
        loops = [np.column_stack([flat * v * 0.93, high + 0.012 * v ** 3 * (1 + fold) * (1 - v ** 12)]) for v in np.linspace(0.05, 1, 30)]
        for a in np.linspace(0, math.pi / 2, 9)[1:]:
            loops.append(np.column_stack([flat * 0.93 + out * 0.1 * math.sin(a), np.full(n, high - 0.1 * (1 - math.cos(a)))]))
        edge = loops[-1]
        for v in np.linspace(0, 1, 60)[1:]:
            lean = (0.16 * v + 0.16 * v * v + 0.22 * corner * v ** 1.6) * (1 + 0.5 * flare * v) + 0.17 * fold * v ** 1.25
            swing = 0.05 * v ** 1.5 * np.sin(3 * s + 1.4 + sway)
            loops.append(np.column_stack([edge[:, :2] + out * lean[:, None] + side * swing[:, None], edge[:, 2] - fall * v * (1 - 0.1 * v)]))
        return loops

    loops = drape(0, 0)
    middle = [0, 0, high]
    faces = lofted(loops) + [((i + 1) % n, i, n * len(loops)) for i in range(n)]
    silk = mesh_from('silk', np.vstack([*loops, middle]), faces)
    add('silk', silk, material('silk', '#ff5a30', roughness=0.24, metallic=0.35, specular_ior_level=0.7, bump=0.05, grain=9, glow=0.16, glow_color='#ff8a3c'), parent=kit.cap)
    below = bpy.data.lights.new('below', 'POINT')
    below.color, below.shadow_soft_size = srgb('#ff9a3a')[:3], 0.2
    add('below', below, at=(0, 0, 0.7), parent=kit.cap)

    def at(t):
        down = tap(t, 0.10)
        kit.press(down)
        silk.vertices.foreach_set('co', np.vstack([*drape(t, max(0, down)), middle]).reshape(-1))
        silk.update()
        k = t * len(bits)
        now, then = (int(bits[(int(k) + j) % len(bits)]) for j in (0, 1))
        below.energy = 4 + 30 * (now + (then - now) * smooth((k % 1 - 0.7) / 0.3))
    return at


def brilliant(r):
    """A round brilliant cut with flat facets."""
    ring = lambda radius, z, turn, count: [(radius * math.cos(TAU * (i + turn) / count), radius * math.sin(TAU * (i + turn) / count), z) for i in range(count)]
    bm = bmesh.new()
    for p in [*ring(0.56 * r, 0.33 * r, 0.5, 8), *ring(0.78 * r, 0.22 * r, 0, 8), *ring(r, 0.035 * r, 0, 16), *ring(r, -0.035 * r, 0, 16), *ring(0.78 * r, -0.21 * r, 0.5, 8), (0, 0, -0.84 * r)]:
        bm.verts.new(p)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.dissolve_limit(bm, angle_limit=0.01, verts=bm.verts, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new('brilliant')
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def patinaa(scale, samples):
    """Copper that ages and is polished back, with a stone on top."""
    kit = Set(SMALL, scale, samples, COBALT, (0.05, 0, 1.38), 24.5, room=(0.04, 1.6), place='forest.exr')
    mat, node = graph('copper')
    where = node('TexCoord', out='Object')
    age = node('TexNoise', vector=where, scale=1.9, detail=9, roughness=0.66)
    edge = node('MapRange', age, 0.47, 0.56)
    crust = node('Bump', strength=0.6, distance=0.03, height=node('TexNoise', vector=where, scale=24, detail=4))
    node('OutputMaterial', node('MixShader', edge, node('BsdfPrincipled', base_color='#d9713f', roughness=0.18, metallic=1.0), node('BsdfPrincipled', base_color='#2f62e8', roughness=0.85, normal=crust)))
    add('key', Cap(height=1.05, taper=0.17).mesh('key'), mat, parent=kit.cap)
    setting = empty('setting', (0, 0.10, 1.10), kit.cap)
    setting.rotation_euler = (math.radians(20), math.radians(9), 0)
    stone = add('stone', brilliant(0.76), crystal(['#0b1a6e', '#2f62ff', '#cfe0ff', '#ffffff', '#7fa6ff', '#ffffff', '#ffb37a']), (0, 0, 0.62), setting)
    metal = material('setting', '#f0b183', roughness=0.12, metallic=1.0)
    spot = lambda r, z, a: Vector((r * math.cos(a), r * math.sin(a), z))
    for r, z, thick in ((0.50, 0.18, 0.055), (0.34, -0.02, 0.10)):
        tube('ring', [spot(r, z, TAU * i / 72) for i in range(73)], thick, metal, setting)
    for k in range(4):
        tube('claw', [spot(r, z, TAU * (k + 0.5) / 4) for r, z in ((0.34, -0.02), (0.52, 0.21), (0.71, 0.45), (0.795, 0.62), (0.75, 0.71), (0.68, 0.72))], 0.052, metal, setting)
    limits = [i for i in edge.node.inputs if i.name in ('From Min', 'From Max')]

    def at(t):
        kit.press(tap(t, 0.10))
        stone.rotation_euler.z = TAU / 8 * t
        for socket, rest in zip(limits, (0.47, 0.56)):
            socket.default_value = rest + 0.05 * math.sin(TAU * t)
    return at


def make_ship(parent):
    """A schooner with all sails up, bow toward +x."""
    ship = empty('ship', parent=parent)
    wood, trim, spar = material('wood', '#c8381a', roughness=0.45), material('trim', '#fff1d8'), material('spar', '#6b3a1e', roughness=0.6)
    canvas, red = material('canvas', '#fff8ea', roughness=0.8, glow=0.4, glow_color='#ffe0b0'), material('flag', CORAL, glow=0.3)
    s = np.linspace(0, 1, 40)
    x, beam, top = -1.0 + 2.05 * s, 0.30 * np.sin(math.pi * np.clip(0.16 + 0.84 * s, 0, 1)) ** 0.62, 0.26 + 0.22 * (2 * s - 0.86) ** 2
    deep, round_ = 0.44 * (1 - 0.5 * s ** 5), np.linspace(0, math.pi, 17)
    ribs = [np.column_stack([np.full(17, x[i]), beam[i] * np.sign(np.cos(round_)) * np.abs(np.cos(round_)) ** 0.6, top[i] - deep[i] * np.sin(round_) ** 0.8]) for i in range(40)]
    faces = [(17 * i + j, 17 * i + j + 1, 17 * (i + 1) + j + 1, 17 * (i + 1) + j) for i in range(39) for j in range(16)]
    add('hull', mesh_from('hull', np.concatenate(ribs), faces + [tuple(range(17))]), wood, parent=ship)
    deck = np.concatenate([[(x[i], side * beam[i] * 0.97, top[i] - 0.05) for side in (1, -1)] for i in range(40)])
    add('deck', mesh_from('deck', deck, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(39)]), material('deck', '#e0a565', roughness=0.7), parent=ship)
    for side in (1, -1):
        tube('rail', [(x[i], side * beam[i], top[i]) for i in range(40)], 0.022, trim, ship)
        tube('stripe', [(x[i], side * (beam[i] * 0.985 + 0.004), top[i] - 0.10) for i in range(40)], 0.012, trim, ship)

    def sail(corners, belly, mat=canvas):
        a, b, c, d = (np.array(p, float) for p in corners)
        u, v = (g.reshape(-1, 1) for g in np.meshgrid(np.linspace(0, 1, 15), np.linspace(0, 1, 15)))
        cloth = (1 - v) * ((1 - u) * a + u * b) + v * ((1 - u) * d + u * c)
        points = np.column_stack([cloth[:, 0], -belly * np.sin(math.pi * u[:, 0]) ** 0.8 * np.sin(math.pi * (0.12 + 0.76 * v[:, 0])), cloth[:, 1]])
        add('sail', mesh_from('sail', points, [(15 * j + i, 15 * j + i + 1, 15 * (j + 1) + i + 1, 15 * (j + 1) + i) for j in range(14) for i in range(14)]), mat, parent=ship)

    for foot, tip, high, long, low in ((-0.22, -0.28, 1.78, 0.72, 0.46), (0.42, 0.37, 1.60, 0.52, 0.44)):
        tube('mast', [(foot, 0, 0.1), (tip, 0, high)], 0.024, spar, ship)
        at_height = lambda z: foot + (tip - foot) * (z - 0.1) / (high - 0.1)
        neck, peak = high - 0.62, high - 0.36
        tube('boom', [(at_height(low), 0, low), (at_height(low) - long, 0, low + 0.03)], 0.015, spar, ship)
        tube('gaff', [(at_height(neck), 0, neck), (at_height(neck) - 0.72 * long, 0, peak)], 0.013, spar, ship)
        sail([(at_height(low) - 0.03, low + 0.03), (at_height(low) - long, low + 0.06), (at_height(neck) - 0.72 * long, peak - 0.02), (at_height(neck) - 0.03, neck - 0.02)], 0.15)
        sail([(at_height(neck) - 0.03, neck + 0.04), (at_height(neck) - 0.70 * long, peak + 0.03), (at_height(high - 0.06) - 0.02, high - 0.08), (at_height(high - 0.06) - 0.02, high - 0.08)], 0.08)
        sail([(tip, high - 0.01), (tip - 0.22, high + 0.045), (tip - 0.22, high + 0.05), (tip, high + 0.10)], 0.03, red)
    tube('bowsprit', [(0.92, 0, 0.44), (1.48, 0, 0.60)], 0.018, spar, ship)
    sail([(0.50, 0.56), (1.16, 0.56), (0.42, 1.30), (0.42, 1.30)], 0.12)
    sail([(0.80, 0.62), (1.46, 0.62), (0.40, 1.52), (0.40, 1.52)], 0.12)
    return ship


def ballast(scale, samples):
    """A space bar cut out of the sea. The ship leans over and comes back up."""
    units, level = 5.5, 1.10
    kit = Set(WIDE, scale, samples, COBALT, (0.12, 0.2, 1.58), 50, units=units, turn=-9, elevation=20, focus=(0, -0.4, 2.0), fstop=0.22)
    sea, node = graph('sea')
    where = node('TexCoord', out='Object')
    high = node('SeparateXYZ', where, out='Z')
    water = see_through(node, node('BsdfPrincipled', base_color='#dfe9ff', roughness=0.04, ior=1.2, transmission_weight=1.0), '#ffffff')
    depth = node('ValToRGB', high)
    for stop, color, place in zip(depth.node.color_ramp.elements, ('#061268', '#2f7dff'), (0.05, 1.0)):
        stop.color, stop.position = srgb(color), place
    crest = node('MapRange', math_node(node, 'MULTIPLY_ADD', node('TexNoise', vector=where, scale=4.5, detail=6), 0.22, high), 1.262, 1.285)
    wet = node('MixShader', node('Fresnel', ior=1.33), node('MixShader', 0.58, water, node('BsdfDiffuse', depth)), node('BsdfAnisotropic', roughness=0.06))
    surface = node('MixShader', crest, wet, node('BsdfDiffuse', '#ffffff'))
    node('OutputMaterial', surface, node('VolumeAbsorption', '#2a5cf0', 1.25))

    waves = [(1, 0, 0.045, 0.0), (2, 1, 0.030, 1.3), (3, -1, 0.022, 2.1), (5, 2, 0.012, 0.4), (7, -3, 0.008, 4.0), (11, 5, 0.005, 2.7)]
    swell = lambda x, y, t: sum(h * np.sin(TAU * ((k * x + j * y) / 5.2 - (1 + i // 2) * t) + phase) for i, (k, j, h, phase) in enumerate(waves))
    nx, ny, wide, deep, r = 260, 50, units * U / 2 - 0.05, U / 2 - 0.05, 0.16
    ys = np.linspace(-deep, deep, ny)
    reach = wide - r + np.sqrt(np.maximum(r * r - np.maximum(np.abs(ys) - (deep - r), 0) ** 2, 0))
    flat = np.concatenate([np.column_stack([np.linspace(-w, w, nx), np.full(nx, y)]) for w, y in zip(reach, ys)])
    index = np.arange(nx * ny).reshape(ny, nx)
    rim = [*index[0], *index[1:, -1], *index[-1, -2::-1], *index[-2:0:-1, 0]]
    n, first = len(rim), nx * ny
    faces = [tuple(map(int, (index[j, i], index[j, i + 1], index[j + 1, i + 1], index[j + 1, i]))) for j in range(ny - 1) for i in range(nx - 1)]
    faces += [(int(rim[(i + 1) % n]), int(rim[i]), first + i, first + (i + 1) % n) for i in range(n)] + [tuple(first + i for i in reversed(range(n)))]
    floor = np.column_stack([flat[rim], np.full(n, 0.02)])
    tide = lambda t: np.concatenate([np.column_stack([flat, level + swell(flat[:, 0], flat[:, 1], t)]), floor])
    mesh = mesh_from('sea', tide(0), faces)
    mesh.polygons.foreach_set('use_smooth', [True] * ((nx - 1) * (ny - 1)) + [False] * (n + 1))
    add('sea', mesh, sea, parent=kit.cap)
    shape('bed', 'cube', material('bed', '#101c6b', roughness=0.9), (0, 0, 0.06), kit.cap, soft=False, size=1).scale = (units * U - 0.24, U - 0.24, 0.08)

    ship = make_ship(kit.cap)
    ship.scale = [1.22] * 3

    red, cream = material('red', CORAL), material('cream', '#fff4df', roughness=0.45)
    rock = shape('rock', 'icosphere', material('rock', '#4a4f7c', roughness=0.95, bump=1.0, grain=9), (4.35, 0.12, 0.98), kit.cap, soft=False, subdivisions=3, radius=0.62)
    for v in rock.data.vertices:
        v.co *= 1 + 0.22 * math.sin(7 * v.co.x + 3) * math.cos(6 * v.co.y) * math.sin(5 * v.co.z + 1)
        v.co.z *= 0.62
    tower = empty('tower', (4.35, 0.12, 1.28), kit.cap)
    for i in range(5):
        drum('band', cream if i % 2 else red, 0.25 - 0.022 * i, 0.228 - 0.022 * i, 0.26, (0, 0, 0.26 * (i + 0.5)), tower)
    drum('gallery', cream, 0.21, 0.21, 0.04, (0, 0, 1.32), tower, soft=False)
    light = drum('light', lamp('light'), 0.10, 0.10, 0.18, (0, 0, 1.44), tower)
    drum('roof', red, 0.17, 0, 0.17, (0, 0, 1.61), tower)

    def at(t):
        mesh.vertices.foreach_set('co', tide(t).reshape(-1))
        mesh.update()
        bow, here, stern = (float(swell(-1.2 + dx, 0.0, t)) for dx in (0.9, 0, -0.9))
        ship.location = (-1.2, 0, level - 0.10 + 0.6 * here)
        ship.rotation_euler = (math.radians(7) * math.sin(TAU * t + 0.6), -1.1 * math.atan2(bow - stern, 1.8), math.radians(14))
        tint(light, '#fff0c0', 2 + 14 * max(0, math.sin(TAU * 2 * t)) ** 8)
    return at


def fur(points, normals, tones, length, radius, mat, parent):
    """Short hair standing on a surface, one colour per strand."""
    rng, n, k = np.random.default_rng(1), len(points), 4
    lean = normals + rng.normal(0, 0.28, points.shape)
    lean /= np.linalg.norm(lean, axis=1)[:, None]
    long = length * rng.uniform(0.7, 1.15, n)[:, None]
    strands = np.stack([points + lean * long * s - np.array([0, 0, 0.25]) * long * s * s for s in np.linspace(0, 1, k)], axis=1)
    data = bpy.data.hair_curves.new('fur')
    data.add_curves([k] * n)
    data.points.foreach_set('position', strands.reshape(-1).astype(np.float32))
    data.attributes.new('radius', 'FLOAT', 'POINT').data.foreach_set('value', np.tile(np.linspace(radius, 0.15 * radius, k), n).astype(np.float32))
    data.attributes.new('tone', 'FLOAT_COLOR', 'CURVE').data.foreach_set('color', np.column_stack([tones, np.ones(n)]).reshape(-1).astype(np.float32))
    return add('fur', data, mat, parent=parent)


def make_bee(parent):
    """Flies toward +x. Returns the bee and its wings."""
    bee = empty('bee', parent=parent)
    dark, honey, pale = (np.array(srgb(c)[:3]) for c in (INK, AMBER, '#ffbe4a'))
    skin = material('skin', '#241a2c', roughness=0.8)
    hair, node = graph('hair')
    node('OutputMaterial', node('BsdfPrincipled', base_color=node('Attribute', out='Color', settings={'attribute_name': 'tone'}), roughness=0.6))
    rng = np.random.default_rng(5)
    for centre, size, count, long, striped in (((-0.24, 0, 0), (0.46, 0.35, 0.34), 26000, 0.075, True), ((0.27, 0, 0.05), (0.27, 0.28, 0.27), 12000, 0.07, False)):
        d = rng.normal(0, 1, (count, 3))
        d /= np.linalg.norm(d, axis=1)[:, None]
        points, normals = d * size + centre, d / np.array(size)
        normals /= np.linalg.norm(normals, axis=1)[:, None]
        tones = np.where((np.sin(points[:, 0] * 15.5 + 2.1) > 0.05)[:, None], honey, dark) if striped else np.tile(pale, (count, 1))
        fur(points, normals, tones, long, 0.0065, hair, bee)
        ball('flesh', skin, 1, centre, bee, fine=48).scale = size
    eye, glint, cheek = material('eye', '#120c10', roughness=0.05, coat_weight=1.0), material('glint', emission_color='#ffffff', emission_strength=1.0), material('cheek', '#ff7f6a', roughness=0.7)
    for y in (-1, 1):
        ball('eye', eye, 0.078, (0.49, y * 0.135, 0.12), bee)
        ball('glint', glint, 0.018, (0.560, y * 0.115, 0.155), bee, fine=12)
        ball('cheek', cheek, 0.042, (0.50, y * 0.205, 0.0), bee, fine=16)
        tube('feeler', [Vector((0.36, y * 0.10, 0.28)), Vector((0.44, y * 0.15, 0.44)), Vector((0.56, y * 0.19, 0.52))], 0.014, skin, bee)
        ball('tip', skin, 0.036, (0.57, y * 0.193, 0.525), bee, fine=16)
    tube('smile', [Vector((0.600 - 0.05 * (k / 6) ** 2, 0.085 * math.sin(k / 6 * 1.25), -0.030 - 0.055 * math.cos(k / 6 * 1.25))) for k in range(-6, 7)], 0.012, eye, bee)
    drum('sting', skin, 0.045, 0, 0.14, (-0.76, 0, -0.01), bee, sides=20).rotation_euler.y = -math.pi / 2
    film, wings = material('film', '#f2f9ff', roughness=0.15, alpha=0.55, coat_weight=0.6, coat_roughness=0.05), []
    for y in (-1, 1):
        for x, long, wide, lean in ((0.10, 0.62, 0.25, 0.25), (-0.10, 0.44, 0.19, -0.35)):
            root = empty('wing', (x, y * 0.10, 0.31), bee)
            wing = ball('wing', film, 1, (0.4 * lean * long, 0.52 * y * long, 0), root, fine=40)
            wing.scale, wing.rotation_euler.z = (wide, 0.52 * long, 0.008), -y * lean
            wings.append((root, y))
    return bee, wings


def maybee(scale, samples):
    """Maybe yes, maybe no."""
    kit = Set(SMALL, scale, samples, AMBER, (0, 0, 1.78), 29.5, units=2, turn=-16, focus=(0, -0.7, 2.3))
    cap, keys = Cap(height=1.05, taper=0.2), []
    for x, color, ink, word in ((-U / 2, IVORY, INK, 'yes'), (U / 2, CORAL, IVORY, 'no')):
        key = add(word, cap.mesh(word), material(word, color, roughness=0.36, bump=0.06, grain=30, coat_weight=0.3, coat_roughness=0.12), (x, 0, 0), kit.cap)
        add('word', cap.legend(word, 0.5), material('word', ink, roughness=0.5), parent=key)
        keys.append(key)
    bee, wings = make_bee(kit.cap)
    bee.scale = [1.55] * 3

    def at(t):
        s, up = 0.5 - 0.5 * math.cos(TAU * t), abs(math.sin(TAU * t)) ** 0.8
        bee.location = (U * (s - 0.5), -0.05, 1.70 + 0.62 * up + 0.03 * math.sin(TAU * 6 * t))
        bee.rotation_euler = (0.10 * math.sin(TAU * 3 * t), 0.22 * math.cos(TAU * t) * up, math.radians(62 * math.sin(TAU * t) - 90))
        for wing, side in wings:
            wing.rotation_euler.x = side * (0.5 + 0.62 * math.sin(TAU * 60 * t + side))
        for key, far in zip(keys, (s, 1 - s)):
            key.location.z = -0.16 * max(0, 1 - 7 * far)
    return at


def orvane(scale, samples):
    """Two tokens trade places."""
    kit = Set(SMALL, scale, samples, CORAL, (0.05, 0, 1.58), 25.5, room=(0.18, 1.2))
    cap = Cap(height=1.0, taper=0.17)
    add('key', cap.mesh('key'), material('cobalt', COBALT, roughness=0.2, coat_weight=1.0, coat_roughness=0.05), parent=kit.cap)
    arrows, tokens = add('arrows', cap.legend('swap', 0.62), lamp('arrows'), parent=kit.cap), []
    plain = Cap(height=0, dish=0)
    plain.BACK = 0
    for name, color, edge, ink, sign in (('coral', CORAL, '#ffb98a', IVORY, 'C'), ('ivory', IVORY, AMBER, COBALT, 'dollar')):
        token = empty(name, parent=kit.cap)
        metal, print_ = material(name + ' edge', edge, roughness=0.18, metallic=1.0), material(name + ' sign', ink)
        drum(name, material(name, color, roughness=0.30, coat_weight=0.6, coat_roughness=0.08), 0.50, 0.50, 0.10, parent=token, sides=96, soft=False)
        tube('edge', [Vector((0.52 * math.cos(TAU * i / 96), 0.52 * math.sin(TAU * i / 96), 0)) for i in range(97)], 0.075, metal, token)
        for flip in (0, 1):
            add('sign', plain.legend(sign, 0.52), print_, (0, 0, -0.055 if flip else 0.055), token).rotation_euler.x = math.pi * flip
        tokens.append(token)

    def at(t):
        kit.press(tap(t, 0.10))
        tint(arrows, '#ffffff', 1.1 + 1.6 * abs(math.sin(TAU * t)) ** 6)
        for token, a in zip(tokens, (TAU * t, TAU * (t + 0.5))):
            token.location = (0.70 * math.cos(a), 0.62 * math.sin(a), 1.88 + 0.16 * math.sin(a + 0.8))
            token.rotation_euler = (math.radians(70), 0, math.radians(27) + 0.45 * math.sin(a))
    return at
