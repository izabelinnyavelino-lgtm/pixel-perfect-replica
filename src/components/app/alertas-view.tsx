import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Cabecalho, Sel, Selo } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { useBase, buscarTudo, criarNomes, type Alerta } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { useSessao } from "@/hooks/use-sessao";
import { fmtDataHora } from "@/lib/labels";
import { useGravar, verificar } from "@/lib/mutation";
export function AlertasView() {
  const base = useBase();
  const nomes = criarNomes(base);
  const sessao = useSessao();
  const [status, setStatus] = useState("aberto");
  const alertas = useQuery({ queryKey: ["alertas"], queryFn: () => buscarTudo<Alerta>("alertas") });
  const gerar = useGravar(
    async (_: void) => verificar(await supabase.rpc("gerar_alertas")),
    "Alertas atualizados.",
  );
  const resolver = useGravar(
    async (id: string) =>
      verificar(
        await supabase
          .from("alertas")
          .update({
            status: "resolvido",
            resolvido_em: new Date().toISOString(),
            resolvido_por: sessao.id,
          })
          .eq("id", id),
      ),
    "Alerta resolvido.",
  );
  const lista = (alertas.data ?? [])
    .filter((a) => !status || a.status === status)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  return (
    <>
      <Cabecalho
        titulo="Central de Alertas"
        descricao="Pendências de cobertura, vagas e integração."
      >
        {sessao.gestao ? (
          <Button
            variant="outline"
            disabled={gerar.isPending}
            onClick={() => gerar.mutate(undefined)}
          >
            <RefreshCw className="size-4" /> Atualizar alertas
          </Button>
        ) : null}
      </Cabecalho>
      <div className="mb-4">
        <Sel
          label="Situação dos alertas"
          className="w-52"
          value={status}
          onChange={setStatus}
          todos="Todos"
          options={[
            { value: "aberto", label: "Em aberto" },
            { value: "resolvido", label: "Resolvidos" },
          ]}
        />
      </div>
      <div className="space-y-3">
        {lista.map((a) => (
          <div key={a.id} className="rounded-lg border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold">{a.titulo}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{a.descricao}</p>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {a.responsavel} · {fmtDataHora(a.created_at)}
                  {a.loja_id ? ` · ${nomes.loja(a.loja_id)}` : ""}
                </p>
              </div>
              <Selo
                tom={
                  a.prioridade === "alta"
                    ? "vermelho"
                    : a.prioridade === "media"
                      ? "amarelo"
                      : "azul"
                }
              >
                {a.prioridade === "alta" ? "Alta" : a.prioridade === "media" ? "Média" : "Baixa"}
              </Selo>
            </div>
            {sessao.gestao && a.status === "aberto" ? (
              <Button
                className="mt-3"
                size="sm"
                variant="outline"
                disabled={resolver.isPending}
                onClick={() => resolver.mutate(a.id)}
              >
                Marcar como resolvido
              </Button>
            ) : a.status === "resolvido" ? (
              <p className="mt-2 text-xs text-success">
                Resolvido em {fmtDataHora(a.resolvido_em)}
              </p>
            ) : null}
          </div>
        ))}
      </div>
      {!lista.length ? (
        <div className="rounded-lg border bg-card p-10 text-center text-sm text-muted-foreground">
          Nenhum alerta nesta situação.
          {!base.orcamentoValidado
            ? " Alertas de déficit e excedente dependem de orçamento aprovado."
            : ""}
        </div>
      ) : null}
    </>
  );
}
