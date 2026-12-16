import { createFileRoute } from "@tanstack/react-router";
import { HeadcountView } from "@/components/app/hc-view";
export const Route = createFileRoute("/_authenticated/headcount")({
  validateSearch: (s: Record<string, unknown>): { nova?: boolean } =>
    s["nova"] === true ? { nova: true } : {},
  head: () => ({
    meta: [
      { title: "Gestão de Headcount | FACELL Gestão de Headcount" },
      { name: "description", content: "Gestão de Headcount do Grupo Facell." },
      { property: "og:title", content: "Gestão de Headcount | FACELL" },
      { property: "og:description", content: "Gestão estratégica de Headcount do Grupo Facell." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: HeadcountView,
});
