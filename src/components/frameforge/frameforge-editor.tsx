import { useEffect, useState } from "react";
import { EditorHeader, type WorkspaceMode } from "./editor-header";
import { MediaPanel } from "./media-panel";
import { PreviewPanel } from "./preview-panel";
import { TimelinePanel, type TimelineMode } from "./timeline-panel";
import { InspectorPanel } from "./inspector-panel";
import { AssistantPanel } from "./assistant-panel";
import { PluginsPanel, type PluginConfig } from "./plugins-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  applyAssistantPlan,
  planAssistantCommand,
  type AssistantPlan,
} from "@/lib/frameforge/assistant";
import { deliverJson } from "@/lib/frameforge/download";
import {
  evaluateKeyframes,
  keyframe,
  upsertKeyframe,
  type AnimatableProperty,
  type Easing,
} from "@/lib/frameforge/keyframes";
import {
  applyPresetToChannels,
  createDemoPresets,
  createPresetFromKeyframes,
  type MotionPreset,
} from "@/lib/frameforge/presets";
import {
  addCaption,
  contentTimeAtPlayhead,
  createDemoProject,
  findClip,
  importMedia,
  queueMissingProxies,
  rippleDeleteSilences,
  splitClipAt,
  updateClip,
  type FrameForgeProject,
} from "@/lib/frameforge/project";
import {
  clampTime,
  fpsToNumber,
  frameToTime,
  rationalToNumber,
  seconds,
  timeToFrame,
  timeToSeconds,
  ZERO_TIME,
  type Rational,
} from "@/lib/frameforge/time";
import { createId } from "@/lib/frameforge/id";

export function FrameForgeEditor() {
  const [project, setProject] = useState<FrameForgeProject>(createDemoProject);
  const [presets, setPresets] = useState<MotionPreset[]>(createDemoPresets);
  const [selectedClipId, setSelectedClipId] = useState("city");
  const [selectedMediaId, setSelectedMediaId] = useState<string>();
  const [playhead, setPlayhead] = useState<Rational>(seconds(4));
  const [playing, setPlaying] = useState(false);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("pro");
  const [timelineMode, setTimelineMode] = useState<TimelineMode>("precision");
  const [zoom, setZoom] = useState(4);
  const [pendingPlan, setPendingPlan] = useState<AssistantPlan>();
  const [message, setMessage] = useState(
    "Projeto local pronto. Selecione um clip ou descreva uma edição.",
  );
  const [rightTab, setRightTab] = useState("inspector");
  const [configuredPlugins, setConfiguredPlugins] = useState<Record<string, PluginConfig>>({});

  const selectedClip = findClip(project, selectedClipId);
  const selectedMedia =
    project.media.find((asset) => asset.id === selectedMediaId) ?? project.media[0];

  useEffect(() => {
    if (!playing) return;
    const fps = fpsToNumber(project.fps);
    const totalFrames = Math.floor(timeToSeconds(project.duration) * fps);
    const currentFrame = Math.round(rationalToNumber(timeToFrame(playhead, project.fps)));
    if (currentFrame >= totalFrames) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(
      () => setPlayhead(frameToTime(currentFrame + 1, project.fps)),
      1000 / fps,
    );
    return () => window.clearTimeout(timer);
  }, [playing, playhead, project.duration, project.fps]);

  function seek(time: Rational) {
    setPlaying(false);
    setPlayhead(clampTime(time, ZERO_TIME, project.duration));
  }

  function stepFrame(delta: number) {
    const current = Math.round(rationalToNumber(timeToFrame(playhead, project.fps)));
    const total = Math.floor(timeToSeconds(project.duration) * fpsToNumber(project.fps));
    seek(frameToTime(Math.max(0, Math.min(total, current + delta)), project.fps));
  }

  function addKeyframe(property: AnimatableProperty, easing: Easing) {
    if (!selectedClip) return;
    const contentTime = contentTimeAtPlayhead(selectedClip, playhead);
    const existing = selectedClip.channels[property] ?? [];
    const value = existing.length > 0 ? evaluateKeyframes(existing, contentTime) : 100;
    const next = keyframe(createId("key"), contentTime, value, easing);
    setProject((current) =>
      updateClip(current, selectedClip.id, (clip) => ({
        ...clip,
        channels: {
          ...clip.channels,
          [property]: upsertKeyframe(clip.channels[property] ?? [], next),
        },
      })),
    );
    setMessage(`Keyframe de ${property} adicionado em ${timeToSeconds(contentTime).toFixed(3)} s.`);
  }

  function savePreset(name: string, property: AnimatableProperty) {
    if (!selectedClip) return;
    const keys = selectedClip.channels[property] ?? [];
    const preset = createPresetFromKeyframes(createId("preset"), name, property, keys);
    setPresets((current) => [...current, preset]);
    setMessage(`${name} salvo na biblioteca local de motion presets.`);
  }

  function applyPreset(presetId: string) {
    const preset = presets.find((candidate) => candidate.id === presetId);
    if (!preset || !selectedClip) return;
    setProject((current) =>
      updateClip(current, selectedClip.id, (clip) => ({
        ...clip,
        channels: applyPresetToChannels(preset, clip.channels, clip.contentStart, clip.duration),
      })),
    );
    setMessage(`${preset.name} aplicado a ${selectedClip.name}.`);
  }

  function runAssistant(command: string) {
    const plan = planAssistantCommand(command, { selectedClipId, playhead });
    if (plan.requiresConfirmation) {
      setPendingPlan(plan);
      setRightTab("assistant");
      return;
    }
    const result = applyAssistantPlan(project, plan, presets);
    setProject(result.project);
    setMessage(result.message);
  }

  function confirmPlan() {
    if (!pendingPlan) return;
    const result = applyAssistantPlan(project, pendingPlan, presets);
    setProject(result.project);
    setMessage(result.message);
    setPendingPlan(undefined);
  }

  function splitSelected() {
    const next = splitClipAt(project, selectedClipId, playhead);
    if (next !== project) {
      setProject(next);
      setMessage("Clip dividido no playhead; keyframes preservados por tempo de conteúdo.");
    } else setMessage("Posicione o playhead dentro de um clip para dividir.");
  }

  function deleteSilences() {
    setProject((current) => rippleDeleteSilences(current));
    setMessage("Silêncios removidos com ripple.");
  }

  function importFiles(files: File[]) {
    const next = importMedia(project, files);
    setProject(next);
    const first = next.media[next.media.length - files.length];
    if (first) setSelectedMediaId(first.id);
    setMessage(
      `${files.length} arquivo(s) importado(s). Prepare o proxy para editar com desempenho.`,
    );
  }

  function saveProject() {
    deliverJson(
      { format: "frameforge-project", version: 1, project },
      "frameforge-project.ffp.json",
    );
    setMessage("Projeto exportado como JSON local; nenhuma mídia foi incorporada.");
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background text-foreground xl:h-[100dvh] xl:overflow-hidden">
      <EditorHeader
        projectName={project.name}
        mode={workspaceMode}
        onModeChange={setWorkspaceMode}
        onSaveProject={saveProject}
        onRender={() => runAssistant("render")}
      />
      <main className="grid min-h-0 flex-1 grid-cols-1 xl:grid-cols-[240px_minmax(0,1fr)_320px]">
        <aside className="order-2 min-w-0 border-t bg-panel xl:order-1 xl:overflow-y-auto xl:border-r xl:border-t-0">
          <MediaPanel
            project={project}
            presets={presets}
            selectedMediaId={selectedMedia?.id}
            onSelectMedia={setSelectedMediaId}
            onImport={importFiles}
            onQueueProxy={() => {
              setProject((current) => queueMissingProxies(current));
              setMessage("Fila de proxy preparada para o runtime FFmpeg local.");
            }}
            onApplyPreset={applyPreset}
            onExportPresets={() =>
              deliverJson(
                { format: "frameforge-presets", version: 1, presets },
                "frameforge-presets.json",
              )
            }
          />
        </aside>
        <section className="order-1 flex min-w-0 flex-col xl:order-2 xl:min-h-0">
          <PreviewPanel
            project={project}
            selectedClip={selectedClip}
            selectedMedia={selectedMedia}
            playhead={playhead}
            playing={playing}
            onTogglePlay={() => setPlaying((current) => !current)}
            onStep={stepFrame}
            onSeek={seek}
          />
          <TimelinePanel
            project={project}
            selectedClipId={selectedClipId}
            playhead={playhead}
            mode={timelineMode}
            zoom={zoom}
            onModeChange={setTimelineMode}
            onZoomChange={setZoom}
            onSelectClip={(clipId) => {
              if (clipId) setSelectedClipId(clipId);
            }}
            onSeek={seek}
            onSplit={splitSelected}
            onDeleteSilences={deleteSilences}
          />
        </section>
        <aside className="order-3 min-w-0 border-t bg-panel xl:border-l xl:border-t-0 xl:overflow-hidden">
          <Tabs value={rightTab} onValueChange={setRightTab} className="flex h-full flex-col">
            <TabsList className="mx-3 mt-3 grid shrink-0 grid-cols-3">
              <TabsTrigger value="inspector">Inspector</TabsTrigger>
              <TabsTrigger value="assistant">Assistente</TabsTrigger>
              <TabsTrigger value="plugins">Plugins</TabsTrigger>
            </TabsList>
            <TabsContent
              value="inspector"
              className="editor-scroll mt-0 flex-1 p-3 xl:overflow-y-auto"
            >
              <InspectorPanel
                clip={selectedClip}
                playhead={playhead}
                mode={workspaceMode}
                onAddKeyframe={addKeyframe}
                onSavePreset={savePreset}
                onApplyPreset={applyPreset}
              />
            </TabsContent>
            <TabsContent
              value="assistant"
              className="editor-scroll mt-0 flex-1 p-3 xl:overflow-y-auto"
            >
              <AssistantPanel
                pendingPlan={pendingPlan}
                message={message}
                onPlan={runAssistant}
                onConfirm={confirmPlan}
                onCancel={() => setPendingPlan(undefined)}
              />
            </TabsContent>
            <TabsContent
              value="plugins"
              className="editor-scroll mt-0 flex-1 p-3 xl:overflow-y-auto"
            >
              <PluginsPanel
                configured={configuredPlugins}
                onConfigure={(pluginId, config) => {
                  setConfiguredPlugins((current) => ({ ...current, [pluginId]: config }));
                  setMessage(
                    "Configuração do conector salva nesta sessão; segredos permanecem fora do projeto.",
                  );
                }}
              />
            </TabsContent>
          </Tabs>
        </aside>
      </main>
      <footer className="flex shrink-0 items-center justify-between gap-3 border-t bg-panel px-3 py-2 text-[10px] text-muted-foreground">
        <span className="truncate">
          Tempo racional · {fpsToNumber(project.fps).toFixed(2)} fps · cache de proxy ativo
        </span>
        <span className="shrink-0">Runtime Rust/FFmpeg: integração local</span>
      </footer>
    </div>
  );
}
