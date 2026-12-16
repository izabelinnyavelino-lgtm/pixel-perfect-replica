import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Cabecalho, Campo, Sel, Selo } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { useSessao } from "@/hooks/use-sessao";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, Enums } from "@/integrations/supabase/types";
import { useBase, buscarTudo } from "@/lib/data";
import { useGravar, verificar } from "@/lib/mutation";
import { ROLE_LABEL, rotulo, fmtDataHora } from "@/lib/labels";

export function ConfiguracoesView() {
  const base = useBase();
  const sessao = useSessao();
  const [tipo, setTipo] = useState("lojas");
  const [nome, setNome] = useState("");
  const [reg, setReg] = useState(base.regionais[0]?.id ?? "");
  const [uf, setUf] = useState("RN");
  const [coordenador, setCoordenador] = useState("");
  const [uid, setUid] = useState("");
  const [papel, setPapel] = useState("gerente");
  const [rUsuario, setRUsuario] = useState("");
  const [lUsuario, setLUsuario] = useState("");
  const [sempre, setSempre] = useState<boolean | null>(null);
  const [promo, setPromo] = useState<boolean | null>(null);
  const profiles = useQuery({
    queryKey: ["profiles"],
    queryFn: () => buscarTudo<Tables<"profiles">>("profiles"),
  });
  const roles = useQuery({
    queryKey: ["roles"],
    queryFn: () => buscarTudo<Tables<"user_roles">>("user_roles"),
    enabled: sessao.pode("admin"),
  });
  const cfg = useQuery({
    queryKey: ["fluxo"],
    queryFn: async () => verificar(await supabase.from("config_fluxo").select("*").single()),
  });
  const audit = useQuery({
    queryKey: ["auditoria"],
    queryFn: async () =>
      verificar(
        await supabase
          .from("logs_auditoria")
          .select("id,tabela,acao,registro_id,created_at")
          .order("created_at", { ascending: false })
          .limit(100),
      ),
  });
  const incluir = useGravar(async (_: void) => {
    if (!nome.trim()) throw new Error("Informe o nome.");
    if (tipo === "lojas")
      verificar(await supabase.from("lojas").insert({ nome: nome.trim(), regional_id: reg }));
    if (tipo === "regionais")
      verificar(
        await supabase
          .from("regionais")
          .insert({
            nome: nome.trim(),
            estado: uf,
            coordenador: coordenador || null,
            empresa_id: base.empresaId,
          }),
      );
    if (tipo === "cargos")
      verificar(
        await supabase.from("cargos").insert({ nome: nome.trim(), ordem: base.cargos.length + 1 }),
      );
    if (tipo === "departamentos")
      verificar(await supabase.from("departamentos").insert({ nome: nome.trim() }));
  }, "Cadastro incluído.");
  const liberar = useGravar(async (_: void) => {
    if (!uid) throw new Error("Escolha um usuário.");
    if (papel === "coordenador" && !rUsuario) throw new Error("Coordenador precisa de regional.");
    if (papel === "gerente" && !lUsuario) throw new Error("Gerente precisa de loja.");
    verificar(
      await supabase
        .from("profiles")
        .update({ regional_id: rUsuario || null, loja_id: lUsuario || null })
        .eq("id", uid),
    );
    verificar(
      await supabase
        .from("user_roles")
        .upsert({ user_id: uid, role: papel as Enums<"app_role"> }, { onConflict: "user_id,role" }),
    );
  }, "Perfil de acesso liberado.");
  const revogar = useGravar(
    async (id: string) => verificar(await supabase.from("user_roles").delete().eq("id", id)),
    "Perfil revogado.",
  );
  const fluxo = useGravar(
    async (_: void) =>
      verificar(
        await supabase
          .from("config_fluxo")
          .update({
            diretoria_sempre: sempre ?? cfg.data?.diretoria_sempre ?? false,
            diretoria_em_promocao: promo ?? cfg.data?.diretoria_em_promocao ?? false,
          })
          .eq("id", 1),
      ),
    "Fluxo atualizado.",
  );
  const demo = useGravar(
    async (acao: string) =>
      verificar(await supabase.rpc(acao === "carregar" ? "carregar_demo" : "remover_demo")),
    "Dados de demonstração atualizados.",
  );
  const alterarNome = useGravar(async (d: { id: string; nome: string }) => {
    if (tipo === "lojas")
      verificar(await supabase.from("lojas").update({ nome: d.nome }).eq("id", d.id));
    if (tipo === "regionais")
      verificar(await supabase.from("regionais").update({ nome: d.nome }).eq("id", d.id));
    if (tipo === "cargos")
      verificar(await supabase.from("cargos").update({ nome: d.nome }).eq("id", d.id));
    if (tipo === "departamentos")
      verificar(await supabase.from("departamentos").update({ nome: d.nome }).eq("id", d.id));
  });
  const lista =
    tipo === "lojas"
      ? base.lojas
      : tipo === "regionais"
        ? base.regionais
        : tipo === "cargos"
          ? base.cargos
          : base.departamentos;
  return (
    <>
      <Cabecalho
        titulo="Configurações"
        descricao="Estrutura organizacional, usuários, aprovação e auditoria."
      />
      <Tabs defaultValue="estrutura">
        <TabsList className="mb-4 flex h-auto flex-wrap justify-start">
          <TabsTrigger value="estrutura">Estrutura organizacional</TabsTrigger>
          {sessao.pode("admin") ? (
            <TabsTrigger value="usuarios">Usuários e permissões</TabsTrigger>
          ) : null}
          <TabsTrigger value="fluxo">Fluxo de aprovação</TabsTrigger>
          <TabsTrigger value="auditoria">Auditoria</TabsTrigger>
          {sessao.pode("admin") ? <TabsTrigger value="demo">Demonstração</TabsTrigger> : null}
        </TabsList>
        <TabsContent value="estrutura">
          <div className="rounded-lg border bg-card p-5">
            <div className="grid gap-3 md:grid-cols-3">
              <Campo rotulo="Cadastro">
                <Sel
                  label="Tipo de cadastro"
                  value={tipo}
                  onChange={setTipo}
                  options={[
                    { value: "lojas", label: "Lojas" },
                    { value: "regionais", label: "Regionais" },
                    { value: "cargos", label: "Cargos" },
                    { value: "departamentos", label: "Departamentos" },
                  ]}
                />
              </Campo>
              <Campo rotulo="Nome" htmlFor="config-nome">
                <Input id="config-nome" value={nome} onChange={(e) => setNome(e.target.value)} />
              </Campo>
              {tipo === "lojas" ? (
                <Campo rotulo="Regional">
                  <Sel
                    label="Regional do cadastro"
                    value={reg}
                    onChange={setReg}
                    options={base.regionais.map((r) => ({ value: r.id, label: r.nome }))}
                  />
                </Campo>
              ) : null}
              {tipo === "regionais" ? (
                <>
                  <Campo rotulo="Estado" htmlFor="config-uf">
                    <Input
                      id="config-uf"
                      maxLength={2}
                      value={uf}
                      onChange={(e) => setUf(e.target.value.toUpperCase())}
                    />
                  </Campo>
                  <Campo rotulo="Coordenador" htmlFor="config-coord">
                    <Input
                      id="config-coord"
                      value={coordenador}
                      onChange={(e) => setCoordenador(e.target.value)}
                    />
                  </Campo>
                </>
              ) : null}
            </div>
            <Button
              className="mt-4"
              disabled={incluir.isPending || !nome.trim() || (tipo === "lojas" && !reg)}
              onClick={() => incluir.mutate(undefined, { onSuccess: () => setNome("") })}
            >
              Cadastrar
            </Button>
          </div>
          <div className="mt-4 rounded-lg border bg-card">
            <table className="hc-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Regional / Estado</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((x) => (
                  <tr key={x.id}>
                    <td>{x.nome}</td>
                    <td>
                      {"regional_id" in x
                        ? base.regionais.find((r) => r.id === x.regional_id)?.nome
                        : "estado" in x
                          ? String(x.estado)
                          : "—"}
                    </td>
                    <td>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const n = window.prompt("Novo nome", x.nome);
                          if (n?.trim()) alterarNome.mutate({ id: x.id, nome: n.trim() });
                        }}
                      >
                        Renomear
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>
        <TabsContent value="usuarios">
          <div className="rounded-lg border bg-card p-5">
            <h2 className="mb-3 text-sm font-semibold">Liberar perfil de acesso</h2>
            <div className="grid gap-3 md:grid-cols-2">
              <Campo rotulo="Usuário">
                <Sel
                  label="Usuário para liberar"
                  value={uid}
                  onChange={(v) => {
                    setUid(v);
                    const p = profiles.data?.find((p) => p.id === v);
                    setRUsuario(p?.regional_id ?? "");
                    setLUsuario(p?.loja_id ?? "");
                  }}
                  options={(profiles.data ?? []).map((p) => ({
                    value: p.id,
                    label: `${p.nome} · ${p.email}`,
                  }))}
                />
              </Campo>
              <Campo rotulo="Perfil">
                <Sel
                  label="Perfil de acesso"
                  value={papel}
                  onChange={setPapel}
                  options={Object.entries(ROLE_LABEL).map(([value, label]) => ({ value, label }))}
                />
              </Campo>
              <Campo rotulo="Regional (para coordenador)">
                <Sel
                  label="Regional do usuário"
                  value={rUsuario}
                  onChange={(v) => {
                    setRUsuario(v);
                    setLUsuario("");
                  }}
                  todos="Sem restrição regional"
                  options={base.regionais.map((r) => ({ value: r.id, label: r.nome }))}
                />
              </Campo>
              <Campo rotulo="Loja (para gerente)">
                <Sel
                  label="Loja do usuário"
                  value={lUsuario}
                  onChange={setLUsuario}
                  todos="Sem loja definida"
                  options={base.lojas
                    .filter((l) => !rUsuario || l.regional_id === rUsuario)
                    .map((l) => ({ value: l.id, label: l.nome }))}
                />
              </Campo>
            </div>
            <Button
              className="mt-4"
              disabled={liberar.isPending || !uid}
              onClick={() => liberar.mutate(undefined)}
            >
              Liberar perfil
            </Button>
          </div>
          <div className="mt-4 rounded-lg border bg-card">
            <table className="hc-table">
              <thead>
                <tr>
                  <th>Usuário</th>
                  <th>Perfil</th>
                  <th>Escopo</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {roles.data?.map((r) => {
                  const p = profiles.data?.find((p) => p.id === r.user_id);
                  return (
                    <tr key={r.id}>
                      <td>
                        {p?.nome}
                        <p className="text-xs text-muted-foreground">{p?.email}</p>
                      </td>
                      <td>{rotulo(ROLE_LABEL, r.role)}</td>
                      <td>
                        {r.role === "coordenador"
                          ? base.regionais.find((x) => x.id === p?.regional_id)?.nome
                          : r.role === "gerente"
                            ? base.lojas.find((x) => x.id === p?.loja_id)?.nome
                            : "Todas as unidades"}
                      </td>
                      <td>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={r.user_id === sessao.id || revogar.isPending}
                          onClick={() => revogar.mutate(r.id)}
                        >
                          Revogar
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Novos usuários precisam criar a conta e confirmar o e-mail antes de receber acesso.
            Permissões são aplicadas também às consultas e exportações.
          </p>
        </TabsContent>
        <TabsContent value="fluxo">
          <div className="max-w-2xl rounded-lg border bg-card p-5">
            <h2 className="text-sm font-semibold">
              Solicitante → RH → Diretoria → DP → Efetivação
            </h2>
            <p className="mt-2 text-xs text-muted-foreground">
              Aumento de quadro, extinção de posição e sobreposição temporária sempre requerem
              Diretoria. Solicitantes nunca aprovam a própria solicitação.
            </p>
            <div className="mt-5 space-y-4">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={sempre ?? cfg.data?.diretoria_sempre ?? false}
                  onCheckedChange={(v) => setSempre(v === true)}
                />{" "}
                Exigir Diretoria em todas as movimentações
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={promo ?? cfg.data?.diretoria_em_promocao ?? false}
                  onCheckedChange={(v) => setPromo(v === true)}
                />{" "}
                Exigir Diretoria em todas as promoções
              </label>
            </div>
            <Button
              className="mt-5"
              disabled={fluxo.isPending}
              onClick={() => fluxo.mutate(undefined)}
            >
              Salvar fluxo
            </Button>
          </div>
        </TabsContent>
        <TabsContent value="auditoria">
          <div className="rounded-lg border bg-card">
            <table className="hc-table">
              <thead>
                <tr>
                  <th>Data e hora</th>
                  <th>Tabela</th>
                  <th>Ação</th>
                  <th>Registro</th>
                </tr>
              </thead>
              <tbody>
                {audit.data?.map((a) => (
                  <tr key={a.id}>
                    <td>{fmtDataHora(a.created_at)}</td>
                    <td>{a.tabela}</td>
                    <td>{a.acao}</td>
                    <td className="text-xs text-muted-foreground">{a.registro_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="p-3 text-xs text-muted-foreground">
              Últimas 100 alterações. Dados anteriores e posteriores são preservados no histórico de
              auditoria.
            </p>
          </div>
        </TabsContent>
        <TabsContent value="demo">
          <div className="max-w-xl rounded-lg border border-future/20 bg-card p-5">
            <Selo tom="roxo">Dados exclusivamente fictícios</Selo>
            <h2 className="mt-3 text-lg font-semibold">Ambiente de demonstração</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Gera colaboradores fictícios identificados pelo nome e pelo aviso global. Não altera
              as posições da proposta importada. Remova a demonstração antes de importar a base
              real.
            </p>
            <div className="mt-4 flex gap-2">
              <Button
                disabled={base.temDemo || demo.isPending}
                onClick={() => demo.mutate("carregar")}
              >
                Carregar demonstração
              </Button>
              <Button
                variant="outline"
                disabled={!base.temDemo || demo.isPending}
                onClick={() => {
                  if (
                    window.confirm(
                      "Remover todos os colaboradores fictícios e seus históricos de demonstração?",
                    )
                  )
                    demo.mutate("remover");
                }}
              >
                Remover demonstração
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}
