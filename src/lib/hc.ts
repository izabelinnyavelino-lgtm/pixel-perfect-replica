// Regras de cálculo de Headcount. Funções puras: não acessam banco nem alteram as entradas.

export const SITUACOES_ATIVAS = [
  "ativo",
  "ferias",
  "afastado",
  "desligamento_programado",
  "transferencia_programada",
] as const;

export const VAGA_STATUS_ABERTA = [
  "aguardando_aprovacao",
  "aprovada",
  "em_recrutamento",
  "em_selecao",
  "aguardando_documentacao",
  "admissao_programada",
  "congelada",
];
export const VAGA_STATUS_RECRUTAMENTO = [
  "em_recrutamento",
  "em_selecao",
  "aguardando_documentacao",
];
export const MOV_STATUS_PENDENTE = [
  "aguardando_rh",
  "aguardando_diretoria",
  "aguardando_dp",
  "ajustes_solicitados",
];

export interface PosicaoLite {
  id: string;
  regional_id: string;
  loja_id: string | null;
  cargo_id: string;
  status: string;
}
export interface ColabLite {
  id: string;
  regional_id: string | null;
  loja_id: string | null;
  cargo_id: string | null;
  situacao: string;
}
export interface VagaLite {
  id: string;
  regional_id: string;
  loja_id: string | null;
  cargo_id: string;
  status: string;
}
export interface MovLite {
  id: string;
  tipo: string;
  status: string;
  colaborador_id: string | null;
  regional_origem_id: string | null;
  loja_origem_id: string | null;
  cargo_origem_id: string | null;
  regional_destino_id: string | null;
  loja_destino_id: string | null;
  cargo_destino_id: string | null;
}

export interface LinhaHC {
  chave: string;
  regional_id: string;
  loja_id: string | null;
  cargo_id: string;
  orcado: number;
  congeladas: number;
  ativo: number;
  afastados: number;
  ferias: number;
  disponivel: number;
  saldo: number;
  deficit: number;
  excedente: number;
  reservas: number;
  vagasRecrutamento: number;
  vagasLivres: number;
  admissoes: number;
  desligamentos: number;
  entradas: number;
  saidas: number;
  projetado: number;
  colaboradores: string[];
}

export const SEM = "sem";
export const chaveDe = (regional: string | null, loja: string | null, cargo: string | null) =>
  `${regional ?? SEM}|${loja ?? ""}|${cargo ?? SEM}`;

export function isAtivo(situacao: string): boolean {
  return (SITUACOES_ATIVAS as readonly string[]).includes(situacao);
}

function finalizar(l: LinhaHC): LinhaHC {
  l.disponivel = l.ativo - l.afastados - l.ferias;
  l.saldo = l.orcado - l.ativo;
  l.deficit = Math.max(l.orcado - l.ativo, 0);
  l.excedente = Math.max(l.ativo - l.orcado, 0);
  l.projetado = l.ativo + l.admissoes - l.desligamentos + l.entradas - l.saidas;
  // Vagas livres: desocupadas, sem reserva e sem congelamento, limitadas ao déficit do cargo e unidade.
  l.vagasLivres = Math.max(0, Math.min(l.deficit, l.orcado - l.congeladas - l.ativo - l.reservas));
  return l;
}

export function calcularLinhas(d: {
  posicoes: PosicaoLite[];
  colaboradores: ColabLite[];
  vagas: VagaLite[];
  movimentacoes: MovLite[];
}): LinhaHC[] {
  const mapa = new Map<string, LinhaHC>();
  const linha = (regional: string | null, loja: string | null, cargo: string | null): LinhaHC => {
    const chave = chaveDe(regional, loja, cargo);
    let l = mapa.get(chave);
    if (!l) {
      l = {
        chave,
        regional_id: regional ?? SEM,
        loja_id: loja,
        cargo_id: cargo ?? SEM,
        orcado: 0,
        congeladas: 0,
        ativo: 0,
        afastados: 0,
        ferias: 0,
        disponivel: 0,
        saldo: 0,
        deficit: 0,
        excedente: 0,
        reservas: 0,
        vagasRecrutamento: 0,
        vagasLivres: 0,
        admissoes: 0,
        desligamentos: 0,
        entradas: 0,
        saidas: 0,
        projetado: 0,
        colaboradores: [],
      };
      mapa.set(chave, l);
    }
    return l;
  };

  for (const p of d.posicoes) {
    if (p.status === "extinta") continue;
    const l = linha(p.regional_id, p.loja_id, p.cargo_id);
    l.orcado++;
    if (p.status === "congelada") l.congeladas++;
  }

  // Desligamentos aprovados aguardando confirmação cadastral.
  const desligamentosAprovados = new Set<string>();
  for (const m of d.movimentacoes) {
    if (m.status !== "aguardando_dp") continue;
    if (m.tipo === "admissao" || m.tipo === "substituicao") {
      linha(m.regional_destino_id, m.loja_destino_id, m.cargo_destino_id).admissoes++;
    } else if (m.tipo === "desligamento") {
      if (m.colaborador_id) desligamentosAprovados.add(m.colaborador_id);
      linha(m.regional_origem_id, m.loja_origem_id, m.cargo_origem_id).desligamentos++;
    } else if (m.tipo === "promocao" || m.tipo === "transferencia") {
      linha(m.regional_origem_id, m.loja_origem_id, m.cargo_origem_id).saidas++;
      linha(m.regional_destino_id, m.loja_destino_id, m.cargo_destino_id).entradas++;
    }
  }

  // Cada pessoa é contada uma única vez, na sua unidade de lotação (volantes ficam na regional).
  const vistos = new Set<string>();
  for (const c of d.colaboradores) {
    if (vistos.has(c.id)) continue;
    vistos.add(c.id);
    if (isAtivo(c.situacao)) {
      const l = linha(c.regional_id, c.loja_id, c.cargo_id);
      l.ativo++;
      l.colaboradores.push(c.id);
      if (c.situacao === "ferias") l.ferias++;
      else if (c.situacao === "afastado") l.afastados++;
      else if (c.situacao === "desligamento_programado" && !desligamentosAprovados.has(c.id)) {
        l.desligamentos++;
      }
    } else if (c.situacao === "admissao_programada") {
      linha(c.regional_id, c.loja_id, c.cargo_id).admissoes++;
    }
  }

  for (const v of d.vagas) {
    if (!VAGA_STATUS_ABERTA.includes(v.status)) continue;
    const l = linha(v.regional_id, v.loja_id, v.cargo_id);
    l.reservas++;
    if (VAGA_STATUS_RECRUTAMENTO.includes(v.status)) l.vagasRecrutamento++;
  }

  return [...mapa.values()].map(finalizar);
}

export interface Totais {
  orcado: number;
  congeladas: number;
  ativo: number;
  afastados: number;
  ferias: number;
  disponivel: number;
  /** Soma dos déficits de cada cargo/unidade, sem compensação. */
  deficit: number;
  /** Soma dos excedentes de cada cargo/unidade, sem compensação. */
  excedente: number;
  /** Orçado − Ativo consolidado. */
  saldo: number;
  vagasRecrutamento: number;
  vagasLivres: number;
  admissoes: number;
  desligamentos: number;
  projetado: number;
  ocupacao: number | null;
}

export function ocupacao(ativo: number, orcado: number): number | null {
  if (orcado <= 0) return null;
  return (ativo / orcado) * 100;
}

export function totalizar(linhas: LinhaHC[]): Totais {
  const t: Totais = {
    orcado: 0,
    congeladas: 0,
    ativo: 0,
    afastados: 0,
    ferias: 0,
    disponivel: 0,
    deficit: 0,
    excedente: 0,
    saldo: 0,
    vagasRecrutamento: 0,
    vagasLivres: 0,
    admissoes: 0,
    desligamentos: 0,
    projetado: 0,
    ocupacao: null,
  };
  for (const l of linhas) {
    t.orcado += l.orcado;
    t.congeladas += l.congeladas;
    t.ativo += l.ativo;
    t.afastados += l.afastados;
    t.ferias += l.ferias;
    t.disponivel += l.disponivel;
    t.deficit += l.deficit;
    t.excedente += l.excedente;
    t.vagasRecrutamento += l.vagasRecrutamento;
    t.vagasLivres += l.vagasLivres;
    t.admissoes += l.admissoes;
    t.desligamentos += l.desligamentos;
    t.projetado += l.projetado;
  }
  t.saldo = t.orcado - t.ativo;
  t.ocupacao = ocupacao(t.ativo, t.orcado);
  return t;
}

export type StatusHC = "completo" | "deficit" | "excedente" | "misto" | "pendente";

/** Classificação automática. Déficit e excedente nunca se compensam: se ambos existem, é "misto". */
export function statusDe(
  v: { deficit: number; excedente: number },
  orcamentoValidado: boolean,
): StatusHC {
  if (!orcamentoValidado) return "pendente";
  if (v.deficit > 0 && v.excedente > 0) return "misto";
  if (v.deficit > 0) return "deficit";
  if (v.excedente > 0) return "excedente";
  return "completo";
}

// ---------- Simulador de cenários ----------

export type ItemCenario =
  | {
      id: string;
      tipo: "admitir";
      regional_id: string;
      loja_id: string | null;
      cargo_id: string;
      quantidade: number;
    }
  | { id: string; tipo: "desligar"; colaborador_id: string; repor: boolean }
  | {
      id: string;
      tipo: "promover" | "transferir";
      colaborador_id: string;
      regional_id: string;
      loja_id: string | null;
      cargo_id: string;
    }
  | {
      id: string;
      tipo: "orcamento";
      regional_id: string;
      loja_id: string | null;
      cargo_id: string;
      delta: number;
    };

export interface LinhaCenario {
  chave: string;
  regional_id: string;
  loja_id: string | null;
  cargo_id: string;
  orcadoAtual: number;
  orcadoProposto: number;
  projetadoAtual: number;
  projetadoProposto: number;
  variacao: number;
  deficitFuturo: number;
  excedenteFuturo: number;
}

/** Aplica um cenário sobre as linhas atuais e devolve novas linhas; nada do cenário altera os dados oficiais. */
export function aplicarCenario(
  linhas: LinhaHC[],
  itens: ItemCenario[],
  colaboradores: ColabLite[],
): LinhaCenario[] {
  const porId = new Map(colaboradores.map((c) => [c.id, c]));
  const mapa = new Map<string, LinhaCenario>();
  const linha = (regional: string | null, loja: string | null, cargo: string | null) => {
    const chave = chaveDe(regional, loja, cargo);
    let l = mapa.get(chave);
    if (!l) {
      l = {
        chave,
        regional_id: regional ?? SEM,
        loja_id: loja,
        cargo_id: cargo ?? SEM,
        orcadoAtual: 0,
        orcadoProposto: 0,
        projetadoAtual: 0,
        projetadoProposto: 0,
        variacao: 0,
        deficitFuturo: 0,
        excedenteFuturo: 0,
      };
      mapa.set(chave, l);
    }
    return l;
  };
  for (const a of linhas) {
    const l = linha(
      a.regional_id === SEM ? null : a.regional_id,
      a.loja_id,
      a.cargo_id === SEM ? null : a.cargo_id,
    );
    l.orcadoAtual = a.orcado;
    l.orcadoProposto = a.orcado;
    l.projetadoAtual = a.projetado;
    l.projetadoProposto = a.projetado;
  }
  for (const item of itens) {
    if (item.tipo === "admitir") {
      linha(item.regional_id, item.loja_id, item.cargo_id).projetadoProposto += Math.max(
        0,
        item.quantidade,
      );
    } else if (item.tipo === "orcamento") {
      const l = linha(item.regional_id, item.loja_id, item.cargo_id);
      l.orcadoProposto = Math.max(0, l.orcadoProposto + item.delta);
    } else {
      const c = porId.get(item.colaborador_id);
      if (!c || !isAtivo(c.situacao)) continue;
      linha(c.regional_id, c.loja_id, c.cargo_id).projetadoProposto -= 1;
      if (item.tipo === "desligar") {
        if (item.repor) linha(c.regional_id, c.loja_id, c.cargo_id).projetadoProposto += 1;
      } else {
        linha(item.regional_id, item.loja_id, item.cargo_id).projetadoProposto += 1;
      }
    }
  }
  return [...mapa.values()].map((l) => {
    l.variacao = l.projetadoProposto - l.projetadoAtual;
    l.deficitFuturo = Math.max(l.orcadoProposto - l.projetadoProposto, 0);
    l.excedenteFuturo = Math.max(l.projetadoProposto - l.orcadoProposto, 0);
    return l;
  });
}

// ---------- Sincronização sem duplicidade ----------

export interface RegistroExterno {
  chaveExterna: string;
}

/** Separa registros recebidos em novos e existentes; a mesma chave nunca gera dois cadastros. */
export function planejarSincronizacao<T extends RegistroExterno>(
  existentes: Iterable<string>,
  recebidos: T[],
): { inserir: T[]; atualizar: T[] } {
  const ja = new Set(existentes);
  const vistos = new Set<string>();
  const inserir: T[] = [];
  const atualizar: T[] = [];
  for (const r of recebidos) {
    if (!r.chaveExterna || vistos.has(r.chaveExterna)) continue;
    vistos.add(r.chaveExterna);
    if (ja.has(r.chaveExterna)) atualizar.push(r);
    else inserir.push(r);
  }
  return { inserir, atualizar };
}

/** One closing snapshot per month: daily headcounts must never be added across different days. */
export function fechamentoMensal<T extends { data: string }>(historico: T[]): T[] {
  const ultimas = new Map<string,string>();
  for (const h of historico) {
    const mes=h.data.slice(0,7);
    if(h.data>(ultimas.get(mes) ?? "")) ultimas.set(mes,h.data);
  }
  return historico.filter((h) => h.data===ultimas.get(h.data.slice(0,7)));
}
