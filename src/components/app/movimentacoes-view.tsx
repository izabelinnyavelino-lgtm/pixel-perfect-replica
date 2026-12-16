import { useState, type FormEvent } from "react";
import { getRouteApi } from "@tanstack/react-router";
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
import { useBase, criarNomes, type Movimentacao, buscarTudo, type Aprovacao } from "@/lib/data";
import { calcularLinhas, chaveDe, isAtivo } from "@/lib/hc";
import {
  MOV_STATUS_LABEL,
  MOV_TIPO_LABEL,
  ACAO_LABEL,
  fmtData,
  fmtDataHora,
  hojeISO,
  rotulo,
} from "@/lib/labels";
import { useGravar, verificar } from "@/lib/mutation";
import { useQuery } from "@tanstack/react-query";

const api = getRouteApi("/_authenticated/movimentacoes");
export function MovimentacoesView() {
  const base = useBase();
  const nomes = criarNomes(base);
  const sessao = useSessao();
  const { filtros } = useFiltros();
  const search = api.useSearch();
  const navigate = api.useNavigate();
  const [nova, setNova] = useState(search.nova === true);
  const [det, setDet] = useState<Movimentacao | null>(null);
  const [status, setStatus] = useState("");
  const movs = filtrarBase(base, filtros).movimentacoes.filter(
    (m) => !status || m.status === status,
  );
  const fechar = () => {
    setNova(false);
    void navigate({ search: {} });
  };
  return (
    <>
      <Cabecalho
        titulo="Movimentações"
        descricao="Solicitações, comparativo de impacto e aprovações de pessoal."
      >
        <Button onClick={() => setNova(true)}>
          <Plus className="size-4" /> Nova Movimentação
        </Button>
      </Cabecalho>
      <BarraFiltros base={base} />
      <div className="mb-4 flex flex-wrap gap-2 text-xs">
        <Selo tom="azul">Solicitante</Selo>
        <span className="self-center text-muted-foreground">→</span>
        <Selo tom="azul">RH</Selo>
        <span className="self-center text-muted-foreground">→</span>
        <Selo tom="amarelo">Diretoria (se necessário)</Selo>
        <span className="self-center text-muted-foreground">→</span>
        <Selo tom="roxo">DP · confirmação cadastral</Selo>
        <span className="self-center text-muted-foreground">→</span>
        <Selo tom="verde">Efetivação</Selo>
      </div>
      <div className="rounded-lg border bg-card">
        <div className="border-b p-3">
          <Sel
            label="Status das movimentações"
            className="w-72"
            value={status}
            onChange={setStatus}
            todos="Todas as movimentações"
            options={Object.entries(MOV_STATUS_LABEL).map(([value, label]) => ({ value, label }))}
          />
        </div>
        <div className="overflow-auto">
          <table className="hc-table">
            <thead>
              <tr>
                {[
                  "Solicitação",
                  "Colaborador / Candidato",
                  "Origem",
                  "Destino",
                  "Data prevista",
                  "Status",
                  "Ações",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {movs.map((m) => (
                <tr key={m.id}>
                  <td>
                    <b>{m.numero}</b>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {rotulo(MOV_TIPO_LABEL, m.tipo)}
                    </p>
                  </td>
                  <td>{m.nome_candidato || nomes.colaborador(m.colaborador_id)}</td>
                  <td>
                    {m.regional_origem_id ? nomes.loja(m.loja_origem_id) : "—"}
                    <p className="text-xs text-muted-foreground">
                      {m.cargo_origem_id ? nomes.cargo(m.cargo_origem_id) : ""}
                    </p>
                  </td>
                  <td>
                    {m.regional_destino_id ? nomes.loja(m.loja_destino_id) : "—"}
                    <p className="text-xs text-muted-foreground">
                      {m.cargo_destino_id ? nomes.cargo(m.cargo_destino_id) : ""}
                    </p>
                  </td>
                  <td>{fmtData(m.data_prevista)}</td>
                  <td>
                    <Selo
                      tom={
                        m.status === "efetivada"
                          ? "verde"
                          : ["cancelada", "reprovada"].includes(m.status)
                            ? "cinza"
                            : m.status === "aguardando_dp"
                              ? "roxo"
                              : "amarelo"
                      }
                    >
                      {rotulo(MOV_STATUS_LABEL, m.status)}
                    </Selo>
                  </td>
                  <td>
                    <Button size="sm" variant="outline" onClick={() => setDet(m)}>
                      Acompanhar
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!movs.length ? (
            <p className="p-10 text-center text-sm text-muted-foreground">
              Nenhuma movimentação encontrada.
            </p>
          ) : null}
        </div>
      </div>
      {nova ? <FormMov onClose={fechar} /> : null}
      {det ? <DetalheMov id={det.id} onClose={() => setDet(null)} /> : null}
      <p className="mt-4 text-xs text-muted-foreground">
        Nenhuma solicitação é efetivada automaticamente. Solicitantes não podem aprovar as próprias
        solicitações.
      </p>
    </>
  );
}
export function FormMov({ onClose }: { onClose: () => void }) {
  const base = useBase();
  const sessao = useSessao();
  const nomes = criarNomes(base);
  const linhas = calcularLinhas(base);
  const [tipo, setTipo] = useState("admissao");
  const [colab, setColab] = useState("");
  const [nome, setNome] = useState("");
  const [reg, setReg] = useState(sessao.regional_id ?? "");
  const [loja, setLoja] = useState(sessao.loja_id ?? "");
  const [cargo, setCargo] = useState("");
  const [data, setData] = useState(hojeISO());
  const [motivo, setMotivo] = useState("");
  const [destinoPos, setDestinoPos] = useState("repor");
  const [sobrepos, setSobrepos] = useState("");
  const [vaga, setVaga] = useState("");
  const c = base.colaboradores.find((x) => x.id === colab);
  const destino = linhas.find((l) => l.chave === chaveDe(reg, loja || null, cargo));
  const origem = c
    ? linhas.find((l) => l.chave === chaveDe(c.regional_id, c.loja_id, c.cargo_id))
    : null;
  const adm = tipo === "admissao" || tipo === "substituicao";
  const sai = tipo !== "admissao" && tipo !== "substituicao";
  const temDestino = tipo !== "desligamento";
  const deltaDest = temDestino ? 1 : 0;
  const deltaOrig = sai ? -1 : 0;
  const mesmo =
    !!c && reg === c.regional_id && (loja || null) === c.loja_id && cargo === c.cargo_id;
  const excede =
    temDestino &&
    tipo !== "substituicao" &&
    (!base.orcamentoValidado ||
      (destino?.ativo ?? 0) + deltaDest + (mesmo ? deltaOrig : 0) > (destino?.orcado ?? 0));
  const gravar = useGravar(async (_: void) => {
    verificar(
      await supabase
        .from("movimentacoes")
        .insert({
          tipo,
          colaborador_id: sai ? colab || null : null,
          colaborador_substituido_id: tipo === "substituicao" ? colab || null : null,
          nome_candidato: adm ? nome || null : null,
          regional_origem_id: c?.regional_id ?? null,
          loja_origem_id: c?.loja_id ?? null,
          cargo_origem_id: c?.cargo_id ?? null,
          regional_destino_id: temDestino ? reg || null : null,
          loja_destino_id: temDestino ? loja || null : null,
          cargo_destino_id: temDestino ? cargo || null : null,
          data_prevista: data,
          justificativa: motivo,
          destino_posicao: tipo === "desligamento" ? destinoPos : null,
          sobreposicao_ate: tipo === "substituicao" ? sobrepos || null : null,
          vaga_id: vaga || null,
          solicitante_id: sessao.id,
        }),
    );
  }, "Solicitação enviada para análise do RH.");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if ((!adm || tipo === "substituicao") && !c) {
      toast.error("Selecione o colaborador.");
      return;
    }
    if (temDestino && (!reg || !cargo)) {
      toast.error("Informe a regional e o cargo de destino.");
      return;
    }
    if ((tipo === "transferencia" || tipo === "promocao") && mesmo) {
      toast.error("Selecione um destino ou cargo diferente do atual.");
      return;
    }
    gravar.mutate(undefined, { onSuccess: onClose });
  };
  return (
    <Dialog open onOpenChange={(a) => !a && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Nova Movimentação</DialogTitle>
          <DialogDescription>
            Confira o impacto antes de enviar a solicitação. O HC só muda após a confirmação
            cadastral do DP.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Tipo de movimentação">
              <Sel
                label="Tipo de movimentação"
                value={tipo}
                onChange={setTipo}
                options={Object.entries(MOV_TIPO_LABEL).map(([value, label]) => ({ value, label }))}
              />
            </Campo>
            <Campo rotulo="Data prevista" htmlFor="mdata">
              <Input
                id="mdata"
                type="date"
                required
                value={data}
                onChange={(e) => setData(e.target.value)}
              />
            </Campo>
            {!adm || tipo === "substituicao" ? (
              <Campo
                rotulo={tipo === "substituicao" ? "Colaborador substituído" : "Colaborador"}
                className="col-span-2"
              >
                <Sel
                  label="Colaborador da movimentação"
                  value={colab}
                  onChange={(v) => {
                    setColab(v);
                    const x = base.colaboradores.find((p) => p.id === v);
                    if (x) {
                      setReg(x.regional_id ?? "");
                      setLoja(x.loja_id ?? "");
                      setCargo(x.cargo_id ?? "");
                    }
                  }}
                  options={base.colaboradores
                    .filter((p) => isAtivo(p.situacao))
                    .map((p) => ({ value: p.id, label: `${p.nome} · ${nomes.loja(p.loja_id)}` }))}
                />
              </Campo>
            ) : null}
            {adm ? (
              <Campo
                rotulo="Nome do candidato (pode ser definido antes da confirmação)"
                htmlFor="mcand"
                className="col-span-2"
              >
                <Input id="mcand" value={nome} onChange={(e) => setNome(e.target.value)} />
              </Campo>
            ) : null}
            {temDestino ? (
              <>
                <Campo rotulo="Regional de destino">
                  <Sel
                    label="Regional de destino"
                    value={reg}
                    onChange={(v) => {
                      setReg(v);
                      setLoja("");
                    }}
                    options={base.regionais.map((r) => ({ value: r.id, label: r.nome }))}
                  />
                </Campo>
                <Campo rotulo="Loja de destino">
                  <Sel
                    label="Loja de destino"
                    value={loja}
                    onChange={setLoja}
                    todos="Volantes / compartilhados"
                    options={base.lojas
                      .filter((l) => l.regional_id === reg)
                      .map((l) => ({ value: l.id, label: l.nome }))}
                  />
                </Campo>
                <Campo rotulo="Cargo de destino">
                  <Sel
                    label="Cargo de destino"
                    value={cargo}
                    onChange={setCargo}
                    options={base.cargos.map((c) => ({ value: c.id, label: c.nome }))}
                  />
                </Campo>
                {adm ? (
                  <Campo rotulo="Vaga vinculada">
                    <Sel
                      label="Vaga vinculada"
                      value={vaga}
                      onChange={setVaga}
                      todos="Sem vaga vinculada"
                      options={base.vagas
                        .filter(
                          (v) =>
                            !["preenchida", "cancelada"].includes(v.status) &&
                            v.regional_id === reg &&
                            v.loja_id === (loja || null) &&
                            v.cargo_id === cargo,
                        )
                        .map((v) => ({ value: v.id, label: v.numero }))}
                    />
                  </Campo>
                ) : null}
              </>
            ) : (
              <Campo rotulo="Destino da posição orçamentária" className="col-span-2">
                <Sel
                  label="Destino da posição"
                  value={destinoPos}
                  onChange={setDestinoPos}
                  options={[
                    { value: "repor", label: "Repor (manter posição)" },
                    { value: "congelar", label: "Congelar" },
                    { value: "extinguir", label: "Extinguir mediante aprovação" },
                  ]}
                />
              </Campo>
            )}
            {tipo === "substituicao" ? (
              <Campo
                rotulo="Sobreposição temporária até (requer Diretoria)"
                htmlFor="msobre"
                className="col-span-2"
              >
                <Input
                  id="msobre"
                  type="date"
                  value={sobrepos}
                  onChange={(e) => setSobrepos(e.target.value)}
                />
              </Campo>
            ) : null}
          </div>
          <div className="rounded-md border bg-muted/30 p-4">
            <h3 className="mb-3 text-sm font-semibold">Cenário atual × futuro</h3>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-muted-foreground">
                  <th className="text-left">Unidade / Cargo</th>
                  <th>Orçado</th>
                  <th>HC atual</th>
                  <th>HC futuro</th>
                  <th>Variação</th>
                </tr>
              </thead>
              <tbody>
                {sai && c && !mesmo ? (
                  <tr>
                    <td className="py-2">
                      {nomes.loja(c.loja_id)} · {nomes.cargo(c.cargo_id)}
                    </td>
                    <td className="text-center">{origem?.orcado ?? 0}</td>
                    <td className="text-center">{origem?.ativo ?? 0}</td>
                    <td className="text-center">{(origem?.ativo ?? 0) - 1}</td>
                    <td className="text-center">−1</td>
                  </tr>
                ) : null}
                {temDestino ? (
                  <tr>
                    <td className="py-2">
                      {nomes.loja(loja || null)} · {nomes.cargo(cargo || null)}
                    </td>
                    <td className="text-center">{destino?.orcado ?? 0}</td>
                    <td className="text-center">{destino?.ativo ?? 0}</td>
                    <td className="text-center">
                      {(destino?.ativo ?? 0) +
                        (tipo === "substituicao" && !sobrepos ? 0 : 1) +
                        (mesmo ? deltaOrig : 0)}
                    </td>
                    <td className="text-center">
                      {tipo === "substituicao" && !sobrepos ? "0" : mesmo ? "0" : "+1"}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-muted-foreground">
              {tipo === "promocao" || tipo === "transferencia"
                ? "O total de colaboradores da empresa permanece inalterado. A origem libera uma posição."
                : tipo === "desligamento"
                  ? "O desligamento não reduz automaticamente o orçamento aprovado."
                  : tipo === "substituicao"
                    ? "A reposição usa a posição do colaborador substituído. Sem sobreposição aprovada, o desligamento deve ser confirmado antes da nova admissão."
                    : "A admissão só aumenta o HC após confirmação cadastral."}
            </p>
          </div>
          {excede ? (
            <p className="rounded-md border border-warning/40 bg-warning/10 p-3 text-sm text-warning-foreground">
              Esta admissão ou movimentação ultrapassará o Headcount aprovado. É necessária
              aprovação de aumento de quadro.
            </p>
          ) : null}
          <Campo rotulo="Justificativa" htmlFor="mjust">
            <Textarea
              id="mjust"
              required
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
          </Campo>
          <Button type="submit" disabled={gravar.isPending}>
            Enviar para aprovação
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
function DetalheMov({ id, onClose }: { id: string; onClose: () => void }) {
  const base = useBase();
  const sessao = useSessao();
  const nomes = criarNomes(base);
  const m = base.movimentacoes.find((x) => x.id === id);
  const [just, setJust] = useState("");
  const [nome, setNome] = useState(m?.nome_candidato ?? "");
  const hist = useQuery({
    queryKey: ["aprovacoes", id],
    queryFn: () =>
      buscarTudo<Aprovacao>("aprovacoes", "*", { coluna: "movimentacao_id", valor: id }),
  });
  const decidir = useGravar(
    async (acao: string) =>
      verificar(
        await supabase.rpc("decidir_movimentacao", { _id: id, _acao: acao, _justificativa: just }),
      ),
    "Decisão registrada.",
  );
  const candidato = useGravar(
    async (_: void) => verificar(await supabase.rpc("definir_admitido", { _id: id, _nome: nome })),
    "Nome do admitido atualizado.",
  );
  const proprio = m?.solicitante_id === sessao.id;
  const pode =
    m &&
    !proprio &&
    (m.status === "aguardando_rh"
      ? sessao.pode("admin", "rh")
      : m.status === "aguardando_diretoria"
        ? sessao.pode("admin", "diretoria")
        : m.status === "aguardando_dp"
          ? sessao.pode("admin", "dp")
          : false);
  return (
    <Dialog open onOpenChange={(a) => !a && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {m?.numero} · {rotulo(MOV_TIPO_LABEL, m?.tipo)}
          </DialogTitle>
          <DialogDescription>Acompanhe as decisões e a confirmação cadastral.</DialogDescription>
        </DialogHeader>
        {m ? (
          <>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Colaborador / Candidato</p>
                {m.nome_candidato || nomes.colaborador(m.colaborador_id)}
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Data prevista</p>
                {fmtData(m.data_prevista)}
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Origem</p>
                {m.regional_origem_id
                  ? `${nomes.loja(m.loja_origem_id)} · ${nomes.cargo(m.cargo_origem_id)}`
                  : "—"}
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Destino</p>
                {m.regional_destino_id
                  ? `${nomes.loja(m.loja_destino_id)} · ${nomes.cargo(m.cargo_destino_id)}`
                  : "—"}
              </div>
            </div>
            <Selo tom="roxo">{rotulo(MOV_STATUS_LABEL, m.status)}</Selo>
            <p className="rounded-md bg-muted p-3 text-sm">
              {m.justificativa || "Sem justificativa"}
            </p>
            {["admissao", "substituicao"].includes(m.tipo) &&
            !["efetivada", "cancelada", "reprovada"].includes(m.status) &&
            sessao.pode("admin", "rh", "recrutamento", "dp") ? (
              <div className="flex gap-2">
                <Input
                  aria-label="Nome do admitido"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Nome completo do admitido"
                />
                <Button
                  variant="outline"
                  disabled={candidato.isPending || !nome.trim()}
                  onClick={() => candidato.mutate(undefined)}
                >
                  Salvar nome
                </Button>
              </div>
            ) : null}
            {proprio && !["efetivada", "cancelada", "reprovada"].includes(m.status) ? (
              <p className="text-xs text-muted-foreground">
                Você é o solicitante. Não pode aprovar a própria solicitação.
              </p>
            ) : null}
            {pode || proprio ? (
              <>
                <Campo rotulo="Justificativa da decisão" htmlFor="djust">
                  <Textarea id="djust" value={just} onChange={(e) => setJust(e.target.value)} />
                </Campo>
                <div className="flex flex-wrap gap-2">
                  {pode ? (
                    <>
                      <Button
                        disabled={decidir.isPending}
                        onClick={() => decidir.mutate("aprovar")}
                      >
                        {m.status === "aguardando_dp" ? "Confirmar cadastro e efetivar" : "Aprovar"}
                      </Button>
                      <Button
                        variant="outline"
                        disabled={decidir.isPending || !just.trim()}
                        onClick={() => decidir.mutate("solicitar_ajustes")}
                      >
                        Solicitar ajustes
                      </Button>
                      <Button
                        variant="destructive"
                        disabled={decidir.isPending || !just.trim()}
                        onClick={() => decidir.mutate("reprovar")}
                      >
                        Reprovar
                      </Button>
                    </>
                  ) : null}
                  {proprio && m.status === "ajustes_solicitados" ? (
                    <Button disabled={decidir.isPending} onClick={() => decidir.mutate("reenviar")}>
                      Reenviar
                    </Button>
                  ) : null}
                  {!["efetivada", "cancelada", "reprovada"].includes(m.status) &&
                  (proprio || sessao.pode("admin", "rh")) ? (
                    <Button
                      variant="ghost"
                      disabled={decidir.isPending}
                      onClick={() => decidir.mutate("cancelar")}
                    >
                      Cancelar solicitação
                    </Button>
                  ) : null}
                </div>
              </>
            ) : null}
            <h3 className="mt-2 text-sm font-semibold">Histórico de decisões</h3>
            {hist.data?.map((a) => (
              <div key={a.id} className="border-l-2 border-info pl-3 text-xs">
                <b>
                  {a.usuario_nome || "Usuário"} · {rotulo(ACAO_LABEL, a.acao)}
                </b>
                <p className="mt-1 text-muted-foreground">
                  {fmtDataHora(a.created_at)} · {rotulo(MOV_STATUS_LABEL, a.etapa)}
                </p>
                {a.justificativa ? <p className="mt-1">{a.justificativa}</p> : null}
              </div>
            ))}
            {!hist.data?.length ? (
              <p className="text-xs text-muted-foreground">Nenhuma decisão registrada.</p>
            ) : null}
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
