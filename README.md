# Precision Cut Storycraft

Crie a especificação completa de um editor de vídeo chamado FrameForge.

Objetivo: Interface visual no estilo CapCut, porém com precisão real de frame/milissegundo e sistema modular de IA.

Requisitos críticos:
1. Timeline com modo normal e modo Precision (zoom até frame individual + keyframes avançados com curvas de easing).
2. Possibilidade de criar e salvar motion presets customizados pela timeline.
3. Sistema de plugins de IA com conectores para ElevenLabs e Fish Audio (dublagem com sincronização automática) + conector genérico para qualquer modelo (OpenAI, Grok, Claude, Ollama).
4. Assistente de edição por linguagem natural que aplica mudanças diretamente na timeline.
5. Dois modos de uso: Fast (memes/humor) e Pro (controle fino).
6. Arquitetura focada em performance: preview com proxy + renderização via FFmpeg.

Entregue:
- Arquitetura técnica detalhada
- Fluxo de uso do assistente de IA
- Como funciona o sistema de keyframes e motion presets
- Estrutura de pastas e módulos
- MVP vs. roadmap
- Riscos técnicos e como mitigá-los

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/a0c24df0-1b4b-4d3d-90ad-c3f4ef63c95a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
