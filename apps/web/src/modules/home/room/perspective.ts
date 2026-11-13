/**
 * The room's perspective (stage units): the vanishing point, where the eye looks, is 359 above the
 * floor, which meets the wall at y 792. A point `h` above the floor that would stand at `x` against
 * the wall appears at `at(x, h, k)` when it is `k` times nearer than the wall (1 at the wall; the
 * floor reaches the stage's bottom edge at 1.58).
 */
export const VP = [860, 433] as const;
const EYE = 359;

export const at = (x: number, h: number, k: number): [number, number] => [
  VP[0] + (x - VP[0]) * k,
  VP[1] + (EYE - h) * k,
];

/** SVG `points` for a polygon. */
export const points = (corners: readonly (readonly [number, number])[]) =>
  corners.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
