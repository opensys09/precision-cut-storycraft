import {
  rational,
  rationalAdd,
  rationalCompare,
  rationalDiv,
  rationalMul,
  rationalSub,
  rationalToNumber,
  type Rational,
} from "./time";

export type AnimatableProperty =
  "scale" | "opacity" | "positionX" | "positionY" | "rotation" | "volume";
export type Easing = "hold" | "linear" | "ease-in" | "ease-out" | "ease-in-out" | "bezier";
export type BezierCurve = readonly [number, number, number, number];

export type Keyframe = Readonly<{
  id: string;
  time: Rational;
  value: number;
  easing: Easing;
  curve?: BezierCurve;
  active: boolean;
}>;

export type KeyframeChannels = Partial<Record<AnimatableProperty, Keyframe[]>>;

export function keyframe(
  id: string,
  time: Rational,
  value: number,
  easing: Easing = "linear",
  curve?: BezierCurve,
): Keyframe {
  return curve
    ? { id, time, value, easing, curve, active: true }
    : { id, time, value, easing, active: true };
}

function cubic(t: number, a: number, b: number): number {
  return 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
}

function bezierProgress(t: number, curve: BezierCurve): number {
  const [x1, y1, x2, y2] = curve;
  let low = 0;
  let high = 1;
  let solved = t;
  for (let i = 0; i < 12; i += 1) {
    const x = cubic(solved, x1, x2);
    if (Math.abs(x - t) < 0.000001) break;
    if (x < t) low = solved;
    else high = solved;
    solved = (low + high) / 2;
  }
  return cubic(solved, y1, y2);
}

function easingProgress(key: Keyframe, t: number): number {
  switch (key.easing) {
    case "hold":
      return 0;
    case "ease-in":
      return t * t;
    case "ease-out":
      return 1 - (1 - t) * (1 - t);
    case "ease-in-out":
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    case "bezier":
      return bezierProgress(t, key.curve ?? [0.42, 0, 0.58, 1]);
    case "linear":
      return t;
  }
}

export function evaluateKeyframes(keyframes: Keyframe[], time: Rational): number {
  const sorted = [...keyframes]
    .filter((key) => key.active)
    .sort((a, b) => rationalCompare(a.time, b.time));
  const first = sorted[0];
  if (!first) return 0;
  if (rationalCompare(time, first.time) <= 0) return first.value;
  const last = sorted[sorted.length - 1];
  if (!last) return first.value;
  if (rationalCompare(time, last.time) >= 0) return last.value;

  for (let index = 0; index < sorted.length - 1; index += 1) {
    const current = sorted[index];
    const next = sorted[index + 1];
    if (!current || !next) continue;
    if (rationalCompare(time, current.time) >= 0 && rationalCompare(time, next.time) <= 0) {
      const duration = rationalToNumber(rationalSub(next.time, current.time));
      if (duration <= 0) return current.value;
      const elapsed = rationalToNumber(rationalSub(time, current.time));
      const t = Math.min(1, Math.max(0, elapsed / duration));
      const progress = easingProgress(current, t);
      return current.value + (next.value - current.value) * progress;
    }
  }
  return last.value;
}

export function upsertKeyframe(keyframes: Keyframe[], next: Keyframe): Keyframe[] {
  const withoutSameTime = keyframes.filter(
    (key) => key.id !== next.id && rationalCompare(key.time, next.time) !== 0,
  );
  return [...withoutSameTime, next].sort((a, b) => rationalCompare(a.time, b.time));
}

export function trimKeyframes(keyframes: Keyframe[], start: Rational, end: Rational): Keyframe[] {
  return keyframes.map((key) => ({
    ...key,
    active:
      key.active && rationalCompare(key.time, start) >= 0 && rationalCompare(key.time, end) <= 0,
  }));
}

export function mapContentTimeToTimeline(
  time: Rational,
  clipStart: Rational,
  contentStart: Rational,
  speed: Rational,
): Rational {
  return rationalAdd(clipStart, rationalDiv(rationalSub(time, contentStart), speed));
}

export function speedRetimeKeyframes(
  keyframes: Keyframe[],
  clipStart: Rational,
  contentStart: Rational,
  speed: Rational,
): Keyframe[] {
  return keyframes.map((key) => ({
    ...key,
    time: mapContentTimeToTimeline(key.time, clipStart, contentStart, speed),
  }));
}

export function stretchKeyframes(
  keyframes: Keyframe[],
  start: Rational,
  end: Rational,
  newStart: Rational,
  newEnd: Rational,
): Keyframe[] {
  const oldDuration = rationalSub(end, start);
  const newDuration = rationalSub(newEnd, newStart);
  if (rationalToNumber(oldDuration) === 0) return keyframes;
  return keyframes.map((key) => {
    const ratio = rationalDiv(rationalSub(key.time, start), oldDuration);
    return { ...key, time: rationalAdd(newStart, rationalMul(ratio, newDuration)) };
  });
}
