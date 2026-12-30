import { describe, expect, it } from "vitest";
import {
  FPS_29_97,
  formatTimecode,
  frameToTime,
  millisecondsToTime,
  rational,
} from "@/lib/frameforge/time";

describe("FrameForge time", () => {
  it("preserva 29,97 fps sem perder a fração 1001/30000", () => {
    expect(frameToTime(30, FPS_29_97)).toEqual(rational(1001, 1000));
    expect(formatTimecode(frameToTime(30, FPS_29_97), FPS_29_97)).toBe("00:00:01:00");
  });

  it("preserva 23,976 fps na conversão de frame", () => {
    expect(frameToTime(24, { numerator: 24000, denominator: 1001 })).toEqual(rational(1001, 1000));
  });

  it("representa milissegundos como racional exato", () => {
    expect(millisecondsToTime(1)).toEqual(rational(1, 1000));
  });
});
