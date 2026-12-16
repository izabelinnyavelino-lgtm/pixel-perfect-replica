import { createFileRoute } from "@tanstack/react-router";
import { SimuladorView } from "@/components/app/simulador-view";
export const Route = createFileRoute("/_authenticated/simulador")({
  validateSearch: (s: Record<string, unknown>): { nova?: boolean } =>
    s["nova"] === true ? { nova: true } : {},
  head: () => ({
    meta: [
      { title: "Simulador de Cenários | FACELL Gestão de Headcount" },
      { name: "description", content: "Simulador de Cenários do Grupo Facell." },
      { property: "og:title", content: "Simulador de Cenários | FACELL" },
      { property: "og:description", content: "Gestão estratégica de Headcount do Grupo Facell." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SimuladorView,
});
