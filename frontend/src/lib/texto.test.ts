import { describe, expect, it } from "vitest";
import {
  contar,
  diaETurno,
  emCentavos,
  mesEscrito,
  noWhatsapp,
  reais,
  repeticao,
  semAcento,
  somarMes,
} from "./texto";

describe("texto", () => {
  it.each([
    ["90", 9000],
    ["90,5", 9050],
    ["1.200,00", 120000],
    ["R$ 45", 4500],
    ["0", 0],
    ["", null],
    ["noventa", undefined],
    ["90.50", undefined],
    ["-10", undefined],
  ])("lê o preço %j", (escrito, centavos) => {
    expect(emCentavos(escrito)).toBe(centavos);
  });

  it("mostra centavos só quando há", () => {
    expect(reais(9000).replace(/\s/g, " ")).toBe("R$ 90");
    expect(reais(9050).replace(/\s/g, " ")).toBe("R$ 90,50");
  });

  it("escreve o mês e atravessa o ano", () => {
    expect(mesEscrito("2027-01")).toBe("janeiro de 2027");
    expect(somarMes("2027-01", -1)).toBe("2026-12");
    expect(somarMes("2026-12", 1)).toBe("2027-01");
  });

  it("diz o dia da semana com o turno", () => {
    expect(diaETurno(2, "TARDE")).toBe("Terça à tarde");
    expect(diaETurno(6, "MANHA")).toBe("Sábado de manhã");
  });

  it("procura sem acento", () => {
    expect(semAcento(" João ")).toBe("joao");
  });

  it("escapa a mensagem do WhatsApp", () => {
    expect(noWhatsapp("5500", "Oi, Ana & cia?")).toBe(
      "https://wa.me/5500?text=Oi%2C%20Ana%20%26%20cia%3F",
    );
    expect(noWhatsapp("5500")).toBe("https://wa.me/5500");
  });

  it("diz a repetição como se fala", () => {
    const s = { hora: "14:00", intervaloSemanas: 1 };
    expect(repeticao({ ...s, diaSemana: 5 })).toBe("Toda sexta, 14:00");
    expect(repeticao({ ...s, diaSemana: 6 })).toBe("Todo sábado, 14:00");
    expect(repeticao({ ...s, diaSemana: 2, intervaloSemanas: 3 })).toBe(
      "Terça, 14:00, a cada 3 semanas",
    );
    expect(contar(1, "data", "datas")).toBe("1 data");
    expect(contar(0, "data", "datas")).toBe("0 datas");
  });
});
