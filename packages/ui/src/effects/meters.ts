/** Indicators: the admin's VU columns and the reading dial on document pages. */
export const meters = {
  /** Reading progress: a needle over 21 ticks across 270°, a long tick every 5. */
  dial: { majorEvery: 5, sweep: 270, ticks: 21 },
  /** Daily traffic as segment columns; the top segments of the tallest column glow hot. */
  vu: { peakSegments: 2, segments: 18 },
} as const;
