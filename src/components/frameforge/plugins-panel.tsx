import { useState } from "react";
import { Cable, Check, Cpu, PlugZap } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PLUGIN_MANIFESTS, type PluginManifest } from "@/lib/frameforge/plugins";

export type PluginConfig = { endpoint: string; model: string };

type PluginsPanelProps = {
  configured: Record<string, PluginConfig>;
  onConfigure: (pluginId: string, config: PluginConfig) => void;
};

export function PluginsPanel({ configured, onConfigure }: PluginsPanelProps) {
  const [selected, setSelected] = useState<PluginManifest>();
  const [endpoint, setEndpoint] = useState("");
  const [model, setModel] = useState("");

  function open(plugin: PluginManifest) {
    setSelected(plugin);
    setEndpoint(configured[plugin.id]?.endpoint ?? (plugin.local ? "http://localhost:11434" : ""));
    setModel(configured[plugin.id]?.model ?? "");
  }

  return (
    <div className="space-y-3">
      <div className="rounded-md border bg-panel-raised p-3 text-xs leading-relaxed text-muted-foreground">
        <div className="flex items-center gap-2 font-medium text-foreground">
          <PlugZap className="h-4 w-4 text-primary" /> Plugins modulares
        </div>
        <p className="mt-2">
          Cada conector declara capacidades e permissões. A UI não envia mídia nem armazena chaves.
        </p>
      </div>
      {PLUGIN_MANIFESTS.map((plugin) => {
        const isConfigured = Boolean(configured[plugin.id]);
        return (
          <div key={plugin.id} className="rounded-md border bg-panel-raised p-3">
            <div className="flex min-w-0 items-start gap-2">
              {plugin.local ? (
                <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-signal" />
              ) : (
                <Cable className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-xs font-medium">{plugin.name}</p>
                  {isConfigured && <Check className="h-3.5 w-3.5 shrink-0 text-success" />}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  {plugin.description}
                </p>
              </div>
              <Button type="button" variant="ghost" size="xs" onClick={() => open(plugin)}>
                {isConfigured ? "Editar" : "Configurar"}
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {plugin.capabilities.map((capability) => (
                <span
                  key={capability}
                  className="rounded bg-muted px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground"
                >
                  {capability}
                </span>
              ))}
            </div>
          </div>
        );
      })}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(undefined);
        }}
      >
        <DialogContent className="max-h-[85vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Configurar {selected?.name}</DialogTitle>
            <DialogDescription>
              Configuração não sensível do adaptador. Chaves ficam no cofre do sistema no runtime
              desktop.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <label className="text-xs font-medium" htmlFor="plugin-endpoint">
              Endpoint
            </label>
            <Input
              id="plugin-endpoint"
              value={endpoint}
              onChange={(event) => setEndpoint(event.target.value)}
              placeholder={selected?.local ? "http://localhost:11434" : "https://..."}
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium" htmlFor="plugin-model">
              Modelo
            </label>
            <Input
              id="plugin-model"
              value={model}
              onChange={(event) => setModel(event.target.value)}
              placeholder="Nome do modelo"
            />
          </div>
          <Button
            type="button"
            className="w-full"
            onClick={() => {
              if (selected) onConfigure(selected.id, { endpoint, model });
              setSelected(undefined);
            }}
          >
            Salvar configuração
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
