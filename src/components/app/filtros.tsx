import { createContext, useContext, useMemo, type ReactNode } from "react";
import { getRouteApi } from "@tanstack/react-router";
import { X } from "lucide-react";

import { Campo, Sel } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import type { Base } from "@/lib/data";
import { SITUACAO_LABEL } from "@/lib/labels";

export interface Filtros {
  periodo: string;
  estado: string;
  regional: string;
  coordenador: string;
  loja: string;
  departamento: string;
  cargo: string;
  situacao: string;
}

const VAZIO: Filtros = {
  periodo: "6",
  estado: "",
  regional: "",
  coordenador: "",
  loja: "",
  departamento: "",
  cargo: "",
  situacao: "",
};

const Ctx = createContext<{
  filtros: Filtros;
  set: (p: Partial<Filtros>) => void;
  limpar: () => void;
} | null>(null);

/** Filtros globais: valem para todos os módulos enquanto o usuário navega. */
export function FiltrosProvider({ children }: { children: ReactNode }) {
  const api = getRouteApi("/_authenticated");
  const search = api.useSearch();
  const navigate = api.useNavigate();
  const filtros: Filtros = {
    periodo: search.periodo ?? "6",
    estado: search.estado ?? "",
    regional: search.regional ?? "",
    coordenador: search.coordenador ?? "",
    loja: search.loja ?? "",
    departamento: search.departamento ?? "",
    cargo: search.cargo ?? "",
    situacao: search.situacao ?? "",
  };
  const valor = useMemo(
    () => ({
      filtros,
      set: (p: Partial<Filtros>) => {
        void navigate({ search: (prev) => ({ ...prev, ...p }), replace: true });
      },
      limpar: () => {
        void navigate({ search: VAZIO, replace: true });
      },
    }),
    [filtros],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useFiltros() {
  const c = useContext(Ctx);
  if (!c) throw new Error("FiltrosProvider ausente");
  return c;
}

/** Recorta a base conforme os filtros; os cálculos são sempre refeitos sobre o recorte. */
export function filtrarBase(base: Base, f: Filtros) {
  const semRegional = !f.estado && !f.regional && !f.coordenador;
  const regs = new Set(
    base.regionais
      .filter(
        (r) =>
          (!f.estado || r.estado === f.estado) &&
          (!f.regional || r.id === f.regional) &&
          (!f.coordenador || r.coordenador === f.coordenador),
      )
      .map((r) => r.id),
  );
  const unidade = (reg: string | null, loja: string | null, cargo: string | null) =>
    (reg ? regs.has(reg) : semRegional) &&
    (!f.loja || loja === f.loja) &&
    (!f.cargo || cargo === f.cargo);
  return {
    posicoes: base.posicoes.filter(
      (p) =>
        unidade(p.regional_id, p.loja_id, p.cargo_id) &&
        (!f.departamento || p.departamento_id === f.departamento),
    ),
    colaboradores: base.colaboradores.filter(
      (c) =>
        unidade(c.regional_id, c.loja_id, c.cargo_id) &&
        (!f.departamento || c.departamento_id === f.departamento) &&
        (!f.situacao || c.situacao === f.situacao),
    ),
    vagas: base.vagas.filter((v) => unidade(v.regional_id, v.loja_id, v.cargo_id)),
    movimentacoes: base.movimentacoes.filter(
      (m) =>
        unidade(m.regional_origem_id, m.loja_origem_id, m.cargo_origem_id) ||
        unidade(m.regional_destino_id, m.loja_destino_id, m.cargo_destino_id),
    ),
    regionais: regs,
  };
}

export function BarraFiltros({ base, comPeriodo = false }: { base: Base; comPeriodo?: boolean }) {
  const { filtros: f, set, limpar } = useFiltros();
  const estados = [...new Set(base.regionais.map((r) => r.estado).filter(Boolean))].sort();
  const coordenadores = [
    ...new Set(base.regionais.map((r) => r.coordenador ?? "").filter(Boolean)),
  ].sort();
  const lojas = base.lojas.filter((l) => !f.regional || l.regional_id === f.regional);
  const ativo = Object.entries(f).some(([k, v]) => k !== "periodo" && v !== "");
  return (
    <div className="mb-5 rounded-lg border bg-card p-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        {comPeriodo ? (
          <Campo rotulo="Período">
            <Sel
              label="Período"
              value={f.periodo}
              onChange={(v) => set({ periodo: v })}
              options={[
                { value: "3", label: "Últimos 3 meses" },
                { value: "6", label: "Últimos 6 meses" },
                { value: "12", label: "Últimos 12 meses" },
              ]}
            />
          </Campo>
        ) : null}
        <Campo rotulo="Estado">
          <Sel
            label="Estado"
            value={f.estado}
            onChange={(v) => set({ estado: v })}
            todos="Todos"
            options={estados.map((e) => ({ value: e, label: e }))}
          />
        </Campo>
        <Campo rotulo="Regional">
          <Sel
            label="Regional"
            value={f.regional}
            onChange={(v) => set({ regional: v, loja: "" })}
            todos="Todas"
            options={base.regionais.map((r) => ({ value: r.id, label: r.nome }))}
          />
        </Campo>
        <Campo rotulo="Coordenador">
          <Sel
            label="Coordenador"
            value={f.coordenador}
            onChange={(v) => set({ coordenador: v })}
            todos="Todos"
            options={coordenadores.map((c) => ({ value: c, label: c }))}
          />
        </Campo>
        <Campo rotulo="Loja">
          <Sel
            label="Loja"
            value={f.loja}
            onChange={(v) => set({ loja: v })}
            todos="Todas"
            options={lojas.map((l) => ({ value: l.id, label: l.nome }))}
          />
        </Campo>
        <Campo rotulo="Departamento">
          <Sel
            label="Departamento"
            value={f.departamento}
            onChange={(v) => set({ departamento: v })}
            todos="Todos"
            options={base.departamentos.map((d) => ({ value: d.id, label: d.nome }))}
          />
        </Campo>
        <Campo rotulo="Cargo">
          <Sel
            label="Cargo"
            value={f.cargo}
            onChange={(v) => set({ cargo: v })}
            todos="Todos"
            options={base.cargos.map((c) => ({ value: c.id, label: c.nome }))}
          />
        </Campo>
        <Campo rotulo="Situação">
          <Sel
            label="Situação"
            value={f.situacao}
            onChange={(v) => set({ situacao: v })}
            todos="Todas"
            options={Object.entries(SITUACAO_LABEL).map(([value, label]) => ({ value, label }))}
          />
        </Campo>
      </div>
      {ativo ? (
        <div className="mt-2 flex justify-end">
          <Button variant="ghost" size="sm" onClick={limpar}>
            <X className="size-4" /> Limpar filtros
          </Button>
        </div>
      ) : null}
    </div>
  );
}
