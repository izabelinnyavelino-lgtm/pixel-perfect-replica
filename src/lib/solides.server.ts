import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
const URL_SOLIDES = "https://app.solides.com/pt-BR/api/v1/colaboradores";

/** Official authentication verified against https://gestaoapidocs.solides.com.br/. */
export async function consultarSolides(
  token: string,
): Promise<{ ok: boolean; mensagem: string; campos?: string[] }> {
  try {
    const r = await fetch(URL_SOLIDES, {
      headers: {
        Authorization: `Token token=${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(25000),
    });
    if (!r.ok)
      return {
        ok: false,
        mensagem: `A Sólides respondeu com código ${r.status}. Confira a liberação da API e o token da empresa.`,
      };
    const json: unknown = await r.json();
    const array = Array.isArray(json) ? json : null;
    const primeiro = array?.[0];
    const campos = primeiro && typeof primeiro === "object" ? Object.keys(primeiro) : [];
    return {
      ok: true,
      mensagem: `Conexão estabelecida. ${array ? `${array.length} registros na resposta. ` : ""}O contrato dos campos deve ser validado antes da importação automática.`,
      campos,
    };
  } catch {
    return {
      ok: false,
      mensagem: "Não foi possível consultar a Sólides. A última base válida foi preservada.",
    };
  }
}

/** Do not invent the employee payload: unverified responses are logged, never applied to the official base. */
export async function sincronizar(
  db: SupabaseClient<Database>,
  usuario: string | null,
  origem: "manual" | "automatica",
  token: string | undefined,
) {
  if (!token)
    return {
      ok: false,
      mensagem: "Token da Sólides não configurado. A base nominal pode ser importada em Excel.",
    };
  const r = await consultarSolides(token);
  const mensagem = r.ok
    ? `Conexão disponível. Importação automática aguardando validação do contrato de campos da empresa. Campos recebidos: ${(r.campos ?? []).join(", ")}. Nenhum dado oficial foi alterado.`
    : r.mensagem;
  await db
    .from("logs_integracao")
    .insert({
      origem,
      status: r.ok ? "parcial" : "erro",
      usuario_id: usuario,
      finalizado_em: new Date().toISOString(),
      mensagem,
    });
  return { ok: false, mensagem };
}
