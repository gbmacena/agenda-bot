import {
  diaDaSemana,
  diasEntre,
  instante,
  somarDias,
  type Dia,
} from '../common/datas';

/** O que se repete, em dias de calendário e minutos. */
export interface Regra {
  primeiroDia: Dia;
  /** 1 a 4 */
  intervaloSemanas: number;
  inicioMin: number;
  duracaoMin: number;
  /** O último dia possível. Nulo é sem fim. */
  ate: Dia | null;
}

/**
 * As datas da regra entre dois dias, incluídos. A conta é em dias de calendário:
 * virada de ano e fevereiro não têm caso especial, e um feriado no meio não
 * desloca as seguintes.
 */
export function datasDaSerie(
  {
    primeiroDia,
    intervaloSemanas,
    ate,
  }: Omit<Regra, 'inicioMin' | 'duracaoMin'>,
  de: Dia,
  fim: Dia,
): Dia[] {
  const passo = 7 * intervaloSemanas;
  const ultimo = ate !== null && ate < fim ? ate : fim;
  const pulos = Math.max(0, Math.ceil(diasEntre(primeiroDia, de) / passo));
  const dias: Dia[] = [];
  for (
    let dia = somarDias(primeiroDia, pulos * passo);
    dia <= ultimo;
    dia = somarDias(dia, passo)
  ) {
    dias.push(dia);
  }
  return dias;
}

/** Quando começa e termina o horário da regra neste dia. */
export function periodoNoDia(
  { inicioMin, duracaoMin }: Pick<Regra, 'inicioMin' | 'duracaoMin'>,
  dia: Dia,
) {
  const inicio = instante(dia, inicioMin);
  return { inicio, fim: new Date(inicio.getTime() + duracaoMin * 60_000) };
}

/** A segunda-feira da semana, para comparar semanas. */
export const segundaDe = (dia: Dia) =>
  somarDias(dia, -((diaDaSemana(dia) + 6) % 7));
