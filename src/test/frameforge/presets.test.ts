import { describe, expect, it } from "vitest";
import { applyPresetToChannels, createDemoPresets } from "@/lib/frameforge/presets";
import { rationalToNumber, seconds } from "@/lib/frameforge/time";

describe("FrameForge motion presets", () => {
  it("reaplica a curva e redimensiona a duração", () => {
    const preset = createDemoPresets()[0];
    if (!preset) throw new Error("Preset ausente");
    const channels = applyPresetToChannels(preset, {}, seconds(2), seconds(0.72));
    const keys = channels.scale ?? [];
    expect(keys).toHaveLength(3);
    expect(rationalToNumber(keys[2]?.time ?? seconds(0))).toBeCloseTo(2.72);
  });
});
