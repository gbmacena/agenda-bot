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

  it('caractere nulo é erro de quem mandou, em qualquer lugar do pedido', async () => {
    const { pedir } = await api.entrar();
    const respostas = [
      await pedir('get', '/clientes/a%00b'),
      await pedir('get', '/clientes?busca=a%00b'),
      await pedir('post', '/clientes', { nome: 'Pau\0la' }),
      await pedir('put', '/expediente', {
        valeDesde: '2027-01-14',
        dias: [{ diaSemana: 1, faixas: [{ de: '08:00', ate: '1\0' }] }],
      }),
      await chamar()
        .post('/auth/login')
        .send({ email: 'a@exemplo.com', password: 'a\0b' }),
    ];
    expect(respostas.map((r) => r.status)).toEqual([400, 400, 400, 400, 400]);
    // Escrito por extenso é texto comum
    const comum = await pedir('post', '/clientes', { nome: 'Pau\\u0000la' });
    expect(comum.status).toBe(201);
  });

  it('o que nem chega a uma rota também responde em português', async () => {
    const torto = await chamar()
      .post('/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect([torto.status, torto.body.error.message]).toEqual([
      400,
      'Não deu para ler o pedido.',
    ]);
    const nenhuma = await chamar().get('/nada').expect(404);
    expect(nenhuma.body.error.message).toBe('Esse endereço não existe.');
    const grande = await chamar()
      .post('/auth/login')
      .send({ email: 'a'.repeat(200_000) })
      .expect(413);
    expect(grande.body.error.message).toBe('O pedido é grande demais.');
    const endereco = await chamar().get('/convites/%E0').expect(400);
    expect(endereco.body.error.message).toBe('Não deu para ler o pedido.');
  });

  it('dois cadastros ao mesmo tempo: a recusa diz o que se repetiu', async () => {
    const cadastrar = (email: string, whatsappNumber: string) =>
      chamar()
        .post('/auth/register')
        .set('X-Forwarded-For', '203.0.113.9')
        .send({
          name: 'Marina',
          email,
          password: 'senha-de-teste',
          whatsappNumber,
        });
    const n = String(Date.now()).slice(-8);
    const numero = `55839${n}`;
    const respostas = await Promise.all([
      cadastrar(`a${n}@exemplo.com`, numero),
      cadastrar(`b${n}@exemplo.com`, numero),
    ]);
    const recusado = respostas.find((r) => r.status === 409)!;
    expect(respostas.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(recusado.body.error.message).toBe(
      'Número do WhatsApp já cadastrado',
    );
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
