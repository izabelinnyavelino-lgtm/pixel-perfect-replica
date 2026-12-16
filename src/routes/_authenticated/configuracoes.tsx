import { createFileRoute } from "@tanstack/react-router";
import { ConfiguracoesView } from "@/components/app/configuracoes-view";
export const Route = createFileRoute("/_authenticated/configuracoes")({
  validateSearch: (s: Record<string, unknown>): { nova?: boolean } =>
    s["nova"] === true ? { nova: true } : {},
  head: () => ({
    meta: [
      { title: "Configurações | FACELL Gestão de Headcount" },
      { name: "description", content: "Configurações do Grupo Facell." },
      { property: "og:title", content: "Configurações | FACELL" },
      { property: "og:description", content: "Gestão estratégica de Headcount do Grupo Facell." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ConfiguracoesView,
});
