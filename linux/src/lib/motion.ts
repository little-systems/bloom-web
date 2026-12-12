export const BLOOM_EASE = [0.22, 1, 0.36, 1] as const;

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export const clamp01 = (v: number) => clamp(v, 0, 1);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
export const smoothRange = (x: number, edge0: number, edge1: number) =>
  smoothstep((x - edge0) / (edge1 - edge0));
