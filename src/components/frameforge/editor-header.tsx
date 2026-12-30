import { Clapperboard, Download, Save, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export type WorkspaceMode = "fast" | "pro";

type EditorHeaderProps = {
  projectName: string;
  mode: WorkspaceMode;
  onModeChange: (mode: WorkspaceMode) => void;
  onSaveProject: () => void;
  onRender: () => void;
};

export function EditorHeader({
  projectName,
  mode,
  onModeChange,
  onSaveProject,
  onRender,
}: EditorHeaderProps) {
  return (
    <header className="grid h-14 shrink-0 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 border-b bg-panel px-3 sm:px-4">
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Clapperboard className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-[0.18em] text-primary">FRAMEFORGE</p>
          <h1 className="truncate text-xs text-muted-foreground sm:text-sm">{projectName}</h1>
        </div>
      </div>
      <div
        className="flex shrink-0 items-center rounded-md bg-muted p-1"
        aria-label="Modo de trabalho"
      >
        <Button
          type="button"
          size="xs"
          variant={mode === "fast" ? "default" : "ghost"}
          aria-pressed={mode === "fast"}
          onClick={() => onModeChange("fast")}
        >
          <Sparkles className="h-3 w-3" /> Fast
        </Button>
        <Button
          type="button"
          size="xs"
          variant={mode === "pro" ? "default" : "ghost"}
          aria-pressed={mode === "pro"}
          onClick={() => onModeChange("pro")}
        >
          Pro
        </Button>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Salvar projeto"
          onClick={onSaveProject}
        >
          <Save />
        </Button>
        <Button type="button" size="sm" onClick={onRender} aria-label="Exportar vídeo">
          <Download /> <span className="hidden md:inline">Exportar</span>
        </Button>
      </div>
    </header>
  );
}
