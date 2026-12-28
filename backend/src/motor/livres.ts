import { noBrasil } from '../common/datas';
import type { Faixa } from '../expediente/expediente';
import type { Beirada, Livre } from './tipos';

/** Tira um pedaço das faixas livres. O que sobra guarda quem ficou ao lado. */
export function tirar(
  livres: readonly Livre[],
  { de, ate }: Faixa,
  ehHorario: boolean,
): Livre[] {
  const lado = (min: number): Beirada => (ehHorario ? min : null);
  return livres.flatMap((f) => {
    if (ate <= f.de || de >= f.ate) return [f];
    const sobra: Livre[] = [];
    if (de > f.de) sobra.push({ ...f, ate: de, depois: lado(de) });
    if (ate < f.ate) sobra.push({ ...f, de: ate, antes: lado(de) });
    return sobra;
  });
}

interface DiaDeAgenda {
  expediente: readonly Faixa[];
  horarios: readonly Faixa[];
  bloqueios: readonly Faixa[];
  /** Feriado em que a conta não atende */
  fechado: boolean;
  /** Minuto a partir do qual ainda dá para marcar. 0 em dias futuros. */
  desde: number;
}

/** Onde ainda cabe alguém neste dia, em ordem. */
export function livresDoDia(dia: DiaDeAgenda): Livre[] {
  if (dia.fechado) return [];
  const faixas: Faixa[] = [];
  for (const f of [...dia.expediente].sort((a, b) => a.de - b.de)) {
    const ultima = faixas.at(-1);
    // Faixas que se encostam são um período só
    if (ultima && f.de <= ultima.ate) {
      ultima.ate = Math.max(ultima.ate, f.ate);
    } else faixas.push({ ...f });
  }
  let livres = faixas.map(
    (f, i): Livre => ({
      ...f,
      antes: i === 0 ? 'EXPEDIENTE' : null,
      depois: i === faixas.length - 1 ? 'EXPEDIENTE' : null,
    }),
  );
  for (const h of dia.horarios) livres = tirar(livres, h, true);
  for (const b of dia.bloqueios) livres = tirar(livres, b, false);
  return tirar(livres, { de: 0, ate: dia.desde }, false);
}

/** Ninguém consegue se organizar para um horário que começa em um minuto. */
export const MINUTOS_PARA_O_PROFISSIONAL = 30;
export const MINUTOS_PARA_O_CLIENTE = 120;

const QUARTO_DE_HORA = 15 * 60_000;

/** O primeiro quarto de hora com essa antecedência. Pode cair no dia seguinte. */
export const primeiroLugar = (agora: Date, antecedencia: number) =>
  noBrasil(
    new Date(
      Math.ceil((+agora + antecedencia * 60_000) / QUARTO_DE_HORA) *
        QUARTO_DE_HORA,
    ),
  );
