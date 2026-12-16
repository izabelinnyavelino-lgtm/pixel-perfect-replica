import { useState, type FormEvent } from "react";
import { Plus, Upload, Download, Search, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Cabecalho, Campo, Sel, SituacaoSelo, Selo } from "@/components/app/bits";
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
import { Checkbox } from "@/components/ui/checkbox";
import { useSessao } from "@/hooks/use-sessao";
import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert } from "@/integrations/supabase/types";
import { criarNomes, useBase, type Colaborador } from "@/lib/data";
import { exportarExcel, type LinhaExport } from "@/lib/exportar";
import { lerExcel, prepararColaboradores } from "@/lib/importar";
import {
  fmtData,
  tempoEmpresa,
  SITUACAO_LABEL,
  MOV_TIPO_LABEL,
  MOV_STATUS_LABEL,
  rotulo,
  msgErro,
} from "@/lib/labels";
import { useGravar, verificar } from "@/lib/mutation";

export function nominalExport(
  lista: Colaborador[],
  nomes: ReturnType<typeof criarNomes>,
): LinhaExport[] {
  return lista.map((c) => ({
    Matrícula: c.matricula,
    Nome: c.nome,
    Regional: nomes.regional(c.regional_id),
    Loja: nomes.loja(c.loja_id),
    Departamento: nomes.departamento(c.departamento_id),
    Cargo: nomes.cargo(c.cargo_id),
    "Data de admissão": fmtData(c.data_admissao),
    "Tempo de empresa": tempoEmpresa(c.data_admissao, c.data_desligamento),
    Situação: rotulo(SITUACAO_LABEL, c.situacao),
    Contrato: c.tipo_contrato,
    "Gestor imediato": c.gestor,
    "Data de desligamento": fmtData(c.data_desligamento),
    "Dados fictícios": c.demo ? "Sim" : "Não",
  }));
}
export function ColaboradoresView() {
  const base = useBase();
  const nomes = criarNomes(base);
  const sessao = useSessao();
  const { filtros } = useFiltros();
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<Colaborador | "novo" | null>(null);
  const [hist, setHist] = useState<Colaborador | null>(null);
  const [importando, setImportando] = useState(false);
  const [preview, setPreview] = useState<{
    dados: TablesInsert<"colaboradores">[];
    erros: string[];
  } | null>(null);
  const lista = filtrarBase(base, filtros).colaboradores.filter(
    (c) => !q || `${c.nome} ${c.matricula ?? ""}`.toLowerCase().includes(q.toLowerCase()),
  );
  const importar = useGravar(async (dados: TablesInsert<"colaboradores">[]) => {
    for (let i = 0; i < dados.length; i += 100)
      verificar(
        await supabase
          .from("colaboradores")
          .upsert(dados.slice(i, i + 100), { onConflict: "matricula" }),
      );
    verificar(await supabase.rpc("vincular_posicoes"));
  }, "Base nominal importada.");
  const arquivo = async (f: File) => {
    setImportando(true);
    try {
      setPreview(prepararColaboradores(await lerExcel(f), base));
    } catch (e) {
      toast.error(msgErro(e));
    } finally {
      setImportando(false);
    }
  };
  return (
    <>
      <Cabecalho
        titulo="Quadro de Colaboradores"
        descricao="Base nominal de colaboradores e histórico individual."
      >
        <Button
          variant="outline"
          onClick={() =>
            void exportarExcel(nominalExport(lista, nomes), "Colaboradores_Facell").catch((e) =>
              toast.error(msgErro(e)),
            )
          }
        >
          <Download className="size-4" /> Excel
        </Button>
        {sessao.pode("admin", "rh", "dp") ? (
          <>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm font-medium">
              <Upload className="size-4" />
              {importando ? "Lendo…" : "Importar Excel"}
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                aria-label="Importar colaboradores"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void arquivo(f);
                  e.target.value = "";
                }}
              />
            </label>
            <Button onClick={() => setEdit("novo")}>
              <Plus className="size-4" /> Novo Colaborador
            </Button>
          </>
        ) : null}
      </Cabecalho>
      <BarraFiltros base={base} />
      <div className="rounded-lg border bg-card">
        <div className="flex items-center justify-between gap-3 border-b p-3">
          <div className="relative max-w-md flex-1">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input
              aria-label="Pesquisar colaboradores"
              placeholder="Pesquisar por nome ou matrícula…"
              className="pl-9"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <span className="text-xs text-muted-foreground">{lista.length} colaboradores</span>
        </div>
        <div className="max-h-[65vh] overflow-auto">
          <table className="hc-table">
            <thead>
              <tr>
                {["Colaborador", "Regional / Loja", "Cargo", "Admissão", "Situação", "Ações"].map(
                  (h) => (
                    <th key={h}>{h}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {lista.map((c) => (
                <tr key={c.id}>
                  <td>
                    <button
                      className="text-left font-medium text-primary hover:underline"
                      onClick={() => setHist(c)}
                    >
                      {c.nome}
                    </button>
                    <div className="mt-1 text-[11px] text-muted-foreground">
                      {c.matricula ?? "Sem matrícula"}
                      {c.volante ? " · Volante/compartilhado" : ""}
                    </div>
                  </td>
                  <td>
                    <div>{nomes.loja(c.loja_id)}</div>
                    <span className="text-xs text-muted-foreground">
                      {nomes.regional(c.regional_id)}
                    </span>
                  </td>
                  <td>{nomes.cargo(c.cargo_id)}</td>
                  <td>
                    {fmtData(c.data_admissao)}
                    <div className="mt-1 text-[11px] text-muted-foreground">
                      {tempoEmpresa(c.data_admissao, c.data_desligamento)}
                    </div>
                  </td>
                  <td>
                    <SituacaoSelo situacao={c.situacao} />
                  </td>
                  <td>
                    {sessao.pode("admin", "rh", "dp") ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Editar ${c.nome}`}
                        onClick={() => setEdit(c)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                    ) : (
                      <Button variant="ghost" size="sm" onClick={() => setHist(c)}>
                        Ver histórico
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!lista.length ? (
            <p className="p-10 text-center text-sm text-muted-foreground">
              Nenhum colaborador encontrado. Importe a base nominal ou cadastre um colaborador.
            </p>
          ) : null}
        </div>
      </div>
      {edit ? <FormColaborador registro={edit} onClose={() => setEdit(null)} /> : null}
      <Dialog open={!!hist} onOpenChange={(a) => !a && setHist(null)}>
        <DialogContent className="max-h-[85vh] overflow-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{hist?.nome}</DialogTitle>
            <DialogDescription>Cadastro e histórico individual de movimentações.</DialogDescription>
          </DialogHeader>
          {hist ? (
            <>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ["Matrícula", hist.matricula],
                  ["Empresa", "Grupo Facell"],
                  ["Regional", nomes.regional(hist.regional_id)],
                  ["Loja", nomes.loja(hist.loja_id)],
                  ["Departamento", nomes.departamento(hist.departamento_id)],
                  ["Cargo", nomes.cargo(hist.cargo_id)],
                  ["Gestor", hist.gestor],
                  ["Contrato", hist.tipo_contrato],
                  ["Admissão", fmtData(hist.data_admissao)],
                  ["Desligamento", fmtData(hist.data_desligamento)],
                ].map(([k, v]) => (
                  <div key={k}>
                    <p className="text-xs text-muted-foreground">{k}</p>
                    <p className="mt-1">{v ?? "—"}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3">
                <h3 className="text-sm font-semibold">Lojas de apoio</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {base.lotacoes
                    .filter((l) => l.colaborador_id === hist.id)
                    .map((l) => nomes.loja(l.loja_id))
                    .join(", ") || "Nenhuma loja de apoio cadastrada."}
                </p>
              </div>
              <h3 className="mt-3 text-sm font-semibold">Movimentações</h3>
              {base.movimentacoes
                .filter(
                  (m) => m.colaborador_id === hist.id || m.colaborador_substituido_id === hist.id,
                )
                .map((m) => (
                  <div key={m.id} className="rounded-md border p-3 text-xs">
                    <b>
                      {m.numero} · {rotulo(MOV_TIPO_LABEL, m.tipo)}
                    </b>
                    <p className="mt-1 text-muted-foreground">
                      {fmtData(m.data_prevista)} · {rotulo(MOV_STATUS_LABEL, m.status)}
                    </p>
                    <p className="mt-1">{m.justificativa}</p>
                  </div>
                ))}
              {!base.movimentacoes.some(
                (m) => m.colaborador_id === hist.id || m.colaborador_substituido_id === hist.id,
              ) ? (
                <p className="text-sm text-muted-foreground">Nenhuma movimentação registrada.</p>
              ) : null}
            </>
          ) : null}
        </DialogContent>
      </Dialog>
      <Dialog open={!!preview} onOpenChange={(a) => !a && setPreview(null)}>
        <DialogContent className="max-h-[85vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Conferir importação nominal</DialogTitle>
            <DialogDescription>
              Colunas: Matrícula, Nome, Regional, Loja, Cargo, Departamento, Data de admissão,
              Situação, Gestor, Tipo de contrato e Data de desligamento. Matrículas existentes serão
              atualizadas.
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm">{preview?.dados.length ?? 0} registros para importar.</p>
          {preview?.erros.length ? (
            <div className="max-h-60 overflow-auto rounded-md bg-destructive/5 p-3 text-xs text-destructive">
              {preview.erros.map((e, i) => (
                <p key={i}>{e}</p>
              ))}
            </div>
          ) : (
            <Selo tom="verde">Validação concluída</Selo>
          )}
          <Button
            disabled={importar.isPending || !preview?.dados.length || !!preview.erros.length}
            onClick={() => {
              if (preview) importar.mutate(preview.dados, { onSuccess: () => setPreview(null) });
            }}
          >
            Confirmar importação
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              void exportarExcel(
                [
                  {
                    Matrícula: "FAC001",
                    Nome: "",
                    Regional: "RN",
                    Loja: "01 TIM MIDWAY",
                    Cargo: "Consultor de Vendas",
                    Departamento: "Lojas",
                    "Data de admissão": "",
                    Situação: "Ativo",
                    Gestor: "",
                    "Tipo de contrato": "CLT",
                  },
                ],
                "Modelo_Colaboradores",
              )
            }
          >
            Baixar modelo
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
function FormColaborador({
  registro,
  onClose,
}: {
  registro: Colaborador | "novo";
  onClose: () => void;
}) {
  const base = useBase();
  const c = registro === "novo" ? null : registro;
  const [nome, setNome] = useState(c?.nome ?? "");
  const [matricula, setMatricula] = useState(c?.matricula ?? "");
  const [regional, setRegional] = useState(c?.regional_id ?? "");
  const [loja, setLoja] = useState(c?.loja_id ?? "");
  const [cargo, setCargo] = useState(c?.cargo_id ?? "");
  const [dep, setDep] = useState(c?.departamento_id ?? "");
  const [gestor, setGestor] = useState(c?.gestor ?? "");
  const [adm, setAdm] = useState(c?.data_admissao ?? "");
  const [desl, setDesl] = useState(c?.data_desligamento ?? "");
  const [sit, setSit] = useState(c?.situacao ?? "ativo");
  const [contrato, setContrato] = useState(c?.tipo_contrato ?? "CLT");
  const [volante, setVolante] = useState(c?.volante ?? false);
  const [apoios, setApoios] = useState<string[]>(
    base.lotacoes.filter((l) => l.colaborador_id === c?.id).map((l) => l.loja_id),
  );
  const gravar = useGravar(async (_: void) => {
    const d: TablesInsert<"colaboradores"> = {
      nome: nome.trim(),
      matricula: matricula.trim() || null,
      empresa_id: base.empresaId,
      regional_id: regional || null,
      loja_id: loja || null,
      cargo_id: cargo || null,
      departamento_id: dep || null,
      gestor: gestor || null,
      data_admissao: adm || null,
      data_desligamento: desl || null,
      situacao: sit,
      tipo_contrato: contrato,
      volante,
      origem: c?.origem ?? "manual",
      demo: c?.demo ?? false,
    };
    const res = c
      ? verificar(
          await supabase.from("colaboradores").update(d).eq("id", c.id).select("id").single(),
        )
      : verificar(await supabase.from("colaboradores").insert(d).select("id").single());
    if (!res) throw new Error("Não foi possível salvar o colaborador.");
    verificar(await supabase.from("lotacoes").delete().eq("colaborador_id", res.id));
    if (apoios.length)
      verificar(
        await supabase
          .from("lotacoes")
          .insert(apoios.map((l) => ({ colaborador_id: res.id, loja_id: l }))),
      );
    verificar(await supabase.rpc("vincular_posicoes"));
  });
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !regional || !cargo || (!loja && !volante)) {
      toast.error("Informe nome, regional, cargo e loja, ou marque como volante/compartilhado.");
      return;
    }
    gravar.mutate(undefined, { onSuccess: onClose });
  };
  return (
    <Dialog open onOpenChange={(a) => !a && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{c ? "Editar Colaborador" : "Novo Colaborador"}</DialogTitle>
          <DialogDescription>
            O cadastro deve refletir uma confirmação cadastral real do Departamento Pessoal.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={enviar} className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Nome completo" htmlFor="cnome" className="col-span-2">
              <Input id="cnome" required value={nome} onChange={(e) => setNome(e.target.value)} />
            </Campo>
            <Campo rotulo="Matrícula" htmlFor="cmat">
              <Input id="cmat" value={matricula} onChange={(e) => setMatricula(e.target.value)} />
            </Campo>
            <Campo rotulo="Tipo de contrato" htmlFor="ctipo">
              <Input id="ctipo" value={contrato} onChange={(e) => setContrato(e.target.value)} />
            </Campo>
            <Campo rotulo="Regional">
              <Sel
                label="Regional do colaborador"
                value={regional}
                onChange={(v) => {
                  setRegional(v);
                  setLoja("");
                }}
                options={base.regionais.map((r) => ({ value: r.id, label: r.nome }))}
              />
            </Campo>
            <Campo rotulo="Loja">
              <Sel
                label="Loja do colaborador"
                value={loja}
                onChange={setLoja}
                todos="Sem loja fixa"
                options={base.lojas
                  .filter((l) => l.regional_id === regional)
                  .map((l) => ({ value: l.id, label: l.nome }))}
              />
            </Campo>
            <Campo rotulo="Cargo">
              <Sel
                label="Cargo do colaborador"
                value={cargo}
                onChange={setCargo}
                options={base.cargos.map((c) => ({ value: c.id, label: c.nome }))}
              />
            </Campo>
            <Campo rotulo="Departamento">
              <Sel
                label="Departamento do colaborador"
                value={dep}
                onChange={setDep}
                todos="Não informado"
                options={base.departamentos.map((d) => ({ value: d.id, label: d.nome }))}
              />
            </Campo>
            <Campo rotulo="Data de admissão" htmlFor="cadm">
              <Input id="cadm" type="date" value={adm} onChange={(e) => setAdm(e.target.value)} />
            </Campo>
            <Campo rotulo="Data de desligamento" htmlFor="cdes">
              <Input id="cdes" type="date" value={desl} onChange={(e) => setDesl(e.target.value)} />
            </Campo>
            <Campo rotulo="Situação">
              <Sel
                label="Situação do colaborador"
                value={sit}
                onChange={setSit}
                options={Object.entries(SITUACAO_LABEL).map(([value, label]) => ({ value, label }))}
              />
            </Campo>
            <Campo rotulo="Gestor imediato" htmlFor="cgest">
              <Input id="cgest" value={gestor} onChange={(e) => setGestor(e.target.value)} />
            </Campo>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={volante} onCheckedChange={(v) => setVolante(v === true)} /> Volante
            ou compartilhado entre lojas
          </label>
          {volante ? (
            <div>
              <p className="mb-2 text-xs text-muted-foreground">
                Lojas de apoio (não duplicam o HC)
              </p>
              <div className="grid grid-cols-2 gap-2">
                {base.lojas
                  .filter((l) => l.regional_id === regional)
                  .map((l) => (
                    <label key={l.id} className="flex items-center gap-2 text-xs">
                      <Checkbox
                        checked={apoios.includes(l.id)}
                        onCheckedChange={(v) =>
                          setApoios((a) => (v ? [...a, l.id] : a.filter((id) => id !== l.id)))
                        }
                      />
                      {l.nome}
                    </label>
                  ))}
              </div>
            </div>
          ) : null}
          <Button type="submit" disabled={gravar.isPending}>
            Salvar colaborador
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
