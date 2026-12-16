import { describe, expect, it } from "vitest";

import {
  aplicarCenario,
  calcularLinhas,
  fechamentoMensal,
  ocupacao,
  planejarSincronizacao,
  statusDe,
  totalizar,
  type ColabLite,
  type MovLite,
  type PosicaoLite,
  type VagaLite,
} from "@/lib/hc";

const pos = (id: string, loja: string | null, cargo: string, status = "ativa"): PosicaoLite => ({
  id,
  regional_id: "R1",
  loja_id: loja,
  cargo_id: cargo,
  status,
});
const col = (id: string, loja: string | null, cargo: string, situacao = "ativo"): ColabLite => ({
  id,
  regional_id: "R1",
  loja_id: loja,
  cargo_id: cargo,
  situacao,
});
const mov = (p: Partial<MovLite> & { id: string; tipo: string }): MovLite => ({
  status: "aguardando_dp",
  colaborador_id: null,
  regional_origem_id: null,
  loja_origem_id: null,
  cargo_origem_id: null,
  regional_destino_id: null,
  loja_destino_id: null,
  cargo_destino_id: null,
  ...p,
});
const calc = (
  posicoes: PosicaoLite[],
  colaboradores: ColabLite[],
  vagas: VagaLite[] = [],
  movimentacoes: MovLite[] = [],
) => calcularLinhas({ posicoes, colaboradores, vagas, movimentacoes });
const um = <T,>(l: T[]): T => {
  const x = l[0];
  if (!x) throw new Error("sem linha");
  return x;
};

describe("Regras de Headcount", () => {
  it("saldo é orçado menos ativo e ocupação é ativo sobre orçado", () => {
    const t = totalizar(calc([pos("p1", "L1", "CV"), pos("p2", "L1", "CV"), pos("p3", "L1", "CV"), pos("p4", "L1", "CV")], [col("a", "L1", "CV"), col("b", "L1", "CV"), col("c", "L1", "CV")]));
    expect(t.saldo).toBe(1);
    expect(t.ocupacao).toBe(75);
  });

  it("não divide quando o orçamento é zero", () => {
    expect(ocupacao(3, 0)).toBeNull();
  });

  it("uma admissão confirmada aumenta o HC em uma pessoa", () => {
    const antes = totalizar(calc([pos("p1", "L1", "CV")], []));
    const depois = totalizar(calc([pos("p1", "L1", "CV")], [col("novo", "L1", "CV")]));
    expect(depois.ativo - antes.ativo).toBe(1);
  });

  it("uma admissão aprovada e ainda não confirmada não aumenta o HC ativo, só o projetado", () => {
    const l = um(calc([pos("p1", "L1", "CV")], [], [], [mov({ id: "m", tipo: "admissao", regional_destino_id: "R1", loja_destino_id: "L1", cargo_destino_id: "CV" })]));
    expect(l.ativo).toBe(0);
    expect(l.projetado).toBe(1);
  });

  it("um desligamento efetivado reduz o HC em uma pessoa e mantém o orçamento", () => {
    const antes = totalizar(calc([pos("p1", "L1", "CV")], [col("a", "L1", "CV")]));
    const depois = totalizar(calc([pos("p1", "L1", "CV")], [col("a", "L1", "CV", "desligado")]));
    expect(antes.ativo - depois.ativo).toBe(1);
    expect(depois.orcado).toBe(antes.orcado);
  });

  it("uma promoção não altera o HC total da empresa", () => {
    const posicoes = [pos("p1", "L1", "CV"), pos("p2", "L1", "CL")];
    const antes = totalizar(calc(posicoes, [col("a", "L1", "CV")]));
    const depois = totalizar(calc(posicoes, [col("a", "L1", "CL")]));
    expect(depois.ativo).toBe(antes.ativo);
    const pendente = totalizar(calc(posicoes, [col("a", "L1", "CV")], [], [mov({ id: "m", tipo: "promocao", colaborador_id: "a", regional_origem_id: "R1", loja_origem_id: "L1", cargo_origem_id: "CV", regional_destino_id: "R1", loja_destino_id: "L1", cargo_destino_id: "CL" })]));
    expect(pendente.projetado).toBe(antes.ativo);
  });

  it("uma transferência não duplica colaboradores", () => {
    const posicoes = [pos("p1", "L1", "CV"), pos("p2", "L2", "CV")];
    const linhas = calc(posicoes, [col("a", "L2", "CV")]);
    expect(totalizar(linhas).ativo).toBe(1);
    expect(linhas.find((l) => l.loja_id === "L1")?.ativo).toBe(0);
    expect(linhas.find((l) => l.loja_id === "L2")?.ativo).toBe(1);
  });

  it("férias não geram vagas automaticamente", () => {
    const l = um(calc([pos("p1", "L1", "CV")], [col("a", "L1", "CV", "ferias")]));
    expect(l.vagasLivres).toBe(0);
    expect(l.deficit).toBe(0);
    expect(l.disponivel).toBe(0);
  });

  it("afastamentos não reduzem o HC contratual", () => {
    const l = um(calc([pos("p1", "L1", "CV"), pos("p2", "L1", "CV")], [col("a", "L1", "CV", "afastado"), col("b", "L1", "CV")]));
    expect(l.ativo).toBe(2);
    expect(l.disponivel).toBe(1);
  });

  it("vaga em recrutamento reserva a posição e não aumenta o HC ativo", () => {
    const l = um(calc([pos("p1", "L1", "CV"), pos("p2", "L1", "CV")], [], [{ id: "v", regional_id: "R1", loja_id: "L1", cargo_id: "CV", status: "em_recrutamento" }]));
    expect(l.ativo).toBe(0);
    expect(l.vagasRecrutamento).toBe(1);
    expect(l.vagasLivres).toBe(1);
  });

  it("posição congelada não é vaga livre", () => {
    const l = um(calc([pos("p1", "L1", "CV", "congelada")], []));
    expect(l.orcado).toBe(1);
    expect(l.vagasLivres).toBe(0);
  });

  it("colaboradores volantes são contados apenas uma vez", () => {
    const volante = col("v", null, "VOL");
    const t = totalizar(calc([pos("p1", null, "VOL")], [volante, volante]));
    expect(t.ativo).toBe(1);
  });

  it("não compensa excedente de um cargo ou loja com déficit de outro", () => {
    const linhas = calc([pos("p1", "L1", "CV"), pos("p2", "L2", "CV")], [col("a", "L2", "CV"), col("b", "L2", "CV")]);
    const t = totalizar(linhas);
    expect(t.deficit).toBe(1);
    expect(t.excedente).toBe(1);
    expect(t.saldo).toBe(0);
    expect(statusDe(t, true)).toBe("misto");
  });

  it("classifica verde, amarelo, vermelho e cinza", () => {
    expect(statusDe({ deficit: 0, excedente: 0 }, true)).toBe("completo");
    expect(statusDe({ deficit: 2, excedente: 0 }, true)).toBe("deficit");
    expect(statusDe({ deficit: 0, excedente: 1 }, true)).toBe("excedente");
    expect(statusDe({ deficit: 2, excedente: 0 }, false)).toBe("pendente");
  });

  it("dados simulados não alteram os dados oficiais", () => {
    const colaboradores = [col("a", "L1", "CV")];
    const linhas = calc([pos("p1", "L1", "CV"), pos("p2", "L2", "CV")], colaboradores);
    const copia = JSON.stringify({ linhas, colaboradores });
    const sim = aplicarCenario(
      linhas,
      [
        { id: "1", tipo: "admitir", regional_id: "R1", loja_id: "L2", cargo_id: "CV", quantidade: 2 },
        { id: "2", tipo: "transferir", colaborador_id: "a", regional_id: "R1", loja_id: "L2", cargo_id: "CV" },
        { id: "3", tipo: "orcamento", regional_id: "R1", loja_id: "L1", cargo_id: "CV", delta: -1 },
      ],
      colaboradores,
    );
    expect(JSON.stringify({ linhas, colaboradores })).toBe(copia);
    const l2 = sim.find((l) => l.loja_id === "L2");
    expect(l2?.projetadoProposto).toBe(3);
    expect(l2?.excedenteFuturo).toBe(2);
    const l1 = sim.find((l) => l.loja_id === "L1");
    expect(l1?.orcadoProposto).toBe(0);
    expect(l1?.projetadoProposto).toBe(0);
  });

  it("uma sincronização repetida não duplica registros", () => {
    const recebidos = [{ chaveExterna: "10" }, { chaveExterna: "11" }, { chaveExterna: "10" }];
    const primeira = planejarSincronizacao([], recebidos);
    expect(primeira.inserir).toHaveLength(2);
    const segunda = planejarSincronizacao(primeira.inserir.map((r) => r.chaveExterna), recebidos);
    expect(segunda.inserir).toHaveLength(0);
    expect(segunda.atualizar).toHaveLength(2);
  });
});

it("evolução mensal usa o último retrato do mês, sem somar dias diferentes", () => {
  const resultado=fechamentoMensal([{data:"2026-10-01",ativo:20},{data:"2026-10-31",ativo:22},{data:"2026-10-31",ativo:10},{data:"2026-11-30",ativo:33}]);
  expect(resultado.filter((h) => h.data.startsWith("2026-10")).reduce((n,h) => n+h.ativo,0)).toBe(32);
  expect(resultado.filter((h) => h.data.startsWith("2026-11")).reduce((n,h) => n+h.ativo,0)).toBe(33);
});
