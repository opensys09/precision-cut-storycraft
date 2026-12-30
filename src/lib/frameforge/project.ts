import { keyframe, trimKeyframes, type KeyframeChannels } from "./keyframes";
import { createId } from "./id";
import type { ProxyStatus } from "./proxy";
import {
  FPS_29_97,
  rational,
  rationalAdd,
  rationalCompare,
  rationalMul,
  rationalSub,
  clampTime,
  seconds,
  ZERO_TIME,
  type FrameRate,
  type Rational,
} from "./time";

export type ClipKind = "video" | "audio" | "text" | "silence";
export type TrackKind = "video" | "audio" | "text";

export type TimelineClip = Readonly<{
  id: string;
  name: string;
  kind: ClipKind;
  mediaId?: string;
  start: Rational;
  duration: Rational;
  contentStart: Rational;
  speed: Rational;
  channels: KeyframeChannels;
}>;

export type TimelineTrack = Readonly<{
  id: string;
  name: string;
  kind: TrackKind;
  clips: TimelineClip[];
}>;

export type MediaAsset = Readonly<{
  id: string;
  name: string;
  kind: "video" | "audio";
  duration: Rational;
  resolution: string;
  proxy: { status: ProxyStatus; profile: string; cacheKey: string };
  url?: string;
}>;

export type FrameForgeProject = Readonly<{
  id: string;
  name: string;
  fps: FrameRate;
  duration: Rational;
  media: MediaAsset[];
  tracks: TimelineTrack[];
}>;

function baseClip(
  id: string,
  name: string,
  kind: ClipKind,
  start: Rational,
  duration: Rational,
  channels: KeyframeChannels = {},
  mediaId?: string,
): TimelineClip {
  return {
    id,
    name,
    kind,
    start,
    duration,
    contentStart: ZERO_TIME,
    speed: rational(1),
    channels,
    ...(mediaId ? { mediaId } : {}),
  };
}

export function createDemoProject(): FrameForgeProject {
  const cityChannels: KeyframeChannels = {
    scale: [
      keyframe("city-scale-1", seconds(0), 100, "bezier", [0.16, 1, 0.3, 1]),
      keyframe("city-scale-2", seconds(1.2), 118, "ease-in-out"),
      keyframe("city-scale-3", seconds(4), 108, "ease-out"),
    ],
    opacity: [
      keyframe("city-opacity-1", seconds(0), 0),
      keyframe("city-opacity-2", seconds(0.5), 100, "ease-out"),
    ],
  };
  return {
    id: "demo-project",
    name: "Neon Meme — corte 01",
    fps: FPS_29_97,
    duration: seconds(20),
    media: [
      {
        id: "media-city",
        name: "neon-city.mp4",
        kind: "video",
        duration: seconds(8),
        resolution: "3840 × 2160",
        proxy: { status: "ready", profile: "720p · GOP curto", cacheKey: "9f3a:playback-720:v1" },
      },
      {
        id: "media-reaction",
        name: "reaction.mov",
        kind: "video",
        duration: seconds(6),
        resolution: "1920 × 1080",
        proxy: { status: "missing", profile: "720p · GOP curto", cacheKey: "a81c:playback-720:v1" },
      },
      {
        id: "media-voice",
        name: "voice-over.wav",
        kind: "audio",
        duration: seconds(20),
        resolution: "48 kHz · estéreo",
        proxy: { status: "ready", profile: "Waveform", cacheKey: "c20d:audio:v1" },
      },
    ],
    tracks: [
      {
        id: "v2",
        name: "Texto",
        kind: "text",
        clips: [
          baseClip("title", "Título / NEON", "text", seconds(0.5), seconds(3.5)),
          baseClip("caption", "Legenda automática", "text", seconds(4.5), seconds(4)),
        ],
      },
      {
        id: "v1",
        name: "Vídeo 1",
        kind: "video",
        clips: [
          baseClip("intro", "Intro", "video", seconds(0), seconds(4), {}, "media-city"),
          baseClip(
            "city",
            "Neon City",
            "video",
            seconds(4),
            seconds(8),
            cityChannels,
            "media-city",
          ),
          baseClip("silence", "Silêncio detectado", "silence", seconds(12), seconds(2)),
          baseClip("reaction", "Reaction", "video", seconds(14), seconds(6), {}, "media-reaction"),
        ],
      },
      {
        id: "a1",
        name: "Áudio original",
        kind: "audio",
        clips: [
          baseClip("voice", "Voice-over", "audio", seconds(0), seconds(20), {}, "media-voice"),
        ],
      },
    ],
  };
}

export function findClip(project: FrameForgeProject, clipId: string): TimelineClip | undefined {
  for (const track of project.tracks) {
    const clip = track.clips.find((candidate) => candidate.id === clipId);
    if (clip) return clip;
  }
  return undefined;
}

export function updateClip(
  project: FrameForgeProject,
  clipId: string,
  updater: (clip: TimelineClip) => TimelineClip,
): FrameForgeProject {
  return {
    ...project,
    tracks: project.tracks.map((track) => ({
      ...track,
      clips: track.clips.map((clip) => (clip.id === clipId ? updater(clip) : clip)),
    })),
  };
}

function trimChannels(
  channels: KeyframeChannels,
  start: Rational,
  end: Rational,
): KeyframeChannels {
  const next: KeyframeChannels = {};
  for (const [property, keys] of Object.entries(channels)) {
    if (keys) next[property as keyof KeyframeChannels] = trimKeyframes(keys, start, end);
  }
  return next;
}

export function splitClipAt(
  project: FrameForgeProject,
  clipId: string,
  playhead: Rational,
): FrameForgeProject {
  const clip = findClip(project, clipId);
  if (!clip) return project;
  const end = rationalAdd(clip.start, clip.duration);
  if (rationalCompare(playhead, clip.start) <= 0 || rationalCompare(playhead, end) >= 0)
    return project;
  const leftDuration = rationalSub(playhead, clip.start);
  const rightDuration = rationalSub(end, playhead);
  const contentSplit = rationalAdd(clip.contentStart, rationalMul(leftDuration, clip.speed));
  const contentEnd = rationalAdd(clip.contentStart, rationalMul(clip.duration, clip.speed));
  const left: TimelineClip = {
    ...clip,
    duration: leftDuration,
    channels: trimChannels(clip.channels, clip.contentStart, contentSplit),
  };
  const right: TimelineClip = {
    ...clip,
    id: createId("clip"),
    name: `${clip.name} B`,
    start: playhead,
    duration: rightDuration,
    contentStart: contentSplit,
    channels: trimChannels(clip.channels, contentSplit, contentEnd),
  };
  return {
    ...project,
    tracks: project.tracks.map((track) => ({
      ...track,
      clips: track.clips.flatMap((candidate) =>
        candidate.id === clipId ? [left, right] : [candidate],
      ),
    })),
  };
}

export function rippleDeleteSilences(project: FrameForgeProject): FrameForgeProject {
  const silences = project.tracks
    .flatMap((track) => track.clips)
    .filter((clip) => clip.kind === "silence");
  const totalRemoved = silences.reduce(
    (total, clip) => rationalAdd(total, clip.duration),
    ZERO_TIME,
  );
  return {
    ...project,
    duration: rationalSub(project.duration, totalRemoved),
    tracks: project.tracks.map((track) => ({
      ...track,
      clips: track.clips
        .filter((clip) => clip.kind !== "silence")
        .map((clip) => {
          const shift = silences
            .filter(
              (silence) =>
                rationalCompare(rationalAdd(silence.start, silence.duration), clip.start) <= 0,
            )
            .reduce((total, silence) => rationalAdd(total, silence.duration), ZERO_TIME);
          return { ...clip, start: rationalSub(clip.start, shift) };
        }),
    })),
  };
}

export function addCaption(
  project: FrameForgeProject,
  playhead: Rational,
  text: string,
): FrameForgeProject {
  const caption = baseClip(createId("caption"), text, "text", playhead, seconds(3));
  const hasTextTrack = project.tracks.some((track) => track.kind === "text");
  return {
    ...project,
    tracks: hasTextTrack
      ? project.tracks.map((track) =>
          track.kind === "text" ? { ...track, clips: [...track.clips, caption] } : track,
        )
      : [
          ...project.tracks,
          { id: createId("track"), name: "Legendas", kind: "text", clips: [caption] },
        ],
  };
}

export function addDub(project: FrameForgeProject, language: string): FrameForgeProject {
  const dub = baseClip(
    createId("dub"),
    `Dublagem · ${language}`,
    "audio",
    ZERO_TIME,
    project.duration,
  );
  const hasDubTrack = project.tracks.some((track) => track.id === "dub");
  return {
    ...project,
    tracks: hasDubTrack
      ? project.tracks.map((track) =>
          track.id === "dub" ? { ...track, clips: [...track.clips, dub] } : track,
        )
      : [...project.tracks, { id: "dub", name: "Dublagem", kind: "audio", clips: [dub] }],
  };
}

export function queueMissingProxies(project: FrameForgeProject): FrameForgeProject {
  return {
    ...project,
    media: project.media.map((asset) => ({
      ...asset,
      proxy: asset.proxy.status === "missing" ? { ...asset.proxy, status: "queued" } : asset.proxy,
    })),
  };
}

export function importMedia(project: FrameForgeProject, files: File[]): FrameForgeProject {
  const assets = files.map((file): MediaAsset => ({
    id: createId("media"),
    name: file.name,
    kind: file.type.startsWith("audio/") ? "audio" : "video",
    duration: ZERO_TIME,
    resolution: "Aguardando análise",
    proxy: { status: "missing", profile: "720p · GOP curto", cacheKey: "pendente" },
    url: URL.createObjectURL(file),
  }));
  return { ...project, media: [...project.media, ...assets] };
}

export function contentTimeAtPlayhead(clip: TimelineClip, playhead: Rational): Rational {
  const contentEnd = rationalAdd(clip.contentStart, rationalMul(clip.duration, clip.speed));
  const contentTime = rationalAdd(
    clip.contentStart,
    rationalMul(rationalSub(playhead, clip.start), clip.speed),
  );
  return clampTime(contentTime, clip.contentStart, contentEnd);
}
