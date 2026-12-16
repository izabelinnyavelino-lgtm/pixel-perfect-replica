import type { ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  Bell,
  Briefcase,
  FileBarChart,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Settings,
  Table2,
  Users,
  Wallet,
} from "lucide-react";

import { Selo } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useSessao } from "@/hooks/use-sessao";
import { supabase } from "@/integrations/supabase/client";
import { useBase } from "@/lib/data";
import { ROLE_LABEL, fmtDataHora, rotulo } from "@/lib/labels";

const MENU = [
  { to: "/dashboard", label: "Dashboard Executivo", icon: LayoutDashboard, papeis: null },
  { to: "/headcount", label: "Gestão de Headcount", icon: Table2, papeis: null },
  { to: "/colaboradores", label: "Quadro de Colaboradores", icon: Users, papeis: null },
  { to: "/vagas", label: "Gestão de Vagas", icon: Briefcase, papeis: null },
  { to: "/movimentacoes", label: "Movimentações", icon: ArrowLeftRight, papeis: null },
  { to: "/simulador", label: "Simulador de Cenários", icon: FlaskConical, papeis: null },
  {
    to: "/orcamento",
    label: "Orçamento de HC",
    icon: Wallet,
    papeis: ["admin", "diretoria", "rh", "recrutamento", "dp"],
  },
  { to: "/relatorios", label: "Relatórios", icon: FileBarChart, papeis: null },
  {
    to: "/integracao",
    label: "Integração Sólides",
    icon: RefreshCw,
    papeis: ["admin", "diretoria", "rh", "dp"],
  },
  { to: "/configuracoes", label: "Configurações", icon: Settings, papeis: ["admin", "rh"] },
] as const;

export function useSair() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };
}

export function AppShell({ children }: { children: ReactNode }) {
  const sessao = useSessao();
  const base = useBase();
  const sair = useSair();
  const caminho = useRouterState({ select: (s) => s.location.pathname });
  const itens = MENU.filter((m) => !m.papeis || sessao.pode(...m.papeis));

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="px-3 py-4">
          <Link
            to="/dashboard"
            className="flex min-w-0 items-baseline gap-2 group-data-[collapsible=icon]:hidden"
          >
            <span className="text-lg font-bold tracking-[0.18em] text-sidebar-foreground">
              FACELL
            </span>
            <span className="truncate text-xs text-sidebar-foreground/70">Gestão de Headcount</span>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {itens.map((m) => (
                  <SidebarMenuItem key={m.to}>
                    <SidebarMenuButton
                      asChild
                      isActive={caminho.startsWith(m.to)}
                      tooltip={m.label}
                    >
                      <Link to={m.to}>
                        <m.icon />
                        <span>{m.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-card/95 px-3 backdrop-blur-sm md:px-5">
          <SidebarTrigger aria-label="Abrir ou recolher o menu" />
          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
            {base.temDemo ? <Selo tom="roxo">Dados de demonstração (fictícios)</Selo> : null}
            {!base.orcamentoValidado ? (
              <span className="hidden sm:inline-flex">
                <Selo tom="cinza">
                  {base.versaoRef ? "Orçamento em proposta" : "Sem orçamento cadastrado"}
                </Selo>
              </span>
            ) : null}
            <span className="hidden truncate text-xs text-muted-foreground lg:inline">
              Última sincronização Sólides:{" "}
              {base.ultimaSincronizacao ? fmtDataHora(base.ultimaSincronizacao) : "nunca realizada"}
            </span>
          </div>
          <Button variant="ghost" size="sm" asChild className="relative shrink-0">
            <Link to="/alertas" aria-label={`Central de alertas: ${base.alertasAbertos} em aberto`}>
              <Bell className="size-4" />
              <span className="hidden sm:inline">Alertas</span>
              {base.alertasAbertos > 0 ? (
                <span className="rounded-full bg-destructive px-1.5 text-[11px] font-semibold leading-5 text-destructive-foreground">
                  {base.alertasAbertos}
                </span>
              ) : null}
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="max-w-44 shrink-0">
                <span className="truncate">{sessao.nome || sessao.email}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel>
                <div className="truncate">{sessao.nome || "Usuário"}</div>
                <div className="truncate text-xs font-normal text-muted-foreground">
                  {sessao.email}
                </div>
                <div className="mt-1 text-xs font-normal text-muted-foreground">
                  {sessao.papeis.map((p) => rotulo(ROLE_LABEL, p)).join(", ")}
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => void sair()}>
                <LogOut className="size-4" /> Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="min-w-0 flex-1 p-3 md:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
