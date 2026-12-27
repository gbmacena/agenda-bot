import { Schedule } from "@/types";

/** Horário em que o bot aceita marcar: das 8h às 18h. */
export const ABRE = 8 * 60;
export const FECHA = 18 * 60;

export const minutos = (hora: string) => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + (m || 0);
};

export const hora = (min: number) =>
  `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** Início e fim em minutos. Sem duração nem fim gravados, conta meia hora. */
export function intervalo(s: Schedule) {
  const inicio = minutos(s.startTime);
  const duracao =
    s.duration || (s.endTime ? minutos(s.endTime) - inicio : 0) || 30;
  return { inicio, duracao, fim: inicio + duracao };
}

export function duracaoPorExtenso(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

export const porHora = (a: Schedule, b: Schedule) =>
  a.startTime.localeCompare(b.startTime);

export const mesmoDia = (a: Date, b: Date) =>
  a.toDateString() === b.toDateString();

/** Horas cheias da grade. Estica quando um atendimento passa das 18h. */
export function horasDaGrade(lista: Schedule[]) {
  const ate = Math.max(FECHA, ...lista.map((s) => intervalo(s).fim));
  const de = Math.min(ABRE, ...lista.map((s) => intervalo(s).inicio));
  const primeira = Math.floor(de / 60);
  return Array.from(
    { length: Math.ceil(ate / 60) - primeira },
    (_, i) => primeira + i,
  );
}

export const diaDaSemana = (d: Date, tipo: "long" | "short" = "long") =>
  d.toLocaleDateString("pt-BR", { weekday: tipo }).replace(".", "");

export const contar = (n: number) =>
  n === 0 ? "Nenhum horário" : n === 1 ? "1 horário" : `${n} horários`;
