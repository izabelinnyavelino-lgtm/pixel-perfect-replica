import { createFileRoute } from "@tanstack/react-router";
import { MovimentacoesView } from "@/components/app/movimentacoes-view";
export const Route = createFileRoute("/_authenticated/movimentacoes")({
  validateSearch: (s: Record<string, unknown>): { nova?: boolean } =>
    s["nova"] === true ? { nova: true } : {},
  head: () => ({
    meta: [
      { title: "Movimentações | FACELL Gestão de Headcount" },
      { name: "description", content: "Movimentações do Grupo Facell." },
      { property: "og:title", content: "Movimentações | FACELL" },
      { property: "og:description", content: "Gestão estratégica de Headcount do Grupo Facell." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MovimentacoesView,
});
