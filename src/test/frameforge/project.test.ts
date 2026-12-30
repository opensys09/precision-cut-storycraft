import { describe, expect, it } from "vitest";
import {
  contentTimeAtPlayhead,
  createDemoProject,
  findClip,
  splitClipAt,
} from "@/lib/frameforge/project";
import { rationalToNumber, seconds } from "@/lib/frameforge/time";

describe("FrameForge project commands", () => {
  it("divide o clip preservando o tempo de conteúdo", () => {
    const project = createDemoProject();
    const result = splitClipAt(project, "city", seconds(8));
    const track = result.tracks.find((candidate) => candidate.id === "v1");
    const clips = track?.clips.filter((clip) => clip.name.startsWith("Neon City")) ?? [];
    expect(clips).toHaveLength(2);
    expect(rationalToNumber(clips[1]?.contentStart ?? seconds(0))).toBe(4);
  });
});

describe("FrameForge content clock", () => {
  it("limita o tempo de conteúdo ao início do clip", () => {
    const project = createDemoProject();
    const clip = findClip(project, "city");
    if (!clip) throw new Error("Clip ausente");
    expect(contentTimeAtPlayhead(clip, seconds(1))).toEqual(seconds(0));
  });
});
