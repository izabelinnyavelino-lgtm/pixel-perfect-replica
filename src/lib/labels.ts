export const ROLE_LABEL: Record<string, string> = {
  admin: "Administrador",
  diretoria: "Diretoria",
  rh: "Gerência de RH",
  recrutamento: "Recrutamento e Seleção",
  dp: "Departamento Pessoal",
  coordenador: "Coordenador Regional",
  gerente: "Gerente de Loja",
};
export const ROLES = Object.keys(ROLE_LABEL);

export const SITUACAO_LABEL: Record<string, string> = {
  ativo: "Ativo",
  ferias: "Férias",
  afastado: "Afastado",
  admissao_programada: "Admissão programada",
  desligamento_programado: "Desligamento programado",
  desligado: "Desligado",
  transferencia_programada: "Transferência programada",
};

export const VAGA_TIPO_LABEL: Record<string, string> = {
  reposicao: "Reposição",
  aumento_quadro: "Aumento de quadro",
  substituicao: "Substituição",
  movimentacao_interna: "Movimentação interna",
  temporaria: "Temporária",
};

export const VAGA_STATUS_LABEL: Record<string, string> = {
  aguardando_aprovacao: "Aguardando aprovação",
  aprovada: "Aprovada",
  em_recrutamento: "Em recrutamento",
  em_selecao: "Em seleção",
  aguardando_documentacao: "Aguardando documentação",
  admissao_programada: "Admissão programada",
  preenchida: "Preenchida",
  congelada: "Congelada",
  cancelada: "Cancelada",
};

export const MOV_TIPO_LABEL: Record<string, string> = {
  admissao: "Admissão",
  substituicao: "Substituição",
  desligamento: "Desligamento",
  promocao: "Promoção",
  transferencia: "Transferência",
};

export const MOV_STATUS_LABEL: Record<string, string> = {
  aguardando_rh: "Aguardando RH",
  aguardando_diretoria: "Aguardando Diretoria",
  aguardando_dp: "Aguardando confirmação do DP",
  ajustes_solicitados: "Ajustes solicitados",
  efetivada: "Efetivada",
  reprovada: "Reprovada",
  cancelada: "Cancelada",
};

export const ACAO_LABEL: Record<string, string> = {
  aprovar: "Aprovou",
  reprovar: "Reprovou",
  solicitar_ajustes: "Solicitou ajustes",
  cancelar: "Cancelou",
  reenviar: "Reenviou",
};

export const VERSAO_STATUS_LABEL: Record<string, string> = {
  rascunho: "Proposta – aguardando validação do RH",
  aguardando_aprovacao: "Validada – aguardando Diretoria",
  aprovado: "Aprovado",
  arquivado: "Arquivado",
};

export const POSICAO_STATUS_LABEL: Record<string, string> = {
  ativa: "Ativa",
  congelada: "Congelada",
  extinta: "Extinta",
};

export const rotulo = (mapa: Record<string, string>, chave: string | null | undefined) =>
  chave ? (mapa[chave] ?? chave) : "—";

/** DD/MM/AAAA a partir de AAAA-MM-DD ou data ISO. */
export function fmtData(valor: string | null | undefined): string {
  if (!valor) return "—";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor);
  if (!m) return "—";
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function fmtDataHora(valor: string | null | undefined): string {
  if (!valor) return "—";
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function fmtPct(valor: number | null): string {
  return valor === null ? "—" : `${valor.toFixed(1).replace(".", ",")}%`;
}

export function hojeISO(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function diasDesde(dataISO: string | null | undefined): number {
  if (!dataISO) return 0;
  const d = new Date(`${dataISO.slice(0, 10)}T00:00:00`);
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / 86_400_000));
}

export function tempoEmpresa(admissao: string | null | undefined, fim?: string | null): string {
  if (!admissao) return "—";
  const ini = new Date(`${admissao.slice(0, 10)}T00:00:00`);
  const ate = fim ? new Date(`${fim.slice(0, 10)}T00:00:00`) : new Date();
  let meses = (ate.getFullYear() - ini.getFullYear()) * 12 + (ate.getMonth() - ini.getMonth());
  if (ate.getDate() < ini.getDate()) meses -= 1;
  if (meses < 0) return "—";
  const anos = Math.floor(meses / 12);
  const resto = meses % 12;
  if (anos === 0) return `${resto} ${resto === 1 ? "mês" : "meses"}`;
  return `${anos} ${anos === 1 ? "ano" : "anos"}${resto ? ` e ${resto} ${resto === 1 ? "mês" : "meses"}` : ""}`;
}

export function msgErro(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (e && typeof e === "object" && "message" in e && typeof e.message === "string")
    return e.message;
  return "Não foi possível concluir a operação.";
}

export const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
