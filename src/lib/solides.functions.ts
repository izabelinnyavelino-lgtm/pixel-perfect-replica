import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Caller identity and role are verified before reading the company token. */
export const testarSolides = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: roles } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (!roles?.some((r) => ["admin", "rh", "dp"].includes(r.role)))
      throw new Error("Sem permissão para testar a integração.");
    const token = process.env["SOLIDES_API_TOKEN"];
    if (!token)
      return {
        ok: false,
        mensagem:
          "Token da Sólides não configurado. Adicione SOLIDES_API_TOKEN em Secrets do projeto.",
      };
    const { consultarSolides } = await import("./solides.server");
    return consultarSolides(token);
  });
export const sincronizarSolides = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: roles } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (!roles?.some((r) => ["admin", "rh", "dp"].includes(r.role)))
      throw new Error("Sem permissão para sincronizar.");
    const { sincronizar } = await import("./solides.server");
    return sincronizar(
      context.supabase,
      context.userId,
      "manual",
      process.env["SOLIDES_API_TOKEN"],
    );
  });
