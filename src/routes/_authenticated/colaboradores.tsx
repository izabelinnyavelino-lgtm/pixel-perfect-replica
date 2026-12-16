import { createFileRoute } from "@tanstack/react-router";
import { ColaboradoresView } from "@/components/app/colaboradores-view";
export const Route = createFileRoute("/_authenticated/colaboradores")({
  validateSearch: (s: Record<string, unknown>): { nova?: boolean } =>
    s["nova"] === true ? { nova: true } : {},
  head: () => ({
    meta: [
      { title: "Quadro de Colaboradores | FACELL Gestão de Headcount" },
      { name: "description", content: "Quadro de Colaboradores do Grupo Facell." },
      { property: "og:title", content: "Quadro de Colaboradores | FACELL" },
      { property: "og:description", content: "Gestão estratégica de Headcount do Grupo Facell." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ColaboradoresView,
});
