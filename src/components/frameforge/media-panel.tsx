import { useRef } from "react";
import { AudioLines, Download, Film, Layers3, Upload, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { FrameForgeProject } from "@/lib/frameforge/project";
import type { MotionPreset } from "@/lib/frameforge/presets";

type MediaPanelProps = {
  project: FrameForgeProject;
  presets: MotionPreset[];
  selectedMediaId: string | undefined;
  onSelectMedia: (mediaId: string) => void;
  onImport: (files: File[]) => void;
  onQueueProxy: () => void;
  onApplyPreset: (presetId: string) => void;
  onExportPresets: () => void;
};

export function MediaPanel({
  project,
  presets,
  selectedMediaId,
  onSelectMedia,
  onImport,
  onQueueProxy,
  onApplyPreset,
  onExportPresets,
}: MediaPanelProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const pending = project.media.filter((asset) => asset.proxy.status !== "ready").length;

  return (
    <div className="p-3">
      <Tabs defaultValue="media" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="media">
            <Layers3 className="mr-1 h-3.5 w-3.5" /> Mídia
          </TabsTrigger>
          <TabsTrigger value="presets">
            <WandSparkles className="mr-1 h-3.5 w-3.5" /> Presets
          </TabsTrigger>
        </TabsList>
        <TabsContent value="media" className="mt-3 space-y-3">
          <input
            ref={fileInput}
            className="hidden"
            type="file"
            accept="video/*,audio/*"
            multiple
            aria-label="Importar mídia"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              if (files.length > 0) onImport(files);
              event.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => fileInput.current?.click()}
          >
            <Upload /> Importar mídia
          </Button>
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>{project.media.length} arquivos</span>
            <span>{pending > 0 ? `${pending} proxy pendente` : "Proxies prontos"}</span>
          </div>
          <div className="space-y-2">
            {project.media.map((asset) => (
              <button
                type="button"
                key={asset.id}
                onClick={() => onSelectMedia(asset.id)}
                className={`w-full rounded-md border p-2 text-left transition-colors hover:bg-accent ${selectedMediaId === asset.id ? "border-primary bg-accent" : "bg-panel-raised"}`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  {asset.kind === "audio" ? (
                    <AudioLines className="h-4 w-4 shrink-0 text-track-audio" />
                  ) : (
                    <Film className="h-4 w-4 shrink-0 text-track-video" />
                  )}
                  <span className="min-w-0 flex-1 truncate text-xs font-medium">{asset.name}</span>
                  <span
                    className={`shrink-0 text-[10px] ${asset.proxy.status === "ready" ? "text-success" : "text-warning"}`}
                  >
                    {asset.proxy.status === "ready"
                      ? "Pronto"
                      : asset.proxy.status === "queued"
                        ? "Na fila"
                        : "Sem proxy"}
                  </span>
                </div>
                <p className="mt-1 truncate text-[10px] text-muted-foreground">
                  {asset.resolution} · {asset.proxy.profile}
                </p>
              </button>
            ))}
          </div>
          {pending > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={onQueueProxy}
            >
              Preparar fila de proxies
            </Button>
          )}
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Preview usa proxy; a exportação final preserva a mídia original. A geração real é
            executada pelo runtime FFmpeg local.
          </p>
        </TabsContent>
        <TabsContent value="presets" className="mt-3 space-y-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            onClick={onExportPresets}
          >
            <Download /> Exportar biblioteca
          </Button>
          <div className="space-y-2">
            {presets.map((preset) => (
              <div key={preset.id} className="rounded-md border bg-panel-raised p-2">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{preset.name}</p>
                    <p className="mt-0.5 line-clamp-2 text-[10px] text-muted-foreground">
                      {preset.description}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="xs"
                    variant="secondary"
                    onClick={() => onApplyPreset(preset.id)}
                  >
                    Aplicar
                  </Button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {preset.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-muted px-1.5 py-0.5 text-[9px] text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
