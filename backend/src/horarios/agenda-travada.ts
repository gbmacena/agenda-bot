import type { Prisma } from '@prisma/client';
import { ocupado } from '../common/conflito';
import { vencerReservas } from '../planos/reservas';
import { completarSeries } from '../series/gerar';
import type { PrismaService } from '../prisma/prisma.service';

export type Transacao = Prisma.TransactionClient;

/** Estados em que o horário ocupa a agenda. Os mesmos da restrição Schedule_sem_cruzar. */
export const OCUPAM = ['AGENDADO', 'SUSPENSO', 'RESERVADO'] as const;

/**
 * A porta de toda gravação que ocupa ou libera horário. Trava a linha do dono,
 * então duas ações na mesma agenda acontecem uma de cada vez, e a segunda já vê
 * o que a primeira fez. Contas diferentes não esperam uma pela outra.
 *
 * A restrição do banco é a segunda barreira: se algo escapar da conferência,
 * a gravação falha e vira o mesmo 409.
 */
export async function comAgendaTravada<T>(
  prisma: PrismaService,
  userId: string,
  acao: (tx: Transacao, agora: Date) => Promise<T>,
): Promise<T> {
  try {
    return await prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
        // Depois da espera pela trava, para o "agora" não estar velho
        const agora = new Date();
        await vencerReservas(tx, userId, agora);
        await completarSeries(tx, userId, agora);
        return acao(tx, agora);
      },
      // Quem está na fila espera a vez, em vez de receber um erro
      { maxWait: 10_000, timeout: 15_000 },
    );
  } catch (erro) {
    if (cruzouNoBanco(erro)) throw ocupado();
    throw erro;
  }
}

/** Erro 23P01 do PostgreSQL. O Prisma não tem código próprio para ele. */
const cruzouNoBanco = (erro: unknown) =>
  erro instanceof Error && erro.message.includes('23P01');

/** O primeiro horário que ocupa parte do período, se houver. */
export const quemOcupa = (
  tx: Transacao,
  userId: string,
  inicio: Date,
  fim: Date,
  menos: string[] = [],
) =>
  tx.horario.findFirst({
    where: {
      userId,
      id: { notIn: menos },
      status: { in: [...OCUPAM] },
      inicio: { lt: fim },
      fim: { gt: inicio },
    },
    orderBy: { inicio: 'asc' },
  });
