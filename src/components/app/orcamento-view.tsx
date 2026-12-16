import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Upload, Copy } from "lucide-react";
import { toast } from "sonner";
import { Cabecalho, Campo, Sel, Selo } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useSessao } from "@/hooks/use-sessao";
import { supabase } from "@/integrations/supabase/client";
import { useBase, criarNomes, buscarTudo, type Posicao } from "@/lib/data";
import { VERSAO_STATUS_LABEL, fmtData, fmtDataHora, hojeISO, msgErro, rotulo } from "@/lib/labels";
import { useGravar, verificar } from "@/lib/mutation";
import { lerOrcamento } from "@/lib/importar";

export function OrcamentoView() {
  const base = useBase();
  const sessao = useSessao();
  const nomes = criarNomes(base);
  const [id, setId] = useState(base.versaoRef?.id ?? "");
  const [nova, setNova] = useState(false);
  const [nome, setNome] = useState("Proposta HC 2027");
  const [ano, setAno] = useState(2027);
  const [inicio, setInicio] = useState("2027-01-01");
  const [fim, setFim] = useState("2027-12-31");
  const [duplicar, setDuplicar] = useState(false);
  const [adicionar, setAdicionar] = useState(false);
  const [reg, setReg] = useState("");
  const [loja, setLoja] = useState("");
  const [cargo, setCargo] = useState("");
  const [quantidade, setQuantidade] = useState(1);
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof lerOrcamento>> | null>(null);
  const [aguardando, setAguardando] = useState(false);
  const v = base.versoes.find((x) => x.id === id);
  const podeEditar = sessao.pode("admin", "rh");
  const draft = v?.status === "rascunho";
  const posQuery = useQuery({
    queryKey: ["posicoes", id],
    queryFn: () => buscarTudo<Posicao>("posicoes", "*", { coluna: "versao_id", valor: id }),
    enabled: !!id,
  });
  const ps = posQuery.data ?? [];
  const criar = useGravar(async (_: void) => {
    if (duplicar && id) {
      const r = verificar(
        await supabase.rpc("duplicar_orcamento", {
          _versao: id,
          _nome: nome,
          _ano: ano,
          _inicio: inicio,
          _fim: fim,
        }),
      );
      if (!r) throw new Error("Não foi possível duplicar a versão.");
      setId(r);
    } else {
      const r = verificar(
        await supabase
          .from("orcamento_versoes")
          .insert({
            nome,
            ano,
            vigencia_inicio: inicio,
            vigencia_fim: fim || null,
            criado_por: sessao.id,
          })
          .select("id")
          .single(),
      );
      if (!r) throw new Error("Não foi possível criar a versão.");
      setId(r.id);
    }
  }, "Versão orçamentária criada.");
  const incluir = useGravar(
    async (_: void) =>
      verificar(
        await supabase
          .from("posicoes")
          .insert(
            Array.from({ length: quantidade }, () => ({
              versao_id: id,
              regional_id: reg,
              loja_id: loja || null,
              cargo_id: cargo,
              departamento_id: base.departamentos[0]?.id ?? null,
            })),
          ),
      ),
    "Posições incluídas.",
  );
  const importar = useGravar(async (_: void) => {
    if (!preview || preview.erros.length) throw new Error("Corrija os erros antes de importar.");
    if (ps.length)
      throw new Error(
        "Importe em uma versão vazia para evitar duplicidades. Crie uma nova versão sem duplicar.",
      );
    const dados = preview.dados.flatMap((d) =>
      Array.from({ length: d.quantidade }, () => ({
        versao_id: id,
        regional_id: d.regional_id,
        loja_id: d.loja_id,
        cargo_id: d.cargo_id,
        departamento_id: base.departamentos[0]?.id ?? null,
      })),
    );
    for (let i = 0; i < dados.length; i += 200)
      verificar(await supabase.from("posicoes").insert(dados.slice(i, i + 200)));
  }, "Orçamento importado como proposta.");
  const acao = useGravar(async (a: string) => {
    if (a === "validar") verificar(await supabase.rpc("validar_orcamento", { _versao: id }));
    if (a === "aprovar") verificar(await supabase.rpc("aprovar_orcamento", { _versao: id }));
    if (a === "devolver") verificar(await supabase.rpc("devolver_orcamento", { _versao: id }));
  }, "Situação do orçamento atualizada.");
  const mudarPos = useGravar(async (d: { id: string; status: string }) =>
    verificar(await supabase.from("posicoes").update({ status: d.status }).eq("id", d.id)),
  );
  const remover = useGravar(
    async (pid: string) => verificar(await supabase.from("posicoes").delete().eq("id", pid)),
    "Posição removida da proposta.",
  );
  const ler = async (f: File) => {
    setAguardando(true);
    try {
      setPreview(await lerOrcamento(f, base));
    } catch (e) {
      toast.error(msgErro(e));
    } finally {
      setAguardando(false);
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    criar.mutate(undefined, { onSuccess: () => setNova(false) });
  };
  return (
    <>
      <Cabecalho
        titulo="Orçamento de Headcount"
        descricao="Propostas, posições e versões do orçamento aprovado."
      >
        {podeEditar ? (
          <>
            <Button
              variant="outline"
              onClick={() => {
                setDuplicar(true);
                setNova(true);
              }}
              disabled={!id}
            >
              <Copy className="size-4" /> Duplicar versão
            </Button>
            <Button
              onClick={() => {
                setDuplicar(false);
                setNova(true);
              }}
            >
              <Plus className="size-4" /> Nova Versão
            </Button>
          </>
        ) : null}
      </Cabecalho>
      <div className="mb-5 rounded-lg border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Sel
            label="Versão orçamentária"
            className="w-80"
            value={id}
            onChange={setId}
            options={base.versoes.map((v) => ({ value: v.id, label: `${v.nome} · ${v.ano}` }))}
          />
          <div className="flex flex-wrap gap-2">
            {draft && podeEditar ? (
              <>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm">
                  <Upload className="size-4" />
                  {aguardando ? "Lendo…" : "Importar Excel"}
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    className="sr-only"
                    aria-label="Importar orçamento"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void ler(f);
                      e.target.value = "";
                    }}
                  />
                </label>
                <Button variant="outline" onClick={() => setAdicionar(true)}>
                  Adicionar posições
                </Button>
                <Button
                  disabled={acao.isPending || !ps.length}
                  onClick={() => acao.mutate("validar")}
                >
                  Validar proposta (RH)
                </Button>
              </>
            ) : null}
            {v?.status === "aguardando_aprovacao" && sessao.pode("admin", "diretoria") ? (
              <Button disabled={acao.isPending} onClick={() => acao.mutate("aprovar")}>
                Aprovar orçamento (Diretoria)
              </Button>
            ) : null}
            {v?.status === "aguardando_aprovacao" && sessao.pode("admin", "rh", "diretoria") ? (
              <Button
                variant="outline"
                disabled={acao.isPending}
                onClick={() => acao.mutate("devolver")}
              >
                Devolver para ajustes
              </Button>
            ) : null}
          </div>
        </div>
        {v ? (
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <Selo
              tom={
                v.status === "aprovado" ? "verde" : v.status === "arquivado" ? "cinza" : "amarelo"
              }
            >
              {rotulo(VERSAO_STATUS_LABEL, v.status)}
            </Selo>
            <span>
              Vigência: {fmtData(v.vigencia_inicio)} a {fmtData(v.vigencia_fim)}
            </span>
            <span>{ps.filter((p) => p.status !== "extinta").length} posições</span>
            <span>Validado em: {fmtDataHora(v.validado_em)}</span>
            <span>Aprovado em: {fmtDataHora(v.aprovado_em)}</span>
          </div>
        ) : null}
      </div>
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-5">
        {base.regionais.map((r) => (
          <div key={r.id} className="rounded-lg border bg-card p-4">
            <p className="text-xs text-muted-foreground">{r.nome}</p>
            <p className="mt-2 text-2xl font-semibold">
              {ps.filter((p) => p.regional_id === r.id && p.status !== "extinta").length}
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">posições propostas/orçadas</p>
          </div>
        ))}
      </div>
      <div className="max-h-[60vh] overflow-auto rounded-lg border bg-card">
        <table className="hc-table">
          <thead>
            <tr>
              {["Posição", "Regional", "Loja", "Cargo", "Situação", "Ações"].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ps.map((p) => (
              <tr key={p.id}>
                <td className="font-medium">{p.codigo}</td>
                <td>{nomes.regional(p.regional_id)}</td>
                <td>{nomes.loja(p.loja_id)}</td>
                <td>{nomes.cargo(p.cargo_id)}</td>
                <td>
                  <Selo tom={p.status === "ativa" ? "verde" : "cinza"}>
                    {p.status === "ativa"
                      ? "Ativa"
                      : p.status === "congelada"
                        ? "Congelada"
                        : "Extinta"}
                  </Selo>
                </td>
                <td>
                  {podeEditar && v?.status !== "arquivado" ? (
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={mudarPos.isPending || p.status === "extinta"}
                        onClick={() =>
                          mudarPos.mutate({
                            id: p.id,
                            status: p.status === "congelada" ? "ativa" : "congelada",
                          })
                        }
                      >
                        {p.status === "congelada" ? "Descongelar" : "Congelar"}
                      </Button>
                      {draft ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={remover.isPending}
                          onClick={() => remover.mutate(p.id)}
                        >
                          Excluir
                        </Button>
                      ) : null}
                    </div>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!ps.length ? (
          <p className="p-10 text-center text-sm text-muted-foreground">
            Nenhuma posição nesta versão. Adicione posições ou importe uma planilha.
          </p>
        ) : null}
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Cada posição tem um identificador único. Orçamentos aprovados não são sobrescritos pela
        Sólides; alterações de quantidade exigem nova versão.
      </p>
      <Dialog open={nova} onOpenChange={setNova}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {duplicar ? "Duplicar orçamento" : "Nova versão orçamentária"}
            </DialogTitle>
            <DialogDescription>
              A nova versão é criada como proposta aguardando validação do RH.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="grid gap-3">
            <Campo rotulo="Nome da versão" htmlFor="onome">
              <Input id="onome" required value={nome} onChange={(e) => setNome(e.target.value)} />
            </Campo>
            <Campo rotulo="Ano" htmlFor="oano">
              <Input
                id="oano"
                type="number"
                required
                min={2020}
                max={2100}
                value={ano}
                onChange={(e) => setAno(Number(e.target.value))}
              />
            </Campo>
            <div className="grid grid-cols-2 gap-3">
              <Campo rotulo="Início da vigência" htmlFor="oini">
                <Input
                  id="oini"
                  type="date"
                  required
                  value={inicio}
                  onChange={(e) => setInicio(e.target.value)}
                />
              </Campo>
              <Campo rotulo="Fim da vigência" htmlFor="ofim">
                <Input id="ofim" type="date" value={fim} onChange={(e) => setFim(e.target.value)} />
              </Campo>
            </div>
            <Button type="submit" disabled={criar.isPending}>
              Criar versão
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={adicionar} onOpenChange={setAdicionar}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar posições à proposta</DialogTitle>
            <DialogDescription>
              São criadas posições individuais, todas com identificador único.
            </DialogDescription>
          </DialogHeader>
          <Campo rotulo="Regional">
            <Sel
              label="Regional das posições"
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
              label="Loja das posições"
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
              label="Cargo das posições"
              value={cargo}
              onChange={setCargo}
              options={base.cargos.map((c) => ({ value: c.id, label: c.nome }))}
            />
          </Campo>
          <Campo rotulo="Quantidade" htmlFor="oqtd">
            <Input
              id="oqtd"
              type="number"
              min={1}
              max={500}
              value={quantidade}
              onChange={(e) => setQuantidade(Math.max(1, Math.min(500, Number(e.target.value))))}
            />
          </Campo>
          <Button
            disabled={!reg || !cargo || incluir.isPending}
            onClick={() => incluir.mutate(undefined, { onSuccess: () => setAdicionar(false) })}
          >
            Incluir posições
          </Button>
        </DialogContent>
      </Dialog>
      <Dialog open={!!preview} onOpenChange={(a) => !a && setPreview(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Conferir importação do orçamento</DialogTitle>
            <DialogDescription>
              Aba HC 2026 ATUAL, ou colunas Regional, Loja, Cargo e Quantidade. Não duplicamos
              subtotais.
            </DialogDescription>
          </DialogHeader>
          <p>{preview?.dados.reduce((n, d) => n + d.quantidade, 0)} posições encontradas.</p>
          {ps.length ? (
            <p className="text-xs text-destructive">
              Esta versão já possui posições. Crie uma nova versão vazia para evitar duplicidades.
            </p>
          ) : null}
          {preview?.erros.map((e, i) => (
            <p key={i} className="text-xs text-destructive">
              {e}
            </p>
          ))}
          <Button
            disabled={importar.isPending || !!ps.length || !!preview?.erros.length}
            onClick={() => importar.mutate(undefined, { onSuccess: () => setPreview(null) })}
          >
            Confirmar importação como proposta
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
