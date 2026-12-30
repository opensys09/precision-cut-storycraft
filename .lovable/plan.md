# FrameForge — especificação completa

## 1. Visão e plataforma

FrameForge será um editor de vídeo **desktop, local-first**, com interface visual inspirada no CapCut e controle profissional de tempo. A interface será feita em React/TypeScript dentro de um shell Tauri; um núcleo local em Rust coordenará arquivos, tarefas e plugins, enquanto o FFmpeg executará decodificação, proxies e renderização.

O navegador não é descartado como tecnologia de interface: ele apenas não será responsável sozinho pelo trabalho pesado. O aplicativo desktop terá acesso direto aos arquivos, aos codecs do FFmpeg, à fila de processos e, quando disponível, à aceleração de hardware. Nuvem, colaboração e render remoto serão extensões opcionais, nunca requisito para editar.

Princípios:
- O projeto continua utilizável sem internet; conectores externos ficam indisponíveis offline, mas a edição não.
- Preview e exportação usam a mesma linha do tempo e o mesmo avaliador de animação.
- Toda alteração, manual ou por IA, passa por comandos transacionais com desfazer/refazer.
- Mídia original nunca é modificada; proxies, caches e renders ficam separados.
- Nenhum áudio, vídeo ou texto é enviado a um provedor sem ação explícita do usuário.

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
        ├──► Proxy Cache + Frame Index + Audio Waveforms
        ▼
FFmpeg Job Runner ──► fila local ──► exportações e caches
```

Módulos:
- **Desktop Shell:** janela, menus, diálogos de arquivos, atualizações e ponte segura com o núcleo local.
- **Project Store:** documento versionado, seleção, histórico, autosave atômico e snapshots de recuperação.
- **Timeline Engine:** faixas, clips, cortes, transições, markers, comandos e validação de operações.
- **Media Engine:** inventário de mídia, hash, metadados, proxies, thumbnails, ondas de áudio e índice de frames.
- **Preview Engine:** composição de vídeo/áudio, cache de frames e efeitos, qualidade adaptativa e transporte por frame.
- **Render Engine:** grafo de filtros e comandos FFmpeg, fila, prioridade, cancelamento, progresso e retomada por segmentos quando possível.
- **Plugin Host:** manifestos, permissões, adaptadores, credenciais e execução isolada de plugins.
- **AI Orchestrator:** contexto da seleção, planejamento de comandos, validação, pré-visualização do diff e telemetria local.

Formato do projeto:
- `project.ffp`: JSON versionado com sequências, faixas, clips, efeitos, keyframes, presets e referências de mídia.
- `cache/`: proxies, thumbnails, ondas e índices, descartáveis e reconstruíveis.
- `renders/`: exportações; `autosave/`: snapshots atômicos.
- Credenciais ficam no cofre do sistema operacional, nunca no `project.ffp`.

## 3. Timeline e precisão

O tempo canônico usa inteiros em uma **base racional por sequência**, em vez de floats. Cada sequência define `timeBase` e `frameRate`; 23,976, 29,97 e 59,94 fps preservam frações como 1001/24000 e 1001/30000. Conversões entre frames, segundos e milissegundos usam aritmética racional, com arredondamento somente na exibição.

**Modo Normal:**
- Faixas de vídeo, áudio, texto e efeitos; snapping, ripple, slip, slide, split, trim e transições.
- Zoom por projeto, seleção múltipla, markers, agrupamento e histórico completo.

**Modo Precision:**
- Zoom até um frame, playhead com `frame N`, timecode e milissegundos, navegação anterior/próximo frame.
- Snapping configurável, edição de keyframes por canal e editor de curvas com handles.
- Visualização do valor no playhead, comparação antes/depois e stepping de áudio por amostra quando aplicável.

## 4. Keyframes e motion presets

Cada propriedade animável possui canais independentes: posição X/Y, escala, rotação, opacidade, volume, crop e parâmetros de efeitos. Um keyframe contém tempo racional, valor, tipo de interpolação e tangentes. Interpolações: hold, linear, ease-in, ease-out, ease-in-out e Bézier cúbica personalizada.

O avaliador de curvas é compartilhado pelo preview e pelo FFmpeg Render Engine. Operações do editor: adicionar, mover, copiar, colar, alinhar, escalar seleção, espelhar tangentes, suavizar e converter interpolação. A transformação temporal de um clip remapeia os keyframes sem perder a precisão da sequência.

**Criação de preset:** o usuário seleciona canais e um intervalo da timeline, define nome, tags e parâmetros expostos e salva na biblioteca local. O preset guarda os canais, a curva e a duração relativa, sem mídia nem segredos.

**Aplicação:** os tempos são normalizados para o intervalo escolhido; a duração pode ser preservada ou redimensionada. Valores podem ser absolutos ou relativos ao estado inicial do clip. Presets têm versão, podem ser duplicados, importados e exportados em JSON e são reutilizáveis entre projetos.

## 5. Plugins de IA e dublagem

Manifesto de plugin com `id`, versão, capacidades, permissões, esquema de configuração e adaptador. Capacidades iniciais: `llm`, `transcribe`, `translate`, `tts`, `dub` e `analyze`.

- **ElevenLabs e Fish Audio:** adaptadores de voz e dublagem, seleção de voz/modelo, geração por segmento e retorno de áudio com metadados.
- **Conector genérico:** endpoint, modelo, cabeçalhos e esquema de autenticação configuráveis; adaptadores para OpenAI, Grok e Claude, além de endpoint local para Ollama. Um modo HTTP genérico cobre APIs compatíveis sem alterar o núcleo.
- **Permissões:** plugins declaram acesso a seleção, projeto, rede e arquivos; execução arbitrária de shell é bloqueada por padrão.

Fluxo de dublagem automática:
1. Detectar falas e gerar transcrição segmentada com timestamps.
2. Traduzir opcionalmente, mantendo a segmentação e permitindo revisão.
3. Gerar voz por segmento no provedor escolhido.
4. Alinhar cada segmento ao intervalo original, ajustando pausas e velocidade dentro de limites configuráveis.
5. Criar uma nova faixa de dublagem, aplicar ducking ao original e marcar segmentos com baixa confiança para revisão.
6. O usuário pode reeditar texto, voz, duração e sincronia sem refazer os demais segmentos.

## 6. Assistente de edição por linguagem natural

Exemplos: “corte os silêncios deste clip”, “aplique meu preset Punch-In nos títulos” e “duble esta cena em inglês mantendo o ritmo”.

Fluxo:
1. Capturar comando, seleção, playhead, sequência e capacidades disponíveis.
2. O modelo devolve um plano estruturado de ferramentas, nunca mutações livres no documento.
3. O AI Orchestrator valida esquema, permissões, referências e limites de tempo.
4. O assistente mostra o plano e o diff: clips afetados, novos keyframes, cortes, faixas e custos externos estimados quando conhecidos.
5. Após confirmação, executa uma transação no Command Bus; operações destrutivas e chamadas pagas exigem confirmação explícita.
6. A timeline atualiza com um único desfazer; falhas parciais são revertidas ou apresentadas por etapa.

Fast Mode oferece ações guiadas e templates; Pro Mode expõe plano, parâmetros, logs e cada operação antes da execução.

## 7. Fast e Pro

Ambos usam o mesmo documento e motor, permitindo alternar sem conversão.
- **Fast:** templates de memes, legendas automáticas, cortes rápidos, presets, proporções sociais e controles reduzidos.
- **Pro:** múltiplas sequências, curvas, markers, controle fino de áudio, escopos, gerenciamento de proxies, plugins e exportação avançada.

## 8. Estrutura de pastas e módulos

```text
frameforge/
  apps/
    desktop/             # Tauri, menus, janelas e ponte nativa
    ui/                  # React, Fast/Pro, timeline e inspectores
  packages/
    time/                # tempo racional, timecode e frame clock
    project/             # schema, migrações, autosave e snapshots
    timeline/            # documento, comandos, seleção e histórico
    keyframes/           # canais, easing, curvas e avaliador
    presets/             # biblioteca e serialização de motion presets
    media/               # ingest, hash, metadados, proxies e índices
    preview/             # composição, cache e transporte
    render/              # grafo FFmpeg, fila e exportadores
    plugins/             # SDK, manifesto, permissões e host
    ai/                  # orquestrador, ferramentas e validação de planos
  plugins/
    elevenlabs/
    fish-audio/
    llm-openai/
    llm-grok/
    llm-claude/
    llm-ollama/
    generic-http/
  workers/
    ffmpeg/              # processos isolados e aceleração detectada
    ai/                  # tarefas longas e cache de respostas
  tests/
    time/ timeline/ keyframes/ render/ plugins/
```

## 9. MVP e roadmap

**MVP local:**
- Importação, projeto local, autosave, cortes, trims, faixas, texto e transições básicas.
- Proxy automático, preview com cache, transporte por frame e exportação FFmpeg H.264/MP4.
- Modos Normal e Precision, keyframes essenciais, Bézier e biblioteca de motion presets.
- Fast e Pro compartilhando o projeto.
- Assistente com comandos de corte, legendas, presets, organização de faixas e dublagem.
- ElevenLabs, Fish Audio, Ollama e conector genérico; dublagem segmentada com sincronização e revisão.

**Roadmap:**
1. Efeitos GPU, color grading, máscaras, tracking e composição avançada.
2. Multicam, markers colaborativos locais, motion tracking e mais formatos de exportação.
3. Tradução revisável ampliada, mais vozes, diarização e sincronia por palavra.
4. Marketplace de plugins, presets compartilháveis e pacotes de projeto.
5. Render remoto e colaboração em nuvem opcionais, mantendo o modo local.

## 10. Riscos e mitigação

- **Codecs e seeking impreciso:** índice de timestamps, WebCodecs onde suportado e fallback de decodização FFmpeg; testes em fps fracionários.
- **4K e efeitos pesados:** proxies, cache por hash, qualidade adaptativa, limites de memória e fila com cancelamento.
- **Deriva de frame/milissegundo:** tempo racional, um único Frame Clock e testes de ida/volta entre frame e tempo.
- **Divergência entre preview e export:** avaliador de animação compartilhado e testes com frames de referência.
- **Comandos incorretos da IA:** ferramentas estruturadas, validação, diff, confirmação, transação e desfazer.
- **Custo, privacidade e indisponibilidade de provedores:** consentimento por envio, credenciais no cofre, cache, timeouts e troca de adaptador sem alterar o projeto.
- **Dublagem fora de sincronia:** limites de time-stretch, score de confiança, revisão por segmento e ajuste manual.
- **Plugins inseguros:** permissões mínimas, isolamento, sem shell por padrão e registro auditável.
- **Diferenças de GPU e sistemas:** detecção de capacidades, fallback CPU e matriz de testes Windows/macOS/Linux.
- **Corrupção de projeto:** escrita atômica, snapshots, migrações versionadas e recuperação do último estado válido.
- **Distribuição de codecs:** builds FFmpeg e licenças revisados por plataforma, sem presumir que todo codec pode ser redistribuído.

## 11. Critérios de aceite do MVP

- Navegar e cortar exatamente no frame escolhido em 23,976, 29,97 e 59,94 fps.
- Salvar um preset a partir da timeline e reaplicá-lo com a mesma curva em outro clip.
- Editar sem internet e exportar localmente sem alterar a mídia original.
- Aplicar um comando do assistente com diff, confirmação e desfazer em uma única etapa.
- Gerar dublagem por segmentos, revisar sincronia e substituir apenas um segmento.
- Alternar entre Fast e Pro sem perder dados, histórico ou precisão.
