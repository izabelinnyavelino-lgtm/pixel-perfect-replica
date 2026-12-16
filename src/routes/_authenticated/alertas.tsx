import { createFileRoute } from "@tanstack/react-router";
import { AlertasView } from "@/components/app/alertas-view";
export const Route = createFileRoute("/_authenticated/alertas")({
  validateSearch: (s: Record<string, unknown>): { nova?: boolean } =>
    s["nova"] === true ? { nova: true } : {},
  head: () => ({
    meta: [
      { title: "Central de Alertas | FACELL Gestão de Headcount" },
      { name: "description", content: "Central de Alertas do Grupo Facell." },
      { property: "og:title", content: "Central de Alertas | FACELL" },
      { property: "og:description", content: "Gestão estratégica de Headcount do Grupo Facell." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AlertasView,
});
