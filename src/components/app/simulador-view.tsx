import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Cabecalho, Campo, Sel, Selo } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBase, criarNomes, buscarTudo, type Cenario } from "@/lib/data";
import { aplicarCenario, calcularLinhas, isAtivo, type ItemCenario } from "@/lib/hc";
import { useGravar, verificar } from "@/lib/mutation";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { useSessao } from "@/hooks/use-sessao";

export function SimuladorView() {
  const base = useBase();
  const nomes = criarNomes(base);
  const sessao = useSessao();
  const [nome, setNome] = useState("Cenário de planejamento");
  const [id, setId] = useState<string | null>(null);
  const [itens, setItens] = useState<ItemCenario[]>([]);
  const [tipo, setTipo] = useState("admitir");
  const [reg, setReg] = useState("");
  const [loja, setLoja] = useState("");
  const [cargo, setCargo] = useState("");
  const [colab, setColab] = useState("");
  const [qtd, setQtd] = useState(1);
  const [comparar, setComparar] = useState("");
  const cenarios = useQuery({
    queryKey: ["cenarios"],
    queryFn: () => buscarTudo<Cenario>("cenarios"),
  });
  const atuais = calcularLinhas(base);
  const linhas = aplicarCenario(atuais, itens, base.colaboradores);
  const alteradas = linhas.filter((l) => l.variacao || l.orcadoAtual !== l.orcadoProposto);
  const total = linhas.reduce(
    (t, l) => ({
      orcado: t.orcado + l.orcadoProposto,
      projetado: t.projetado + l.projetadoProposto,
      deficit: t.deficit + l.deficitFuturo,
      excedente: t.excedente + l.excedenteFuturo,
    }),
    { orcado: 0, projetado: 0, deficit: 0, excedente: 0 },
  );
  const itensDe = (c: Cenario): ItemCenario[] =>
    Array.isArray(c.itens) ? (c.itens as unknown as ItemCenario[]) : [];
  const outro = cenarios.data?.find((c) => c.id === comparar);
  const outrasLinhas = outro ? aplicarCenario(atuais, itensDe(outro), base.colaboradores) : null;
  const salvar = useGravar(async (_: void) => {
    if (!nome.trim()) throw new Error("Dê um nome ao cenário.");
    const d = { nome, itens: itens as unknown as NonNullable<Json> };
    if (id) verificar(await supabase.from("cenarios").update(d).eq("id", id));
    else {
      const r = verificar(
        await supabase
          .from("cenarios")
          .insert({ ...d, criado_por: sessao.id })
          .select("id")
          .single(),
      );
      if (!r) throw new Error("Não foi possível salvar o cenário.");
      setId(r.id);
    }
  }, "Cenário salvo, sem alterar dados oficiais.");
  const excluir = useGravar(
    async (cid: string) => verificar(await supabase.from("cenarios").delete().eq("id", cid)),
    "Cenário excluído.",
  );
  const enviar = useGravar(async (_: void) => {
    if (!id) throw new Error("Salve o cenário antes de enviar.");
    verificar(
      await supabase
        .from("cenarios")
        .update({ status: "enviado", itens: itens as unknown as NonNullable<Json> })
        .eq("id", id),
    );
  }, "Cenário enviado para análise da Diretoria.");
  const adicionar = () => {
    const uuid = crypto.randomUUID();
    let item: ItemCenario;
    if (tipo === "admitir" || tipo === "orcamento") {
      if (!reg || !cargo) {
        toast.error("Escolha regional e cargo.");
        return;
      }
      item =
        tipo === "admitir"
          ? {
              id: uuid,
              tipo: "admitir",
              regional_id: reg,
              loja_id: loja || null,
              cargo_id: cargo,
              quantidade: Math.max(1, qtd),
            }
          : {
              id: uuid,
              tipo: "orcamento",
              regional_id: reg,
              loja_id: loja || null,
              cargo_id: cargo,
              delta: qtd,
            };
    } else {
      if (!colab) {
        toast.error("Escolha um colaborador.");
        return;
      }
      if (itens.some((i) => "colaborador_id" in i && i.colaborador_id === colab)) {
        toast.error("Este colaborador já possui uma movimentação no cenário.");
        return;
      }
      if (tipo === "desligar")
        item = { id: uuid, tipo: "desligar", colaborador_id: colab, repor: false };
      else {
        if (!reg || !cargo) {
          toast.error("Escolha regional e cargo de destino.");
          return;
        }
        item = {
          id: uuid,
          tipo: tipo === "promover" ? "promover" : "transferir",
          colaborador_id: colab,
          regional_id: reg,
          loja_id: loja || null,
          cargo_id: cargo,
        };
      }
    }
    setItens((a) => [...a, item]);
  };
  const descrever = (i: ItemCenario) =>
    i.tipo === "admitir"
      ? `Admitir ${i.quantidade} · ${nomes.cargo(i.cargo_id)} · ${nomes.loja(i.loja_id)}`
      : i.tipo === "orcamento"
        ? `Orçamento ${i.delta > 0 ? "+" : ""}${i.delta} · ${nomes.cargo(i.cargo_id)} · ${nomes.loja(i.loja_id)}`
        : i.tipo === "desligar"
          ? `Desligar ${nomes.colaborador(i.colaborador_id)} sem reposição`
          : `${i.tipo === "promover" ? "Promover" : "Transferir"} ${nomes.colaborador(i.colaborador_id)} → ${nomes.loja(i.loja_id)} · ${nomes.cargo(i.cargo_id)}`;
  return (
    <>
      <Cabecalho
        titulo="Simulador de Cenários"
        descricao="Teste múltiplas decisões sem modificar os dados reais."
      >
        <Button
          variant="outline"
          onClick={() => {
            setId(null);
            setNome("Novo cenário");
            setItens([]);
          }}
        >
          Novo cenário
        </Button>
        <Button
          variant="outline"
          disabled={salvar.isPending || !itens.length}
          onClick={() => salvar.mutate(undefined)}
        >
          Salvar cenário
        </Button>
        <Button
          disabled={!id || !itens.length || enviar.isPending}
          onClick={() => enviar.mutate(undefined)}
        >
          Enviar para aprovação
        </Button>
      </Cabecalho>
      <div className="mb-5 rounded-lg border border-future/20 bg-future/5 p-3 text-xs text-future">
        Área de simulação independente. Salvar ou enviar um cenário não altera colaboradores,
        orçamento, vagas ou movimentações oficiais.
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_280px]">
        <div>
          <div className="rounded-lg border bg-card p-4">
            <Campo rotulo="Nome do cenário" htmlFor="snome">
              <Input id="snome" value={nome} onChange={(e) => setNome(e.target.value)} />
            </Campo>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Campo rotulo="Decisão">
                <Sel
                  label="Decisão simulada"
                  value={tipo}
                  onChange={setTipo}
                  options={[
                    { value: "admitir", label: "Admitir" },
                    { value: "promover", label: "Promover" },
                    { value: "transferir", label: "Transferir" },
                    { value: "desligar", label: "Desligar sem reposição" },
                    { value: "orcamento", label: "Ajustar orçamento" },
                  ]}
                />
              </Campo>
              {tipo !== "admitir" && tipo !== "orcamento" ? (
                <Campo rotulo="Colaborador">
                  <Sel
                    label="Colaborador simulado"
                    value={colab}
                    onChange={setColab}
                    options={base.colaboradores
                      .filter((c) => isAtivo(c.situacao))
                      .map((c) => ({ value: c.id, label: c.nome }))}
                  />
                </Campo>
              ) : (
                <Campo
                  rotulo={tipo === "orcamento" ? "Variação do orçamento (+/−)" : "Quantidade"}
                  htmlFor="sqtd"
                >
                  <Input
                    id="sqtd"
                    type="number"
                    min={tipo === "orcamento" ? -500 : 1}
                    max={500}
                    value={qtd}
                    onChange={(e) => setQtd(Number(e.target.value))}
                  />
                </Campo>
              )}
              {tipo !== "desligar" ? (
                <>
                  <Campo rotulo="Regional">
                    <Sel
                      label="Regional simulada"
                      value={reg}
                      onChange={(v) => {
                        setReg(v);
                        setLoja("");
                      }}
                      options={base.regionais.map((r) => ({ value: r.id, label: r.nome }))}
                    />
                  </Campo>
                  <Campo rotulo="Loja">
                    <Sel
                      label="Loja simulada"
                      value={loja}
                      onChange={setLoja}
                      todos="Volantes / compartilhados"
                      options={base.lojas
                        .filter((l) => l.regional_id === reg)
                        .map((l) => ({ value: l.id, label: l.nome }))}
                    />
                  </Campo>
                  <Campo rotulo="Cargo">
                    <Sel
                      label="Cargo simulado"
                      value={cargo}
                      onChange={setCargo}
                      options={base.cargos.map((c) => ({ value: c.id, label: c.nome }))}
                    />
                  </Campo>
                </>
              ) : null}
            </div>
            <Button className="mt-4" variant="outline" onClick={adicionar}>
              <Plus className="size-4" /> Adicionar decisão
            </Button>
          </div>
          <div className="mt-4 space-y-2">
            {itens.map((i) => (
              <div
                key={i.id}
                className="flex items-center justify-between gap-2 rounded-md border bg-card p-3 text-xs"
              >
                <span>{descrever(i)}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Remover decisão"
                  onClick={() => setItens((a) => a.filter((x) => x.id !== i.id))}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ["HC Orçado", total.orcado],
              ["HC Projetado", total.projetado],
              ["Déficit futuro", total.deficit],
              ["Excedente futuro", total.excedente],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border bg-card p-4">
                <p className="text-xs text-muted-foreground">{k}</p>
                <p className="mt-2 text-2xl font-semibold text-future">{v}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 overflow-auto rounded-lg border bg-card">
            <table className="hc-table">
              <thead>
                <tr>
                  {[
                    "Unidade / Cargo",
                    "Orçado atual",
                    "Orçado proposto",
                    "HC atual",
                    "HC proposto",
                    "Variação",
                    "Déficit futuro",
                    "Excedente futuro",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {alteradas.map((l) => (
                  <tr key={l.chave}>
                    <td>
                      {nomes.loja(l.loja_id)}
                      <p className="text-xs text-muted-foreground">{nomes.cargo(l.cargo_id)}</p>
                    </td>
                    {[
                      l.orcadoAtual,
                      l.orcadoProposto,
                      l.projetadoAtual,
                      l.projetadoProposto,
                      l.variacao,
                      l.deficitFuturo,
                      l.excedenteFuturo,
                    ].map((v, i) => (
                      <td key={i} className="num">
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {!alteradas.length ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                Adicione decisões para visualizar o comparativo.
              </p>
            ) : null}
          </div>
          {outro && outrasLinhas ? (
            <div className="mt-4 rounded-lg border bg-card p-4 text-sm">
              <h3 className="font-semibold">Comparação com {outro.nome}</h3>
              <p className="mt-2 text-xs text-muted-foreground">
                HC projetado: {total.projetado} (atual) ×{" "}
                {outrasLinhas.reduce((n, l) => n + l.projetadoProposto, 0)} ({outro.nome}). Orçado:{" "}
                {total.orcado} × {outrasLinhas.reduce((n, l) => n + l.orcadoProposto, 0)}. Déficit
                futuro: {total.deficit} × {outrasLinhas.reduce((n, l) => n + l.deficitFuturo, 0)}.
              </p>
            </div>
          ) : null}
        </div>
        <aside className="self-start rounded-lg border bg-card p-4">
          <h2 className="text-sm font-semibold">Cenários salvos</h2>
          <div className="mt-3 space-y-3">
            {cenarios.data?.map((c) => (
              <div key={c.id} className="rounded-md border p-3">
                <button
                  className="text-left text-sm font-medium text-primary"
                  onClick={() => {
                    setId(c.id);
                    setNome(c.nome);
                    setItens(itensDe(c));
                  }}
                >
                  {c.nome}
                </button>
                <div className="mt-2">
                  <Selo tom={c.status === "enviado" ? "roxo" : "cinza"}>
                    {c.status === "enviado" ? "Enviado para análise" : "Rascunho"}
                  </Selo>
                </div>
                {c.criado_por === sessao.id ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-1"
                    onClick={() =>
                      excluir.mutate(c.id, {
                        onSuccess: () => {
                          if (id === c.id) {
                            setId(null);
                            setItens([]);
                          }
                        },
                      })
                    }
                  >
                    Excluir
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
          <Campo rotulo="Comparar com" className="mt-4">
            <Sel
              label="Comparar cenário"
              value={comparar}
              onChange={setComparar}
              todos="Não comparar"
              options={(cenarios.data ?? [])
                .filter((c) => c.id !== id)
                .map((c) => ({ value: c.id, label: c.nome }))}
            />
          </Campo>
        </aside>
      </div>
    </>
  );
}
