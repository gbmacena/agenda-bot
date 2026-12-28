import type { Prisma } from '@prisma/client';
import type { Transacao } from '../horarios/agenda-travada';

/** Reserva com prazo vencido não ocupa, mesmo antes de a linha ser apagada. */
export const semVencidas = (agora: Date): Prisma.HorarioWhereInput => ({
  NOT: { status: 'RESERVADO', reservaDe: { venceEm: { lte: agora } } },
});

/** Propostas que ainda pedem alguma coisa de alguém. */
export const EM_ABERTO = [
  'AGUARDANDO',
  'RECUSADA',
  'VENCIDA',
  'SEM_VAGA',
] as const;

type Fim = 'ACEITA' | 'RECUSADA' | 'VENCIDA' | 'SEM_VAGA' | 'RESOLVIDA';

/** Muda o estado e devolve a vaga à agenda. */
export async function soltar(
  tx: Transacao,
  propostas: { id: string; reservaId: string | null }[],
  status: Fim,
) {
  if (!propostas.length) return;
  await tx.proposta.updateMany({
    where: { id: { in: propostas.map((p) => p.id) } },
    data: { status, reservaId: null },
  });
  await tx.horario.deleteMany({
    where: {
      id: { in: propostas.flatMap((p) => p.reservaId ?? []) },
      status: 'RESERVADO',
    },
  });
}

/**
 * Vence o que passou do prazo. Roda no começo de toda gravação, porque não há
 * tarefa agendada: a hospedagem gratuita dorme.
 */
export async function vencerReservas(
  tx: Transacao,
  userId: string,
  agora: Date,
) {
  const vencidas = await tx.proposta.findMany({
    where: {
      plano: { userId },
      status: 'AGUARDANDO',
      venceEm: { lte: agora },
    },
    select: { id: true, reservaId: true },
  });
  await soltar(tx, vencidas, 'VENCIDA');
}

/** O profissional resolveu à mão: a reserva cai e o link passa a dizer isso. */
export async function resolverAMao(tx: Transacao, horarioId: string) {
  const abertas = await tx.proposta.findMany({
    where: { horarioId, status: { in: [...EM_ABERTO] } },
    select: { id: true, reservaId: true },
  });
  await soltar(tx, abertas, 'RESOLVIDA');
}

/** As reservas de outros planos que caem se o período for bloqueado. */
export const reservasNoPeriodo = (
  tx: Transacao,
  userId: string,
  { inicio, fim }: { inicio: Date; fim: Date },
  agora: Date,
) =>
  tx.proposta.findMany({
    where: {
      plano: { userId },
      status: 'AGUARDANDO',
      venceEm: { gt: agora },
      reserva: { inicio: { lt: fim }, fim: { gt: inicio } },
    },
    select: {
      id: true,
      reservaId: true,
      horario: { select: { cliente: { select: { nome: true } } } },
    },
  });

const HORA = 3_600_000;

/** 24 horas, ou 1 hora antes da vaga. Se já falta menos que isso, o começo dela. */
export function prazo(agora: Date, vaga: Date) {
  const umaHoraAntes = new Date(vaga.getTime() - HORA);
  if (umaHoraAntes <= agora) return vaga;
  const amanha = new Date(agora.getTime() + 24 * HORA);
  return amanha < umaHoraAntes ? amanha : umaHoraAntes;
}
