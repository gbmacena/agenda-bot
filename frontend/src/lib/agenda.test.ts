import { describe, expect, it } from "vitest";
import { Horario } from "@/types";
import { horasDaGrade, limites, porVir, semCanceladoCoberto } from "./agenda";

const h = (dia: string, hora: string, mais: Partial<Horario> = {}): Horario => ({
  id: `${dia} ${hora}`,
  dia,
  hora,
  duracaoMin: 60,
  status: "AGENDADO",
  precoCentavos: null,
  conflitoAntigo: false,
  planoId: null,
  serie: null,
  cliente: { id: "1", nome: "Ana", telefone: null },
  servico: { id: "1", nome: "Retorno" },
  ...mais,
});

describe("agenda", () => {
  const agora = new Date(2027, 0, 14, 14, 30);

  it("próximos: o que ainda não terminou e está valendo", () => {
    const lista = [
      h("2027-01-15", "09:00"),
      h("2027-01-14", "14:00"),
      h("2027-01-14", "13:00"),
      h("2027-01-14", "16:00", { status: "RESERVADO" }),
      h("2027-01-14", "17:00", { status: "SUSPENSO" }),
      h("2027-01-14", "18:00", { status: "CANCELADO" }),
    ];
    expect(porVir(lista, agora).map((x) => x.id)).toEqual([
      "2027-01-14 14:00",
      "2027-01-15 09:00",
    ]);
  });

  it("esconde o desmarcado coberto por outro, e só ele", () => {
    const lista = [
      h("2027-01-14", "09:00", { status: "CANCELADO" }),
      h("2027-01-14", "09:30"),
      h("2027-01-14", "14:00", { status: "CANCELADO" }),
    ];
    expect(semCanceladoCoberto(lista).map((x) => x.hora)).toEqual([
      "09:30",
      "14:00",
    ]);
  });

  it("a grade segue o expediente e estica para caber o que está fora", () => {
    const expediente = limites([
      { diaSemana: 1, faixas: [{ de: "09:00", ate: "12:00" }] },
      { diaSemana: 2, faixas: [{ de: "13:00", ate: "19:30" }] },
    ]);
    expect(expediente).toEqual([540, 1170]);
    expect(horasDaGrade([], expediente)).toHaveLength(11);
    expect(horasDaGrade([h("2027-01-14", "07:30")], expediente)[0]).toBe(7);
  });
});
