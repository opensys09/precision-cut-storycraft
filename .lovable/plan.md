# FrameForge — especificação completa

## 1. Visão e plataforma

FrameForge será um editor de vídeo **desktop, local-first**, com interface inspirada no CapCut e precisão profissional. A interface usará React/TypeScript dentro de um shell Tauri; um núcleo local em Rust coordenará arquivos, tarefas e plugins, e o FFmpeg fará decodificação, proxies e renderização.

A tecnologia web será usada na interface, mas não ficará sozinha responsável pelo trabalho pesado. O aplicativo desktop terá acesso direto a arquivos, codecs, processos e aceleração de hardware. Nuvem e colaboração serão extensões opcionais.

Princípios:
- Edição e exportação funcionam sem internet; apenas conectores externos exigem rede.
- Preview e exportação compartilham timeline e avaliador de animação.
- Toda alteração manual ou de IA usa comandos transacionais com desfazer/refazer.
- A mídia original nunca é modificada; nenhum conteúdo é enviado a provedores sem ação explícita.

## 2. Arquitetura técnica

```text
Interface React (Fast/Pro)
        │ comandos e consultas
        ▼
Command Bus ──► Project Store ──► autosave e histórico
        │              │
        ▼              ▼
Timeline Engine   Plugin Host de IA
        │              │
        ▼              ▼
Preview Engine    ElevenLabs / Fish Audio / LLMs / Ollama
        │
        ├──► Proxy Cache + Frame Index + Waveforms
        ▼
FFmpeg Job Runner ──► fila local ──► exportações e caches
```

Módulos:
- **Desktop Shell:** janelas, menus, arquivos e ponte segura com o núcleo local.
- **Project Store:** documento versionado, seleção, histórico, autosave atômico e recuperação.
- **Timeline Engine:** faixas, clips, cortes, transições, markers, comandos e validação.
- **Media Engine:** mídia, hash, metadados, proxies, thumbnails, ondas e índice de frames.
- **Preview Engine:** composição, cache de frames/efeitos, qualidade adaptativa e transporte.
- **Render Engine:** grafo FFmpeg, fila, prioridades, progresso, cancelamento e retomada por segmentos quando possível.
- **Plugin Host:** manifestos, permissões, adaptadores, credenciais e execução isolada.
- **AI Orchestrator:** contexto, planos de comandos, validação, diff e telemetria local.

Formato do projeto:
- `project.ffp`: JSON versionado com sequências, clips, efeitos, keyframes, presets e referências.
- `cache/`: proxies e índices reconstruíveis; `renders/`: exportações; `autosave/`: snapshots.
- Credenciais ficam no cofre do sistema operacional, nunca no projeto.

## 3. Timeline e precisão

O tempo canônico usa inteiros em uma **base racional por sequência**, não floats. Cada sequência define `timeBase` e `frameRate`; 23,976, 29,97 e 59,94 fps preservam frações como 1001/24000 e 1001/30000. Conversões entre frames, segundos e milissegundos usam aritmética racional, com arredondamento apenas na exibição.

**Modo Normal:** faixas de vídeo, áudio, texto e efeitos; snapping, ripple, slip, slide, split, trim, transições, seleção múltipla e markers.

**Modo Precision:**
- Zoom até um frame, playhead com `frame N`, timecode e milissegundos; anterior/próximo frame.
- Snapping configurável, keyframes por canal e editor de curvas com handles.
- Valor no playhead, antes/depois e stepping de áudio por amostra quando aplicável.

## 4. Keyframes e motion presets

Propriedades animáveis têm canais independentes: posição X/Y, escala, rotação, opacidade, volume, crop e parâmetros de efeitos. Cada keyframe contém tempo racional, valor, interpolação e tangentes. Interpolações: hold, linear, ease-in, ease-out, ease-in-out e Bézier cúbica personalizada.

O avaliador de curvas é compartilhado pelo preview e pelo Render Engine. O editor permite adicionar, mover, copiar, alinhar e escalar keyframes, espelhar tangentes e converter interpolação. Retiming de clips remapeia keyframes sem perder precisão.

**Criar preset:** selecionar canais e intervalo, definir nome, tags e parâmetros expostos e salvar na biblioteca. O preset guarda canais, curvas e duração relativa, sem mídia ou segredos.

**Aplicar:** tempos são normalizados ao intervalo escolhido; a duração pode ser preservada ou redimensionada. Valores podem ser absolutos ou relativos ao estado inicial. Presets são versionados, duplicáveis e importáveis/exportáveis em JSON.

## 5. Plugins de IA e dublagem

O manifesto declara `id`, versão, capacidades, permissões, configuração e adaptador. Capacidades iniciais: `llm`, `transcribe`, `translate`, `tts`, `dub` e `analyze`.

- **ElevenLabs e Fish Audio:** voz e dublagem, seleção de voz/modelo, geração por segmento e áudio com metadados.
- **Conector genérico:** endpoint, modelo, cabeçalhos e autenticação configuráveis; adaptadores para OpenAI, Grok e Claude, endpoint local para Ollama e modo HTTP genérico para APIs compatíveis.
- **Segurança:** acesso declarado a seleção, projeto, rede e arquivos; shell arbitrário bloqueado por padrão.

Dublagem automática:
1. Detectar falas e transcrever segmentos com timestamps.
2. Traduzir opcionalmente, preservando segmentação e permitindo revisão.
3. Gerar voz por segmento no provedor escolhido.
4. Alinhar ao intervalo original, ajustando pausas e velocidade dentro de limites configuráveis.
5. Criar faixa de dublagem, aplicar ducking e marcar baixa confiança para revisão.
6. Reeditar texto, voz, duração e sincronia de um segmento sem refazer os demais.

## 6. Assistente de edição por linguagem natural

Exemplos: “corte os silêncios deste clip”, “aplique meu preset Punch-In nos títulos” e “duble esta cena em inglês mantendo o ritmo”.

Fluxo:
1. Capturar comando, seleção, playhead, sequência e capacidades disponíveis.
2. O modelo devolve um plano estruturado de ferramentas, nunca mutações livres no documento.
3. O orquestrador valida esquema, permissões, referências e limites de tempo.
4. Exibir plano e diff: clips, keyframes, cortes, faixas e custos externos conhecidos.
5. Após confirmação, executar uma transação; operações destrutivas e chamadas pagas sempre exigem confirmação.
6. Atualizar a timeline com um único desfazer; falhas parciais são revertidas ou detalhadas por etapa.

Fast oferece ações guiadas; Pro expõe plano, parâmetros, logs e operações antes da execução.

## 7. Fast e Pro

Ambos usam o mesmo documento e motor, sem conversão ao alternar.
- **Fast:** templates de memes, legendas automáticas, cortes rápidos, presets, proporções sociais e controles reduzidos.
- **Pro:** múltiplas sequências, curvas, markers, áudio fino, escopos, proxies, plugins e exportação avançada.

## 8. Estrutura de pastas e módulos

```text
frameforge/
  apps/
    desktop/             # Tauri e ponte nativa
    ui/                  # React, Fast/Pro, timeline e inspectores
  packages/
    time/                # tempo racional, timecode e frame clock
    project/             # schema, migrações, autosave e snapshots
    timeline/            # documento, comandos e histórico
    keyframes/           # canais, easing, curvas e avaliador
    presets/             # biblioteca de motion presets
    media/               # ingest, proxies e índices
    preview/             # composição, cache e transporte
    render/              # grafo FFmpeg, fila e exportação
    plugins/             # SDK, manifesto, permissões e host
    ai/                  # orquestrador e validação de planos
  plugins/
    elevenlabs/ fish-audio/
    llm-openai/ llm-grok/ llm-claude/ llm-ollama/
    generic-http/
  workers/
    ffmpeg/              # processos isolados e aceleração detectada
    ai/                  # tarefas longas e cache
  tests/
    time/ timeline/ keyframes/ render/ plugins/
```

## 9. MVP e roadmap

**MVP local:**
- Importação, projeto local, autosave, cortes, trims, faixas, texto e transições básicas.
- Proxy automático, preview com cache, transporte por frame e exportação FFmpeg H.264/MP4.
- Modos Normal e Precision, keyframes essenciais, Bézier e motion presets.
- Fast e Pro compartilhando o projeto.
- Assistente para cortes, legendas, presets, faixas e dublagem.
- ElevenLabs, Fish Audio, Ollama e conector genérico; dublagem segmentada com sincronização e revisão.

**Roadmap:**
1. Efeitos GPU, color grading, máscaras, tracking e composição avançada.
2. Multicam, motion tracking e mais formatos de exportação.
3. Mais vozes, diarização, tradução revisável e sincronia por palavra.
4. Marketplace de plugins, presets compartilháveis e pacotes de projeto.
5. Render remoto e colaboração opcionais, mantendo o modo local.

## 10. Riscos e mitigação

- **Codecs e seeking impreciso:** índice de timestamps, WebCodecs onde suportado e fallback FFmpeg; testes em fps fracionários.
- **4K e efeitos pesados:** proxies, cache por hash, qualidade adaptativa, limites de memória e fila cancelável.
- **Deriva de frame/milissegundo:** tempo racional, Frame Clock único e testes de conversão de ida/volta.
- **Preview diferente da exportação:** avaliador compartilhado e testes com frames de referência.
- **Comandos incorretos da IA:** ferramentas estruturadas, validação, diff, confirmação, transação e desfazer.
- **Custo, privacidade e falhas de provedores:** consentimento, credenciais no cofre, cache, timeouts e adaptadores substituíveis.
- **Dublagem fora de sincronia:** limites de time-stretch, score de confiança e revisão por segmento.
- **Plugins inseguros:** permissões mínimas, isolamento, sem shell por padrão e auditoria.
- **Diferenças de GPU e sistemas:** detecção de capacidades, fallback CPU e testes Windows/macOS/Linux.
- **Corrupção de projeto:** escrita atômica, snapshots, migrações e recuperação do último estado válido.
- **Licenças de codecs:** builds FFmpeg revisados por plataforma, sem presumir direito de redistribuir todo codec.

## 11. Critérios de aceite do MVP

- Navegar e cortar no frame escolhido em 23,976, 29,97 e 59,94 fps.
- Salvar um preset e reaplicá-lo com a mesma curva em outro clip.
- Editar e exportar localmente sem alterar a mídia original.
- Aplicar comando do assistente com diff, confirmação e desfazer único.
- Gerar dublagem, revisar sincronia e substituir apenas um segmento.
- Alternar entre Fast e Pro sem perder dados, histórico ou precisão.
