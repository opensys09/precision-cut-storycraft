import { describe, expect, it } from "vitest";
import { applyAssistantPlan, planAssistantCommand } from "@/lib/frameforge/assistant";
import { createDemoPresets } from "@/lib/frameforge/presets";
import { createDemoProject, findClip } from "@/lib/frameforge/project";
import { seconds } from "@/lib/frameforge/time";

describe("FrameForge assistant", () => {
  it("planeja remoção de silêncios como operação de timeline", () => {
    const plan = planAssistantCommand("corte os silêncios", { playhead: seconds(0) });
    expect(plan.operations[0]?.tool).toBe("timeline.deleteSilences");
    expect(plan.requiresConfirmation).toBe(true);
  });

  it("aplica preset no clip selecionado", () => {
    const project = createDemoProject();
    const plan = planAssistantCommand("aplique Punch-In", {
      selectedClipId: "city",
      playhead: seconds(4),
    });
    const result = applyAssistantPlan(project, plan, createDemoPresets());
    expect(findClip(result.project, "city")?.channels.scale).toHaveLength(3);
  });

  it("remove silêncio com ripple", () => {
    const project = createDemoProject();
    const plan = planAssistantCommand("remova os silêncios", { playhead: seconds(0) });
    const result = applyAssistantPlan(project, plan, createDemoPresets());
    expect(result.project.tracks.find((track) => track.id === "v1")?.clips).toHaveLength(3);
    expect(result.project.duration).toEqual(seconds(18));
  });
});
