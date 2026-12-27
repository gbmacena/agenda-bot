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

/** Dia do calendário no relógio de quem usa, como "2026-12-09". */
export const chaveDoDia = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * Dia do atendimento. A API grava a meia-noite do servidor, que pode ser 00:00
 * ou 03:00 em UTC. Nos dois casos o dia certo é o que está escrito no texto.
 */
export const diaDoAtendimento = (s: Schedule) => s.date.slice(0, 10);

/** O mesmo dia, como data local, para escrever por extenso. */
export function dataDoAtendimento(s: Schedule) {
  const [ano, mes, dia] = diaDoAtendimento(s).split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

export const cancelado = (s: Schedule) => s.status === "CANCELADO";

export const diaPorExtenso = (d: Date) =>
  d.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

/** Atendimentos marcados que ainda não terminaram, do mais próximo ao mais distante. */
export function porVir(lista: Schedule[], agora: Date) {
  const hoje = chaveDoDia(agora);
  const minuto = agora.getHours() * 60 + agora.getMinutes();
  return lista
    .filter((s) => {
      if (cancelado(s)) return false;
      const dia = diaDoAtendimento(s);
      return dia > hoje || (dia === hoje && intervalo(s).fim > minuto);
    })
    .sort(
      (a, b) =>
        diaDoAtendimento(a).localeCompare(diaDoAtendimento(b)) || porHora(a, b),
    );
}

/** Tira o cancelado cujo horário já foi ocupado por outro. Na semana não há largura para os dois. */
export function semCanceladoCoberto(lista: Schedule[]) {
  return lista.filter((c) => {
    if (!cancelado(c)) return true;
    const a = intervalo(c);
    return !lista.some((s) => {
      const b = intervalo(s);
      return !cancelado(s) && b.inicio < a.fim && b.fim > a.inicio;
    });
  });
}

/** Menor espaço na grade: um atendimento de 5 minutos ocupa a altura de meia hora, para dar para ler e tocar. */
const MINIMO = 30;

/** Minuto em que o balão termina na tela. */
export const fimNaGrade = (s: Schedule) => {
  const { inicio, duracao } = intervalo(s);
  return inicio + Math.max(duracao, MINIMO);
};

/** Divide a largura do dia entre balões que se cruzam na tela. A lista vem em ordem de hora. */
export function emFaixas(lista: Schedule[]) {
  const grupos: { s: Schedule; faixa: number; faixas: number }[][] = [];
  let grupo: (typeof grupos)[number] = [];
  let livres: number[] = [];
  for (const s of lista) {
    const { inicio } = intervalo(s);
    if (livres.every((f) => f <= inicio)) {
      grupo = [];
      grupos.push(grupo);
      livres = [];
    }
    let faixa = livres.findIndex((f) => f <= inicio);
    if (faixa < 0) faixa = livres.length;
    livres[faixa] = fimNaGrade(s);
    grupo.push({ s, faixa, faixas: 1 });
    for (const i of grupo) i.faixas = livres.length;
  }
  return grupos;
}

export const mesmoDia = (a: Date, b: Date) =>
  a.toDateString() === b.toDateString();

/** Horas cheias da grade. Estica quando um atendimento passa das 18h. */
export function horasDaGrade(lista: Schedule[]) {
  const ate = Math.max(FECHA, ...lista.map(fimNaGrade));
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
