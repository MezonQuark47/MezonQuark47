// GitHub's two page colors. The dark one is #0d1117 plus a fraction, so that a
// browser cutting 10-bit video down to 8 does not land one level short of it.
export const DARK = [13.3, 17.3, 23.22], LIGHT = [255, 255, 255];

const dark = {
  mode: 'light', page: DARK, exposure: 1.55,
  inks: [[0.02, 0.45, 1.0], [0.94, 0.97, 1.0], [1.0, 0.27, 0.05]],
  glow: [0.045, 0.034, 0.03, 0.028, 0.026, 0.024],
  text: { strong: [240, 246, 252], quiet: [145, 152, 161] },
};

const paper = {
  mode: 'ink', page: LIGHT, exposure: 1.9,
  inks: [[1.55, 0.62, 0.05], [0.95, 0.90, 0.82], [0.03, 0.98, 1.3]],
  glow: [0.016, 0.009, 0.006, 0.004, 0.003, 0.002],
  text: { strong: [31, 35, 40], quiet: [89, 99, 110] },
};

export function looks(scene) {
  return [{ ...dark, ...scene.dark }, { ...paper, ...scene.light }];
}
