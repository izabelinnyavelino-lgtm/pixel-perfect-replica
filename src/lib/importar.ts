import { normalizar } from "@/lib/labels";
import type { Base } from "@/lib/data";
import type { TablesInsert } from "@/integrations/supabase/types";

export async function lerExcel(file: File, aba?: string): Promise<Record<string, unknown>[]> {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: false });
  const nome = aba && wb.Sheets[aba] ? aba : wb.SheetNames[0];
  if (!nome || !wb.Sheets[nome]) throw new Error("A planilha não possui uma aba válida.");
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[nome], { defval: "" });
}
function valor(row: Record<string, unknown>, ...nomes: string[]): unknown {
  for (const [k, v] of Object.entries(row)) if (nomes.includes(normalizar(k))) return v;
  return "";
}
function texto(v: unknown): string {
  return typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
}
function data(v: unknown): string | null {
  if (typeof v === "number") return new Date((v - 25569) * 86400000).toISOString().slice(0, 10);
  const t = texto(v);
  if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t.slice(0, 10);
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}
const SIT: Record<string, string> = {
  ativo: "ativo",
  ferias: "ferias",
  afastado: "afastado",
  desligado: "desligado",
  "admissao programada": "admissao_programada",
  "desligamento programado": "desligamento_programado",
  "transferencia programada": "transferencia_programada",
};

export function prepararColaboradores(
  rows: Record<string, unknown>[],
  base: Base,
): { dados: TablesInsert<"colaboradores">[]; erros: string[] } {
  const dados: TablesInsert<"colaboradores">[] = [];
  const erros: string[] = [];
  const vistos = new Set<string>();
  const buscar = <T extends { id: string; nome: string }>(list: T[], nome: string) =>
    list.find((x) => normalizar(x.nome) === normalizar(nome))?.id ?? null;
  rows.forEach((r, i) => {
    const nome = texto(valor(r, "nome", "nome completo"));
    const matricula = texto(valor(r, "matricula"));
    if (!nome || !matricula) {
      erros.push(`Linha ${i + 2}: nome e matrícula são obrigatórios.`);
      return;
    }
    if (vistos.has(matricula)) {
      erros.push(`Linha ${i + 2}: matrícula ${matricula} repetida.`);
      return;
    }
    vistos.add(matricula);
    const regional = texto(valor(r, "regional"));
    const loja = texto(valor(r, "loja", "filial"));
    const cargo = texto(valor(r, "cargo"));
    const dep = texto(valor(r, "departamento"));
    const regional_id = buscar(base.regionais, regional);
    const cargo_id = buscar(base.cargos, cargo);
    const loja_id =
      base.lojas.find(
        (l) =>
          normalizar(l.nome) === normalizar(loja) &&
          (!regional_id || l.regional_id === regional_id),
      )?.id ?? null;
    if (regional && !regional_id)
      erros.push(`Linha ${i + 2}: regional "${regional}" não encontrada.`);
    if (loja && !loja_id) erros.push(`Linha ${i + 2}: loja "${loja}" não encontrada.`);
    if (cargo && !cargo_id) erros.push(`Linha ${i + 2}: cargo "${cargo}" não encontrado.`);
    const sitTexto = normalizar(texto(valor(r, "situacao", "status")) || "ativo");
    const situacao = SIT[sitTexto];
    if (!situacao) {
      erros.push(`Linha ${i + 2}: situação desconhecida.`);
      return;
    }
    const adm = valor(r, "data de admissao", "data admissao", "admissao");
    const deslig = valor(r, "data de desligamento", "data desligamento", "desligamento");
    if (adm && !data(adm)) erros.push(`Linha ${i + 2}: data de admissão inválida.`);
    const existente = base.colaboradores.find((c) => c.matricula === matricula);
    dados.push({
      ...(existente ? { id: existente.id } : {}),
      nome,
      matricula,
      empresa_id: base.empresaId,
      regional_id,
      loja_id,
      cargo_id,
      departamento_id: dep ? buscar(base.departamentos, dep) : null,
      gestor: texto(valor(r, "gestor", "gestor imediato")) || null,
      data_admissao: data(adm),
      data_desligamento: data(deslig),
      situacao,
      tipo_contrato: texto(valor(r, "tipo de contrato", "contrato")) || "CLT",
      volante: !loja_id && !!regional_id,
      origem: "excel",
      demo: false,
    });
  });
  return { dados, erros };
}

export async function lerOrcamento(
  file: File,
  base: Base,
): Promise<{
  dados: { regional_id: string; loja_id: string | null; cargo_id: string; quantidade: number }[];
  erros: string[];
}> {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const ws = wb.Sheets["HC 2026 ATUAL"] ?? wb.Sheets[wb.SheetNames[0] ?? ""];
  if (!ws) throw new Error("Aba não encontrada.");
  const dados: {
    regional_id: string;
    loja_id: string | null;
    cargo_id: string;
    quantidade: number;
  }[] = [];
  const erros: string[] = [];
  if (wb.Sheets["HC 2026 ATUAL"]) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "" });
    const nomes = [
      "Consultor de Vendas",
      "Consultor Líder",
      "Gerente de Loja",
      "Gerente Geral",
      "Suporte de Loja",
      "Caixa",
      "Auxiliar de Logística",
      "Gerente de Loja Volante",
      "Consultor de Vendas Volante",
    ];
    const inicio = rows.findIndex((r) => normalizar(texto(r[0])) === "regional");
    for (const row of rows.slice(inicio + 1)) {
      const r = base.regionais.find((x) => normalizar(x.nome) === normalizar(texto(row[0])));
      if (!r) continue;
      const filial = texto(row[1]);
      const loja = base.lojas.find(
        (l) => l.regional_id === r.id && normalizar(l.nome) === normalizar(filial),
      );
      const subtotal =
        ["romario", "carol", "thiago", "larissa"].includes(normalizar(filial)) ||
        filial === r.coordenador;
      if (!loja && !subtotal) {
        erros.push(`Loja "${filial}" não cadastrada em ${r.nome}.`);
        continue;
      }
      nomes.forEach((n, j) => {
        if (subtotal && j < 6) return;
        const cargo = base.cargos.find((c) => c.nome === n);
        const qtd = Number(row[j + 2]) || 0;
        if (!cargo || !Number.isInteger(qtd) || qtd < 0) {
          if (qtd) erros.push(`Quantidade ou cargo inválido: ${filial}, ${n}.`);
          return;
        }
        if (qtd > 0)
          dados.push({
            regional_id: r.id,
            loja_id: loja?.id ?? null,
            cargo_id: cargo.id,
            quantidade: qtd,
          });
      });
    }
  } else {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: "" });
    rows.forEach((row, i) => {
      const r = base.regionais.find(
        (x) => normalizar(x.nome) === normalizar(texto(valor(row, "regional"))),
      );
      const lojaNome = texto(valor(row, "loja", "filial"));
      const l = base.lojas.find(
        (x) => x.regional_id === r?.id && normalizar(x.nome) === normalizar(lojaNome),
      );
      const c = base.cargos.find(
        (x) => normalizar(x.nome) === normalizar(texto(valor(row, "cargo"))),
      );
      const qtd = Number(valor(row, "quantidade", "hc orcado"));
      if (!r || !c || (lojaNome && !l) || !Number.isInteger(qtd) || qtd < 0) {
        erros.push(`Linha ${i + 2}: regional, loja, cargo ou quantidade inválidos.`);
        return;
      }
      if (qtd > 0)
        dados.push({ regional_id: r.id, loja_id: l?.id ?? null, cargo_id: c.id, quantidade: qtd });
    });
  }
  if (!dados.length) erros.push("Nenhuma posição encontrada.");
  return { dados, erros };
}
