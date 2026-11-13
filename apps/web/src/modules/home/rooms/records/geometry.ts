/**
 * The record room's corner in drawing units: a teak shelf on the wall, seen from a little above.
 * Plan coordinates are x (right), y (toward the viewer) and z (up), with the shelf's top at z = 0;
 * `at` projects them onto the 640 × 416 drawing (`viewBox`) that the shelf (`Hifi.astro`) and every
 * record's turntable (`Turntable.astro`) share. The spinning record is HTML laid over the drawing,
 * so `records.css` repeats its box in percentages (`.rr-disc`): change both together.
 */
export const viewBox = "0 24 640 416";

export const at = (x: number, y: number, z: number): [number, number] => [
  320 + x,
  330 + y * 0.5 - z * 0.86,
];

/** A polygon through plan points, as path data. */
export const face = (...points: readonly [number, number, number][]) =>
  `M${points
    .map((point) =>
      at(...point)
        .map((value) => value.toFixed(1))
        .join(" ")
    )
    .join("L")}z`;

/** An ellipse lying flat at height z: a circle of radius r around (x, y) in plan. */
export const disc = (x: number, y: number, z: number, r: number) => {
  const [cx, cy] = at(x, y, z);
  return { cx, cy, rx: r, ry: r * 0.5 };
};

export const shelf = { back: -170, front: 150, left: -310, right: 310 };
export const plinth = {
  back: -158,
  front: 140,
  left: -175,
  right: 255,
  top: 44,
};
export const platter = { r: 122, top: 56, x: -22, y: -6 };
export const record = { r: 118, top: 58 };
export const arm = { length: 230, pivot: [212, -100] as const, rest: 92 };

/** The arm's angle in plan (degrees) when its stylus sits in the record's first groove. */
export const armPlay = (() => {
  const [px, py] = arm.pivot;
  const cx = platter.x - px;
  const cy = platter.y - py;
  const distance = Math.hypot(cx, cy);
  const groove = record.r - 6;
  const along =
    (arm.length ** 2 - groove ** 2 + distance ** 2) / (2 * distance);
  const across = Math.sqrt(arm.length ** 2 - along ** 2);
  // Of the two places the arm's reach crosses the groove, the one nearer the viewer.
  const x = (along * cx + across * cy) / distance;
  const y = (along * cy - across * cx) / distance;
  return (Math.atan2(y, x) * 180) / Math.PI;
})();
