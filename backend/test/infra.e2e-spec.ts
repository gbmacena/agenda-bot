import { Logger } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { subirApi, type Api } from './apoio/api';

describe('saúde, registro e origem', () => {
  let api: Api;

  beforeAll(async () => {
    api = await subirApi();
  });
  afterEach(() => jest.restoreAllMocks());
  afterAll(() => api.fechar());

  const chamar = () => request(api.app.getHttpServer());

  it('/health confere o banco', async () => {
    const bem = await chamar().get('/health').expect(200);
    expect(bem.body.data).toEqual({ banco: 'ok' });

    jest
      .spyOn(api.app.get(PrismaService), '$queryRaw')
      .mockRejectedValue(new Error('banco caiu'));
    await chamar().get('/health').expect(503);
  });

  it('registra o molde da rota, sem nome, telefone nem endereço', async () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    const { pedir } = await api.entrar();
    const { dados } = await pedir('post', '/clientes', {
      nome: 'Paula Andrade',
      telefone: '5583988120417',
    });
    await pedir('get', `/clientes/${dados.id}`);
    await pedir('get', '/clientes?busca=Paula');
    await chamar().get('/caminho-que-nao-existe/Paula').expect(404);

    const linhas = log.mock.calls.map(([linha]) => String(linha)).join('\n');
    expect(linhas).toMatch(/GET \/clientes\/:id 200 \d+ms/);
    expect(linhas).toMatch(/GET \(sem rota\) 404/);
    expect(linhas).not.toMatch(/Paula|5583988120417/);
    expect(linhas).not.toContain(dados.id);
  });

  it('devolve o número do pedido e só aceita um bem formado', async () => {
    const meu = await chamar().get('/health').set('x-request-id', 'pedido-123');
    const ruim = await chamar().get('/health').set('x-request-id', 'a b\tc');

    expect(meu.headers['x-request-id']).toBe('pedido-123');
    expect(ruim.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('o erro interno não leva o dado gravado para o registro', async () => {
    const erro = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const prisma = api.app.get(PrismaService);
    const { pedir } = await api.entrar();
    jest.spyOn(prisma.cliente, 'create').mockImplementation((() =>
      prisma.servico.create({
        data: { nome: 'Paula Andrade', duracaoMin: 'x' } as never,
      })) as never);

    const { status } = await pedir('post', '/clientes', { nome: 'Paula' });

    expect(status).toBe(500);
    expect(String(erro.mock.calls[0][0])).toMatch(
      /PrismaClientValidationError: .+\n +at /,
    );
    expect(String(erro.mock.calls[0][0])).not.toContain('Paula');
  });

  it('só o site configurado pode chamar do navegador', async () => {
    const pedir = (origem: string) =>
      chamar().options('/clientes').set('Origin', origem);

    const nosso = await pedir('http://site.exemplo');
    const outro = await pedir('http://outro.exemplo');

    expect(nosso.headers['access-control-allow-origin']).toBe(
      'http://site.exemplo',
    );
    expect(outro.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('o limite de tentativas conta por pessoa atrás do proxy', async () => {
    const entrar = (ip: string) =>
      chamar()
        .post('/auth/login')
        .set('X-Forwarded-For', ip)
        .send({ email: 'ninguem@exemplo.com', password: 'errada' });

    for (let i = 0; i < 10; i++) await entrar('203.0.113.1').expect(401);
    await entrar('203.0.113.1').expect(429);
    await entrar('203.0.113.2').expect(401);
  });
});
