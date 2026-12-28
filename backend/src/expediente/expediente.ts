import type { Expediente } from '@prisma/client';
import { diaDaSemana, meiaNoiteUTC, type Dia } from '../common/datas';

/** Um pedaço do dia, em minutos desde a meia-noite. O fim fica de fora. */
export interface Faixa {
  de: number;
  ate: number;
}

export type Linha = Pick<
  Expediente,
  'valeDesde' | 'diaSemana' | 'deMin' | 'ateMin'
>;

/** As linhas da versão que valia no dia: a mais recente que já tinha começado. */
export function versaoDoDia<T extends Linha>(linhas: T[], dia: Dia): T[] {
  const limite = meiaNoiteUTC(dia).getTime();
  const inicios = linhas
    .map((l) => l.valeDesde.getTime())
    .filter((t) => t <= limite);
  const versao = Math.max(...inicios);
  return linhas.filter((l) => l.valeDesde.getTime() === versao);
}

/** Em que horas se atende neste dia. Vazio é folga. */
export const faixasDoDia = (linhas: Linha[], dia: Dia): Faixa[] =>
  versaoDoDia(linhas, dia)
    .filter((l) => l.diaSemana === diaDaSemana(dia))
    .map((l) => ({ de: l.deMin!, ate: l.ateMin! }))
    .sort((a, b) => a.de - b.de);

/** Cabe inteiro no expediente? Faixas que se encostam contam como uma. */
export function dentroDoExpediente(faixas: Faixa[], de: number, ate: number) {
  let coberto = de;
  for (const f of faixas) {
    if (f.de <= coberto && f.ate > coberto) coberto = f.ate;
  }
  return coberto >= ate;
}

/** O que recebe uma conta nova: segunda a sexta, das 8h às 18h. */
export const expedienteInicial = (hoje: Dia) =>
  [1, 2, 3, 4, 5].map((diaSemana) => ({
    valeDesde: meiaNoiteUTC(hoje),
    diaSemana,
    deMin: 8 * 60,
    ateMin: 18 * 60,
  }));
