"""blender -b --factory-startup -P shoot.py -- <scene> <folder> [--scale 2] [--samples 64] [--at 0,0.25]

Draws every frame of a loop, or only the given moments of it. Frames that are already there are kept,
so a render that was stopped goes on where it was."""

import argparse
import importlib
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy

FPS, SECONDS = 30, {'keyboard': 8, 'ballast': 6, 'maybee': 6}

parser = argparse.ArgumentParser()
parser.add_argument('scene')
parser.add_argument('folder')
parser.add_argument('--scale', type=float, default=2)
parser.add_argument('--samples', type=int, default=64)
parser.add_argument('--at')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])

module, build = ('board', 'build') if args.scene == 'keyboard' else ('apps', args.scene)
move = getattr(importlib.import_module(module), build)(args.scale, args.samples)
frames = SECONDS.get(args.scene, 5) * FPS
shots = [(f'{args.scene}-{m}', float(m)) for m in args.at.split(',')] if args.at else [(f'{f:04}', f / frames) for f in range(frames)]
for name, t in shots:
    path = os.path.join(args.folder, name + '.png')
    if args.at or not os.path.exists(path):
        move(t)
        half = os.path.join(args.folder, 'unfinished.png')
        bpy.context.scene.render.filepath = half
        bpy.ops.render.render(write_still=True)
        os.replace(half, path)
