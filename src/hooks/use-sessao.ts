import { getRouteApi } from "@tanstack/react-router";

const api = getRouteApi("/_authenticated");

export interface Sessao {
  id: string;
  email: string;
  nome: string;
  regional_id: string | null;
  loja_id: string | null;
  papeis: string[];
}

/** Usuário conectado e seus perfis de acesso. As permissões são reaplicadas no banco de dados. */
export function useSessao() {
  const { sessao } = api.useRouteContext();
  const pode = (...papeis: string[]) => sessao.papeis.some((p) => papeis.includes(p));
  return {
    ...sessao,
    pode,
    gestao: pode("admin", "diretoria", "rh", "recrutamento", "dp"),
  };
}
