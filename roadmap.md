# FrameForge — roadmap

## Concluído nesta etapa
- [x] Especificação local-first e contrato UI ↔ Rust.
- [x] Timeline Normal/Precision com frame, milissegundos e zoom.
- [x] Keyframes com easing, Bézier, trim, speed e stretch.
- [x] Motion presets criados pela timeline, aplicáveis e exportáveis.
- [x] Assistente com ferramentas iniciais, plano e confirmação.
- [x] Painel de proxies/cache e manifestos de conectores de IA.
- [x] Testes do núcleo e verificação em 390, 768 e 1280 px.
- [x] Fluxo de teste local documentado em TESTE-LOCAL.md; edições e downloads verificados, simulações e dependências desktop separadas.

## Dependências externas para a próxima etapa
- [ ] Runtime Tauri/Rust e transporte real dos comandos — requer empacotamento desktop.
- [ ] Geração FFmpeg de proxies e exportação de vídeo — requer o runtime local.
- [ ] Chamadas reais a ElevenLabs, Fish Audio e LLMs — requerem credenciais e configuração dos provedores.
- [ ] Transcrição, tradução e sincronização de dublagem — dependem dos provedores escolhidos.
