import { describe, expect, it } from "vitest";
import { chaveDoDia, hora } from "./agenda";
import { agoraEmSaoPaulo } from "./agora";

describe("agora em São Paulo", () => {
  // Em Tóquio, onde este teste roda, já são 10:30 do dia seguinte
  it("não usa o relógio do computador", () => {
    const agora = agoraEmSaoPaulo(new Date("2026-12-31T01:30:00Z"));

    expect(new Date("2026-12-31T01:30:00Z").getHours()).toBe(10);
    expect(chaveDoDia(agora)).toBe("2026-12-30");
    expect(hora(agora.getHours() * 60 + agora.getMinutes())).toBe("22:30");
  });
});
