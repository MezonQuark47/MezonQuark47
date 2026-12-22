import { hobby, sample } from './curve.js';

// "burak" in one stroke. Baseline at 0, x-height 100, y grows upwards.
// A knot with two directions is a kink: the pen stops and leaves another way.
const knots = [
  [-34, 6, 8],
  [34, 92], [62, 188], [46, 234, 180], [23, 186], [18, 96, 270],
  [24, 24], [50, 0, 0], [88, 46, 90], [70, 92, 190], [66, 74], [92, 72, 14],
  [132, 100, 40, 270],
  [133, 40], [156, 0, 0], [196, 58], [203, 100, 78, 268],
  [203, 34], [220, 0, 0], [250, 56], [262, 101, 72, 268],
  [261, 0, 270, 88],
  [264, 52], [292, 96, 12], [318, 92, -14],
  [342, 90, 8], [398, 95, 6, 160],
  [366, 101, 184], [334, 46, 268], [358, 0, 0], [392, 50], [402, 98, 78, 268],
  [401, 34], [420, 0, 0], [456, 76], [492, 190], [478, 235, 180], [455, 188], [449, 96, 270],
  [448, 0, 270, 88],
  [452, 44], [482, 96, 18], [506, 80, 270], [484, 56, 188], [466, 54, 200, -48],
  [494, 18], [530, 0, 4],
];

export function signature({ x, y, scale = 1, slant = 10, step = 0.5, tail = [[580, 12, 18]] }) {
  const lean = Math.tan(slant * Math.PI / 180);
  const beziers = hobby([...knots, ...tail]).map(b => b.map(([px, py]) => [x + (px + py * lean) * scale, y - py * scale]));
  return sample(beziers, step);
}
