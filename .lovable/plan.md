# FrameForge — especificação

## 1. Visão e plataforma

FrameForge será um editor **desktop, local-first**, com visual inspirado no CapCut e precisão profissional. A interface usará React/TypeScript dentro de um shell Tauri; o núcleo Rust coordenará arquivos, tarefas e plugins, e o FFmpeg fará decodificação, proxies e renderização.

A interface usa tecnologia web sem concentrar nela o trabalho pesado. O desktop terá acesso direto a arquivos, codecs, processos e aceleração de hardware. Nuvem e colaboração serão opcionais.

Princípios: edição e exportação funcionam offline; preview e render compartilham o avaliador de animação; toda alteração manual ou de IA é transacional e reversível; mídia original nunca é modificada; envio a provedores exige ação explícita.

## 2. Arquitetura técnica

```text
UI React (Fast/Pro)
   │ comandos tipados │ eventos de progresso
   ▼
Command Bus ─► Project Store ─► autosave/histórico
   │                │
   ▼                ▼
Timeline Engine   Plugin Host ─► ElevenLabs/Fish Audio/LLMs/Ollama
   │
   ▼
Preview Engine ─► Proxy Cache + Frame Index + Waveforms
   │
   ▼
FFmpeg Job Runner ─► fila local ─► renders e caches
```

Módulos:
- **Desktop Shell:** janelas, menus, arquivos e ponte nativa.
- **Project Store:** documento versionado, seleção, histórico, autosave atômico e recuperação.
- **Timeline Engine:** faixas, clips, cortes, transições, markers, comandos e validação.
- **Media Engine:** ingest, hash, metadados, proxies, thumbnails, ondas e índice de frames.
- **Preview Engine:** composição, cache, qualidade adaptativa e transporte.
- **Render Engine:** grafo FFmpeg, fila, progresso, cancelamento e retomada por segmentos quando possível.
- **Plugin Host:** manifestos, permissões, credenciais e isolamento.
- **AI Orchestrator:** contexto, planos, validação, diff e telemetria local.

Projeto: `project.ffp` em JSON versionado; `cache/` reconstruível; `renders/`; `autosave/`. Credenciais ficam no cofre do sistema operacional.

### Contrato UI ↔ Rust

- **Transporte:** comandos Tauri tipados para requisições e eventos para progresso/mudanças. Controle usa JSON versionado; frames e áudio grandes usam canal binário/memória compartilhada, nunca base64 em JSON.
- **Requisição:** `{ apiVersion, commandId, projectId, baseRevision, payload }`. `commandId` garante idempotência; `baseRevision` impede sobrescrever uma revisão mais recente.
- **Resposta:** `{ ok, revision, result }` ou `{ ok:false, error:{ code, message, retryable } }`. A UI trata erros por código, sem interpretar texto.
- **Comandos iniciais:** `project.open/save`, `media.import`, `proxy.ensure`, `timeline.execute`, `preview.seek`, `render.start/cancel`, `ai.plan/apply`, `plugin.configure`.
- **Eventos:** `project.changed`, `proxy.progress`, `render.progress`, `preview.ready`, `plugin.status`; todos com `projectId`, `revision` e `jobId` quando aplicável.
- A UI não acessa processos ou filesystem diretamente. Cancelamento usa `jobId`; conflitos de revisão exigem recarregar o estado e reaplicar o comando.

## 3. Timeline e precisão

O tempo canônico usa inteiros em **base racional por sequência**, não floats. `timeBase` e `frameRate` preservam 23,976, 29,97 e 59,94 fps com frações como 1001/24000 e 1001/30000. Conversões entre frame, segundos e milissegundos usam aritmética racional; arredondamento só na exibição.

**Normal:** faixas de vídeo, áudio, texto e efeitos; snapping, ripple, slip, slide, split, trim, transições e markers.

**Precision:** zoom até um frame; playhead com frame, timecode e milissegundos; stepping anterior/próximo; snapping configurável; keyframes por canal; editor de curvas; valor no playhead e antes/depois.

## 4. Keyframes, retiming e presets

Canais independentes: posição X/Y, escala, rotação, opacidade, volume, crop e parâmetros de efeitos. Keyframe contém tempo racional, valor, interpolação e tangentes. Interpolações: hold, linear, ease-in/out/in-out e Bézier cúbica.

O avaliador é compartilhado entre preview e render. O editor permite adicionar, mover, copiar, alinhar e escalar keyframes, espelhar tangentes e converter interpolação.

**Retiming:**
- **Trim:** preserva os tempos de conteúdo; keyframes fora da nova região ficam inativos, sem deslocar os demais.
- **Mudança de velocidade:** `tTimeline = clipStart + (tContent - contentStart) / speed`; todos os keyframes do clip seguem esse mapeamento.
- **Retime explícito:** estica/comprime apenas a seleção entre âncoras, proporcionalmente; tangentes horizontais recebem o mesmo fator e os valores não mudam.
- Com snap ativo, o destino vai ao frame mais próximo; sem snap, preserva ticks racionais. Operações são transacionais e reversíveis.

**Presets:** o usuário seleciona canais e intervalo, define nome, tags e parâmetros e salva. O preset guarda curvas e duração relativa, sem mídia ou segredos. Ao aplicar, tempos são normalizados ao destino; duração pode ser preservada ou redimensionada; valores podem ser absolutos ou relativos. São versionados e importáveis/exportáveis em JSON.

## 5. Plugins de IA e dublagem

Manifesto com `id`, versão, capacidades, permissões, configuração e adaptador. Capacidades: `llm`, `transcribe`, `translate`, `tts`, `dub` e `analyze`.

- **ElevenLabs/Fish Audio:** voz e dublagem por segmento, com seleção de voz/modelo e metadados.
- **Conector genérico:** endpoint, modelo, cabeçalhos e autenticação; adaptadores OpenAI, Grok e Claude, Ollama local e modo HTTP para APIs compatíveis.
- **Segurança:** permissões de seleção, projeto, rede e arquivos; shell arbitrário bloqueado.

Dublagem: detectar/transcrever falas com timestamps; traduzir opcionalmente; gerar voz por segmento; alinhar ao original com pausas e velocidade dentro de limites; criar faixa com ducking; marcar baixa confiança; permitir refazer apenas um segmento.

## 6. Assistente de linguagem natural

Fluxo: capturar comando, seleção e playhead; modelo devolve plano estruturado; orquestrador valida esquema, permissões e referências; UI mostra diff e custos conhecidos; confirmação executa uma transação; um único desfazer reverte. Ações destrutivas e chamadas pagas sempre exigem confirmação.

**Ferramentas iniciais:**
- Leitura: `project.inspect`, `selection.get`, `media.analyze`, `preset.list`.
- Timeline: `timeline.split`, `trim`, `rippleDelete`, `moveClip`, `deleteSilences`, `addTrack`.
- Texto/áudio: `caption.generate`, `caption.edit`, `dub.create`, `dub.retimeSegment`.
- Animação: `keyframes.add`, `keyframes.retime`, `preset.apply`.
- Saída: `proxy.ensure`, `render.start`; `history.undo` apenas mediante confirmação.

Fast oferece ações guiadas; Pro expõe plano, parâmetros e logs.

## 7. Fast e Pro

Mesmo documento e motor, sem conversão.
- **Fast:** memes, legendas, cortes rápidos, presets, proporções sociais e controles reduzidos.
- **Pro:** sequências múltiplas, curvas, áudio fino, escopos, proxies, plugins e exportação avançada.

## 8. Proxy e cache como caminho crítico

No import, gerar hash e metadados e enfileirar proxy antes de liberar edição pesada. Padrão: 720p com GOP curto; Precision pode gerar proxy intraframe. Criar índice de timestamps, thumbnails e waveform; priorizar mídia visível e região do playhead.

Chave de cache: `mediaHash + proxyProfile + codec/settings + engineVersion`. Cache tem limite configurável, evicção LRU e invalidação por versão. Preview usa proxy; exportação final usa original, salvo modo rascunho explícito. A UI mostra estado do proxy e nunca bloqueia a abertura do projeto.

## 9. Estrutura de pastas

```text
frameforge/
  apps/desktop/          # Tauri e ponte nativa
  apps/ui/               # React, Fast/Pro e timeline
  packages/
    time/ project/ timeline/ keyframes/ presets/
    media/ preview/ render/ plugins/ ai/
  plugins/
    elevenlabs/ fish-audio/ generic-http/
    llm-openai/ llm-grok/ llm-claude/ llm-ollama/
  workers/ffmpeg/ workers/ai/
  tests/time/ tests/timeline/ tests/keyframes/
  tests/render/ tests/plugins/
```

## 10. MVP e roadmap

**MVP:** projeto local e autosave; cortes, trims, faixas, texto e transições; proxy, preview e exportação H.264/MP4; Normal/Precision; keyframes, Bézier, retiming e presets; Fast/Pro; assistente com as ferramentas iniciais; ElevenLabs, Fish Audio, Ollama e conector genérico; dublagem segmentada revisável.

**Roadmap:** 1) efeitos GPU, cor, máscaras e tracking; 2) multicam e mais formatos; 3) diarização e sincronia por palavra; 4) marketplace e presets compartilháveis; 5) render remoto e colaboração opcionais.

## 11. Riscos e mitigação

- **Codecs/seeking:** índice de timestamps, WebCodecs quando suportado e fallback FFmpeg.
- **4K/efeitos:** proxies, cache por hash, qualidade adaptativa, limites de memória e fila cancelável.
- **Deriva temporal:** tempo racional, Frame Clock único e testes de ida/volta.
- **Preview ≠ render:** avaliador compartilhado e frames de referência.
- **IA incorreta:** ferramentas estruturadas, validação, diff, confirmação e desfazer.
- **Provedores:** consentimento, cofre de credenciais, cache, timeouts e adaptadores substituíveis.
- **Dublagem:** limites de time-stretch, confiança e revisão por segmento.
- **Plugins/GPU:** permissões mínimas, isolamento, fallback CPU e testes multiplataforma.
- **Projeto/codecs:** escrita atômica, snapshots, migrações e builds FFmpeg com licenças revisadas.

## 12. Critérios de aceite do MVP

- Cortar no frame escolhido em 23,976, 29,97 e 59,94 fps.
- Reaplicar preset com a mesma curva e retiming reversível.
- Editar/exportar offline sem alterar originais.
- Aplicar comando do assistente com diff, confirmação e desfazer único.
- Revisar dublagem e substituir apenas um segmento.
- Alternar Fast/Pro sem perder dados ou precisão.
