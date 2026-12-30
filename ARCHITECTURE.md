# FrameForge — arquitetura

Última atualização: 2026-12-30 — Interface operável, núcleo de tempo/keyframes e comandos do assistente.

## Overview / Stack

FrameForge é uma aplicação TanStack Start (React 19, TypeScript, Tailwind CSS v4) que funciona como superfície de edição local-first. A rota principal é client-only porque a experiência é centrada em mídia e controles do navegador. O projeto de domínio usa números racionais para tempo e não altera arquivos originais.

A interface está preparada para o runtime desktop Tauri/Rust descrito no plano: `src/lib/frameforge/contract.ts` define comandos, respostas, eventos, revisões e erros. FFmpeg, geração real de proxies e chamadas de provedores não estão simulados como concluídos; ficam atrás dessa integração.

## Routes

| Rota | Arquivo | Renderização | Objetivo |
| --- | --- | --- | --- |
| `/` | `src/routes/index.tsx` | Client-only | Editor FrameForge completo |

## Component Architecture

- `EditorHeader`: nome do projeto, Fast/Pro, salvar projeto e solicitar exportação.
- `MediaPanel`: importação local de arquivos, estado de proxies e biblioteca de motion presets.
- `PreviewPanel`: preview, timecode, milissegundos e transporte por frame.
- `TimelinePanel`: tracks, clips, zoom Normal/Precision, divisão, ripple e entrada de milissegundos.
- `InspectorPanel`: canais animáveis, easing, curva Bézier, valores e criação de presets.
- `AssistantPanel`: comando, plano estruturado, diff textual, confirmação e status.
- `PluginsPanel`: manifestos e configuração não sensível de ElevenLabs, Fish Audio, OpenAI, Grok, Claude e Ollama.
- `FrameForgeEditor`: estado compartilhado e transações da interface.

## Domain Model

| Entidade | Campos principais | Relacionamentos | Persistência |
| --- | --- | --- | --- |
| `FrameForgeProject` | `id`, `name`, `fps`, `duration`, `media`, `tracks` | Contém tracks e mídias | Exportação local JSON |
| `TimelineTrack` | `id`, `name`, `kind`, `clips` | Contém clips | Dentro do projeto |
| `TimelineClip` | `id`, `start`, `duration`, `contentStart`, `speed`, `channels` | Pode referenciar `MediaAsset` | Dentro do projeto |
| `Keyframe` | `time`, `value`, `easing`, `curve`, `active` | Pertence a um canal de clip | Dentro do projeto |
| `MotionPreset` | `id`, `name`, `duration`, `channels`, `tags` | Reutilizável entre clips | Biblioteca exportável JSON |
| `MediaAsset` | `id`, `name`, `kind`, `proxy`, `url?` | Referenciada por clips | URL local apenas na sessão |
| `AssistantPlan` | `summary`, `operations`, `requiresConfirmation` | Produz comandos do projeto | Estado da sessão |

## Business Rules

- Tempo canônico é racional; conversões para pixels e texto são derivadas.
- Trim preserva keyframes e desativa os que ficam fora da região; speed e stretch usam mapeamento explícito.
- Divisão preserva `contentStart` e os canais; remoção de silêncio usa ripple.
- Assistente nunca altera o documento sem plano validado; operações destrutivas exigem confirmação.
- Presets não contêm mídia ou segredos e podem ser exportados sem backend.
- Proxy é o caminho de preview; a mídia original continua sendo a fonte da exportação final.

## Backend Specification

Não há banco ou backend ativo. O MVP atual não exige Lovable Cloud. O runtime desktop futuro deve implementar o contrato `UI ↔ Rust`, o cofre de credenciais do sistema, a fila FFmpeg e os adaptadores de IA. Segredos não devem ser adicionados ao documento do projeto ou ao bundle do navegador.

## Migration Roadmap

1. Implementar shell Tauri/Rust e transporte real dos comandos/eventos.
2. Conectar ingest, proxy, índice de frames e exportação FFmpeg.
3. Ligar adaptadores de IA e dublagem segmentada com revisão.
4. Adicionar autosave em arquivos, histórico persistente e pacotes `.ffp`.
