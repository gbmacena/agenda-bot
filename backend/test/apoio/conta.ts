import type { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';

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
