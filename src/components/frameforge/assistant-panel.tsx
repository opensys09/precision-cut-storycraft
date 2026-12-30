import { useState } from "react";
import { Check, ClipboardList, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  ASSISTANT_SUGGESTIONS,
  operationLabel,
  type AssistantPlan,
} from "@/lib/frameforge/assistant";

type AssistantPanelProps = {
  pendingPlan: AssistantPlan | undefined;
  message: string;
  onPlan: (command: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
};

export function AssistantPanel({
  pendingPlan,
  message,
  onPlan,
  onConfirm,
  onCancel,
}: AssistantPanelProps) {
  const [command, setCommand] = useState("");
  function submit() {
    if (!command.trim()) return;
    onPlan(command.trim());
    setCommand("");
  }
  return (
    <div className="space-y-4">
      <div className="rounded-md border bg-panel-raised p-3">
        <div className="flex items-center gap-2 text-xs font-medium">
          <Sparkles className="h-4 w-4 text-primary" /> Assistente de edição
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Descreva uma mudança. O plano é validado antes de tocar na timeline.
        </p>
        <Textarea
          aria-label="Comando do assistente"
          className="mt-3 min-h-20 resize-none bg-background"
          placeholder="Ex.: corte os silêncios e aplique Punch-In"
          value={command}
          onChange={(event) => setCommand(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              submit();
            }
          }}
        />
        <Button type="button" className="mt-2 w-full" onClick={submit} disabled={!command.trim()}>
          <Sparkles /> Planejar edição
        </Button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {ASSISTANT_SUGGESTIONS.map((suggestion) => (
          <Button
            key={suggestion}
            type="button"
            variant="outline"
            size="xs"
            onClick={() => onPlan(suggestion)}
          >
            {suggestion}
          </Button>
        ))}
      </div>
      {pendingPlan && (
        <div className="rounded-md border border-primary/60 bg-accent/40 p-3">
          <div className="flex items-start gap-2">
            <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-xs font-medium">Revisar plano</p>
              <p className="mt-1 text-xs text-muted-foreground">{pendingPlan.summary}</p>
            </div>
          </div>
          <div className="mt-3 space-y-1">
            {pendingPlan.operations.map((operation, index) => (
              <div
                key={`${operation.tool}-${index}`}
                className="rounded bg-background/60 px-2 py-1.5 font-mono text-[10px] text-signal"
              >
                {operationLabel(operation)}
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <Button type="button" size="sm" className="min-w-0 flex-1" onClick={onConfirm}>
              <Check /> Aplicar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label="Cancelar plano"
              onClick={onCancel}
            >
              <X />
            </Button>
          </div>
        </div>
      )}
      {message && (
        <p
          role="status"
          className="rounded-md bg-muted p-3 text-xs leading-relaxed text-muted-foreground"
        >
          {message}
        </p>
      )}
      <div className="text-[11px] leading-relaxed text-muted-foreground">
        Comandos destrutivos e chamadas pagas exigem confirmação. Cada plano aplicado entra no
        histórico como uma única operação.
      </div>
    </div>
  );
}
