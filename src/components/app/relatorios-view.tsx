import { useState } from "react";
import { toast } from "sonner";
import { Download, FileText } from "lucide-react";
import { Cabecalho, Sel } from "@/components/app/bits";
import { BarraFiltros, filtrarBase, useFiltros } from "@/components/app/filtros";
import { Button } from "@/components/ui/button";
import { useBase, criarNomes } from "@/lib/data";
import { calcularLinhas, totalizar } from "@/lib/hc";
import { exportarExcel, exportarPDF, type LinhaExport } from "@/lib/exportar";
import { linhasExport } from "@/components/app/hc-view";
import { nominalExport } from "@/components/app/colaboradores-view";
import {
  fmtData,
  MOV_STATUS_LABEL,
  MOV_TIPO_LABEL,
  VAGA_STATUS_LABEL,
  rotulo,
  msgErro,
} from "@/lib/labels";

export function RelatoriosView() {
  const base = useBase();
  const nomes = criarNomes(base);
  const { filtros } = useFiltros();
  const d = filtrarBase(base, filtros);
  const linhas = calcularLinhas(d);
  const [tipo, setTipo] = useState("hc");
  const [ocupado, setOcupado] = useState(false);
  const tipos = [
    { value: "hc", label: "Headcount orçado × ativo" },
    { value: "regional", label: "Headcount por regional" },
    { value: "loja", label: "Headcount por loja" },
    { value: "cargo", label: "Headcount por cargo" },
    { value: "nominal", label: "Relação nominal" },
    { value: "vagas", label: "Vagas em aberto" },
    { value: "previstas", label: "Movimentações previstas" },
    { value: "historico", label: "Histórico de movimentações" },
    { value: "saldo", label: "Déficits e excedentes" },
  ];
  let dados: LinhaExport[];
  if (tipo === "nominal") dados = nominalExport(d.colaboradores, nomes);
  else if (tipo === "vagas")
    dados = d.vagas
      .filter((v) => !["preenchida", "cancelada"].includes(v.status))
      .map((v) => ({
        Vaga: v.numero,
        Regional: nomes.regional(v.regional_id),
        Loja: nomes.loja(v.loja_id),
        Cargo: nomes.cargo(v.cargo_id),
        Status: rotulo(VAGA_STATUS_LABEL, v.status),
        Abertura: fmtData(v.data_abertura),
        Prazo: fmtData(v.prazo_fechamento),
      }));
  else if (tipo === "previstas" || tipo === "historico")
    dados = d.movimentacoes
      .filter((m) =>
        tipo === "historico"
          ? m.status === "efetivada"
          : !["efetivada", "cancelada", "reprovada"].includes(m.status),
      )
      .map((m) => ({
        Solicitação: m.numero,
        Tipo: rotulo(MOV_TIPO_LABEL, m.tipo),
        Colaborador: m.nome_candidato || nomes.colaborador(m.colaborador_id),
        Origem: m.regional_origem_id ? nomes.loja(m.loja_origem_id) : "—",
        Destino: m.regional_destino_id ? nomes.loja(m.loja_destino_id) : "—",
        "Data prevista": fmtData(m.data_prevista),
        Status: rotulo(MOV_STATUS_LABEL, m.status),
      }));
  else if (["regional", "loja", "cargo"].includes(tipo)) {
    const keys = [
      ...new Set(
        linhas.map((l) =>
          tipo === "regional"
            ? l.regional_id
            : tipo === "loja"
              ? `${l.regional_id}|${l.loja_id ?? ""}`
              : l.cargo_id,
        ),
      ),
    ];
    dados = keys.map((k) => {
      const ls = linhas.filter(
        (l) =>
          (tipo === "regional"
            ? l.regional_id
            : tipo === "loja"
              ? `${l.regional_id}|${l.loja_id ?? ""}`
              : l.cargo_id) === k,
      );
      const t = totalizar(ls);
      const l = ls[0];
      return {
        Grupo:
          tipo === "regional"
            ? nomes.regional(k)
            : tipo === "loja"
              ? `${nomes.regional(l?.regional_id ?? null)} · ${nomes.loja(l?.loja_id ?? null)}`
              : nomes.cargo(k),
        "HC Orçado": t.orcado,
        "HC Ativo": t.ativo,
        "HC Disponível": t.disponivel,
        "Déficit bruto": t.deficit,
        "Excedente bruto": t.excedente,
        "Saldo líquido": t.saldo,
        "HC Projetado": t.projetado,
      };
    });
  } else
    dados = linhasExport(
      tipo === "saldo" ? linhas.filter((l) => l.deficit || l.excedente) : linhas,
      nomes,
      base.orcamentoValidado,
    );
  const titulo = tipos.find((t) => t.value === tipo)?.label ?? "Relatório";
  const keys = Object.keys(dados[0] ?? {});
  const baixar = async (pdf: boolean) => {
    setOcupado(true);
    try {
      if (pdf) await exportarPDF(dados, titulo, base.temDemo);
      else await exportarExcel(dados, titulo);
    } catch (e) {
      toast.error(msgErro(e));
    } finally {
      setOcupado(false);
    }
  };
  return (
    <>
      <Cabecalho
        titulo="Relatórios"
        descricao="Exportações respeitam os filtros e o perfil de acesso do usuário."
      >
        <Button
          variant="outline"
          disabled={ocupado || !dados.length}
          onClick={() => void baixar(false)}
        >
          <Download className="size-4" /> Exportar Excel
        </Button>
        <Button disabled={ocupado || !dados.length} onClick={() => void baixar(true)}>
          <FileText className="size-4" /> Exportar PDF
        </Button>
      </Cabecalho>
      <BarraFiltros base={base} />
      <div className="rounded-lg border bg-card">
        <div className="flex items-center justify-between gap-3 border-b p-3">
          <Sel
            label="Tipo de relatório"
            className="w-80"
            value={tipo}
            onChange={setTipo}
            options={tipos}
          />
          <span className="text-xs text-muted-foreground">{dados.length} registros</span>
        </div>
        <div className="max-h-[65vh] overflow-auto">
          <table className="hc-table">
            <thead>
              <tr>
                {keys.map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dados.map((d, i) => (
                <tr key={i}>
                  {keys.map((k) => (
                    <td key={k}>{d[k] ?? "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {!dados.length ? (
            <p className="p-10 text-center text-sm text-muted-foreground">
              Nenhum registro para os filtros selecionados.
            </p>
          ) : null}
        </div>
      </div>
    </>
  );
}
