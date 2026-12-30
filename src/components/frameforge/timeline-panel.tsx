import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Crosshair, Scissors, Trash2, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import type { ClipKind, FrameForgeProject } from "@/lib/frameforge/project";
import {
  clampTime,
  formatMilliseconds,
  formatTimecode,
  fpsToNumber,
  frameToTime,
  millisecondsToTime,
  rationalSub,
  rationalToNumber,
  timeToSeconds,
  type Rational,
} from "@/lib/frameforge/time";

export type TimelineMode = "normal" | "precision";

type TimelinePanelProps = {
  project: FrameForgeProject;
  selectedClipId: string;
  playhead: Rational;
  mode: TimelineMode;
  zoom: number;
  onModeChange: (mode: TimelineMode) => void;
  onZoomChange: (zoom: number) => void;
  onSelectClip: (clipId: string) => void;
  onSeek: (time: Rational) => void;
  onSplit: () => void;
  onDeleteSilences: () => void;
};

const clipClasses: Record<ClipKind, string> = {
  video: "bg-track-video text-primary-foreground",
  audio: "bg-track-audio text-background",
  text: "bg-track-text text-background",
  silence: "bg-track-silence text-primary-foreground",
};

export function TimelinePanel({
  project,
  selectedClipId,
  playhead,
  mode,
  zoom,
  onModeChange,
  onZoomChange,
  onSelectClip,
  onSeek,
  onSplit,
  onDeleteSilences,
}: TimelinePanelProps) {
  const durationSeconds = Math.max(1, timeToSeconds(project.duration));
  const pixelsPerSecond = 64 * zoom;
  const timelineWidth = Math.max(680, Math.ceil(durationSeconds * pixelsPerSecond));
  const playheadX = timeToSeconds(playhead) * pixelsPerSecond;
  const fps = fpsToNumber(project.fps);
  const scrollRef = useRef<HTMLDivElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const previousScale = useRef(pixelsPerSecond);
  const [viewport, setViewport] = useState({ start: 0, end: 0 });

  useEffect(() => {
    const scroller = scrollRef.current;
    const gutter = gutterRef.current;
    if (!scroller || !gutter) return;

    // Preserve the time at the visible left edge when the zoom changes.
    scroller.scrollLeft = Math.min(
      Math.max(0, timelineWidth + 120 - scroller.clientWidth),
      (scroller.scrollLeft / previousScale.current) * pixelsPerSecond,
    );
    previousScale.current = pixelsPerSecond;
    function measure() {
      if (!scroller || !gutter) return;
      const width = Math.max(0, scroller.clientWidth - gutter.getBoundingClientRect().width);
      const start = scroller.scrollLeft;
      const end = start + width;
      setViewport((current) =>
        current.start === start && current.end === end ? current : { start, end },
      );
    }
    measure();
    scroller.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    const observer =
      typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    observer?.observe(scroller);
    observer?.observe(gutter);
    return () => {
      scroller.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [pixelsPerSecond, timelineWidth]);

  const preciseMarks = mode === "precision" && zoom >= 8;
  const unitsPerSecond = preciseMarks ? fps : 1;
  // A small pixel overscan keeps labels at the edges intact. Work is bounded
  // by viewport width, never by the duration or total frame count.
  const firstMark = Math.max(
    0,
    Math.floor(((viewport.start - 64) / pixelsPerSecond) * unitsPerSecond),
  );
  const lastMark = Math.min(
    Math.floor(timeToSeconds(project.duration) * unitsPerSecond + 1e-9),
    Math.ceil(((viewport.end + 64) / pixelsPerSecond) * unitsPerSecond),
  );
  const marks = Array.from(
    { length: viewport.end > viewport.start ? Math.max(0, lastMark - firstMark + 1) : 0 },
    (_, offset) => {
      const index = firstMark + offset;
      return {
        index,
        position: preciseMarks ? timeToSeconds(frameToTime(index, project.fps)) : index,
        label: preciseMarks ? (index % 5 === 0 ? String(index) : "") : `${index}s`,
      };
    },
  );

  function seekFromPointer(event: MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const frame = Math.round(((event.clientX - rect.left) / pixelsPerSecond) * fps);
    onSeek(
      clampTime(frameToTime(frame, project.fps), frameToTime(0, project.fps), project.duration),
    );
  }

  return (
    <section
      className="flex min-h-[360px] flex-1 flex-col border-t bg-panel xl:min-h-0"
      aria-label="Timeline"
    >
      <div className="editor-scroll flex shrink-0 items-center gap-1 overflow-x-auto p-2">
        <div
          className="flex shrink-0 items-center rounded-md bg-muted p-1"
          aria-label="Modo da timeline"
        >
          <Button
            type="button"
            size="xs"
            variant={mode === "normal" ? "default" : "ghost"}
            aria-pressed={mode === "normal"}
            onClick={() => onModeChange("normal")}
          >
            Normal
          </Button>
          <Button
            type="button"
            size="xs"
            variant={mode === "precision" ? "default" : "ghost"}
            aria-pressed={mode === "precision"}
            onClick={() => onModeChange("precision")}
          >
            <Crosshair className="h-3 w-3" /> Precision
          </Button>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={onSplit}>
          <Scissors /> <span className="hidden sm:inline">Dividir</span>
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDeleteSilences}>
          <Trash2 /> <span className="hidden sm:inline">Silêncios</span>
        </Button>
        <div className="flex shrink-0 items-center gap-2 px-2">
          <ZoomIn className="h-3.5 w-3.5 text-muted-foreground" />
          <Slider
            aria-label="Zoom da timeline"
            min={1}
            max={16}
            step={1}
            value={[zoom]}
            onValueChange={(value) => onZoomChange(value[0] ?? 1)}
            className="w-20 sm:w-28"
          />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2 pl-2">
          <span className="font-mono text-xs text-primary">
            {formatTimecode(playhead, project.fps)}
          </span>
          {mode === "precision" && (
            <input
              aria-label="Tempo em milissegundos"
              type="number"
              min={0}
              step={1}
              className="w-24 rounded-md border bg-background px-2 py-1 font-mono text-[11px] text-foreground"
              value={Math.round(timeToSeconds(playhead) * 1000)}
              onChange={(event) => {
                const value = Number(event.target.value);
                if (Number.isFinite(value)) onSeek(millisecondsToTime(value));
              }}
            />
          )}
          <span className="hidden text-[10px] text-muted-foreground lg:inline">
            {formatMilliseconds(playhead)}
          </span>
        </div>
      </div>
      <div
        ref={scrollRef}
        data-testid="timeline-scroll"
        className="editor-scroll flex-1 overflow-auto"
      >
        <div className="min-w-[720px]" style={{ width: timelineWidth + 120 }}>
          <div className="grid grid-cols-[88px_minmax(0,1fr)] sm:grid-cols-[120px_minmax(0,1fr)]">
            <div
              ref={gutterRef}
              className="sticky left-0 z-20 border-r bg-panel px-2 py-2 text-[10px] text-muted-foreground"
            >
              Tracks
            </div>
            <button
              type="button"
              aria-label="Mover playhead"
              className="relative block h-8 cursor-crosshair overflow-hidden border-b bg-background/40"
              style={{ width: timelineWidth }}
              onClick={seekFromPointer}
            >
              {marks.map((mark) => (
                <span
                  key={`${preciseMarks ? "frame" : "second"}-${mark.index}`}
                  data-testid="timeline-ruler-mark"
                  data-mark-index={mark.index}
                  className="absolute top-0 h-full border-l border-border"
                  style={{ left: mark.position * pixelsPerSecond }}
                >
                  {mark.label && (
                    <span className="ml-1 text-[9px] text-muted-foreground">{mark.label}</span>
                  )}
                </span>
              ))}
              <span
                className="absolute inset-y-0 z-10 w-px bg-primary"
                style={{ left: playheadX }}
              />
            </button>
          </div>
          {project.tracks.map((track) => (
            <div
              key={track.id}
              className="grid grid-cols-[88px_minmax(0,1fr)] sm:grid-cols-[120px_minmax(0,1fr)]"
            >
              <div className="sticky left-0 z-20 flex h-16 items-center border-r bg-panel px-2 text-[11px] font-medium">
                <span className="truncate">{track.name}</span>
              </div>
              <div
                className="timeline-grid relative h-16 border-b"
                style={{ width: timelineWidth }}
                onClick={() => onSelectClip("")}
              >
                {track.clips.map((clip) => {
                  const left = timeToSeconds(clip.start) * pixelsPerSecond;
                  const width = Math.max(24, timeToSeconds(clip.duration) * pixelsPerSecond);
                  const keys = Object.values(clip.channels).flatMap((items) => items ?? []);
                  return (
                    <button
                      type="button"
                      key={clip.id}
                      aria-label={`Clip ${clip.name}`}
                      className={`absolute top-2 h-12 overflow-hidden rounded-sm border border-background/30 px-2 text-left text-[10px] font-medium shadow-sm ${clipClasses[clip.kind]} ${selectedClipId === clip.id ? "ring-2 ring-signal" : ""}`}
                      style={{ left, width }}
                      onClick={(event) => {
                        event.stopPropagation();
                        onSelectClip(clip.id);
                      }}
                    >
                      <span className="block truncate">{clip.name}</span>
                      <span className="mt-1 block text-[9px] opacity-75">
                        {timeToSeconds(clip.duration).toFixed(2)}s
                      </span>
                      {mode === "precision" &&
                        keys
                          .filter((key) => key.active)
                          .map((key) => {
                            const relative =
                              rationalToNumber(rationalSub(key.time, clip.contentStart)) /
                              rationalToNumber(clip.speed);
                            return (
                              <span
                                key={key.id}
                                className="absolute bottom-0 h-1.5 w-1.5 rotate-45 bg-primary-foreground"
                                style={{ left: Math.max(0, relative * pixelsPerSecond) }}
                              />
                            );
                          })}
                    </button>
                  );
                })}
                <div
                  className="pointer-events-none absolute inset-y-0 z-10 w-px bg-primary"
                  style={{ left: playheadX }}
                >
                  <div className="absolute -left-1.5 top-0 h-2 w-3 bg-primary" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
