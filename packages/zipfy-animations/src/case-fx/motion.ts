export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function progressBetween(t: number, start: number, end: number): number {
  if (end <= start) return t >= end ? 1 : 0;
  return clamp01((t - start) / (end - start));
}

export function easeInOutCubic(x: number): number {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeOutCubic(x: number): number {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

export function easeOutQuint(x: number): number {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 5);
}

export function easeOutBack(x: number, overshoot = 1.70158): number {
  const t = clamp01(x);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + overshoot * Math.pow(t - 1, 2);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function popScale(p: number): number {
  const t = clamp01(p);
  if (t <= 0) return 0.6;
  if (t < 0.68) {
    const u = t / 0.68;
    return 0.6 + (1.08 - 0.6) * (1 - Math.pow(1 - u, 2));
  }
  const u = (t - 0.68) / 0.32;
  return 1.08 - 0.08 * u;
}

export function cubicBezier2D(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  u: number
): [number, number] {
  const t = clamp01(u);
  const inv = 1 - t;
  const x =
    inv * inv * inv * p0[0] +
    3 * inv * inv * t * p1[0] +
    3 * inv * t * t * p2[0] +
    t * t * t * p3[0];
  const y =
    inv * inv * inv * p0[1] +
    3 * inv * inv * t * p1[1] +
    3 * inv * t * t * p2[1] +
    t * t * t * p3[1];
  return [x, y];
}

export function mixHex(hexA: string, hexB: string, t: number): string {
  const u = clamp01(t);
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const r = Math.round(lerp(ar, br, u));
  const g = Math.round(lerp(ag, bg, u));
  const bl = Math.round(lerp(ab, bb, u));
  return `rgb(${r}, ${g}, ${bl})`;
}
