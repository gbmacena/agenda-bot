import { diaDaSemana, diasEntre, type Dia } from '../common/datas';
import type { Faixa } from '../expediente/expediente';
import { PESOS } from './pesos';
import type { Livre, Opcao, Pedido } from './tipos';

const turno = (min: number) => (min < 12 * 60 ? 0 : min < 18 * 60 ? 1 : 2);

export const mesmoTurno = (a: number, b: number) => turno(a) === turno(b);

const custoDaSobra = (tamanho: number, menorServico: number) =>
  tamanho === 0 ? 0 : tamanho < menorServico ? PESOS.INUTIL : PESOS.UTIL;

/** Como o dia fica com estas faixas livres. Poucos espaços, e úteis, custam menos. */
export const custoDoDia = (livres: readonly Faixa[], menorServico: number) =>
  livres.reduce((t, f) => t + custoDaSobra(f.ate - f.de, menorServico), 0);

/** O que o lugar custa para a pessoa, sem olhar o resto da agenda. */
function custoDaPessoa(p: Pedido, dia: Dia, min: number) {
  const dias = Math.abs(diasEntre(p.dia, dia));
  const minutos = p.min === undefined ? 0 : Math.abs(min - p.min);
  let custo =
    dias * PESOS.DIA +
    Math.min(Math.floor(minutos / 30) * PESOS.HORA, PESOS.HORA_NO_MAXIMO);
  if (p.tipo === 'MOVER' && p.min !== undefined && !mesmoTurno(min, p.min)) {
    custo += PESOS.TURNO;
  }
  if (
    p.diaSemanaHabitual !== undefined &&
    p.diaSemanaHabitual !== diaDaSemana(dia)
  ) {
    custo += PESOS.FORA_DA_SEMANA;
  }
  if (p.fixo) custo += PESOS.FIXO;
  if (p.semTelefone) custo += PESOS.SEM_TELEFONE;
  return { custo, dias, minutos };
}

/** O começo da faixa, o ponto em que termina junto com ela e os múltiplos de 15 no meio. */
function comecos({ de, ate }: Faixa, duracao: number) {
  const ultimo = ate - duracao;
  if (ultimo < de) return [];
  const lista = [de];
  for (let m = Math.floor(de / 15) * 15 + 15; m < ultimo; m += 15)
    lista.push(m);
  if (ultimo > de) lista.push(ultimo);
  return lista;
}

/** Menor custo; depois mais perto em dias e em minutos; depois mais cedo. */
export const melhorPrimeiro = (a: Opcao, b: Opcao) =>
  a.custo - b.custo ||
  a.dias - b.dias ||
  a.minutos - b.minutos ||
  (a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0) ||
  a.de - b.de;

/** A conta de um lugar dentro de uma faixa livre. */
export function avaliar(
  p: Pedido,
  dia: Dia,
  f: Faixa,
  de: number,
  menorServico: number,
): Opcao {
  const ate = de + p.duracao;
  const { custo: pessoa, dias, minutos } = custoDaPessoa(p, dia, de);
  const doDia =
    custoDaSobra(de - f.de, menorServico) +
    custoDaSobra(f.ate - ate, menorServico) -
    custoDaSobra(f.ate - f.de, menorServico);
  return { dia, de, ate, custo: doDia + pessoa, pessoa, dias, minutos };
}

/** Todos os lugares do dia em que o pedido cabe, do melhor para o pior. */
export function opcoesDoDia(
  p: Pedido,
  dia: Dia,
  livres: readonly Livre[],
  menorServico: number,
): Opcao[] {
  if (p.diasOcupados?.has(dia)) return [];
  return livres
    .flatMap((f) =>
      comecos(f, p.duracao).map((de) => avaliar(p, dia, f, de, menorServico)),
    )
    .sort(melhorPrimeiro);
}

export const cruza = (a: Opcao, b: Opcao) =>
  a.dia === b.dia && a.de < b.ate && b.de < a.ate;
