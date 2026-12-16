import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
export const Route = createFileRoute("/api/public/solides-sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const refused = await authenticateCronRequest(request);
        if (refused) return refused;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { sincronizar } = await import("@/lib/solides.server");
        await sincronizar(supabaseAdmin, null, "automatica", process.env["SOLIDES_API_TOKEN"]);
        return Response.json({ received: true });
      },
    },
  },
});
