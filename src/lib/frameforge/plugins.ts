export type PluginCapability = "llm" | "transcribe" | "translate" | "tts" | "dub" | "analyze";

export type PluginManifest = Readonly<{
  id: string;
  name: string;
  vendor: string;
  capabilities: PluginCapability[];
  local: boolean;
  description: string;
}>;

export const PLUGIN_MANIFESTS: PluginManifest[] = [
  {
    id: "elevenlabs",
    name: "ElevenLabs",
    vendor: "ElevenLabs",
    capabilities: ["tts", "dub"],
    local: false,
    description: "Vozes e dublagem por segmentos.",
  },
  {
    id: "fish-audio",
    name: "Fish Audio",
    vendor: "Fish Audio",
    capabilities: ["tts", "dub"],
    local: false,
    description: "Síntese de voz com sincronização revisável.",
  },
  {
    id: "openai",
    name: "OpenAI",
    vendor: "OpenAI",
    capabilities: ["llm", "analyze"],
    local: false,
    description: "Planejamento de edição e análise de contexto.",
  },
  {
    id: "grok",
    name: "Grok",
    vendor: "xAI",
    capabilities: ["llm", "analyze"],
    local: false,
    description: "Comandos de linguagem natural via adaptador.",
  },
  {
    id: "claude",
    name: "Claude",
    vendor: "Anthropic",
    capabilities: ["llm", "analyze"],
    local: false,
    description: "Planos estruturados e revisão de operações.",
  },
  {
    id: "ollama",
    name: "Ollama",
    vendor: "Local",
    capabilities: ["llm", "analyze"],
    local: true,
    description: "Modelos locais sem envio de mídia.",
  },
];
