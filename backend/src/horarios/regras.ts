import { Conflito, ocupado } from '../common/conflito';
import { instante, meiaNoiteUTC, noBrasil, type Dia } from '../common/datas';
import { feriado } from '../common/feriados';
import { dentroDoExpediente, faixasDoDia } from '../expediente/expediente';
import { previstos } from '../series/gerar';
import { sugerir } from '../sugestoes/sugerir';
import { OCUPAM, type Transacao } from './agenda-travada';
import { comNomes, mostrarHorario } from './horarios.saida';

export interface Lugar {
  dia: Dia;
  /** Minutos desde a meia-noite */
  min: number;
  duracao: number;
}

export const periodo = ({ dia, min, duracao }: Lugar) => {
  const inicio = instante(dia, min);
  return { inicio, fim: new Date(inicio.getTime() + duracao * 60_000) };
};

/**
 * Confere se dá para ocupar o lugar. Passado e lugar ocupado nunca passam.
 * Bloqueio, feriado, fora do expediente e lugar de fixo passam com "mesmo assim". O que não
 * tem jeito vem antes, para ninguém insistir e receber outra recusa.
 */
export async function conferirLugar(
  tx: Transacao,
  userId: string,
  lugar: Lugar,
  agora: Date,
  {
    mesmoAssim = false,
    menos = [],
    cliente,
  }: {
    mesmoAssim?: boolean;
    menos?: string[];
    /** Com ele, a recusa por lugar ocupado já traz outras opções */
    cliente?: { id: string; nome: string };
  } = {},
) {
  const { inicio, fim } = periodo(lugar);
  if (inicio <= agora) {
    throw new Conflito('PASSADO', 'Esse horário já passou.');
  }

  const outro = await tx.horario.findFirst({
    where: {
      userId,
      id: { notIn: menos },
      status: { in: [...OCUPAM] },
      inicio: { lt: fim },
      fim: { gt: inicio },
    },
    include: comNomes,
    orderBy: { inicio: 'asc' },
  });
  if (outro) {
    const outras = cliente
      ? await sugerir(tx, userId, { cliente, agora, menos, ...lugar })
      : null;
    throw ocupado({
      ocupadoPor: mostrarHorario(outro),
      opcoes: outras?.opcoes ?? [],
    });
  }

  if (!mesmoAssim) await conferirAtendimento(tx, userId, lugar);
}

async function conferirAtendimento(
  tx: Transacao,
  userId: string,
  lugar: Lugar,
) {
  const { inicio, fim } = periodo(lugar);
  const conta = await tx.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      atendeFeriado: true,
      expedientes: true,
      series: { where: { geradaAte: { lt: meiaNoiteUTC(lugar.dia) } } },
      bloqueios: { where: { inicio: { lt: fim }, fim: { gt: inicio } } },
    },
  });
  if (conta.bloqueios.length) {
    throw new Conflito('BLOQUEADO', 'Você bloqueou esse período.');
  }
  const nome = feriado(lugar.dia);
  if (nome && !conta.atendeFeriado) {
    throw new Conflito('FERIADO', `Esse dia é feriado: ${nome}.`);
  }
  const faixas = faixasDoDia(conta.expedientes, lugar.dia);
  if (!dentroDoExpediente(faixas, lugar.min, lugar.min + lugar.duracao)) {
    throw new Conflito(
      'FORA_DO_EXPEDIENTE',
      faixas.length
        ? 'Esse horário fica fora do seu expediente.'
        : 'Você não atende nesse dia da semana.',
    );
  }
  // Longe demais para a repetição já ter virado horário: quem diz é a regra
  if (
    previstos(conta.series, lugar.dia, lugar.dia).some(
      (p) => p.inicio < fim && p.fim > inicio,
    )
  ) {
    throw new Conflito(
      'LUGAR_DE_FIXO',
      'Esse lugar é de um cliente fixo nessa data.',
    );
  }
}

export const lugarDe = (h: { inicio: Date; fim: Date }): Lugar => {
  const { dia, min } = noBrasil(h.inicio);
  return { dia, min, duracao: (h.fim.getTime() - h.inicio.getTime()) / 60_000 };
};
