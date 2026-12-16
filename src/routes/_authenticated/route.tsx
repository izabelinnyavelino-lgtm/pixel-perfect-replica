import {
  Outlet,
  createFileRoute,
  redirect,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";

import { AppShell, useSair } from "@/components/app/app-shell";
import { FiltrosProvider } from "@/components/app/filtros";
import { Button } from "@/components/ui/button";
import type { Sessao } from "@/hooks/use-sessao";
import { supabase } from "@/integrations/supabase/client";
import { baseQuery } from "@/lib/data";
import { msgErro } from "@/lib/labels";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  validateSearch: (
    s: Record<string, unknown>,
  ): {
    periodo?: string;
    estado?: string;
    regional?: string;
    coordenador?: string;
    loja?: string;
    departamento?: string;
    cargo?: string;
    situacao?: string;
  } => {
    const out: Record<string, string> = {};
    for (const k of [
      "periodo",
      "estado",
      "regional",
      "coordenador",
      "loja",
      "departamento",
      "cargo",
      "situacao",
    ])
      if (typeof s[k] === "string") out[k] = s[k];
    return out;
  },
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) throw redirect({ to: "/auth" });
    const [perfil, papeis] = await Promise.all([
      supabase.from("profiles").select("nome,regional_id,loja_id").eq("id", user.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", user.id),
    ]);
    const sessao: Sessao = {
      id: user.id,
      email: user.email ?? "",
      nome: perfil.data?.nome ?? "",
      regional_id: perfil.data?.regional_id ?? null,
      loja_id: perfil.data?.loja_id ?? null,
      papeis: (papeis.data ?? []).map((p) => p.role),
    };
    return { sessao };
  },
  loader: async ({ context }) => {
    if (context.sessao.papeis.length > 0) await context.queryClient.ensureQueryData(baseQuery);
    return null;
  },
  component: Layout,
  pendingComponent: () => (
    <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
      Carregando…
    </div>
  ),
  errorComponent: Erro,
});

function Layout() {
  const { sessao } = Route.useRouteContext();
  if (sessao.papeis.length === 0) return <SemAcesso email={sessao.email} />;
  return (
    <FiltrosProvider>
      <AppShell>
        <Outlet />
      </AppShell>
    </FiltrosProvider>
  );
}

function SemAcesso({ email }: { email: string }) {
  const sair = useSair();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md rounded-lg border bg-card p-8 text-center">
        <p className="text-sm font-bold tracking-[0.18em] text-primary">FACELL</p>
        <h1 className="mt-3 text-xl font-semibold">Acesso aguardando liberação</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sua conta ({email}) foi criada, mas ainda não tem um perfil de acesso. Peça a um
          administrador do sistema para liberar o seu perfil em Configurações.
        </p>
        <Button className="mt-6" variant="outline" onClick={() => void sair()}>
          Sair
        </Button>
      </div>
    </div>
  );
}

function Erro({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-lg font-semibold">Não foi possível carregar os dados</h1>
        <p className="mt-2 text-sm text-muted-foreground">{msgErro(error)}</p>
        <Button
          className="mt-4"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Tentar novamente
        </Button>
      </div>
    </div>
  );
}
