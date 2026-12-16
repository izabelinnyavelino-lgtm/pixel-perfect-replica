export type LinhaExport = Record<string, string | number | null>;

export function baixar(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
export async function exportarExcel(linhas: LinhaExport[], nome: string) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(linhas);
  ws["!cols"] = Object.keys(linhas[0] ?? {}).map((k) => ({
    wch: Math.min(48, Math.max(15, k.length + 3)),
  }));
  XLSX.utils.book_append_sheet(wb, ws, "FACELL HC");
  const bytes = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  baixar(
    new Blob([bytes], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `${nome}.xlsx`,
  );
}
export async function exportarPDF(linhas: LinhaExport[], titulo: string, demonstracao = false) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(16);
  doc.text(`FACELL | ${titulo}`, 14, 16);
  doc.setFontSize(9);
  doc.text(
    `${new Date().toLocaleString("pt-BR")}${demonstracao ? " · CONTÉM DADOS FICTÍCIOS DE DEMONSTRAÇÃO" : ""}`,
    14,
    23,
  );
  const keys = Object.keys(linhas[0] ?? {});
  autoTable(doc, {
    head: [keys],
    body: linhas.map((l) => keys.map((k) => String(l[k] ?? "—"))),
    startY: 29,
    styles: { fontSize: 7, cellPadding: 2 },
    headStyles: { fillColor: [25, 47, 83] },
    margin: { left: 14, right: 14 },
  });
  baixar(new Blob([doc.output("arraybuffer")], { type: "application/pdf" }), `${titulo}.pdf`);
}
