import type { Autor, MotivoPulo, Serie } from '@prisma/client';
import { meiaNoiteUTC, noBrasil, somarDias, type Dia } from '../common/datas';
import { feriado } from '../common/feriados';
import { OCUPAM, type Transacao } from '../horarios/agenda-travada';
import { retrato } from '../horarios/historico';
import { semVencidas } from '../planos/reservas';
import { datasDaSerie, periodoNoDia, type Regra } from './datas-da-serie';

/** As datas viram horários até 90 dias à frente, e se completam abaixo de 60. */
export const HORIZONTE = 90;
const MINIMO = 60;

export const lerDia = (d: Date): Dia => d.toISOString().slice(0, 10);

export const regraDe = (s: Serie): Regra => ({
  primeiroDia: lerDia(s.primeiroDia),
  intervaloSemanas: s.intervaloSemanas,
  inicioMin: s.inicioMin,
  duracaoMin: s.duracaoMin,
  ate: s.ate && lerDia(s.ate),
});

export interface DataConferida {
  dia: Dia;
  /** Nulo é livre */
  problema: MotivoPulo | null;
}

/**
 * O que acontece com a regra em cada dia. Data que já passou fica de fora: conta
 * parada por meses não ganha atendimento que não houve.
 */
export async function conferirDatas(
  tx: Transacao,
  userId: string,
  regra: Pick<Regra, 'inicioMin' | 'duracaoMin'>,
  dias: Dia[],
  agora: Date,
): Promise<DataConferida[]> {
  const datas = dias
    .map((dia) => ({ dia, ...periodoNoDia(regra, dia) }))
    .filter((d) => d.inicio > agora);
  if (!datas.length) return [];

  const noPeriodo = {
    inicio: { lt: datas.at(-1)!.fim },
    fim: { gt: datas[0].inicio },
  };
  const conta = await tx.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      atendeFeriado: true,
      bloqueios: { where: noPeriodo, select: { inicio: true, fim: true } },
      horarios: {
        where: {
          ...noPeriodo,
          status: { in: [...OCUPAM] },
          ...semVencidas(agora),
        },
        select: { inicio: true, fim: true },
      },
    },
  });
  return datas.map(({ dia, inicio, fim }) => {
    const cruza = (o: { inicio: Date; fim: Date }) =>
      o.inicio < fim && o.fim > inicio;
    return {
      dia,
      problema:
        !conta.atendeFeriado && feriado(dia)
          ? 'FERIADO'
          : conta.bloqueios.some(cruza)
            ? 'BLOQUEIO'
            : conta.horarios.some(cruza)
              ? 'CONFLITO'
              : null,
    };
  });
}

/** Grava cada data livre como horário comum e cada problema como pulo. */
export async function gerar(
  tx: Transacao,
  serie: Serie,
  dias: Dia[],
  agora: Date,
  autor: Autor,
  /** Um dia em que o profissional disse "mesmo assim" */
  forcar?: Dia,
) {
  const datas = await conferirDatas(tx, serie.userId, serie, dias, agora);
  const vale = (d: DataConferida) =>
    d.problema === null || (d.dia === forcar && d.problema !== 'CONFLITO');

  const horarios = await tx.horario.createManyAndReturn({
    data: datas.filter(vale).map(({ dia }) => ({
      userId: serie.userId,
      clienteId: serie.clienteId,
      servicoId: serie.servicoId,
      precoCentavos: serie.precoCentavos,
      ...periodoNoDia(serie, dia),
      serieId: serie.id,
      serieDia: meiaNoiteUTC(dia),
    })),
  });
  await tx.historico.createMany({
    data: horarios.map((h) => ({
      horarioId: h.id,
      autor,
      acao: 'CRIADO',
      para: retrato(h),
    })),
  });
  await tx.seriePulo.createMany({
    data: datas
      .filter((d) => !vale(d))
      .map(({ dia, problema }) => ({
        serieId: serie.id,
        dia: meiaNoiteUTC(dia),
        motivo: problema!,
      })),
  });
}

/**
 * Completa as datas que faltam. Roda em toda gravação da conta e ao abrir o
 * painel, porque não há tarefa agendada: a hospedagem gratuita dorme.
 */
export async function completarSeries(
  tx: Transacao,
  userId: string,
  agora: Date,
) {
  const hoje = noBrasil(agora).dia;
  const horizonte = somarDias(hoje, HORIZONTE);
  const curtas = await tx.serie.findMany({
    where: {
      userId,
      geradaAte: { lt: meiaNoiteUTC(somarDias(hoje, MINIMO)) },
      OR: [{ ate: null }, { ate: { gte: meiaNoiteUTC(hoje) } }],
    },
    orderBy: [{ criadaEm: 'asc' }, { id: 'asc' }],
  });
  for (const serie of curtas) {
    const seguinte = somarDias(lerDia(serie.geradaAte), 1);
    await gerar(
      tx,
      serie,
      datasDaSerie(regraDe(serie), seguinte, horizonte),
      agora,
      'SISTEMA',
    );
    await tx.serie.update({
      where: { id: serie.id },
      data: { geradaAte: meiaNoiteUTC(horizonte) },
    });
  }
}

/** Os lugares de fixos que ainda não viraram linha: a regra já os garante. */
export const previstos = (series: Serie[], de: Dia, ate: Dia) =>
  series.flatMap((s) => {
    const seguinte = somarDias(lerDia(s.geradaAte), 1);
    return datasDaSerie(regraDe(s), seguinte > de ? seguinte : de, ate).map(
      (dia) => ({ ...periodoNoDia(s, dia), clienteId: s.clienteId }),
    );
  });
