import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { PrismaClient, type User } from '@prisma/client';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../../src/app.module';
import { configurarApp } from '../../src/configurar-app';
import { criarConta } from './conta';

type Metodo = 'get' | 'post' | 'put' | 'patch' | 'delete';

/** A API inteira de pé, com o banco de testes. */
export async function subirApi() {
  const modulo = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app: INestApplication<App> = modulo.createNestApplication();
  configurarApp(app);
  // Já ouvindo: o supertest não abre e fecha o servidor a cada pedido
  await app.listen(0, '127.0.0.1');
  const prisma = new PrismaClient();

  return {
    app,
    prisma,
    /** Uma conta nova, já com a sessão aberta. */
    async entrar(name?: string) {
      const dono: User = await criarConta(prisma, name);
      const token = new JwtService({
        secret: process.env.JWT_SECRET,
      }).sign({ sub: dono.id });
      const pedir = async (metodo: Metodo, rota: string, corpo?: object) => {
        const { status, body } = await request(app.getHttpServer())
          [metodo](rota)
          .set('Authorization', `Bearer ${token}`)
          .send(corpo);
        // Mais curto de conferir: ou veio o dado, ou veio o erro
        return { status, dados: body.data, erro: body.error };
      };
      return { dono, pedir };
    },
    async fechar() {
      await prisma.$disconnect();
      await app.close();
    },
  };
}

export type Api = Awaited<ReturnType<typeof subirApi>>;
export type Sessao = Awaited<ReturnType<Api['entrar']>>;
