import {
  keyframe,
  type AnimatableProperty,
  type Keyframe,
  type KeyframeChannels,
} from "./keyframes";
import {
  rational,
  rationalAdd,
  rationalCompare,
  rationalDiv,
  rationalMul,
  rationalSub,
  rationalToNumber,
  seconds,
  ZERO_TIME,
  type Rational,
} from "./time";

export type PresetChannel = Readonly<{
  property: AnimatableProperty;
  keyframes: Keyframe[];
  valueMode: "absolute" | "relative";
}>;

export type MotionPreset = Readonly<{
  id: string;
  name: string;
  description: string;
  tags: string[];
  duration: Rational;
  channels: PresetChannel[];
}>;

export function createPresetFromKeyframes(
  id: string,
  name: string,
  property: AnimatableProperty,
  source: Keyframe[],
): MotionPreset {
  const sorted = [...source].sort((a, b) => rationalCompare(a.time, b.time));
  const first = sorted[0];
  if (!first) throw new Error("Adicione ao menos um keyframe antes de salvar o preset");
  const normalized = sorted.map((key) => ({ ...key, time: rationalSub(key.time, first.time) }));
  const last = normalized[normalized.length - 1];
  return {
    id,
    name,
    description: `Preset personalizado de ${property}`,
    tags: ["personalizado", property],
    duration: last?.time ?? ZERO_TIME,
    channels: [{ property, keyframes: normalized, valueMode: "absolute" }],
  };
}

function applyChannel(
  channel: PresetChannel,
  targetStart: Rational,
  targetDuration: Rational,
): Keyframe[] {
  const canResize =
    rationalToNumber(channel.keyframes[channel.keyframes.length - 1]?.time ?? ZERO_TIME) > 0;
  const scale = canResize
    ? rationalDiv(
        targetDuration,
        channel.keyframes[channel.keyframes.length - 1]?.time ?? rational(1),
      )
    : rational(1);
  return channel.keyframes.map((key) => ({
    ...key,
    id: `${key.id}-applied`,
    time: rationalAdd(targetStart, rationalMul(key.time, scale)),
    active: true,
  }));
}

export function applyPresetToChannels(
  preset: MotionPreset,
  channels: KeyframeChannels,
  targetStart: Rational,
  targetDuration?: Rational,
): KeyframeChannels {
  const next: KeyframeChannels = { ...channels };
  for (const channel of preset.channels) {
    next[channel.property] = applyChannel(channel, targetStart, targetDuration ?? preset.duration);
  }
  return next;
}

export function createDemoPresets(): MotionPreset[] {
  return [
    {
      id: "punch-in",
      name: "Punch-In",
      description: "Entrada rápida com overshoot e assentamento.",
      tags: ["escala", "meme"],
      duration: seconds(0.36),
      channels: [
        {
          property: "scale",
          valueMode: "absolute",
          keyframes: [
            keyframe("punch-1", seconds(0), 100, "bezier", [0.16, 1, 0.3, 1]),
            keyframe("punch-2", seconds(0.12), 126, "ease-out"),
            keyframe("punch-3", seconds(0.36), 112, "ease-in-out"),
          ],
        },
      ],
    },
    {
      id: "fade-up",
      name: "Fade Up",
      description: "Opacidade e deslocamento vertical suaves.",
      tags: ["texto", "entrada"],
      duration: seconds(0.6),
      channels: [
        {
          property: "opacity",
          valueMode: "absolute",
          keyframes: [
            keyframe("fade-1", seconds(0), 0),
            keyframe("fade-2", seconds(0.6), 100, "ease-out"),
          ],
        },
        {
          property: "positionY",
          valueMode: "relative",
          keyframes: [
            keyframe("fade-y-1", seconds(0), 24),
            keyframe("fade-y-2", seconds(0.6), 0, "ease-out"),
          ],
        },
      ],
    },
    {
      id: "shake",
      name: "Micro Shake",
      description: "Rotação curta para ênfase cômica.",
      tags: ["rotação", "humor"],
      duration: seconds(0.4),
      channels: [
        {
          property: "rotation",
          valueMode: "relative",
          keyframes: [
            keyframe("shake-1", seconds(0), 0),
            keyframe("shake-2", seconds(0.1), -3),
            keyframe("shake-3", seconds(0.2), 3),
            keyframe("shake-4", seconds(0.3), -1),
            keyframe("shake-5", seconds(0.4), 0),
          ],
        },
      ],
    },
  ];
}
