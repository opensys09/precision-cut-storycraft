export type Rational = Readonly<{ n: number; d: number }>;

export type FrameRate = Readonly<{ numerator: number; denominator: number }>;

function greatestCommonDivisor(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x || 1;
}

export function rational(numerator: number, denominator = 1): Rational {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) {
    throw new Error("Racional inválido");
  }
  const n = Math.round(numerator);
  const d = Math.round(denominator);
  const divisor = greatestCommonDivisor(n, d);
  const sign = d < 0 ? -1 : 1;
  return { n: (n / divisor) * sign, d: Math.abs(d / divisor) };
}

export function rationalAdd(a: Rational, b: Rational): Rational {
  return rational(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function rationalSub(a: Rational, b: Rational): Rational {
  return rational(a.n * b.d - b.n * a.d, a.d * b.d);
}

export function rationalMul(a: Rational, b: Rational): Rational {
  return rational(a.n * b.n, a.d * b.d);
}

export function rationalDiv(a: Rational, b: Rational): Rational {
  if (b.n === 0) throw new Error("Divisão por zero");
  return rational(a.n * b.d, a.d * b.n);
}

export function rationalCompare(a: Rational, b: Rational): number {
  return Math.sign(a.n * b.d - b.n * a.d);
}

export function rationalToNumber(value: Rational): number {
  return value.n / value.d;
}

export function seconds(value: number): Rational {
  return rational(Math.round(value * 1_000_000), 1_000_000);
}

export function millisecondsToTime(value: number): Rational {
  return rational(Math.round(value), 1000);
}

export function frameToTime(frame: number, fps: FrameRate): Rational {
  return rational(frame * fps.denominator, fps.numerator);
}

export function timeToFrame(time: Rational, fps: FrameRate): Rational {
  return rationalDiv(time, frameToTime(1, fps));
}

export function timeToSeconds(time: Rational): number {
  return rationalToNumber(time);
}

export function fpsToNumber(fps: FrameRate): number {
  return fps.numerator / fps.denominator;
}

export function formatTimecode(time: Rational, fps: FrameRate): string {
  const roundedFps = Math.max(1, Math.round(fpsToNumber(fps)));
  const totalFrames = Math.max(0, Math.floor(rationalToNumber(timeToFrame(time, fps)) + 1e-9));
  const frames = totalFrames % roundedFps;
  const totalSeconds = Math.floor(totalFrames / roundedFps);
  const secs = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);
  return [hours, minutes, secs, frames].map((part) => String(part).padStart(2, "0")).join(":");
}

export function formatMilliseconds(time: Rational): string {
  return `${(timeToSeconds(time) * 1000).toFixed(1)} ms`;
}

export function clampTime(time: Rational, min: Rational, max: Rational): Rational {
  if (rationalCompare(time, min) < 0) return min;
  if (rationalCompare(time, max) > 0) return max;
  return time;
}

export const ZERO_TIME = rational(0);
export const FPS_29_97: FrameRate = { numerator: 30000, denominator: 1001 };
