import { DiaDeTrabalho, Horario } from "@/types";

/** O pedaço do dia que a grade mostra sem conhecer o expediente. */
const DIA_COMUM: [number, number] = [8 * 60, 18 * 60];

export const minutos = (hora: string) => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + (m || 0);
};

export const hora = (min: number) =>
  `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** Início e fim em minutos desde a meia-noite. */
export function intervalo(s: Horario) {
  const inicio = minutos(s.hora);
  return { inicio, duracao: s.duracaoMin, fim: inicio + s.duracaoMin };
}

export function duracaoPorExtenso(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

export const porHora = (a: Horario, b: Horario) =>
  a.hora.localeCompare(b.hora);

/** Dia do calendário no relógio de quem usa, como "2026-12-09". */
export const chaveDoDia = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** O dia, como data local, para escrever por extenso. */
export function comoData(chave: string) {
  const [ano, mes, dia] = chave.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

export const cancelado = (s: Horario) => s.status === "CANCELADO";

/** Marcado de verdade: não é reserva, nem está suspenso, nem faltou. */
export const marcado = (s: Horario) => s.status === "AGENDADO";

/** O que escrever no balão além da hora. Marcado não diz nada. */
export const SITUACAO: Record<Horario["status"], string> = {
  AGENDADO: "",
  RESERVADO: "aguardando",
  SUSPENSO: "a remarcar",
  FALTOU: "faltou",
  CANCELADO: "desmarcado",
};

export const diaPorExtenso = (d: Date) =>
  d.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

/** Atendimentos marcados que ainda não terminaram, do mais próximo ao mais distante. */
export function porVir(lista: Horario[], agora: Date) {
  const hoje = chaveDoDia(agora);
  const minuto = agora.getHours() * 60 + agora.getMinutes();
  return lista
    .filter((s) => {
      if (!marcado(s)) return false;
      const dia = s.dia;
      return dia > hoje || (dia === hoje && intervalo(s).fim > minuto);
    })
    .sort(
      (a, b) =>
        a.dia.localeCompare(b.dia) || porHora(a, b),
    );
}

/** Tira o cancelado cujo horário já foi ocupado por outro. Na semana não há largura para os dois. */
export function semCanceladoCoberto(lista: Horario[]) {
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
export const fimNaGrade = (s: Horario) => {
  const { inicio, duracao } = intervalo(s);
  return inicio + Math.max(duracao, MINIMO);
};

/** Divide a largura do dia entre balões que se cruzam na tela. A lista vem em ordem de hora. */
export function emFaixas(lista: Horario[]) {
  const grupos: { s: Horario; faixa: number; faixas: number }[][] = [];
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

/** Da primeira à última hora trabalhada na semana, em minutos. */
export function limites(dias: DiaDeTrabalho[]): [number, number] {
  const faixas = dias.flatMap((d) => d.faixas);
  return faixas.length
    ? [
        Math.min(...faixas.map((f) => minutos(f.de))),
        Math.max(...faixas.map((f) => minutos(f.ate))),
      ]
    : DIA_COMUM;
}

/** Horas cheias da grade. Estica quando um horário passa do expediente. */
export function horasDaGrade(
  lista: Horario[],
  [abre, fecha] = DIA_COMUM,
) {
  const ate = Math.max(fecha, ...lista.map(fimNaGrade));
  const de = Math.min(abre, ...lista.map((s) => intervalo(s).inicio));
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

/**
 * Onde escrever em um período fechado: a primeira meia hora sem balão. Se não
 * houver, no começo dele.
 */
export function primeiroEspaco(lista: Horario[], de: number, ate: number) {
  let livre = de;
  for (const s of lista) {
    if (intervalo(s).inicio - livre >= 30) break;
    livre = Math.max(livre, fimNaGrade(s));
  }
  return livre + 30 <= ate ? livre : de;
}

/** Os horários do cliente: o que vem, o que foi desmarcado e o que já passou. */
export function porTempo(lista: Horario[], agora: Date) {
  const depois = (s: Horario) =>
    comoData(s.dia).getTime() + intervalo(s).fim * 60_000 > agora.getTime();
  // Suspenso espera um dia novo, mesmo que o antigo já tenha passado
  const vem = (s: Horario) =>
    s.status === "SUSPENSO" || (s.status === "AGENDADO" && depois(s));
  const desmarcado = (s: Horario) => s.status === "CANCELADO" && depois(s);
  const emOrdem = (a: Horario, b: Horario) =>
    a.dia.localeCompare(b.dia) || porHora(a, b);
  return {
    proximos: lista.filter(vem).sort(emOrdem),
    desmarcados: lista.filter(desmarcado).sort(emOrdem),
    antes: lista.filter((s) => !vem(s) && !desmarcado(s)),
  };
}

/** O campo de hora não tem 24:00. Meia-noite no fim do período é 00:00. */
export const fimNoCampo = (ate: string) => (ate === "24:00" ? "00:00" : ate);
export const fimDoCampo = (hora: string) => (hora === "00:00" ? "24:00" : hora);
