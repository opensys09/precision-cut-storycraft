import { describe, expect, it } from "vitest";
import {
  evaluateKeyframes,
  keyframe,
  speedRetimeKeyframes,
  stretchKeyframes,
  trimKeyframes,
} from "@/lib/frameforge/keyframes";
import { rational, rationalToNumber, seconds } from "@/lib/frameforge/time";

describe("FrameForge keyframes", () => {
  it("interpola linearmente no ponto médio", () => {
    const keys = [keyframe("a", seconds(0), 0), keyframe("b", seconds(2), 100)];
    expect(evaluateKeyframes(keys, seconds(1))).toBe(50);
  });

  it("mapeia velocidade sem alterar o valor do keyframe", () => {
    const keys = [keyframe("a", seconds(6), 120)];
    const [result] = speedRetimeKeyframes(keys, seconds(10), seconds(4), rational(2));
    expect(result && rationalToNumber(result.time)).toBe(11);
    expect(result?.value).toBe(120);
  });

  it("estica uma seleção proporcionalmente", () => {
    const keys = [
      keyframe("a", seconds(0), 0),
      keyframe("b", seconds(1), 50),
      keyframe("c", seconds(2), 100),
    ];
    const result = stretchKeyframes(keys, seconds(0), seconds(2), seconds(10), seconds(20));
    expect(result.map((key) => rationalToNumber(key.time))).toEqual([10, 15, 20]);
  });

  it("trim desativa keyframes fora da região sem apagá-los", () => {
    const keys = [
      keyframe("a", seconds(0), 0),
      keyframe("b", seconds(1), 50),
      keyframe("c", seconds(2), 100),
    ];
    expect(trimKeyframes(keys, seconds(0.5), seconds(1.5)).map((key) => key.active)).toEqual([
      false,
      true,
      false,
    ]);
  });
});
