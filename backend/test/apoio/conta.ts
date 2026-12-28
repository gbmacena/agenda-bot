import type { Prisma, PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { emMinutos, instante } from '../../src/common/datas';

/** Uma conta por teste: eles rodam juntos no mesmo banco sem se misturar. */
export function criarConta(prisma: PrismaClient, name = 'Marina Duarte') {
  return prisma.user.create({
    data: {
      name,
      email: `${randomUUID()}@exemplo.com`,
      password: 'sem-login',
    },
  });
}

/** Grava direto na tabela, sem passar pela trava nem pelas regras. */
export async function gravarHorario(
  prisma: PrismaClient,
  userId: string,
  dia: string,
  hora: string,
  mais: Partial<Prisma.HorarioUncheckedCreateInput> & {
    duracaoMin?: number;
    cliente?: string;
  } = {},
) {
  const { duracaoMin = 60, cliente = 'Ana', ...campos } = mais;
  const inicio = instante(dia, emMinutos(hora));
  const clienteId =
    campos.clienteId ??
    (await prisma.cliente.create({ data: { userId, nome: cliente } })).id;
  const servicoId =
    campos.servicoId ??
    (
      await prisma.servico.create({
        data: { userId, nome: 'Retorno', duracaoMin },
      })
    ).id;
  return prisma.horario.create({
    data: {
      userId,
      inicio,
      fim: new Date(inicio.getTime() + duracaoMin * 60_000),
      ...campos,
      clienteId,
      servicoId,
    },
  });
}
