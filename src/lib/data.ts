import type { SupabaseClient } from "@supabase/supabase-js";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Regional = Tables<"regionais">;
export type Loja = Tables<"lojas">;
export type Cargo = Tables<"cargos">;
export type Departamento = Tables<"departamentos">;
export type Versao = Tables<"orcamento_versoes">;
export type Posicao = Tables<"posicoes">;
export type Colaborador = Omit<Tables<"colaboradores">, "solides_raw">;
export type Vaga = Tables<"vagas">;
export type Movimentacao = Tables<"movimentacoes">;
export type Lotacao = Tables<"lotacoes">;
export type Aprovacao = Tables<"aprovacoes">;
export type Alerta = Tables<"alertas">;
export type Cenario = Tables<"cenarios">;
export type LogIntegracao = Tables<"logs_integracao">;
export type Historico = Tables<"hc_historico_diario">;

export const COLAB_COLS =
  "id,solides_id,matricula,nome,empresa_id,regional_id,loja_id,departamento_id,cargo_id,gestor,data_admissao,tipo_contrato,situacao,data_desligamento,posicao_id,volante,origem,demo,created_at,updated_at";

/** Cliente sem tipagem de tabela, usado apenas para leituras paginadas genéricas. */
const livre = supabase as unknown as SupabaseClient;

/** Lê todas as linhas visíveis ao usuário, página a página (a API devolve no máximo 1.000 por vez). */
export async function buscarTudo<T>(
  tabela: string,
  colunas = "*",
  filtro?: { coluna: string; valor: string },
  ordem = "id",
): Promise<T[]> {
  const saida: T[] = [];
  let de = 0;
  for (;;) {
    let q = livre.from(tabela).select(colunas);
    if (filtro) q = q.eq(filtro.coluna, filtro.valor);
    const { data, error } = await q.order(ordem).range(de, de + 999);
    if (error) throw new Error(error.message);
    const linhas = (data ?? []) as unknown as T[];
    saida.push(...linhas);
    if (linhas.length === 0) break;
    de += linhas.length;
  }
  return saida;
}

export interface Base {
  empresaId: string | null;
  regionais: Regional[];
  lojas: Loja[];
  cargos: Cargo[];
  departamentos: Departamento[];
  versoes: Versao[];
  /** Orçamento aprovado em vigência ou, na falta dele, a proposta mais recente. */
  versaoRef: Versao | null;
  /** Só é verdadeiro quando existe orçamento aprovado em vigência. */
  orcamentoValidado: boolean;
  posicoes: Posicao[];
  colaboradores: Colaborador[];
  vagas: Vaga[];
  movimentacoes: Movimentacao[];
  lotacoes: Lotacao[];
  ultimaSincronizacao: string | null;
  integracaoAtiva: boolean;
  alertasAbertos: number;
  temDemo: boolean;
}

export function escolherVersao(versoes: Versao[], hoje: string): Versao | null {
  const vigentes = versoes
    .filter(
      (v) =>
        v.status === "aprovado" &&
        v.vigencia_inicio <= hoje &&
        (!v.vigencia_fim || v.vigencia_fim >= hoje),
    )
    .sort((a, b) => (b.aprovado_em ?? "").localeCompare(a.aprovado_em ?? ""));
  if (vigentes[0]) return vigentes[0];
  const outras = versoes
    .filter((v) => v.status !== "arquivado")
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  return outras[0] ?? null;
}

async function carregarBase(): Promise<Base> {
  const [
    empresas,
    regionais,
    lojas,
    cargos,
    departamentos,
    versoes,
    colaboradores,
    vagas,
    movimentacoes,
    lotacoes,
  ] = await Promise.all([
    buscarTudo<Tables<"empresas">>("empresas"),
    buscarTudo<Regional>("regionais"),
    buscarTudo<Loja>("lojas"),
    buscarTudo<Cargo>("cargos"),
    buscarTudo<Departamento>("departamentos"),
    buscarTudo<Versao>("orcamento_versoes"),
    buscarTudo<Colaborador>("colaboradores", COLAB_COLS),
    buscarTudo<Vaga>("vagas"),
    buscarTudo<Movimentacao>("movimentacoes"),
    buscarTudo<Lotacao>("lotacoes"),
  ]);
  const [cfg, alertas] = await Promise.all([
    supabase.from("integracao_config").select("ativa,ultima_sincronizacao").maybeSingle(),
    supabase.from("alertas").select("id", { count: "exact", head: true }).eq("status", "aberto"),
  ]);
  const hoje = new Date().toISOString().slice(0, 10);
  const versaoRef = escolherVersao(versoes, hoje);
  const posicoes = versaoRef
    ? await buscarTudo<Posicao>("posicoes", "*", { coluna: "versao_id", valor: versaoRef.id })
    : [];
  const ordemReg = ["RN", "CE Sul", "CE Norte", "BA Sul", "BA Norte"];
  const pos = (n: string) => (ordemReg.includes(n) ? ordemReg.indexOf(n) : 99);
  return {
    empresaId: empresas[0]?.id ?? null,
    regionais: regionais.sort((a, b) => pos(a.nome) - pos(b.nome) || a.nome.localeCompare(b.nome)),
    lojas: lojas.sort((a, b) => a.nome.localeCompare(b.nome)),
    cargos: cargos.sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome)),
    departamentos: departamentos.sort((a, b) => a.nome.localeCompare(b.nome)),
    versoes: versoes.sort((a, b) => b.created_at.localeCompare(a.created_at)),
    versaoRef,
    orcamentoValidado: versaoRef?.status === "aprovado",
    posicoes,
    colaboradores: colaboradores.sort((a, b) => a.nome.localeCompare(b.nome)),
    vagas,
    movimentacoes: movimentacoes.sort((a, b) => b.created_at.localeCompare(a.created_at)),
    lotacoes,
    ultimaSincronizacao: cfg.data?.ultima_sincronizacao ?? null,
    integracaoAtiva: cfg.data?.ativa ?? false,
    alertasAbertos: alertas.count ?? 0,
    temDemo: colaboradores.some((c) => c.demo),
  };
}

export const baseQuery = queryOptions({
  queryKey: ["base"],
  queryFn: carregarBase,
  staleTime: 30_000,
});

export function useBase(): Base {
  return useSuspenseQuery(baseQuery).data;
}

/** Recarrega os dados depois de qualquer gravação. */
export function useAtualizar() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries();
}

export const SEM_LOJA = "Volantes e compartilhados";

export interface Nomes {
  regional: (id: string | null) => string;
  loja: (id: string | null) => string;
  cargo: (id: string | null) => string;
  departamento: (id: string | null) => string;
  colaborador: (id: string | null) => string;
  regionalDaLoja: (id: string | null) => string | null;
}

export function criarNomes(base: Base): Nomes {
  const r = new Map(base.regionais.map((x) => [x.id, x.nome]));
  const l = new Map(base.lojas.map((x) => [x.id, x]));
  const c = new Map(base.cargos.map((x) => [x.id, x.nome]));
  const d = new Map(base.departamentos.map((x) => [x.id, x.nome]));
  const p = new Map(base.colaboradores.map((x) => [x.id, x.nome]));
  return {
    regional: (id) => (id ? (r.get(id) ?? "Sem regional") : "Sem regional"),
    loja: (id) => (id ? (l.get(id)?.nome ?? "—") : SEM_LOJA),
    cargo: (id) => (id ? (c.get(id) ?? "Sem cargo") : "Sem cargo"),
    departamento: (id) => (id ? (d.get(id) ?? "—") : "—"),
    colaborador: (id) => (id ? (p.get(id) ?? "—") : "—"),
    regionalDaLoja: (id) => (id ? (l.get(id)?.regional_id ?? null) : null),
  };
}
