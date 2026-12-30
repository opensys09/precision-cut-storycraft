import { createFileRoute } from "@tanstack/react-router";
import { FrameForgeEditor } from "@/components/frameforge/frameforge-editor";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "FrameForge — editor local de vídeo" },
      {
        name: "description",
        content:
          "Editor visual com timeline de precisão, motion presets, IA modular e renderização local.",
      },
      { property: "og:title", content: "FrameForge — editor local de vídeo" },
      {
        property: "og:description",
        content:
          "Precisão de frame, keyframes avançados e assistente de edição em uma interface Fast/Pro.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FrameForgePage,
});

function FrameForgePage() {
  return <FrameForgeEditor />;
}
