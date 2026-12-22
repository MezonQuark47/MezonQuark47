"""The keyboard at the top of the page. The name is typed on it, and what it says is on the space bar."""

from keys import *

SIZE, SECONDS, STILL = (846, 490), 8, 0

ROWS = [dict(height=1.34, tilt=11), dict(height=1.2, tilt=7), dict(height=1.12, tilt=3), dict(height=1.12), dict(height=1.14)]
LAMPS = {NIGHT: (COBALT, 4.0), IVORY: ('#ffa65c', 1.0), CORAL: ('#ff3208', 1.0), AMBER: ('#ff8a00', 1.0)}

OFF, TYPED = 1.5, [2.60, 2.78, 2.93, 3.12, 3.27, 3.60, 3.75, 3.89, 4.07, 4.23]
SPACE = 4.62


class Key:
    def __init__(self, body, lamp, face, spot, color, sign):
        self.body, self.lamp, self.face, self.color, self.sign = body, lamp, face, color, sign
        self.x, self.y = spot


def build(scale, samples):
    stage(SIZE, scale, samples, 'AgX', 'AgX - Very High Contrast', 0.5)
    surroundings('#1a1f4a', seen=0.4)
    shell = dict(roughness=0.42, bump=0.07, grain=30)
    plastic = {
        NIGHT: material('night', NIGHT, roughness=0.3, bump=0.07, grain=30, coat_weight=0.3, coat_roughness=0.15),
        IVORY: material('ivory', IVORY, glow=0.34, glow_color='#ffe2bd', **shell),
        CORAL: material('coral', CORAL, glow=0.40, glow_color='#ff5a2a', **shell),
        AMBER: material('amber', AMBER, glow=0.34, glow_color='#ffab2e', **shell),
    }
    printed = {
        INK: material('ink', INK, roughness=0.7, specular_ior_level=0.15),
        IVORY: material('print', '#fff8ea', roughness=0.6, specular_ior_level=0.2, emission_color='#fff0dc', emission_strength=0.35),
    }
    lit, under, shapes, keys = lamp('lit'), lamp('under'), {}, []

    def key(row, x, color, sign=None, tone=None, size=0.62, units=1, bar=False):
        if (row, units) not in shapes:
            cap = Cap(units, bar=bar, **({'dish': 0.05} if bar else {}), **ROWS[row])
            shapes[row, units] = cap, cap.mesh('cap')
        cap, mesh = shapes[row, units]
        x, y = x * U, (2 - row) * U
        body = add('key', mesh.copy(), plastic[color], (x, y, 0))
        face = add(sign, cap.legend(sign, size), printed[tone] if tone else lit, parent=body) if sign else None
        glow = add('lamp', sheet('lamp', (units * U - 0.06) / 2, (U - 0.06) / 2), under, (x, y, -0.12))
        keys.append(Key(body, glow, face, (x, y), color, sign))
        return keys[-1]

    for i, c in enumerate('0x7184051B'):
        key(0, i - 4.875, NIGHT, c, size=0.5)
    for i, m in enumerate(['braces', 'ethereum', 'solana', 'starknet', 'canton', 'aleo', 'pharos', 'thru', 'react']):
        key(1, i - 4.375, NIGHT, m, size=0.82)
    for x, m, size in ((-4.125, 'tab', 0.36), (-3.125, 'zk', 0.46), (2.875, 'fhe', 0.4), (3.875, 'mpc', 0.4)):
        key(2, x, NIGHT, m, size=size)
    name = [key(2, i - 2.125, IVORY, c, INK, 0.9) for i, c in enumerate('MEZON')]
    key(3, -3.375, NIGHT, 'rust', size=0.86, units=2)
    name += [key(3, i - 1.875, CORAL, c, IVORY, 0.9) for i, c in enumerate('QUARK')]
    key(3, 3.125, NIGHT, 'solidity', size=0.8)
    key(3, 4.125, NIGHT, 'c', size=0.74)
    space = key(4, 0, AMBER, 'role', INK, 0.47, units=5.5, bar=True)
    key(4, -3.5, NIGHT, 'sign', size=0.4, units=1.5)
    key(4, 3.5, NIGHT, 'deploy', size=0.4, units=1.5)
    dark = [k for k in keys if k.color == NIGHT]

    add('plate', sheet('plate', 40, 40), material('plate', '#0b0e22', roughness=0.35, metallic=0.6), (0, 0, -0.3))
    room = [(softbox('sun', (-20, 7, 10), (0, 0, 0), (4, 5), 1, '#ffb27a').data, 5200, 0.10),
            (softbox('sky', (17, 14, 9), (0, 0, 0), (12, 6), 1, '#6a86ff').data, 3400, 0.45),
            (softbox('top', (-2, -9, 26), (0, 0, 0), (16, 8), 1, '#fff1e0').data, 1700, 0.10)]
    target = (0, -0.2 * U, 0.7)
    eye = camera(orbit(target, 31.5, 57, -5), target, 80, 0.10, (0, -0.3 * U, 1.1))

    typed = list(zip(name, TYPED)) + [(space, SPACE)]
    blue, warm, pale, white = (np.array(srgb(c)[:3]) for c in (COBALT, '#ff7a3a', '#ffe6c8', '#ffffff'))

    def level(s, off, on):
        """A lamp of the name: on, off for a while, then back with a flash when its key is hit."""
        if s < off or s >= on:
            return 1 + (0.9 * math.exp(-(s - on) / 0.22) if s >= on else 0)
        return 1 - 0.97 * smooth((s - off) / 0.35)

    def at(t):
        s = t * SECONDS
        dark_now = smooth((s - OFF) / 0.8) * (1 - smooth((s - SPACE) / 0.6))
        for light, power, least in room:
            light.energy = power * (1 - (1 - least) * dark_now)
        for i, (k, on) in enumerate(typed):
            tone, power = LAMPS[k.color]
            tint(k.lamp, tone, power * level(s, OFF + 0.05 * i, on))
            k.body.location.z = -0.30 * tap(s / 10, on / 10 - 0.003, 0.006, 0.010)
        for k in dark:
            wave = 0
            for source, on in typed:
                late = s - on
                if late < -0.1:
                    continue
                far = math.hypot(k.x - source.x, k.y - source.y) / U
                big = source is space
                near = math.exp(-((late - far / (9 if big else 14)) / (0.16 if big else 0.10)) ** 2)
                wave += near * (1.5 if big else math.exp(-far / 1.6))
            wave = min(wave, 1.6)
            hit = min(1, wave)
            tint(k.lamp, blue * (1 - hit) + warm * hit, LAMPS[NIGHT][1] * (1 + 1.6 * wave))
            if k.face:
                tint(k.face, pale * (1 - hit) + white * hit, 0.8 + 2.2 * wave)
        aim(eye, orbit(target, 31.5, 57 + 0.9 * math.sin(TAU * t + 1.2), -5 + 1.8 * math.sin(TAU * t)), target)
    return at
