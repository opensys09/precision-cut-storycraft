import type { AnimatableProperty } from "./keyframes";
import { keyframe } from "./keyframes";
import {
  addCaption,
  addDub,
  contentTimeAtPlayhead,
  findClip,
  queueMissingProxies,
  rippleDeleteSilences,
  updateClip,
  type FrameForgeProject,
} from "./project";
import { applyPresetToChannels, type MotionPreset } from "./presets";
import { rational, seconds, type Rational } from "./time";

export type AssistantOperation =
  | { tool: "project.inspect" }
  | { tool: "preset.apply"; clipId: string; presetId: string }
  | { tool: "timeline.deleteSilences" }
  | { tool: "caption.generate"; start: Rational; text: string }
  | { tool: "dub.create"; language: string }
  | {
      tool: "keyframes.add";
      clipId: string;
      property: AnimatableProperty;
      time: Rational;
      value: number;
    }
  | { tool: "proxy.ensure" }
  | { tool: "render.start" };

export type AssistantPlan = Readonly<{
  id: string;
  summary: string;
  operations: AssistantOperation[];
  requiresConfirmation: boolean;
}>;

export type AssistantContext = Readonly<{
  selectedClipId?: string;
  playhead: Rational;
}>;

export function planAssistantCommand(command: string, context: AssistantContext): AssistantPlan {
  const normalized = command.toLocaleLowerCase("pt-BR");
  const clipId = context.selectedClipId ?? "city";
  const id = `plan-${Date.now()}`;
  if (normalized.includes("silêncio") || normalized.includes("silencio")) {
    return {
      id,
      summary: "Remover silêncios e fechar os espaços na timeline",
      operations: [{ tool: "timeline.deleteSilences" }],
      requiresConfirmation: true,
    };
  }
  if (normalized.includes("punch") || normalized.includes("preset")) {
    return {
      id,
      summary: "Aplicar Punch-In no clip selecionado",
      operations: [{ tool: "preset.apply", clipId, presetId: "punch-in" }],
      requiresConfirmation: true,
    };
  }
  if (normalized.includes("legenda")) {
    return {
      id,
      summary: "Criar uma legenda de três segundos no playhead",
      operations: [{ tool: "caption.generate", start: context.playhead, text: "Legenda gerada" }],
      requiresConfirmation: true,
    };
  }
  if (normalized.includes("dub")) {
    const language = normalized.includes("ingl") ? "EN" : "PT";
    return {
      id,
      summary: `Criar faixa de dublagem ${language} para revisão`,
      operations: [{ tool: "dub.create", language }],
      requiresConfirmation: true,
    };
  }
  if (normalized.includes("keyframe")) {
    return {
      id,
      summary: "Adicionar keyframe de escala no playhead",
      operations: [
        { tool: "keyframes.add", clipId, property: "scale", time: context.playhead, value: 120 },
      ],
      requiresConfirmation: true,
    };
  }
  if (normalized.includes("proxy")) {
    return {
      id,
      summary: "Preparar fila de proxies para as mídias pendentes",
      operations: [{ tool: "proxy.ensure" }],
      requiresConfirmation: true,
    };
  }
  if (normalized.includes("render") || normalized.includes("export")) {
    return {
      id,
      summary: "Solicitar render ao runtime local FFmpeg",
      operations: [{ tool: "render.start" }],
      requiresConfirmation: true,
    };
  }
  return {
    id,
    summary: "Inspecionar o projeto sem alterar a timeline",
    operations: [{ tool: "project.inspect" }],
    requiresConfirmation: false,
  };
}

export function operationLabel(operation: AssistantOperation): string {
  switch (operation.tool) {
    case "preset.apply":
      return `preset.apply → ${operation.presetId}`;
    case "timeline.deleteSilences":
      return "timeline.deleteSilences → ripple";
    case "caption.generate":
      return "caption.generate → 3 s";
    case "dub.create":
      return `dub.create → ${operation.language}`;
    case "keyframes.add":
      return `keyframes.add → ${operation.property}`;
    case "proxy.ensure":
      return "proxy.ensure → fila local";
    case "render.start":
      return "render.start → FFmpeg local";
    case "project.inspect":
      return "project.inspect → somente leitura";
  }
}

export function applyAssistantPlan(
  project: FrameForgeProject,
  plan: AssistantPlan,
  presets: MotionPreset[],
): { project: FrameForgeProject; message: string } {
  let next = project;
  let message = "Nenhuma alteração necessária.";
  for (const operation of plan.operations) {
    switch (operation.tool) {
      case "preset.apply": {
        const preset = presets.find((candidate) => candidate.id === operation.presetId);
        const clip = findClip(next, operation.clipId);
        if (preset && clip) {
          next = updateClip(next, clip.id, (current) => ({
            ...current,
            channels: applyPresetToChannels(
              preset,
              current.channels,
              current.contentStart,
              current.duration,
            ),
          }));
          message = `${preset.name} aplicado a ${clip.name}.`;
        }
        break;
      }
      case "timeline.deleteSilences":
        next = rippleDeleteSilences(next);
        message = "Silêncios removidos com ripple e histórico único.";
        break;
      case "caption.generate":
        next = addCaption(next, operation.start, operation.text);
        message = "Legenda criada na faixa de texto.";
        break;
      case "dub.create":
        next = addDub(next, operation.language);
        message = `Faixa de dublagem ${operation.language} criada para revisão.`;
        break;
      case "keyframes.add": {
        const clip = findClip(next, operation.clipId);
        if (clip) {
          const contentTime = contentTimeAtPlayhead(clip, operation.time);
          next = updateClip(next, clip.id, (current) => ({
            ...current,
            channels: {
              ...current.channels,
              [operation.property]: [
                ...(current.channels[operation.property] ?? []),
                keyframe(
                  `assistant-${operation.property}-${Date.now()}`,
                  contentTime,
                  operation.value,
                  "bezier",
                ),
              ],
            },
          }));
          message = "Keyframe adicionado no tempo de conteúdo do clip.";
        }
        break;
      }
      case "proxy.ensure":
        next = queueMissingProxies(next);
        message = "Fila de proxy preparada; a geração real pertence ao runtime FFmpeg local.";
        break;
      case "render.start":
        message = "Render solicitado; conecte o runtime Rust/FFmpeg para executar a exportação.";
        break;
      case "project.inspect":
        message = `${project.tracks.length} faixas e ${project.media.length} mídias no projeto.`;
        break;
    }
  }
  return { project: next, message };
}

export const ASSISTANT_SUGGESTIONS = [
  "Corte os silêncios",
  "Aplique Punch-In no clip",
  "Crie uma legenda aqui",
  "Dublar em inglês",
];

export const DEFAULT_KEYFRAME_VALUE = rational(120);
export const DEFAULT_CAPTION_DURATION = seconds(3);
