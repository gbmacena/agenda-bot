import { chaveDoDia } from "@/lib/agenda";

const partes = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Sao_Paulo",
  dateStyle: "short",
  timeStyle: "medium",
});

/**
 * O relógio de São Paulo, seja qual for o do computador. A data devolvida marca
 * essa hora no fuso local, que é como o calendário inteiro compara dias.
 */
export function agoraEmSaoPaulo(instante = new Date()) {
  const [dia, hora] = partes.format(instante).split(" ");
  const [a, m, d] = dia.split("-").map(Number);
  const [h, min, s] = hora.split(":").map(Number);
  return new Date(a, m - 1, d, h, min, s);
}

/** O dia de hoje em São Paulo, como "2027-01-14". */
export const hojeEmSaoPaulo = () => chaveDoDia(agoraEmSaoPaulo());
