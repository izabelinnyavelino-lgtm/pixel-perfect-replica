import { createFileRoute } from "@tanstack/react-router";
import { OrcamentoView } from "@/components/app/orcamento-view";
export const Route = createFileRoute("/_authenticated/orcamento")({
  validateSearch: (s: Record<string, unknown>): { nova?: boolean } =>
    s["nova"] === true ? { nova: true } : {},
  head: () => ({
    meta: [
      { title: "Orçamento de HC | FACELL Gestão de Headcount" },
      { name: "description", content: "Orçamento de HC do Grupo Facell." },
      { property: "og:title", content: "Orçamento de HC | FACELL" },
      { property: "og:description", content: "Gestão estratégica de Headcount do Grupo Facell." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrcamentoView,
});
