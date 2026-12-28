import { chaveDoDia, comoData } from "@/lib/agenda";
import { agoraEmSaoPaulo, hojeEmSaoPaulo } from "@/lib/agora";
import type { Turno } from "@/types";

/** "18 de dezembro", com o ano só quando está a mais de seis meses. */
export function diaEscrito(dia: string) {
  const data = comoData(dia);
  const longe = Math.abs(data.getTime() - Date.now()) > 180 * 86_400_000;
  return data.toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: longe ? "numeric" : undefined,
  });
}

/** "sexta, 15 de janeiro" */
export function diaComSemana(dia: string) {
  const data = comoData(dia);
  const semana = data
    .toLocaleDateString("pt-BR", { weekday: "long" })
    .replace("-feira", "");
  return `${semana}, ${data.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}`;
}

/** "toda semana", "a cada 2 semanas" */
export const cada = (semanas: number) =>
  semanas === 1 ? "toda semana" : `a cada ${semanas} semanas`;

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/** "Toda sexta, 14:00" ou "Sexta, 14:00, a cada 2 semanas" */
export function repeticao(s: {
  diaSemana: number;
  hora: string;
  intervaloSemanas: number;
}) {
  const dia = DIAS[s.diaSemana];
  if (s.intervaloSemanas > 1)
    return `${dia[0].toUpperCase()}${dia.slice(1)}, ${s.hora}, ${cada(s.intervaloSemanas)}`;
  return `${s.diaSemana % 6 ? "Toda" : "Todo"} ${dia}, ${s.hora}`;
}

/** "Terça à tarde", "Sábado de manhã" */
export function diaETurno(diaSemana: number, turno: Turno) {
  const dia = DIAS[diaSemana];
  const quando = { MANHA: "de manhã", TARDE: "à tarde", NOITE: "à noite" };
  return `${dia[0].toUpperCase()}${dia.slice(1)} ${quando[turno]}`;
}

/** "2027-01" vira "janeiro de 2027". */
export const mesEscrito = (mes: string) =>
  comoData(`${mes}-01`).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });

/** Vai para outro mês, atravessando o ano. */
export function somarMes(mes: string, n: number) {
  const [ano, m] = mes.split("-").map(Number);
  return chaveDoDia(new Date(ano, m - 1 + n, 1)).slice(0, 7);
}

/** "2 feriados", "1 ocupada": o número com a palavra certa. */
export const contar = (n: number, um: string, varios: string) =>
  `${n} ${n === 1 ? um : varios}`;

export const reais = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: centavos % 100 ? 2 : 0,
  });

/** De "90", "90,5" ou "1.200,00" para centavos. Vazio é sem preço; undefined é ilegível. */
export function emCentavos(texto: string): number | null | undefined {
  const limpo = texto.replace(/[R$\s]/g, "");
  if (!limpo) return null;
  if (!/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(limpo)) return undefined;
  return Math.round(Number(limpo.replace(/\./g, "").replace(",", ".")) * 100);
}

/** Para procurar nome sem ligar para acento nem maiúscula. */
export const semAcento = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();

/** Abre a conversa no WhatsApp de quem clicou, com a mensagem escrita. */
export const noWhatsapp = (telefone: string, mensagem = "") =>
  `https://wa.me/${telefone}${mensagem && `?text=${encodeURIComponent(mensagem)}`}`;

/** Um instante da API no relógio de São Paulo: "às 10:32" hoje, "sexta às 10:32" depois. */
export function horaEmSaoPaulo(instante: string) {
  const quando = agoraEmSaoPaulo(new Date(instante));
  const hora = quando.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const dia = chaveDoDia(quando);
  return dia === hojeEmSaoPaulo() ? `às ${hora}` : `${diaComSemana(dia)}, às ${hora}`;
}
