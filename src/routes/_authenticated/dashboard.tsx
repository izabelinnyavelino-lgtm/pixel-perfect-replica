import { createFileRoute } from "@tanstack/react-router";
import { DashboardView } from "@/components/app/dashboard-view";
export const Route = createFileRoute("/_authenticated/dashboard")({
  validateSearch: (s: Record<string, unknown>): { nova?: boolean } =>
    s["nova"] === true ? { nova: true } : {},
  head: () => ({
    meta: [
      { title: "Dashboard Executivo | FACELL Gestão de Headcount" },
      { name: "description", content: "Dashboard Executivo do Grupo Facell." },
      { property: "og:title", content: "Dashboard Executivo | FACELL" },
      { property: "og:description", content: "Gestão estratégica de Headcount do Grupo Facell." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardView,
});
