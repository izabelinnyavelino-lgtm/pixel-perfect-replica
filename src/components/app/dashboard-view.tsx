import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Info, Plus } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Line,
  LineChart,
} from "recharts";
import { Cabecalho, Selo, StatusSelo } from "@/components/app/bits";
import { BarraFiltros, useFiltros, filtrarBase } from "@/components/app/filtros";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useBase, criarNomes, buscarTudo, type Historico } from "@/lib/data";
import { calcularLinhas, totalizar, statusDe, fechamentoMensal, type LinhaHC, type Totais } from "@/lib/hc";
import { fmtPct } from "@/lib/labels";

const CARD: { titulo: string; chave: keyof Totais; tom: string; desc: string }[] = [
  {
    titulo: "HC Orçado",
    chave: "orcado",
    tom: "text-primary",
    desc: "Posições da versão orçamentária de referência.",
  },
  {
    titulo: "HC Ativo",
    chave: "ativo",
    tom: "text-primary",
    desc: "Vínculos vigentes, incluindo férias e afastamentos.",
  },
  {
    titulo: "HC Disponível",
    chave: "disponivel",
    tom: "text-success",
    desc: "Colaboradores ativos, descontando férias e afastados.",
  },
  {
    titulo: "Ocupação",
    chave: "ocupacao",
    tom: "text-info",
    desc: "HC Ativo / HC Orçado. Sem divisão quando o orçamento é zero.",
  },
  {
    titulo: "Déficit de HC",
    chave: "deficit",
    tom: "text-warning-foreground",
    desc: "Soma dos déficits por loja e cargo, sem compensações.",
  },
  {
    titulo: "Excedente de HC",
    chave: "excedente",
    tom: "text-destructive",
    desc: "Soma dos excedentes por loja e cargo, sem compensações.",
  },
  {
    titulo: "Vagas Livres",
    chave: "vagasLivres",
    tom: "text-primary",
    desc: "Posições desocupadas, sem reservas ou congelamento, limitadas ao déficit.",
  },
  {
    titulo: "Em Recrutamento",
    chave: "vagasRecrutamento",
    tom: "text-info",
    desc: "Vagas em recrutamento, seleção ou documentação.",
  },
  {
    titulo: "Admissões Programadas",
    chave: "admissoes",
    tom: "text-future",
    desc: "Admissões aprovadas aguardando confirmação do DP.",
  },
  {
    titulo: "Desligamentos Programados",
    chave: "desligamentos",
    tom: "text-future",
    desc: "Desligamentos aprovados ainda não efetivados.",
  },
  {
    titulo: "HC Projetado",
    chave: "projetado",
    tom: "text-future",
    desc: "HC Ativo com o impacto das movimentações aprovadas e não efetivadas.",
  },
];
const NAVY = "var(--primary)",
  BLUE = "var(--info)";
function Painel({
  titulo,
  subtitulo,
  children,
}: {
  titulo: string;
  subtitulo?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-lg border bg-card p-5">
      <h2 className="text-sm font-semibold">{titulo}</h2>
      {subtitulo ? <p className="mt-1 text-xs text-muted-foreground">{subtitulo}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}
export function DashboardView() {
  const base = useBase();
  const nomes = criarNomes(base);
  const { filtros } = useFiltros();
  const linhas = useMemo(() => calcularLinhas(filtrarBase(base, filtros)), [base, filtros]);
  const total = totalizar(linhas);
  const [card, setCard] = useState<(typeof CARD)[number] | null>(null);
  const porRegional = base.regionais
    .map((r) => ({ nome: r.nome, ...totalizar(linhas.filter((l) => l.regional_id === r.id)) }))
    .filter((r) => r.orcado || r.ativo);
  const porLoja = [...new Set(linhas.map((l) => `${l.regional_id}|${l.loja_id ?? ""}`))].map(
    (k) => {
      const ls = linhas.filter((l) => `${l.regional_id}|${l.loja_id ?? ""}` === k);
      const l = ls[0];
      return {
        nome: l?.loja_id
          ? nomes.loja(l.loja_id)
          : `Volantes ${nomes.regional(l?.regional_id ?? null)}`,
        ...totalizar(ls),
      };
    },
  );
  const cargos = base.cargos
    .map((c) => ({ nome: c.nome, ...totalizar(linhas.filter((l) => l.cargo_id === c.id)) }))
    .filter((x) => x.ativo > 0);
  const hist = useQuery({
    queryKey: ["historico"],
    queryFn: () => buscarTudo<Historico>("hc_historico_diario"),
    staleTime: 30_000,
  });
  const historico = useMemo(() => {
    const mapa = new Map<string, { nome: string; orcado: number; ativo: number }>();
    const regs = filtrarBase(base, filtros).regionais;
    for (const h of fechamentoMensal(hist.data ?? [])) {
      if (
        !regs.has(h.regional_id) ||
        (filtros.loja && h.loja_id !== filtros.loja) ||
        (filtros.cargo && h.cargo_id !== filtros.cargo)
      )
        continue;
      const k = h.data.slice(0, 7);
      const l = mapa.get(k) ?? { nome: k, orcado: 0, ativo: 0 };
      l.orcado += h.hc_orcado;
      l.ativo += h.hc_ativo;
      mapa.set(k, l);
    }
    const atual = new Date().toISOString().slice(0, 7);
    mapa.set(atual, { nome: atual, orcado: total.orcado, ativo: total.ativo });
    return [...mapa.values()]
      .sort((a, b) => a.nome.localeCompare(b.nome))
      .slice(-Number(filtros.periodo))
      .map((h) => ({
        ...h,
        nome: new Date(`${h.nome}-01T12:00:00`).toLocaleDateString("pt-BR", {
          month: "short",
          year: "2-digit",
        }),
      }));
  }, [hist.data, base, filtros, total.orcado, total.ativo]);
  const deficit = [...porLoja]
    .filter((l) => l.deficit > 0)
    .sort((a, b) => b.deficit - a.deficit)
    .slice(0, 5);
  const excedente = [...porLoja]
    .filter((l) => l.excedente > 0)
    .sort((a, b) => b.excedente - a.excedente)
    .slice(0, 5);
  const comp = card
    ? linhas.filter((l) =>
        card.chave === "deficit"
          ? l.deficit > 0
          : card.chave === "excedente"
            ? l.excedente > 0
            : Number(l[card.chave as keyof LinhaHC] ?? l.ativo) > 0,
      )
    : [];
  return (
    <>
      <Cabecalho
        titulo="Dashboard Executivo"
        descricao="Visão estratégica do quadro de colaboradores do Grupo Facell."
      >
        <Button asChild>
          <Link to="/movimentacoes" search={{ nova: true }}>
            <Plus className="size-4" /> Nova Movimentação
          </Link>
        </Button>
      </Cabecalho>
      <BarraFiltros base={base} comPeriodo />
      {!base.orcamentoValidado ? (
        <div className="mb-5 flex items-start gap-2 rounded-lg border border-info/25 bg-info/5 px-4 py-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-info" />
          <div>
            As <b className="text-primary">{base.posicoes.length} posições</b> estão em proposta,
            aguardando validação do RH e aprovação da Diretoria. Os dados orçados não representam
            colaboradores ativos.{" "}
            <Link to="/orcamento" className="ml-1 text-primary underline">
              Ver orçamento
            </Link>
          </div>
        </div>
      ) : null}
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {CARD.slice(0, 8).map((c) => (
          <button
            key={c.chave}
            className="group rounded-lg border bg-card p-4 text-left transition-shadow hover:border-info/40 hover:shadow-sm"
            onClick={() => setCard(c)}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">{c.titulo}</span>
              <ArrowRight className="size-3 text-muted-foreground/50 group-hover:text-primary" />
            </div>
            <div className={`mt-2 text-3xl font-semibold tracking-tight ${c.tom}`}>
              {c.chave === "ocupacao" ? fmtPct(total.ocupacao) : total[c.chave]}
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground">
              {c.chave === "orcado" && !base.orcamentoValidado
                ? "Proposta orçamentária"
                : c.chave === "ativo"
                  ? "Vínculos vigentes"
                  : c.chave === "disponivel"
                    ? `${total.ferias} em férias · ${total.afastados} afastados`
                    : c.chave === "deficit" || c.chave === "excedente"
                      ? "Sem compensação entre unidades"
                      : "Clique para ver a composição"}
            </p>
          </button>
        ))}
      </div>
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {CARD.slice(8).map((c) => (
          <button
            key={c.chave}
            onClick={() => setCard(c)}
            className="flex items-center justify-between rounded-lg border border-future/20 bg-card px-4 py-3 text-left"
          >
            <div>
              <div className="text-xs font-medium text-muted-foreground">{c.titulo}</div>
              <div className="mt-1 text-xs text-muted-foreground">Movimentações aprovadas</div>
            </div>
            <span className="text-2xl font-semibold text-future">{total[c.chave]}</span>
          </button>
        ))}
      </div>
      <div className="mb-5 grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <Painel
          titulo="HC Orçado × Ativo por regional"
          subtitulo="Comparativo das posições e vínculos vigentes"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={porRegional} barGap={5} margin={{ left: -25, right: 5 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="nome" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} />
                <Tooltip />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  name="HC Orçado"
                  dataKey="orcado"
                  fill={NAVY}
                  radius={[3, 3, 0, 0]}
                  maxBarSize={26}
                />
                <Bar
                  name="HC Ativo"
                  dataKey="ativo"
                  fill={BLUE}
                  radius={[3, 3, 0, 0]}
                  maxBarSize={26}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Painel>
        <Painel
          titulo="Evolução mensal do Headcount"
          subtitulo="Histórico diário consolidado por mês"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historico} margin={{ left: -25, right: 10 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="nome" tickLine={false} axisLine={false} fontSize={10} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} />
                <Tooltip />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                <Line
                  name="HC Orçado"
                  type="monotone"
                  dataKey="orcado"
                  stroke={NAVY}
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  name="HC Ativo"
                  type="monotone"
                  dataKey="ativo"
                  stroke={BLUE}
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Painel>
      </div>
      <div className="mb-5 grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <Painel
          titulo="HC Orçado × Ativo por loja"
          subtitulo="Lojas com maior orçamento · até 8 unidades"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[...porLoja].sort((a, b) => b.orcado - a.orcado).slice(0, 8)}
                layout="vertical"
                margin={{ left: 0, right: 15 }}
              >
                <CartesianGrid horizontal={false} stroke="var(--border)" />
                <XAxis type="number" fontSize={10} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="nome"
                  width={160}
                  fontSize={10}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip />
                <Bar name="HC Orçado" dataKey="orcado" fill={NAVY} radius={[0, 3, 3, 0]} />
                <Bar name="HC Ativo" dataKey="ativo" fill={BLUE} radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Painel>
        <Painel titulo="Distribuição por cargo" subtitulo="Composição do HC Ativo">
          {cargos.length ? (
            <div className="space-y-3">
              {cargos.map((c) => (
                <div key={c.nome}>
                  <div className="mb-1 flex justify-between gap-2 text-xs">
                    <span className="truncate">{c.nome}</span>
                    <span className="font-semibold">{c.ativo}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted">
                    <div
                      className="h-1.5 rounded-full bg-info"
                      style={{ width: `${total.ativo ? (c.ativo / total.ativo) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-16 text-center text-xs text-muted-foreground">
              Nenhum colaborador cadastrado. Importe a base nominal em Quadro de Colaboradores.
            </p>
          )}
        </Painel>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {[
          {
            titulo: "Lojas com maior déficit",
            lista: deficit,
            chave: "deficit" as const,
            tom: "amarelo" as const,
          },
          {
            titulo: "Lojas com maior excedente",
            lista: excedente,
            chave: "excedente" as const,
            tom: "vermelho" as const,
          },
        ].map((ranking) => (
          <Painel
            key={ranking.titulo}
            titulo={ranking.titulo}
            subtitulo="Déficit e excedente brutos, sem compensações"
          >
            {ranking.lista.length ? (
              <div className="space-y-3">
                {ranking.lista.map((l, i) => (
                  <div key={l.nome} className="flex items-center gap-3 text-xs">
                    <span className="w-4 text-muted-foreground">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{l.nome}</span>
                    <Selo tom={ranking.tom}>{l[ranking.chave]}</Selo>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-xs text-muted-foreground">
                Nenhuma loja neste ranking.
              </p>
            )}
          </Painel>
        ))}
      </div>
      <p className="mt-5 text-xs text-muted-foreground">
        Saldo líquido consolidado: <b>{total.saldo}</b> ·{" "}
        {base.orcamentoValidado ? "Orçamento aprovado" : "Proposta ainda não aprovada"} · Volantes e
        compartilhados contabilizados uma única vez.
      </p>
      <Dialog open={!!card} onOpenChange={(a) => !a && setCard(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{card?.titulo} — composição</DialogTitle>
            <DialogDescription>{card?.desc}</DialogDescription>
          </DialogHeader>
          <div className="overflow-x-auto">
            <table className="hc-table">
              <thead>
                <tr>
                  <th>Regional</th>
                  <th>Loja</th>
                  <th>Cargo</th>
                  <th>Orçado</th>
                  <th>Ativo</th>
                  <th>{card?.titulo}</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {comp.map((l) => (
                  <tr key={l.chave}>
                    <td>{nomes.regional(l.regional_id)}</td>
                    <td>{nomes.loja(l.loja_id)}</td>
                    <td>{nomes.cargo(l.cargo_id)}</td>
                    <td>{l.orcado}</td>
                    <td>{l.ativo}</td>
                    <td>
                      {card?.chave === "ocupacao"
                        ? fmtPct(l.orcado ? (l.ativo / l.orcado) * 100 : null)
                        : String(l[card?.chave as keyof LinhaHC] ?? "—")}
                    </td>
                    <td>
                      <StatusSelo status={statusDe(l, base.orcamentoValidado)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!comp.length ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                Nenhum registro nesta composição.
              </p>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
