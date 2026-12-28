import type { Horario, Prisma } from '@prisma/client';
import { emMinutos, instante } from '../common/datas';
import { PrismaService } from '../prisma/prisma.service';

interface Pedido {
  userId: string;
  dia: string;
  startTime: string;
  endTime: string;
  clientName: string;
  service: string;
}

/**
 * Confere e grava na mesma transação, com a linha do dono travada. Dois pedidos
 * juntos para a mesma agenda entram um de cada vez, e o segundo vê o primeiro.
 * Devolve null se o horário já está ocupado.
 */
export function marcarHorario(
  prisma: PrismaService,
  { dia, ...pedido }: Pedido,
): Promise<Horario | null> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${pedido.userId} FOR UPDATE`;

    const inicio = instante(dia, emMinutos(pedido.startTime));
    const fim = instante(dia, emMinutos(pedido.endTime));
    const ocupado = await tx.horario.findFirst({
      where: {
        userId: pedido.userId,
        status: { in: ['AGENDADO', 'SUSPENSO', 'RESERVADO'] },
        inicio: { lt: fim },
        fim: { gt: inicio },
      },
    });
    if (ocupado) return null;

    const duration = emMinutos(pedido.endTime) - emMinutos(pedido.startTime);
    const { clienteId, servicoId } = await peloNome(tx, pedido, duration);
    return tx.horario.create({
      data: {
        ...pedido,
        clienteId,
        servicoId,
        inicio,
        fim,
        date: new Date(dia),
        duration,
      },
    });
  });
}

/** O bot só conhece nomes: usa o cadastro que tiver o mesmo, ou cria um. */
async function peloNome(
  tx: Prisma.TransactionClient,
  {
    userId,
    clientName,
    service,
  }: Pick<Pedido, 'userId' | 'clientName' | 'service'>,
  duracaoMin: number,
) {
  const [cliente] = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Cliente"
    WHERE "userId" = ${userId} AND lower("nome") = lower(${clientName}) AND "arquivadoEm" IS NULL
    ORDER BY "criadoEm", "id" LIMIT 1`;
  const [servico] = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Servico"
    WHERE "userId" = ${userId} AND lower("nome") = lower(${service}) AND "arquivadoEm" IS NULL
    ORDER BY "id" LIMIT 1`;
  const { id: clienteId } =
    cliente ??
    (await tx.cliente.create({ data: { userId, nome: clientName } }));
  const { id: servicoId } =
    servico ??
    (await tx.servico.create({ data: { userId, nome: service, duracaoMin } }));
  return { clienteId, servicoId };
}
