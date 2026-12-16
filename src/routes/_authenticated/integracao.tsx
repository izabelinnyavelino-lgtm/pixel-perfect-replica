import { createFileRoute } from "@tanstack/react-router";
import { IntegracaoView } from "@/components/app/integracao-view";
export const Route = createFileRoute("/_authenticated/integracao")({
  validateSearch: (s: Record<string, unknown>): { nova?: boolean } =>
    s["nova"] === true ? { nova: true } : {},
  head: () => ({
    meta: [
      { title: "Integração Sólides | FACELL Gestão de Headcount" },
      { name: "description", content: "Integração Sólides do Grupo Facell." },
      { property: "og:title", content: "Integração Sólides | FACELL" },
      { property: "og:description", content: "Gestão estratégica de Headcount do Grupo Facell." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: IntegracaoView,
});
