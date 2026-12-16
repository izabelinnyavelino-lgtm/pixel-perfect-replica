import { createFileRoute } from "@tanstack/react-router";
import { RelatoriosView } from "@/components/app/relatorios-view";
export const Route = createFileRoute("/_authenticated/relatorios")({
  validateSearch: (s: Record<string, unknown>): { nova?: boolean } =>
    s["nova"] === true ? { nova: true } : {},
  head: () => ({
    meta: [
      { title: "Relatórios | FACELL Gestão de Headcount" },
      { name: "description", content: "Relatórios do Grupo Facell." },
      { property: "og:title", content: "Relatórios | FACELL" },
      { property: "og:description", content: "Gestão estratégica de Headcount do Grupo Facell." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: RelatoriosView,
});
