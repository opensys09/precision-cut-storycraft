# FrameForge — fluxo de teste local

## Objetivo e preparação

Duração sugerida: 15–20 minutos. O objetivo é provar o que funciona **no documento de edição do preview**, sem confundir isso com um vídeo já processado pelo desktop.

1. Abra o preview do FrameForge e recarregue a página para começar do projeto demonstrativo **Neon Meme — corte 01**.
2. Use um navegador desktop para facilitar a timeline e os downloads. No celular, os painéis ficam empilhados e pode aparecer a opção de compartilhar o arquivo.
3. Não é necessário configurar contas, chaves ou FFmpeg para esta primeira rodada. Não insira segredos nos campos dos plugins.
4. Guarde os downloads antes de recarregar: projeto, presets e configurações ficam na sessão. **Ainda não há abertura do JSON salvo, autosave nem desfazer acessíveis no editor.**

A cena NEON CITY, nomes de mídias, resoluções e estados “Pronto” do projeto inicial são dados demonstrativos. Não comprovam existência de arquivos de proxy, decodificação ou renderização.

## Rodada A — o que funciona no preview

Siga em ordem, sem recarregar entre os passos, exceto onde indicado.

| Passo | Ação | Resultado esperado | Evidência |
| --- | --- | --- | --- |
| 1 | Clique em **Salvar projeto**, no topo. | Baixa `frameforge-project.ffp.json`. | JSON com `format: frameforge-project`, `version: 1` e duração inicial de 20 s. Não contém a mídia incorporada. |
| 2 | Alterne **Fast** e **Pro**. | Fast reduz controles do Inspector; Pro mostra canais, curva e presets. | A timeline e seus clips continuam presentes. |
| 3 | Alterne **Normal** e **Precision**. | Precision mostra o campo **Tempo em milissegundos**; Normal o oculta. | A seleção e o projeto permanecem iguais. |
| 4 | Em Precision, digite **1001** no campo de milissegundos. Clique **Próximo frame**, depois **Frame anterior**. | Frame 30 em 1001 ms; próximo frame mostra 1034 ms no campo arredondado; voltar retorna a 1001 ms. | Contador de frame e campo. Projeto demo: 30000/1001 fps. |
| 5 | Selecione **Neon City**. Digite **4500** ms. No Inspector, clique **Aplicar Punch-In**, depois **Adicionar keyframe**. | O preset substitui o canal de escala por três pontos; o ponto em 4500 ms cria o quarto keyframe. | Lista com **4 keyframes** e curva no Inspector. Isso ainda não anima a imagem do vídeo. |
| 6 | Em **Nome do preset**, digite **Teste local** e clique **Salvar motion preset**. Abra **Presets** na biblioteca à esquerda. Clique **Exportar biblioteca**. | O preset aparece na biblioteca e baixa `frameforge-presets.json`. | JSON contendo o preset Teste local e seus canais. |
| 7 | Abra **Assistente**. Clique **Corte os silêncios**. Antes de aplicar, baixe o projeto; clique **Cancelar plano** e baixe novamente. | Planejar e cancelar não removem clips nem alteram a duração. | Ambos os JSONs continuam com duração de 20 s e o clip Silêncio detectado. |
| 8 | Clique novamente **Corte os silêncios**, revise e clique **Aplicar** **no painel Assistente**. | Remove o clip demonstrativo Silêncio detectado. Reaction começa em 12 s em vez de 14 s; duração do projeto passa a 18 s. | Novo JSON: `duration: {n:18,d:1}` e Reaction com `start: {n:12,d:1}`. Não é detecção de silêncio em áudio real nem validação de ripple completo em todas as faixas. |
| 9 | Clique **Crie uma legenda aqui**, revise e aplique. | Cria um clip de texto de três segundos chamado Legenda gerada. | Clip na timeline. O texto é fixo: não houve transcrição de fala. |
| 10 | Salve as evidências. **Recarregue** para iniciar uma rodada independente. Digite **8000** ms com Neon City selecionado. Clique **Dividir**. | Surgem Neon City e Neon City B, cada um com 4 s. | JSON: o segundo clip tem `contentStart: {n:4,d:1}`; os tempos de conteúdo dos keyframes são preservados. |

O botão Reproduzir avança o relógio do editor; não comprova reprodução sincronizada da composição, áudio e efeitos. O campo de milissegundos aceita tempos que não são necessariamente fronteiras de frame. Para cortar em uma fronteira, use os controles de frame. O timecode exibido não deve ser tratado como validação de drop-frame SMPTE.

## Rodada B — demonstrar as dependências desktop

Recarregue antes de começar.

| Ação no preview | O que acontece agora | O que falta para o resultado real |
| --- | --- | --- |
| **Preparar fila de proxies** em Mídia | Reaction muda de Sem proxy para **Na fila**. | Runtime Rust/FFmpeg, ingest, hash, análise de codecs, proxy, índice de frames e cache real. “Na fila” não significa processamento em andamento. |
| **Exportar vídeo** → revisar → **Aplicar** no Assistente | Exibe a solicitação de conectar o runtime Rust/FFmpeg. | Transporte nativo, fila de render, progresso, cancelamento e arquivo MP4. Não há MP4 produzido neste teste. |
| **Dublar em inglês** → revisar → **Aplicar** | Cria um clip **Dublagem · EN** em uma faixa de áudio. | Transcrição, tradução, síntese, alinhamento e arquivo de voz. O clip atual não referencia áudio gerado. |
| Plugins → **Configurar** no cartão Ollama → Modelo `teste-local` → **Salvar configuração** | Salva endpoint e modelo nesta sessão; o botão vira Editar. | Conexão real, descoberta de modelos, verificação de disponibilidade e execução pelo adaptador. A marca de configuração não indica conexão ativa. |
| Comando livre no Assistente | Reconhece palavras-chave e produz operações predefinidas. | Integração LLM, planejamento contextual, validação completa, custos e histórico reversível. Teste uma sugestão de cada vez: comandos compostos não são um plano multi-ação completo. |

ElevenLabs, Fish Audio, OpenAI, Grok e Claude também têm configuração de interface, não execução integrada. Ollama ser local não elimina a necessidade do transporte e do adaptador.

## Rodada C — mídia própria (manual, ainda não verificada nesta rodada)

1. Use **Importar mídia** e escolha um MP4 curto seu, compatível com seu navegador.
2. Confira se o nome aparece na biblioteca e se o player nativo do vídeo abre. A reprodução desse player é independente do relógio da timeline.
3. Espere **Aguardando análise** e **Sem proxy**; preparar a fila só altera o estado para Na fila.
4. Não espere criação automática de um clip na timeline: atualmente a importação acrescenta o arquivo à biblioteca, não à sequência.
5. Não use áudio, imagens ou MOV/HEVC como prova de compatibilidade de codecs: isso ainda depende de suporte do navegador e do runtime. A área de preview usa um elemento de vídeo também para a mídia selecionada.
6. Baixar o JSON não empacota o original. URLs locais de mídia são temporárias; não são caminhos portáveis para reabrir o projeto.

## Critério de aprovação atual

- [ ] Fast/Pro e Normal/Precision alternam sem apagar clips.
- [ ] Controles de frame e milissegundos atualizam o relógio conforme a rodada A.
- [ ] Preset e novo keyframe aparecem no canal; a biblioteca JSON contém Teste local.
- [ ] Planejar/cancelar mantém o projeto; confirmar altera o exemplo como descrito.
- [ ] Divisão e downloads preservam os dados esperados.
- [ ] Proxy fica Na fila; exportação informa a dependência desktop, sem alegar MP4 pronto.
- [ ] Dublagem e legenda são identificadas como estruturas demonstrativas, não conteúdo de IA real.
- [ ] Recarregar restaura a demonstração, deixando explícito o limite de persistência.

**Não aprovar ainda como editor de vídeo desktop completo.** Preview/render equivalentes, exportação offline, cofre de credenciais, autosave, desfazer transacional, retiming visual com edição de tangentes e dublagem sincronizada precisam de testes próprios após a integração.

## Verificação realizada em 30/12/2026

Executado no navegador do preview: modos, stepping, milissegundos, preset, keyframe, exportação da biblioteca, cancelamento/confirmação do assistente, ripple do exemplo, legenda fixa, faixa de dublagem sem áudio, fila de proxy, aviso de render, configuração de sessão Ollama, recarregamento e divisão. Downloads do projeto foram lidos para conferir os dados, não apenas a mensagem da interface.

Abertura sem overflow horizontal verificada em 390, 768 e 1280 px. Os 14 testes automatizados existentes passaram. A rodada C com arquivo próprio, processamento desktop, provedores e funcionamento offline não foram exercitados.

## Executar com uma cópia local do código (opcional)

Na pasta da cópia do projeto, com Bun instalado:

```sh
bun install
bun run dev -- --host 127.0.0.1 --port 8080
```

Abra `http://localhost:8080`. Em outro terminal, rode os testes do núcleo:

```sh
bun run test -- --maxWorkers=2
```

Esses comandos iniciam **a interface web**, não um aplicativo Tauri nem FFmpeg. A verificação acima foi feita no servidor do preview já disponível, não numa instalação nova no seu computador.

## Aceite futuro do runtime — não executar como se já estivesse disponível

1. Confirmar transporte de comandos, revisão, idempotência e eventos com erros por código.
2. Importar mídia real e validar metadados, proxy, cache e seeking por frame em 23,976 / 29,97 / 59,94 fps.
3. Aplicar keyframes e presets; comparar frames do preview com o render final.
4. Exportar H.264/MP4 offline, verificar áudio, duração e originais intactos; testar progresso e cancelamento.
5. Salvar, fechar e reabrir projeto com mídia; testar autosave, recuperação e desfazer único.
6. Com autorização explícita para o provedor, testar dublagem segmentada, sincronia e substituição de apenas um segmento.

Registrar em cada caso: versão do runtime, sistema operacional, mídia usada, resultado esperado, resultado obtido e evidência. Sem esses testes, o funcionamento do preview não comprova o funcionamento desktop.
