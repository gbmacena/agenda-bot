import { Logger } from '@nestjs/common';
import request from 'supertest';
import { emMinutos, instante, noBrasil, somarDias } from '../src/common/datas';
import type { PropostaSaida } from '../src/planos/planos.saida';
import { subirApi, type Api, type Sessao } from './apoio/api';
import { diaComum, gravarHorario } from './apoio/conta';
import { fecharDia } from './apoio/plano';

describe('link do cliente', () => {
  let api: Api;
  let eu: Sessao;
  let p: PropostaSaida;
  let planoId: string;
  let ip = 0;
  const dia = diaComum(20);

  beforeAll(async () => {
    api = await subirApi();
  });
  afterAll(() => api.fechar());
  beforeEach(async () => {
    // Um endereço por teste: o limite é por IP
    ip++;
    eu = await api.entrar('Marina Duarte');
    await gravarHorario(api.prisma, eu.dono.id, dia, '14:00', {
      cliente: 'Paula Segredo',
    });
    const plano = await fecharDia(eu, dia);
    planoId = plano.id;
    p = plano.propostas[0];
  });

  const pedir = async (
    metodo: 'get' | 'post',
    rota: string,
    corpo?: object,
  ) => {
    const { status, body, headers } = await request(api.app.getHttpServer())
      [metodo](`/convites/${rota}`)
      .set('x-forwarded-for', `10.0.0.${ip}`)
      .send(corpo);
    return { status, dados: body.data, erro: body.error, headers, body };
  };
  const token = () => p.mensagem!.token;
  const aceitar = (lugar: object) => pedir('post', `${token()}/aceite`, lugar);
  const em = (l: { dia: string; hora: string }) =>
    instante(l.dia, emMinutos(l.hora));
  const noBanco = () =>
    api.prisma.proposta.findUniqueOrThrow({
      where: { id: p.id },
      include: { horario: true, reserva: true },
    });

  it('mostra a vaga e outras, sem nada do cliente e sem guardar cópia', async () => {
    await api.prisma.cliente.updateMany({
      where: { userId: eu.dono.id },
      data: { telefone: '5500911112222' },
    });
    const { status, dados, headers, body } = await pedir('get', token());

    expect(status).toBe(200);
    expect(dados).toMatchObject({
      estado: 'AGUARDANDO',
      quem: 'Marina Duarte',
      servico: 'Retorno',
      duracaoMin: 60,
      antes: { dia, hora: '14:00' },
      lugar: p.para,
    });
    expect(dados.opcoes).toHaveLength(6);
    expect(dados.opcoes).not.toContainEqual(p.para);
    expect(JSON.stringify(body)).not.toMatch(/Paula|Segredo|5500911112222/);
    expect(headers['cache-control']).toBe('no-store');
    expect(headers['x-robots-tag']).toBe('noindex');
  });

  it('abrir 10 vezes não muda nenhuma linha', async () => {
    const foto = async () => ({
      proposta: await noBanco(),
      horarios: await api.prisma.horario.findMany({
        where: { userId: eu.dono.id },
        orderBy: { id: 'asc' },
      }),
      historico: await api.prisma.historico.count({
        where: { horario: { userId: eu.dono.id } },
      }),
    });
    // Nem a de uma reserva vencida, que só a próxima gravação encerra
    for (const venceEm of [undefined, new Date(Date.now() - 1000)]) {
      await api.prisma.proposta.update({
        where: { id: p.id },
        data: { venceEm },
      });
      const antes = await foto();
      for (let i = 0; i < 10; i++) {
        expect((await pedir('get', token())).status).toBe(200);
      }
      expect(await foto()).toEqual(antes);
    }
  });

  it('confirmar marca o horário, e repetir devolve o mesmo', async () => {
    const primeira = await aceitar(p.para!);
    const segunda = await aceitar(p.para!);

    expect([primeira.status, segunda.status]).toEqual([200, 200]);
    expect(segunda.dados).toEqual(primeira.dados);
    expect(primeira.dados).toMatchObject({ estado: 'ACEITA', lugar: p.para });
    expect(await noBanco()).toMatchObject({
      status: 'ACEITA',
      reserva: null,
      horario: { status: 'AGENDADO' },
    });
    const { dados } = await eu.pedir('get', `/horarios/${p.horarioId}`);
    expect(dados).toMatchObject(p.para!);
    expect(dados.historico[0]).toMatchObject({
      autor: 'CLIENTE',
      acao: 'MOVIDO',
      de: { dia, hora: '14:00' },
    });
    expect(
      dados.historico.filter((h: { acao: string }) => h.acao === 'MOVIDO'),
    ).toHaveLength(1);
  });

  it('escolher outro troca a vaga; responder diferente depois é 409', async () => {
    const { dados } = await pedir('get', token());
    const outra = dados.opcoes[0];

    const { status } = await aceitar(outra);
    const depois = await aceitar(dados.opcoes[1]);
    const recusa = await pedir('post', `${token()}/recusa`);

    expect(status).toBe(200);
    expect([depois.status, depois.erro.motivo]).toEqual([409, 'JA_RESPONDIDO']);
    expect(recusa.erro.motivo).toBe('JA_RESPONDIDO');
    const plano = await eu.pedir('get', `/planos/${planoId}`);
    expect(plano.dados.propostas[0]).toMatchObject({
      status: 'ACEITA',
      escolheuOutro: true,
      para: outra,
    });
  });

  it('opção forjada é recusada com outras, e a reserva continua', async () => {
    const novoDia = p.para!.dia;
    const forjadas = [
      { dia: novoDia, hora: '20:00' }, // fora do expediente
      { dia, hora: '10:00' }, // no dia bloqueado
      { dia: somarDias(dia, 60), hora: '10:00' }, // longe demais
      { dia: '2020-01-01', hora: '10:00' }, // passado
      { dia: novoDia, hora: '10:01' }, // minuto quebrado
    ];
    for (const lugar of forjadas) {
      const { status, erro } = await aceitar(lugar);
      expect([status, erro.motivo]).toEqual([409, 'VAGA_OCUPADA']);
      expect(erro.dados.opcoes.length).toBeGreaterThan(0);
    }
    expect(await noBanco()).toMatchObject({
      status: 'AGUARDANDO',
      reserva: { status: 'RESERVADO' },
    });
  });

  it('o cliente escolhe a partir de 2 horas; o reservado vale até a hora', async () => {
    // Atende a qualquer hora, para o teste não depender do relógio
    await api.prisma.expediente.updateMany({
      where: { userId: eu.dono.id },
      data: { deMin: 0, ateMin: 1440 },
    });
    await api.prisma.user.update({
      where: { id: eu.dono.id },
      data: { atendeFeriado: true },
    });
    await api.prisma.servico.updateMany({
      where: { userId: eu.dono.id },
      data: { duracaoMin: 15 },
    });
    await api.prisma.horario.updateMany({
      where: { userId: eu.dono.id, status: 'SUSPENSO' },
      data: { fim: new Date(+instante(dia, 840) + 15 * 60_000) },
    });
    const lugar = (min: number) => {
      const quarto = Math.ceil((Date.now() + min * 60_000) / 900_000) * 900_000;
      const { dia, hora } = noBrasil(new Date(quarto));
      return { dia, hora };
    };
    // Livre de agora até logo depois das 2 horas, e mais nada
    const livre = lugar(135);
    await api.prisma.bloqueio.create({
      data: {
        userId: eu.dono.id,
        inicio: new Date(+em(livre) + 15 * 60_000),
        fim: instante(somarDias(dia, 40), 0),
      },
    });

    const { dados } = await pedir('get', token());
    expect(dados.opcoes.length).toBeGreaterThan(0);
    for (const o of dados.opcoes) {
      expect(+em(o)).toBeGreaterThanOrEqual(Date.now() + 119 * 60_000);
    }
    const cedo = await aceitar(lugar(80));
    expect([cedo.status, cedo.erro.motivo]).toEqual([409, 'VAGA_OCUPADA']);

    // A vaga separada para a pessoa fica em cima da hora, e ainda vale
    const reservada = lugar(40);
    const r = await eu.pedir('post', `/propostas/${p.id}/reserva`, reservada);
    expect(r.status).toBe(200);
    p = r.dados.propostas[0];
    expect((await aceitar(reservada)).status).toBe(200);
  });

  it('nenhum serve: a vaga volta, e repetir não é erro', async () => {
    expect((await pedir('post', `${token()}/recusa`)).status).toBe(200);
    expect((await pedir('post', `${token()}/recusa`)).status).toBe(200);
    expect((await aceitar(p.para!)).erro.motivo).toBe('JA_RESPONDIDO');
    expect(await noBanco()).toMatchObject({
      status: 'RECUSADA',
      reserva: null,
      horario: { status: 'SUSPENSO' },
    });
  });

  it('vencido, resolvido à mão e vaga perdida têm cada um a sua resposta', async () => {
    await api.prisma.proposta.update({
      where: { id: p.id },
      data: { venceEm: new Date(Date.now() - 1000) },
    });
    expect((await pedir('get', token())).dados).toMatchObject({
      estado: 'VENCIDA',
      lugar: null,
      opcoes: [],
    });
    expect((await aceitar(p.para!)).erro.motivo).toBe('VENCIDO');

    await eu.pedir('post', `/horarios/${p.horarioId}/cancelamento`, {
      quem: 'PROFISSIONAL',
    });
    expect((await pedir('get', token())).dados.estado).toBe('RESOLVIDA');
    expect((await aceitar(p.para!)).erro.motivo).toBe('RESOLVIDO');
  });

  it('confirmado e depois bloqueado de novo: o link antigo não diz que vale', async () => {
    await aceitar(p.para!);
    await fecharDia(eu, p.para!.dia);

    expect((await pedir('get', token())).dados).toMatchObject({
      estado: 'RESOLVIDA',
      lugar: null,
    });
  });

  it('link torto, inexistente ou antigo: sempre o mesmo 404', async () => {
    const nova = (await pedir('get', token())).dados.opcoes[0];
    const velho = token();
    await eu.pedir('post', `/propostas/${p.id}/reserva`, nova);

    const respostas: unknown[][] = [];
    for (const t of ['x', 'A'.repeat(43), velho]) {
      const { status, erro } = await pedir('get', t);
      respostas.push([status, erro.message]);
      expect((await pedir('post', `${t}/aceite`, nova)).status).toBe(404);
    }
    expect(new Set(respostas.map(String)).size).toBe(1);
    expect(respostas[0][0]).toBe(404);
  });

  it('30 leituras e 10 respostas por minuto', async () => {
    for (let i = 0; i < 30; i++) await pedir('get', token());
    expect((await pedir('get', token())).status).toBe(429);
    for (let i = 0; i < 10; i++) await pedir('post', `${token()}/recusa`);
    expect((await pedir('post', `${token()}/recusa`)).status).toBe(429);
  });

  it('o registro não guarda o link nem o nome', async () => {
    const linhas: string[] = [];
    const anotar = (m: unknown) => void linhas.push(String(m));
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation(anotar);
    const erro = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(anotar);
    try {
      await pedir('get', token());
      await aceitar(p.para!);
      await pedir('get', 'torto');
    } finally {
      log.mockRestore();
      erro.mockRestore();
    }
    const tudo = linhas.join('\n');
    expect(tudo).toContain('/convites/:token');
    expect(tudo).not.toContain(token());
    expect(tudo).not.toMatch(/Paula/);
  });
});
