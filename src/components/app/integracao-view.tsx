import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { RefreshCw, ExternalLink } from "lucide-react";
import { Cabecalho, Campo, Sel, Selo } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBase, buscarTudo, type LogIntegracao } from "@/lib/data";
import { useSessao } from "@/hooks/use-sessao";
import { supabase } from "@/integrations/supabase/client";
import { useGravar, verificar } from "@/lib/mutation";
import { fmtDataHora, msgErro } from "@/lib/labels";
import { testarSolides, sincronizarSolides } from "@/lib/solides.functions";
export function IntegracaoView() {
  const base = useBase();
  const sessao = useSessao();
  const qc = useQueryClient();
  const [tipo, setTipo] = useState("cargo");
  const [valor, setValor] = useState("");
  const [dest, setDest] = useState("");
  const [resultado, setResultado] = useState<string | null>(null);
  const logs = useQuery({
    queryKey: ["logs-integracao"],
    queryFn: () => buscarTudo<LogIntegracao>("logs_integracao", "*", undefined, "iniciado_em"),
  });
  const testeFn = useServerFn(testarSolides);
  const syncFn = useServerFn(sincronizarSolides);
  const testar = useMutation({
    mutationFn: () => testeFn(),
    onSuccess: (r) => {
      setResultado(r.mensagem);
      if (r.ok) toast.success(r.mensagem);
      else toast.error(r.mensagem);
    },
    onError: (e) => toast.error(msgErro(e)),
  });
  const sync = useMutation({
    mutationFn: () => syncFn(),
    onSuccess: async (r) => {
      setResultado(r.mensagem);
      if (r.ok) toast.success(r.mensagem);
      else toast.error(r.mensagem);
      await qc.invalidateQueries();
    },
    onError: (e) => toast.error(msgErro(e)),
  });
  const mapear = useGravar(
    async (_: void) =>
      verificar(
        await supabase
          .from("mapeamentos_solides")
          .upsert(
            {
              tipo,
              valor_solides: valor,
              cargo_id: tipo === "cargo" ? dest : null,
              loja_id: tipo === "loja" ? dest : null,
              departamento_id: tipo === "departamento" ? dest : null,
            },
            { onConflict: "tipo,valor_solides" },
          ),
      ),
    "Mapeamento salvo.",
  );
  const pode = sessao.pode("admin", "rh", "dp");
  return (
    <>
      <Cabecalho
        titulo="Integração Sólides"
        descricao="Conexão segura, sincronização e conciliação da base nominal."
      >
        {pode ? (
          <>
            <Button variant="outline" disabled={testar.isPending} onClick={() => testar.mutate()}>
              Testar conexão
            </Button>
            <Button disabled={sync.isPending} onClick={() => sync.mutate()}>
              <RefreshCw className={`size-4 ${sync.isPending ? "animate-spin" : ""}`} /> Sincronizar
              agora
            </Button>
          </>
        ) : null}
      </Cabecalho>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-lg border bg-card p-5">
          <Selo tom={base.ultimaSincronizacao ? "verde" : "cinza"}>
            {base.ultimaSincronizacao ? "Base sincronizada" : "Integração ainda não configurada"}
          </Selo>
          <h2 className="mt-4 text-sm font-semibold">Token protegido no servidor</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Adicione o token da empresa como <b>SOLIDES_API_TOKEN</b> em Configurações do projeto →
            Secrets. Não cole o token no chat nem em formulários do aplicativo.
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            A autenticação e a consulta de colaboradores usam a API oficial. Campos adicionais e
            paginação devem ser conferidos no contrato da empresa antes da primeira sincronização.
          </p>
          <p className="mt-3 text-xs">
            Última sincronização: {fmtDataHora(base.ultimaSincronizacao)}
          </p>
          <a
            className="mt-4 inline-flex items-center gap-2 text-sm text-primary underline"
            href="https://gestaoapidocs.solides.com.br/"
            target="_blank"
            rel="noreferrer"
          >
            Documentação oficial <ExternalLink className="size-3" />
          </a>
          {resultado ? <p className="mt-4 rounded-md bg-muted p-3 text-xs">{resultado}</p> : null}
        </section>
        <section className="rounded-lg border bg-card p-5">
          <h2 className="text-sm font-semibold">Importação alternativa</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Enquanto a integração não estiver configurada, importe a base nominal em Excel.
            Matrículas e identificadores evitam registros duplicados.
          </p>
          <Button asChild className="mt-4" variant="outline">
            <Link to="/colaboradores">Ir para importação de colaboradores</Link>
          </Button>
          <div className="mt-5 border-t pt-4 text-xs text-muted-foreground">
            Falhas preservam a última base válida. Ausência em uma resposta não implica
            desligamento. O orçamento aprovado nunca é alterado pela integração.
          </div>
        </section>
      </div>
      {sessao.pode("admin", "rh") ? (
        <section className="mt-5 rounded-lg border bg-card p-5">
          <h2 className="mb-3 text-sm font-semibold">
            Mapeamento de cargos, lojas e departamentos
          </h2>
          <div className="grid gap-3 md:grid-cols-3">
            <Campo rotulo="Tipo">
              <Sel
                label="Tipo de mapeamento"
                value={tipo}
                onChange={(v) => {
                  setTipo(v);
                  setDest("");
                }}
                options={[
                  { value: "cargo", label: "Cargo" },
                  { value: "loja", label: "Loja" },
                  { value: "departamento", label: "Departamento" },
                ]}
              />
            </Campo>
            <Campo rotulo="Nome recebido da Sólides" htmlFor="sol-valor">
              <Input id="sol-valor" value={valor} onChange={(e) => setValor(e.target.value)} />
            </Campo>
            <Campo rotulo="Correspondência no sistema">
              <Sel
                label="Destino do mapeamento"
                value={dest}
                onChange={setDest}
                options={(tipo === "cargo"
                  ? base.cargos
                  : tipo === "loja"
                    ? base.lojas
                    : base.departamentos
                ).map((x) => ({ value: x.id, label: x.nome }))}
              />
            </Campo>
          </div>
          <Button
            className="mt-4"
            disabled={!valor || !dest || mapear.isPending}
            onClick={() => mapear.mutate(undefined)}
          >
            Salvar mapeamento
          </Button>
        </section>
      ) : null}
      <section className="mt-5 rounded-lg border bg-card">
        <div className="border-b p-4">
          <h2 className="text-sm font-semibold">Histórico de sincronizações</h2>
        </div>
        <div className="overflow-auto">
          <table className="hc-table">
            <thead>
              <tr>
                {[
                  "Início",
                  "Origem",
                  "Status",
                  "Lidos",
                  "Inseridos",
                  "Atualizados",
                  "Divergências",
                  "Mensagem",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...(logs.data ?? [])].reverse().map((l) => (
                <tr key={l.id}>
                  <td>{fmtDataHora(l.iniciado_em)}</td>
                  <td>{l.origem}</td>
                  <td>
                    <Selo
                      tom={
                        l.status === "sucesso"
                          ? "verde"
                          : l.status === "erro"
                            ? "vermelho"
                            : "amarelo"
                      }
                    >
                      {l.status}
                    </Selo>
                  </td>
                  <td>{l.lidos}</td>
                  <td>{l.inseridos}</td>
                  <td>{l.atualizados}</td>
                  <td>{l.divergencias}</td>
                  <td className="text-xs">{l.mensagem}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!logs.data?.length ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              Nenhuma sincronização realizada.
            </p>
          ) : null}
        </div>
      </section>
    </>
  );
}
