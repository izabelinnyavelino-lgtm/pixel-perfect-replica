import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Cabecalho, Campo, Sel, Selo } from "@/components/app/bits";
import { BarraFiltros, filtrarBase, useFiltros } from "@/components/app/filtros";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useSessao } from "@/hooks/use-sessao";
import { supabase } from "@/integrations/supabase/client";
import { useBase, criarNomes, type Vaga } from "@/lib/data";
import {
  VAGA_STATUS_LABEL,
  VAGA_TIPO_LABEL,
  fmtData,
  diasDesde,
  rotulo,
  hojeISO,
} from "@/lib/labels";
import { useGravar, verificar } from "@/lib/mutation";
import { calcularLinhas, chaveDe, isAtivo } from "@/lib/hc";

export function VagasView() {
  const base = useBase();
  const sessao = useSessao();
  const nomes = criarNomes(base);
  const { filtros } = useFiltros();
  const [edit, setEdit] = useState<Vaga | "nova" | null>(null);
  const [status, setStatus] = useState("");
  const vagas = filtrarBase(base, filtros)
    .vagas.filter((v) => !status || v.status === status)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  return (
    <>
      <Cabecalho
        titulo="Gestão de Vagas"
        descricao="Posições reservadas e acompanhamento do recrutamento."
      >
        {sessao.pode("admin", "rh", "recrutamento") ? (
          <Button onClick={() => setEdit("nova")}>
            <Plus className="size-4" /> Nova Vaga
          </Button>
        ) : null}
      </Cabecalho>
      <BarraFiltros base={base} />
      <div className="rounded-lg border bg-card">
        <div className="flex items-center justify-between gap-3 border-b p-3">
          <Sel
            label="Status da vaga"
            value={status}
            onChange={setStatus}
            todos="Todos os status"
            className="w-60"
            options={Object.entries(VAGA_STATUS_LABEL).map(([value, label]) => ({ value, label }))}
          />
          <span className="text-xs text-muted-foreground">{vagas.length} vagas</span>
        </div>
        <div className="overflow-auto">
          <table className="hc-table">
            <thead>
              <tr>
                {[
                  "Vaga",
                  "Loja / Regional",
                  "Cargo",
                  "Tipo",
                  "Abertura",
                  "Prazo",
                  "Dias em aberto",
                  "Status",
                  "Previsão admissão",
                  "Ações",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {vagas.map((v) => (
                <tr key={v.id}>
                  <td>
                    <b>{v.numero}</b>
                    <p className="mt-1 text-xs text-muted-foreground">{v.gestor_solicitante}</p>
                  </td>
                  <td>
                    {nomes.loja(v.loja_id)}
                    <p className="text-xs text-muted-foreground">{nomes.regional(v.regional_id)}</p>
                  </td>
                  <td>{nomes.cargo(v.cargo_id)}</td>
                  <td>{rotulo(VAGA_TIPO_LABEL, v.tipo)}</td>
                  <td>{fmtData(v.data_abertura)}</td>
                  <td
                    className={
                      v.prazo_fechamento &&
                      v.prazo_fechamento < hojeISO() &&
                      !["preenchida", "cancelada"].includes(v.status)
                        ? "text-destructive"
                        : ""
                    }
                  >
                    {fmtData(v.prazo_fechamento)}
                  </td>
                  <td className="num">{diasDesde(v.data_abertura)}</td>
                  <td>
                    <Selo
                      tom={
                        v.status === "preenchida"
                          ? "verde"
                          : ["cancelada", "congelada"].includes(v.status)
                            ? "cinza"
                            : v.status === "aguardando_aprovacao"
                              ? "amarelo"
                              : "azul"
                      }
                    >
                      {rotulo(VAGA_STATUS_LABEL, v.status)}
                    </Selo>
                  </td>
                  <td>{fmtData(v.previsao_admissao)}</td>
                  <td>
                    <Button variant="ghost" size="sm" onClick={() => setEdit(v)}>
                      {sessao.pode("admin", "rh", "recrutamento") ? "Editar" : "Detalhes"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!vagas.length ? (
            <p className="p-10 text-center text-sm text-muted-foreground">
              Nenhuma vaga encontrada.
            </p>
          ) : null}
        </div>
      </div>
      {edit ? <FormVaga vaga={edit} onClose={() => setEdit(null)} /> : null}
    </>
  );
}
function FormVaga({ vaga, onClose }: { vaga: Vaga | "nova"; onClose: () => void }) {
  const base = useBase();
  const sessao = useSessao();
  const v = vaga === "nova" ? null : vaga;
  const [reg, setReg] = useState(v?.regional_id ?? "");
  const [loja, setLoja] = useState(v?.loja_id ?? "");
  const [cargo, setCargo] = useState(v?.cargo_id ?? "");
  const [pos, setPos] = useState(v?.posicao_id ?? "");
  const [qtd, setQtd] = useState(1);
  const [tipo, setTipo] = useState(v?.tipo ?? "reposicao");
  const [motivo, setMotivo] = useState(v?.motivo ?? "");
  const [gestor, setGestor] = useState(v?.gestor_solicitante ?? sessao.nome);
  const [resp, setResp] = useState(v?.responsavel_recrutamento ?? "");
  const [prazo, setPrazo] = useState(v?.prazo_fechamento ?? "");
  const [previsao, setPrevisao] = useState(v?.previsao_admissao ?? "");
  const [status, setStatus] = useState(v?.status ?? "aguardando_aprovacao");
  const linha = calcularLinhas(base).find((l) => l.chave === chaveDe(reg, loja || null, cargo));
  const posicoes = base.posicoes.filter(
    (p) =>
      p.regional_id === reg &&
      p.loja_id === (loja || null) &&
      p.cargo_id === cargo &&
      p.status === "ativa" &&
      !base.vagas.some(
        (x) =>
          x.id !== v?.id &&
          x.posicao_id === p.id &&
          !["preenchida", "cancelada"].includes(x.status),
      ) &&
      (tipo === "substituicao" ||
        !base.colaboradores.some((c) => c.posicao_id === p.id && isAtivo(c.situacao))),
  );
  const aumento = tipo === "aumento_quadro";
  const pode = sessao.pode("admin", "rh", "recrutamento");
  const gravar = useGravar(async (_: void) => {
    if (status === "preenchida" && v?.status !== "preenchida")
      throw new Error("A vaga só pode ser preenchida após confirmação da admissão pelo DP.");
    if (v) {
      verificar(
        await supabase
          .from("vagas")
          .update({
            motivo,
            gestor_solicitante: gestor,
            responsavel_recrutamento: resp || null,
            status,
            previsao_admissao: previsao || null,
            prazo_fechamento: prazo || null,
          })
          .eq("id", v.id),
      );
      return;
    }
    const ps = pos ? [pos] : posicoes.slice(0, qtd).map((p) => p.id);
    if (!aumento && (!base.orcamentoValidado || ps.length < qtd))
      throw new Error("Não há posições aprovadas suficientes disponíveis para esta vaga.");
    if (!aumento && tipo !== "substituicao" && (linha?.vagasLivres ?? 0) < qtd)
      throw new Error("A quantidade ultrapassa o déficit livre do cargo e unidade.");
    verificar(
      await supabase
        .from("vagas")
        .insert(
          Array.from({ length: qtd }, (_, i) => ({
            posicao_id: aumento ? null : (ps[i] ?? null),
            ampliacao: aumento,
            regional_id: reg,
            loja_id: loja || null,
            cargo_id: cargo,
            quantidade: 1,
            tipo,
            motivo,
            gestor_solicitante: gestor,
            responsavel_recrutamento: resp || null,
            prazo_fechamento: prazo || null,
            previsao_admissao: previsao || null,
            status: aumento ? "aguardando_aprovacao" : status,
            criado_por: sessao.id,
          })),
        ),
    );
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!reg || !cargo || !motivo.trim() || !gestor.trim()) {
      toast.error("Preencha os campos obrigatórios.");
      return;
    }
    gravar.mutate(undefined, { onSuccess: onClose });
  };
  const reset = () => setPos("");
  return (
    <Dialog open onOpenChange={(a) => !a && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{v ? v.numero : "Nova Vaga"}</DialogTitle>
          <DialogDescription>
            Uma vaga por posição. Quantidades maiores abrem vagas separadas, evitando reserva
            duplicada.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Regional">
              <Sel
                label="Regional da vaga"
                disabled={!!v}
                value={reg}
                onChange={(x) => {
                  setReg(x);
                  setLoja("");
                  reset();
                }}
                options={base.regionais.map((r) => ({ value: r.id, label: r.nome }))}
              />
            </Campo>
            <Campo rotulo="Loja">
              <Sel
                label="Loja da vaga"
                disabled={!!v}
                value={loja}
                onChange={(x) => {
                  setLoja(x);
                  reset();
                }}
                todos="Volantes / compartilhados"
                options={base.lojas
                  .filter((l) => l.regional_id === reg)
                  .map((l) => ({ value: l.id, label: l.nome }))}
              />
            </Campo>
            <Campo rotulo="Cargo">
              <Sel
                label="Cargo da vaga"
                disabled={!!v}
                value={cargo}
                onChange={(x) => {
                  setCargo(x);
                  reset();
                }}
                options={base.cargos.map((c) => ({ value: c.id, label: c.nome }))}
              />
            </Campo>
            <Campo rotulo="Tipo de vaga">
              <Sel
                label="Tipo de vaga"
                disabled={!!v}
                value={tipo}
                onChange={(x) => {
                  setTipo(x);
                  reset();
                }}
                options={Object.entries(VAGA_TIPO_LABEL).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
            </Campo>
            <Campo rotulo="Quantidade" htmlFor="vqtd">
              <Input
                id="vqtd"
                type="number"
                min={1}
                max={50}
                disabled={!!v || !!pos}
                value={qtd}
                onChange={(e) => setQtd(Math.max(1, Number(e.target.value)))}
              />
            </Campo>
            <Campo rotulo="Posição orçamentária">
              <Sel
                label="Posição da vaga"
                disabled={!!v || aumento}
                value={pos}
                onChange={(x) => {
                  setPos(x);
                  if (x) setQtd(1);
                }}
                todos={aumento ? "Solicitação de ampliação" : "Alocar automaticamente"}
                options={posicoes.map((p) => ({ value: p.id, label: p.codigo }))}
              />
            </Campo>
            <Campo rotulo="Gestor solicitante" htmlFor="vgest">
              <Input
                id="vgest"
                required
                value={gestor}
                onChange={(e) => setGestor(e.target.value)}
              />
            </Campo>
            <Campo rotulo="Responsável pelo recrutamento" htmlFor="vresp">
              <Input id="vresp" value={resp} onChange={(e) => setResp(e.target.value)} />
            </Campo>
            <Campo rotulo="Prazo de fechamento" htmlFor="vprazo">
              <Input
                id="vprazo"
                type="date"
                value={prazo}
                onChange={(e) => setPrazo(e.target.value)}
              />
            </Campo>
            <Campo rotulo="Previsão de admissão" htmlFor="vprev">
              <Input
                id="vprev"
                type="date"
                value={previsao}
                onChange={(e) => setPrevisao(e.target.value)}
              />
            </Campo>
            <Campo rotulo="Status">
              <Sel
                label="Status no formulário de vaga"
                value={status}
                onChange={setStatus}
                options={Object.entries(VAGA_STATUS_LABEL)
                  .filter(([k]) => k !== "preenchida" || v?.status === "preenchida")
                  .map(([value, label]) => ({ value, label }))}
              />
            </Campo>
          </div>
          <Campo rotulo="Motivo" htmlFor="vmot">
            <Textarea
              id="vmot"
              required
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
          </Campo>
          <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
            {aumento
              ? "A vaga ficará vinculada a uma solicitação de ampliação. Requer aprovação de aumento de quadro."
              : `Vagas livres no cargo/unidade: ${base.orcamentoValidado ? (linha?.vagasLivres ?? 0) : "orçamento ainda não aprovado"}. A posição é reservada ao abrir a vaga.`}
          </p>
          {pode ? (
            <Button type="submit" disabled={gravar.isPending}>
              Salvar vaga
            </Button>
          ) : null}
        </form>
      </DialogContent>
    </Dialog>
  );
}
