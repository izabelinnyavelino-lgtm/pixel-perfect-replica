import { createFileRoute, redirect } from "@tanstack/react-router";

// O sistema não tem área pública: a página inicial leva ao Dashboard, que exige login.
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
