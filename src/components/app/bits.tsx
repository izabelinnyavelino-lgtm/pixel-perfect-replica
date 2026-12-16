import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { StatusHC } from "@/lib/hc";
import { SITUACAO_LABEL, rotulo } from "@/lib/labels";
import { cn } from "@/lib/utils";

const TODOS = "__todos";

export interface Opcao {
  value: string;
  label: string;
}

/** Seletor simples; quando `todos` é informado, o valor vazio representa "todos". */
export function Sel({
  value,
  onChange,
  options,
  todos,
  placeholder = "Selecione",
  className,
  disabled = false,
  id,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Opcao[];
  todos?: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  id?: string;
  label?: string;
}) {
  const atual = value === "" ? (todos ? TODOS : "") : value;
  return (
    <Select value={atual} onValueChange={(v) => onChange(v === TODOS ? "" : v)} disabled={disabled}>
      <SelectTrigger
        className={cn("h-9 w-full bg-card", className)}
        {...(id ? { id } : {})}
        {...(label ? { "aria-label": label } : {})}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {todos ? <SelectItem value={TODOS}>{todos}</SelectItem> : null}
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const TOM: Record<string, string> = {
  verde: "border-success/30 bg-success/10 text-success",
  amarelo: "border-warning/50 bg-warning/20 text-warning-foreground",
  vermelho: "border-destructive/30 bg-destructive/10 text-destructive",
  cinza: "border-neutral/30 bg-neutral/10 text-muted-foreground",
  roxo: "border-future/30 bg-future/10 text-future",
  azul: "border-info/40 bg-info/10 text-primary",
};

export function Selo({ tom, children }: { tom: keyof typeof TOM; children: ReactNode }) {
  return (
    <Badge variant="outline" className={cn("whitespace-nowrap font-medium", TOM[tom])}>
      {children}
    </Badge>
  );
}

export function StatusSelo({ status }: { status: StatusHC }) {
  if (status === "pendente") return <Selo tom="cinza">Orçamento pendente</Selo>;
  if (status === "completo") return <Selo tom="verde">Quadro completo</Selo>;
  if (status === "deficit") return <Selo tom="amarelo">Déficit</Selo>;
  if (status === "excedente") return <Selo tom="vermelho">Excedente</Selo>;
  return (
    <span className="inline-flex gap-1">
      <Selo tom="amarelo">Déficit</Selo>
      <Selo tom="vermelho">Excedente</Selo>
    </span>
  );
}

export function SituacaoSelo({ situacao }: { situacao: string }) {
  const tom =
    situacao === "ativo"
      ? "verde"
      : situacao === "desligado"
        ? "cinza"
        : situacao === "ferias" || situacao === "afastado"
          ? "azul"
          : "roxo";
  return <Selo tom={tom}>{rotulo(SITUACAO_LABEL, situacao)}</Selo>;
}

export function Cabecalho({
  titulo,
  descricao,
  children,
}: {
  titulo: string;
  descricao?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{titulo}</h1>
        {descricao ? <p className="mt-1 text-sm text-muted-foreground">{descricao}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}

export function Vazio({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed bg-card px-6 py-10 text-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}

export function Campo({
  rotulo: r,
  htmlFor,
  children,
  className,
}: {
  rotulo: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label
        className="text-xs font-medium text-muted-foreground"
        {...(htmlFor ? { htmlFor } : {})}
      >
        {r}
      </label>
      {children}
    </div>
  );
}
