import { describe, expect, it } from "vitest";
import { emCentavos, noWhatsapp, reais, semAcento } from "./texto";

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

  it("procura sem acento", () => {
    expect(semAcento(" João ")).toBe("joao");
  });

  it("escapa a mensagem do WhatsApp", () => {
    expect(noWhatsapp("5500", "Oi, Ana & cia?")).toBe(
      "https://wa.me/5500?text=Oi%2C%20Ana%20%26%20cia%3F",
    );
    expect(noWhatsapp("5500")).toBe("https://wa.me/5500");
  });
});
