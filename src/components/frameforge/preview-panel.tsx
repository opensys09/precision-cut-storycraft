import { ChevronLeft, ChevronRight, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FrameForgeProject, MediaAsset, TimelineClip } from "@/lib/frameforge/project";
import {
  formatMilliseconds,
  formatTimecode,
  fpsToNumber,
  rationalToNumber,
  timeToFrame,
  ZERO_TIME,
  type Rational,
} from "@/lib/frameforge/time";

type PreviewPanelProps = {
  project: FrameForgeProject;
  selectedClip: TimelineClip | undefined;
  selectedMedia: MediaAsset | undefined;
  playhead: Rational;
  playing: boolean;
  onTogglePlay: () => void;
  onStep: (delta: number) => void;
  onSeek: (time: Rational) => void;
};

export function PreviewPanel({
  project,
  selectedClip,
  selectedMedia,
  playhead,
  playing,
  onTogglePlay,
  onStep,
  onSeek,
}: PreviewPanelProps) {
  const frame = Math.max(0, Math.floor(rationalToNumber(timeToFrame(playhead, project.fps))));
  return (
    <section className="shrink-0 p-3 sm:p-4" aria-label="Preview">
      <div className="mx-auto w-full max-w-5xl">
        <div className="preview-scene relative aspect-video w-full overflow-hidden rounded-lg border">
          {selectedMedia?.url ? (
            <video
              className="h-full w-full object-contain"
              src={selectedMedia.url}
              controls
              preload="metadata"
            />
          ) : (
            <>
              <div className="preview-grid absolute inset-0 opacity-60" />
              <div className="absolute left-3 top-3 flex gap-2 text-[10px] font-medium tracking-wider text-primary-foreground">
                <span className="rounded bg-background/60 px-2 py-1">PROXY 720P</span>
                <span className="rounded bg-background/60 px-2 py-1">
                  {fpsToNumber(project.fps).toFixed(2)} FPS
                </span>
              </div>
              <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                <p className="text-[10px] font-semibold tracking-[0.5em] text-signal">
                  FRAME / {String(frame).padStart(5, "0")}
                </p>
                <p className="mt-2 text-4xl font-black tracking-tighter text-primary-foreground sm:text-6xl">
                  NEON
                </p>
                <p className="text-2xl font-light tracking-[0.35em] text-primary-foreground sm:text-4xl">
                  CITY
                </p>
                <p className="mt-4 max-w-xs truncate text-xs text-primary-foreground/70">
                  {selectedClip?.name ?? "Selecione um clip"}
                </p>
              </div>
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-[10px] text-primary-foreground/70">
                <span className="truncate">{project.name}</span>
                <span className="shrink-0">1920 × 1080</span>
              </div>
            </>
          )}
        </div>
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
          <div className="min-w-0">
            <p className="font-mono text-sm text-primary">
              {formatTimecode(playhead, project.fps)}
            </p>
            <p className="truncate text-[10px] text-muted-foreground">
              {formatMilliseconds(playhead)}
            </p>
          </div>
          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Ir ao início"
              onClick={() => onSeek(ZERO_TIME)}
            >
              <SkipBack />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Frame anterior"
              onClick={() => onStep(-1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              type="button"
              size="icon"
              aria-label={playing ? "Pausar" : "Reproduzir"}
              onClick={onTogglePlay}
            >
              {playing ? <Pause /> : <Play />}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Próximo frame"
              onClick={() => onStep(1)}
            >
              <ChevronRight />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Ir ao fim"
              onClick={() => onSeek(project.duration)}
            >
              <SkipForward />
            </Button>
          </div>
          <p className="text-right text-[10px] text-muted-foreground">Frame {frame}</p>
        </div>
      </div>
    </section>
  );
}
