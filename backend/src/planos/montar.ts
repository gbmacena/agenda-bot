import { BadRequestException } from '@nestjs/common';
import {
  DIA_MIN,
  emMinutos,
  instante,
  noBrasil,
  somarDias,
} from '../common/datas';
import type { Transacao } from '../horarios/agenda-travada';
import {
  comNomes,
  mostrarHorario,
  type HorarioCompleto,
} from '../horarios/horarios.saida';
import { lugarDe } from '../horarios/regras';
import { carregarAgenda } from '../motor/carregar-agenda';
import { limitesDaBusca, montarPlano, type Fixado } from '../motor/plano';
import type { Pedido } from '../motor/tipos';
import { mostrarOpcao } from '../sugestoes/sugestoes.saida';
import type { ItemDto, PeriodoFechadoDto } from './planos.dto';
import { mostrarPeriodo, type SimulacaoSaida } from './planos.saida';
import { reservasNoPeriodo, semVencidas } from './reservas';

const NO_MAXIMO = 60;

export function lerPeriodo({ dia, de, ate }: PeriodoFechadoDto, agora: Date) {
  if ((de === undefined) !== (ate === undefined)) {
    throw new BadRequestException('Diga o começo e o fim, ou nenhum dos dois.');
  }
  const min = de === undefined ? 0 : emMinutos(de);
  const max = ate === undefined ? DIA_MIN : emMinutos(ate);
  if (max <= min) {
    throw new BadRequestException('O fim precisa ser depois do começo.');
  }
  const periodo = { inicio: instante(dia, min), fim: instante(dia, max) };
  if (periodo.fim <= agora) {
    throw new BadRequestException('Esse período já passou.');
  }
  return periodo;
}

type Periodo = ReturnType<typeof lerPeriodo>;

/** Quem está marcado no período e ainda não começou. */
export const marcadosNoPeriodo = (
  tx: Transacao,
  userId: string,
  { inicio, fim }: Periodo,
  agora: Date,
) =>
  tx.horario.findMany({
    where: {
      userId,
      status: 'AGENDADO',
      inicio: { gt: agora, lt: fim },
      fim: { gt: inicio },
    },
    include: comNomes,
    orderBy: [{ inicio: 'asc' }, { id: 'asc' }],
  });

/** Lê a agenda, roda o motor e devolve o plano pronto. Não grava nada. */
export async function montar(
  tx: Transacao,
  userId: string,
  periodo: Periodo,
  agora: Date,
  fixados: ItemDto[] = [],
) {
  const { dia } = noBrasil(periodo.inicio);
  const hoje = noBrasil(agora).dia;
  const afetados = await marcadosNoPeriodo(tx, userId, periodo, agora);
  if (afetados.length > NO_MAXIMO) {
    throw new BadRequestException(
      `São ${afetados.length} pessoas. Divida o período para ter até ${NO_MAXIMO} por vez.`,
    );
  }
  const perdidas = await reservasNoPeriodo(tx, userId, periodo, agora);
  const busca = limitesDaBusca(dia);
  const agenda = await carregarAgenda(tx, userId, {
    // De amanhã em diante. Hoje só entra quando o próprio dia é hoje
    de: dia === hoje ? hoje : somarDias(hoje, 1),
    ate: busca.ultimoRecurso,
    agora,
    menos: [
      ...afetados.map((h) => h.id),
      ...perdidas.flatMap((p) => p.reservaId ?? []),
    ],
    // O horário antigo continua com o lugar até a pessoa responder
    bloquear: [periodo, ...afetados],
  });
  const outros = await diasDosOutros(tx, userId, afetados, agora);

  const pedidos = afetados.map((h): Pedido => {
    const { dia, min, duracao } = lugarDe(h);
    return {
      id: h.id,
      clienteId: h.clienteId,
      nome: h.cliente.nome,
      tipo: 'MOVER',
      dia,
      min,
      duracao,
      fixo: h.serieId !== null,
      diasOcupados: outros.get(h.clienteId),
    };
  });
  const plano = montarPlano(agenda, pedidos, {
    ...busca,
    fixados: fixados.map(
      (f): Fixado => ({
        pedidoId: f.horarioId,
        lugar: f.para && { dia: f.para.dia, de: emMinutos(f.para.hora) },
      }),
    ),
    outras: 6,
  });

  const propostas = new Map(plano.propostas.map((p) => [p.pedidoId, p]));
  const semVaga = new Map(plano.semVaga.map((s) => [s.pedidoId, s.motivo]));
  const simulacao: SimulacaoSaida = {
    ...mostrarPeriodo(periodo),
    itens: afetados.map((h) => {
      const p = propostas.get(h.id);
      return {
        horario: mostrarHorario(h),
        para: p ? mostrarOpcao(p) : null,
        semVaga: semVaga.get(h.id) ?? null,
        outras: (plano.outras.get(h.id) ?? []).map(mostrarOpcao),
      };
    }),
    reservasPerdidas: perdidas.map((p) => p.horario.cliente.nome),
  };
  return { simulacao, afetados, perdidas };
}

/** Os dias em que cada cliente afetado já tem outro horário valendo. */
export async function diasDosOutros(
  tx: Transacao,
  userId: string,
  afetados: Pick<HorarioCompleto, 'id' | 'clienteId'>[],
  agora: Date,
  menosReserva?: string | null,
) {
  const outros = await tx.horario.findMany({
    where: {
      userId,
      clienteId: { in: afetados.map((h) => h.clienteId) },
      id: {
        notIn: [
          ...afetados.map((h) => h.id),
          ...(menosReserva ? [menosReserva] : []),
        ],
      },
      status: { in: ['AGENDADO', 'RESERVADO'] },
      fim: { gt: agora },
      ...semVencidas(agora),
    },
    select: { clienteId: true, inicio: true },
  });
  const dias = new Map<string, Set<string>>();
  for (const { clienteId, inicio } of outros) {
    const { dia } = noBrasil(inicio);
    dias.set(clienteId, (dias.get(clienteId) ?? new Set()).add(dia));
  }
  return dias;
}
