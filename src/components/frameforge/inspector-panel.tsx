import { useState } from "react";
import { KeyRound, Plus, Save, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { contentTimeAtPlayhead, type TimelineClip } from "@/lib/frameforge/project";
import {
  evaluateKeyframes,
  type AnimatableProperty,
  type Easing,
  type Keyframe,
} from "@/lib/frameforge/keyframes";
import {
  formatMilliseconds,
  rational,
  rationalAdd,
  rationalDiv,
  rationalMul,
  rationalSub,
  rationalToNumber,
  ZERO_TIME,
  type Rational,
} from "@/lib/frameforge/time";
import type { WorkspaceMode } from "./editor-header";

type InspectorPanelProps = {
  clip: TimelineClip | undefined;
  playhead: Rational;
  mode: WorkspaceMode;
  onAddKeyframe: (property: AnimatableProperty, easing: Easing) => void;
  onSavePreset: (name: string, property: AnimatableProperty) => void;
  onApplyPreset: (presetId: string) => void;
};

const propertyLabels: Record<AnimatableProperty, string> = {
  scale: "Escala",
  opacity: "Opacidade",
  positionX: "Posição X",
  positionY: "Posição Y",
  rotation: "Rotação",
  volume: "Volume",
};

function CurveEditor({ clip, keys }: { clip: TimelineClip; keys: Keyframe[] }) {
  const start = clip.contentStart;
  const end = rationalAdd(start, rationalMul(clip.duration, clip.speed));
  const duration = rationalSub(end, start);
  const values = keys.map((key) => key.value);
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 100);
  const range = max - min || 1;
  const point = (time: Rational, value: number) => {
    const x =
      rationalToNumber(duration) === 0
        ? 0
        : rationalToNumber(rationalDiv(rationalSub(time, start), duration)) * 300;
    const y = 108 - ((value - min) / range) * 88;
    return { x, y };
  };
  const samples = Array.from({ length: 41 }, (_, index) => {
    const time = rationalAdd(start, rationalMul(rational(index, 40), duration));
    return point(time, evaluateKeyframes(keys, time));
  });
  const path = samples
    .map(
      (sample, index) => `${index === 0 ? "M" : "L"} ${sample.x.toFixed(2)} ${sample.y.toFixed(2)}`,
    )
    .join(" ");
  return (
    <svg
      viewBox="0 0 300 120"
      className="curve-grid h-32 w-full rounded-md border bg-background/40"
      role="img"
      aria-label="Curva de animação"
    >
      <path d={path} fill="none" stroke="var(--color-primary)" strokeWidth="2" />
      {keys
        .filter((key) => key.active)
        .map((key) => {
          const position = point(key.time, key.value);
          return (
            <circle key={key.id} cx={position.x} cy={position.y} r="4" fill="var(--color-signal)" />
          );
        })}
    </svg>
  );
}

export function InspectorPanel({
  clip,
  playhead,
  mode,
  onAddKeyframe,
  onSavePreset,
  onApplyPreset,
}: InspectorPanelProps) {
  const [property, setProperty] = useState<AnimatableProperty>("scale");
  const [easing, setEasing] = useState<Easing>("bezier");
  const [presetName, setPresetName] = useState("");
  const keys = clip?.channels[property] ?? [];
  const contentTime = clip ? contentTimeAtPlayhead(clip, playhead) : ZERO_TIME;
  const value = keys.length > 0 ? evaluateKeyframes(keys, contentTime) : 100;

  if (!clip) {
    return (
      <div className="rounded-md border bg-panel-raised p-4 text-sm text-muted-foreground">
        Selecione um clip na timeline para editar propriedades.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          Clip selecionado
        </p>
        <h2 className="mt-1 truncate text-sm font-semibold">{clip.name}</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {formatMilliseconds(contentTime)} no conteúdo
        </p>
      </div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="w-full"
        onClick={() => onApplyPreset("punch-in")}
      >
        <WandSparkles /> Aplicar Punch-In
      </Button>
      {mode === "fast" ? (
        <div className="rounded-md border bg-panel-raised p-3 text-xs leading-relaxed text-muted-foreground">
          Fast mantém as decisões essenciais em primeiro plano. Abra Pro para editar canais,
          tangentes e curvas.
        </div>
      ) : (
        <>
          <div className="space-y-2">
            <label className="text-xs font-medium" htmlFor="frameforge-property">
              Propriedade
            </label>
            <Select
              value={property}
              onValueChange={(value) => setProperty(value as AnimatableProperty)}
            >
              <SelectTrigger id="frameforge-property" aria-label="Propriedade animada">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(propertyLabels).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="rounded-md border bg-panel-raised p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">Valor no playhead</span>
              <span className="font-mono text-sm text-signal">{value.toFixed(2)}</span>
            </div>
            <div className="mt-3">
              <CurveEditor clip={clip} keys={keys} />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium" htmlFor="frameforge-easing">
              Easing do próximo segmento
            </label>
            <Select value={easing} onValueChange={(value) => setEasing(value as Easing)}>
              <SelectTrigger id="frameforge-easing" aria-label="Easing">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bezier">Bézier cúbica</SelectItem>
                <SelectItem value="linear">Linear</SelectItem>
                <SelectItem value="ease-in">Ease in</SelectItem>
                <SelectItem value="ease-out">Ease out</SelectItem>
                <SelectItem value="ease-in-out">Ease in-out</SelectItem>
                <SelectItem value="hold">Hold</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="button" className="w-full" onClick={() => onAddKeyframe(property, easing)}>
            <Plus /> Adicionar keyframe
          </Button>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium">
              <KeyRound className="h-3.5 w-3.5 text-primary" /> {keys.length} keyframes
            </div>
            <div className="editor-scroll max-h-32 space-y-1 overflow-y-auto">
              {keys.map((key) => (
                <div
                  key={key.id}
                  className="flex items-center justify-between gap-2 rounded bg-muted px-2 py-1.5 text-[10px]"
                >
                  <span className="font-mono">{formatMilliseconds(key.time)}</span>
                  <span className="text-muted-foreground">{key.easing}</span>
                  <span className="font-mono">{key.value.toFixed(1)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-2 border-t pt-3">
            <label className="text-xs font-medium" htmlFor="preset-name">
              Salvar seleção como preset
            </label>
            <Input
              id="preset-name"
              aria-label="Nome do preset"
              value={presetName}
              onChange={(event) => setPresetName(event.target.value)}
              placeholder="Ex.: Entrada elástica"
            />
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={!presetName.trim() || keys.length === 0}
              onClick={() => {
                onSavePreset(presetName.trim(), property);
                setPresetName("");
              }}
            >
              <Save /> Salvar motion preset
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
