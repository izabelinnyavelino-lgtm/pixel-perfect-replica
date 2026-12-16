import { createFileRoute } from "@tanstack/react-router";
import { VagasView } from "@/components/app/vagas-view";
export const Route = createFileRoute("/_authenticated/vagas")({
  validateSearch: (s: Record<string, unknown>): { nova?: boolean } =>
    s["nova"] === true ? { nova: true } : {},
  head: () => ({
    meta: [
      { title: "Gestão de Vagas | FACELL Gestão de Headcount" },
      { name: "description", content: "Gestão de Vagas do Grupo Facell." },
      { property: "og:title", content: "Gestão de Vagas | FACELL" },
      { property: "og:description", content: "Gestão estratégica de Headcount do Grupo Facell." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: VagasView,
});
