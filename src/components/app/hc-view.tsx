import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Download, Search } from "lucide-react";
import { toast } from "sonner";
import { Cabecalho, Sel, StatusSelo, SituacaoSelo, Vazio } from "@/components/app/bits";
import { BarraFiltros, filtrarBase, useFiltros } from "@/components/app/filtros";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useBase, criarNomes, type Nomes, type Base } from "@/lib/data";
import { calcularLinhas, totalizar, statusDe, ocupacao, type LinhaHC, type Totais } from "@/lib/hc";
import { fmtPct, msgErro } from "@/lib/labels";
import { exportarExcel, type LinhaExport } from "@/lib/exportar";

export function linhasExport(linhas: LinhaHC[], nomes: Nomes, validado: boolean): LinhaExport[] {
  return linhas.map((l) => ({
    Regional: nomes.regional(l.regional_id),
    Loja: nomes.loja(l.loja_id),
    Cargo: nomes.cargo(l.cargo_id),
    "HC Orçado": l.orcado,
    "HC Ativo": l.ativo,
    Afastados: l.afastados,
    Férias: l.ferias,
    "HC Disponível": l.disponivel,
    Saldo: l.saldo,
    "Déficit bruto": l.deficit,
    "Excedente bruto": l.excedente,
    "Vagas livres": l.vagasLivres,
    "Em recrutamento": l.vagasRecrutamento,
    "Admissões programadas": l.admissoes,
    "Desligamentos programados": l.desligamentos,
    "HC Projetado": l.projetado,
    Ocupação: fmtPct(ocupacao(l.ativo, l.orcado)),
    Status: validado ? statusDe(l, validado) : "Orçamento pendente",
  }));
}

export function Nominal({
  ids,
  titulo,
  base,
  onClose,
}: {
  ids: string[] | null;
  titulo: string;
  base: Base;
  onClose: () => void;
}) {
  const nomes = criarNomes(base);
  const lista = base.colaboradores.filter((c) => ids?.includes(c.id));
  return (
    <Dialog open={ids !== null} onOpenChange={(a) => !a && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>
            {lista.length} colaborador(es) na composição do indicador.
          </DialogDescription>
        </DialogHeader>
        {lista.length ? (
          <div className="overflow-x-auto">
            <table className="hc-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Loja</th>
                  <th>Cargo</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((c) => (
                  <tr key={c.id}>
                    <td>{c.nome}</td>
                    <td>{nomes.loja(c.loja_id)}</td>
                    <td>{nomes.cargo(c.cargo_id)}</td>
                    <td>
                      <SituacaoSelo situacao={c.situacao} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Vazio>Nenhum colaborador nesta composição.</Vazio>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function HeadcountView() {
  const base = useBase();
  const nomes = criarNomes(base);
  const { filtros } = useFiltros();
  const [q, setQ] = useState("");
  const [visao, setVisao] = useState("loja");
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const [nominal, setNominal] = useState<{ ids: string[]; titulo: string } | null>(null);
  const [ordem, setOrdem] = useState("nome");
  const linhas = useMemo(
    () =>
      calcularLinhas(filtrarBase(base, filtros)).filter(
        (l) =>
          !q ||
          `${nomes.regional(l.regional_id)} ${nomes.loja(l.loja_id)} ${nomes.cargo(l.cargo_id)}`
            .toLowerCase()
            .includes(q.toLowerCase()),
      ),
    [base, filtros, q],
  );
  const totais = totalizar(linhas);
  const toggle = (k: string) =>
    setAbertos((s) => {
      const t = new Set(s);
      if (t.has(k)) t.delete(k);
      else t.add(k);
      return t;
    });
  const mostrar = (ls: LinhaHC[], titulo: string) =>
    setNominal({ ids: ls.flatMap((l) => l.colaboradores), titulo });
  const cols = (t: Totais, ls: LinhaHC[], titulo: string) => (
    <>
      <td className="num">{t.orcado}</td>
      <td className="num">
        <button
          className="text-primary underline decoration-primary/30 underline-offset-4"
          onClick={() => mostrar(ls, titulo)}
        >
          {t.ativo}
        </button>
      </td>
      <td className="num">{t.afastados}</td>
      <td className="num">{t.ferias}</td>
      <td className="num">{t.disponivel}</td>
      <td className="num">
        {t.saldo > 0 ? "+" : ""}
        {t.saldo}
      </td>
      <td className="num">{t.vagasRecrutamento}</td>
      <td className="num text-future">{t.admissoes}</td>
      <td className="num text-future">{t.desligamentos}</td>
      <td className="num text-future">{t.projetado}</td>
      <td className="num">{fmtPct(t.ocupacao)}</td>
      <td>
        <StatusSelo status={statusDe(t, base.orcamentoValidado)} />
      </td>
    </>
  );
  const exportar = () =>
    void exportarExcel(
      linhasExport(linhas, nomes, base.orcamentoValidado),
      "Headcount_Facell",
    ).catch((e) => toast.error(msgErro(e)));
  const sort = (a: LinhaHC[], b: LinhaHC[]) =>
    ordem === "deficit"
      ? totalizar(b).deficit - totalizar(a).deficit
      : ordem === "ativo"
        ? totalizar(b).ativo - totalizar(a).ativo
        : nomes.loja(a[0]?.loja_id ?? null).localeCompare(nomes.loja(b[0]?.loja_id ?? null));
  return (
    <>
      <Cabecalho
        titulo="Gestão de Headcount"
        descricao="Quadro consolidado e composição nominal por regional, loja e cargo."
      >
        <Button variant="outline" onClick={exportar}>
          <Download className="size-4" /> Exportar Excel
        </Button>
      </Cabecalho>
      <BarraFiltros base={base} />
      {!base.orcamentoValidado ? (
        <div className="mb-4 rounded-md border bg-muted px-4 py-3 text-xs text-muted-foreground">
          Os números orçados são uma proposta, ainda não aprovada. A classificação permanece como
          orçamento pendente até a aprovação da Diretoria.
        </div>
      ) : null}
      <div className="rounded-lg border bg-card">
        <div className="flex flex-wrap items-center gap-3 border-b p-3">
          <div className="relative min-w-48 flex-1">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input
              aria-label="Pesquisar headcount"
              placeholder="Pesquisar loja, regional ou cargo…"
              className="pl-9"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <Sel
            label="Visualização"
            className="w-48"
            value={visao}
            onChange={setVisao}
            options={[
              { value: "loja", label: "Consolidada por loja" },
              { value: "cargo", label: "Detalhada por cargo" },
            ]}
          />
          <Sel
            label="Ordenar"
            className="w-40"
            value={ordem}
            onChange={setOrdem}
            options={[
              { value: "nome", label: "Nome da loja" },
              { value: "deficit", label: "Maior déficit" },
              { value: "ativo", label: "Maior HC ativo" },
            ]}
          />
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              setAbertos(
                new Set(
                  linhas.flatMap((l) => [
                    l.regional_id,
                    `${l.regional_id}|${l.loja_id ?? ""}`,
                    l.chave,
                  ]),
                ),
              )
            }
          >
            Expandir tudo
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setAbertos(new Set())}>
            Recolher tudo
          </Button>
        </div>
        <div className="max-h-[65vh] overflow-auto">
          <table className="hc-table min-w-[1350px]">
            <thead>
              <tr>
                {[
                  "Regional / Loja / Cargo",
                  "Coordenador",
                  "HC Orçado",
                  "HC Ativo",
                  "Afastados",
                  "Férias",
                  "HC Disponível",
                  "Saldo",
                  "Recrutamento",
                  "Admissões",
                  "Desligamentos",
                  "HC Projetado",
                  "Ocupação",
                  "Status",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="bg-primary/5 font-semibold">
                <td>Grupo Facell</td>
                <td>—</td>
                {cols(totais, linhas, "Grupo Facell – HC Ativo")}
              </tr>
              {base.regionais.map((r) => {
                const ls = linhas.filter((l) => l.regional_id === r.id);
                if (!ls.length) return null;
                const lojas = [...new Set(ls.map((l) => l.loja_id))]
                  .map((id) => ls.filter((l) => l.loja_id === id))
                  .sort(sort);
                return (
                  <Rows key={r.id}>
                    <tr className="bg-secondary/50 font-medium">
                      <td>
                        <button
                          className="inline-flex items-center gap-2"
                          onClick={() => toggle(r.id)}
                        >
                          {abertos.has(r.id) ? (
                            <ChevronDown className="size-4" />
                          ) : (
                            <ChevronRight className="size-4" />
                          )}
                          {r.nome}
                        </button>
                      </td>
                      <td>{r.coordenador ?? "—"}</td>
                      {cols(totalizar(ls), ls, `${r.nome} – HC Ativo`)}
                    </tr>
                    {abertos.has(r.id)
                      ? lojas.map((lot) => {
                          const id = lot[0]?.loja_id ?? null;
                          const k = `${r.id}|${id ?? ""}`;
                          const nome = nomes.loja(id);
                          return (
                            <Rows key={k}>
                              <tr>
                                <td>
                                  <button
                                    className="ml-5 inline-flex items-center gap-2"
                                    onClick={() => toggle(k)}
                                  >
                                    {abertos.has(k) ? (
                                      <ChevronDown className="size-4" />
                                    ) : (
                                      <ChevronRight className="size-4" />
                                    )}
                                    {nome}
                                  </button>
                                </td>
                                <td>{r.coordenador ?? "—"}</td>
                                {cols(totalizar(lot), lot, `${nome} – HC Ativo`)}
                              </tr>
                              {abertos.has(k) || visao === "cargo"
                                ? lot.map((l) => (
                                    <Rows key={l.chave}>
                                      <tr className="bg-muted/30">
                                        <td>
                                          <button
                                            className="ml-10 inline-flex items-center gap-2 text-xs"
                                            onClick={() => toggle(l.chave)}
                                          >
                                            {abertos.has(l.chave) ? (
                                              <ChevronDown className="size-3" />
                                            ) : (
                                              <ChevronRight className="size-3" />
                                            )}
                                            {nomes.cargo(l.cargo_id)}
                                          </button>
                                        </td>
                                        <td className="text-muted-foreground">—</td>
                                        {cols(
                                          totalizar([l]),
                                          [l],
                                          `${nome} · ${nomes.cargo(l.cargo_id)}`,
                                        )}
                                      </tr>
                                      {abertos.has(l.chave)
                                        ? base.colaboradores
                                            .filter((c) => l.colaboradores.includes(c.id))
                                            .map((c) => (
                                              <tr key={c.id}>
                                                <td className="pl-16 text-xs">{c.nome}</td>
                                                <td
                                                  colSpan={12}
                                                  className="text-xs text-muted-foreground"
                                                >
                                                  {c.matricula ?? "Sem matrícula"}
                                                </td>
                                                <td>
                                                  <SituacaoSelo situacao={c.situacao} />
                                                </td>
                                              </tr>
                                            ))
                                        : null}
                                    </Rows>
                                  ))
                                : null}
                            </Rows>
                          );
                        })
                      : null}
                  </Rows>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="border-t px-4 py-3 text-xs text-muted-foreground">
          Déficit bruto: <b className="text-warning-foreground">{totais.deficit}</b> · Excedente
          bruto: <b className="text-destructive">{totais.excedente}</b> · Saldo líquido:{" "}
          <b>{totais.saldo}</b> · Volantes são contados uma única vez.
        </div>
      </div>
      <Nominal
        ids={nominal?.ids ?? null}
        titulo={nominal?.titulo ?? "HC Ativo"}
        base={base}
        onClose={() => setNominal(null)}
      />
    </>
  );
}
import { Fragment, type ReactNode } from "react";
function Rows({ children }: { children: ReactNode }) {
  return <Fragment>{children}</Fragment>;
}
