import request from 'supertest';
import { agoraNoBrasil, noBrasil, somarDias } from '../src/common/datas';
import { feriado } from '../src/common/feriados';
import { subirApi, type Api, type Sessao } from './apoio/api';
import { diaComum, gravarHorario } from './apoio/conta';

describe('horários', () => {
  let api: Api;
  let eu: Sessao;
  let paula: { id: string };
  let retorno: { id: string };
  const dia = diaComum(3);

  beforeAll(async () => {
    api = await subirApi();
  });
  beforeEach(async () => {
    eu = await api.entrar();
    paula = (await eu.pedir('post', '/clientes', { nome: 'Paula' })).dados;
    retorno = (
      await eu.pedir('post', '/servicos', {
        nome: 'Retorno',
        duracaoMin: 45,
        precoCentavos: 9000,
      })
    ).dados;
  });
  afterAll(() => api.fechar());

  const marcar = (mais: object = {}) =>
    eu.pedir('post', '/horarios', {
      clienteId: paula.id,
      servicoId: retorno.id,
      dia,
      hora: '14:00',
      ...mais,
    });
  /** Já começou há tantos minutos. */
  const passado = (minutos: number, mais: object = {}) => {
    const { dia, hora } = noBrasil(new Date(Date.now() - minutos * 60_000));
    return gravarHorario(api.prisma, eu.dono.id, dia, hora, mais);
  };

  it('marca com a duração e o preço do serviço', async () => {
    const { status, dados } = await marcar();

    expect(status).toBe(201);
    expect(dados).toMatchObject({
      dia,
      hora: '14:00',
      duracaoMin: 45,
      precoCentavos: 9000,
      status: 'AGENDADO',
      cliente: { nome: 'Paula' },
      servico: { nome: 'Retorno' },
    });
    const lista = await eu.pedir('get', `/horarios?de=${dia}&ate=${dia}`);
    expect(lista.dados).toEqual([dados]);
  });

  it('ocupado é 409, diz quem ocupa, e "mesmo assim" não libera', async () => {
    const { dados: primeiro } = await marcar();

    const segundo = await marcar({ hora: '14:30', mesmoAssim: true });
    const encostado = await marcar({ hora: '14:45' });

    expect(segundo.status).toBe(409);
    expect(segundo.erro.motivo).toBe('OCUPADO');
    expect(segundo.erro.dados.ocupadoPor.id).toBe(primeiro.id);
    expect(encostado.status).toBe(201);
  });

  it('passado é 409, e "mesmo assim" não libera', async () => {
    const { status, erro } = await marcar({
      dia: somarDias(agoraNoBrasil().dia, -1),
      mesmoAssim: true,
    });
    expect([status, erro.motivo]).toEqual([409, 'PASSADO']);
  });

  it('fora do expediente avisa, e "mesmo assim" marca', async () => {
    const aviso = await marcar({ hora: '17:30' });
    const marcado = await marcar({ hora: '17:30', mesmoAssim: true });

    expect([aviso.status, aviso.erro.motivo]).toEqual([
      409,
      'FORA_DO_EXPEDIENTE',
    ]);
    expect(marcado.status).toBe(201);
  });

  it('bloqueio e feriado avisam, e "mesmo assim" marca', async () => {
    const bloqueio = diaComum(6);
    await api.prisma.bloqueio.create({
      data: {
        userId: eu.dono.id,
        inicio: new Date(`${bloqueio}T03:00:00Z`),
        fim: new Date(`${somarDias(bloqueio, 1)}T03:00:00Z`),
      },
    });
    let festa = somarDias(agoraNoBrasil().dia, 1);
    while (!feriado(festa)) festa = somarDias(festa, 1);

    const bloqueado = await marcar({ dia: bloqueio });
    const noFeriado = await marcar({ dia: festa });
    expect(bloqueado.erro.motivo).toBe('BLOQUEADO');
    expect(noFeriado.erro.motivo).toBe('FERIADO');
    expect((await marcar({ dia: bloqueio, mesmoAssim: true })).status).toBe(
      201,
    );
    expect((await marcar({ dia: festa, mesmoAssim: true })).status).toBe(201);

    await eu.pedir('patch', '/user/profile', { atendeFeriado: true });
    expect((await marcar({ dia: festa, hora: '09:00' })).status).toBe(201);
  });

  it.each([
    [{ dia: '2027-02-30' }],
    [{ hora: '24:00' }],
    [{ hora: '9:00' }],
    [{ duracaoMin: 0 }],
    [{ hora: '23:30', mesmoAssim: true }],
    [{ mesmoAssim: 'sim' }],
  ])('recusa %j com 400', async (corpo) => {
    expect((await marcar(corpo)).status).toBe(400);
  });

  it('muda o dia mantendo o preço, e o serviço copiando o novo', async () => {
    const { dados: horario } = await marcar();
    await eu.pedir('patch', `/servicos/${retorno.id}`, {
      precoCentavos: 20000,
    });
    const visita = (
      await eu.pedir('post', '/servicos', {
        nome: 'Visita',
        duracaoMin: 90,
        precoCentavos: 30000,
      })
    ).dados;
    const rota = `/horarios/${horario.id}`;

    const movido = await eu.pedir('patch', rota, { hora: '14:15' });
    const trocado = await eu.pedir('patch', rota, { servicoId: visita.id });

    expect(movido.dados).toMatchObject({ hora: '14:15', precoCentavos: 9000 });
    expect(trocado.dados).toMatchObject({
      duracaoMin: 90,
      precoCentavos: 30000,
    });
    const aberto = await eu.pedir('get', rota);
    expect(
      aberto.dados.historico.map((m: any) => [
        m.acao,
        m.de?.hora,
        m.para?.hora,
      ]),
    ).toEqual([
      ['MOVIDO', '14:15', '14:15'],
      ['MOVIDO', '14:00', '14:15'],
      ['CRIADO', undefined, '14:00'],
    ]);
    expect(aberto.dados.historico[0].para.servico).toBe('Visita');
  });

  it('mudar para cima de outro é 409 e não move', async () => {
    await marcar();
    const { dados: outro } = await marcar({ hora: '16:00' });

    const { status } = await eu.pedir('patch', `/horarios/${outro.id}`, {
      hora: '14:15',
    });

    expect(status).toBe(409);
    const depois = await eu.pedir('get', `/horarios/${outro.id}`);
    expect(depois.dados.hora).toBe('16:00');
  });

  it('mudar um cruzado antigo tira a marca; se ainda cruza, recusa', async () => {
    const { dados: base } = await marcar();
    const cruzado = await gravarHorario(api.prisma, eu.dono.id, dia, '14:30', {
      conflitoAntigo: true,
    });
    const rota = `/horarios/${cruzado.id}`;

    expect((await eu.pedir('patch', rota, { hora: '13:30' })).status).toBe(409);
    const mudado = await eu.pedir('patch', rota, { hora: '16:00' });

    expect(mudado.dados.conflitoAntigo).toBe(false);
    expect(base.conflitoAntigo).toBe(false);
  });

  it('desmarca uma vez só, guardando quem desmarcou', async () => {
    const { dados: horario } = await marcar();
    const rota = `/horarios/${horario.id}/cancelamento`;

    expect((await eu.pedir('post', rota, {})).status).toBe(400);
    const primeira = await eu.pedir('post', rota, { quem: 'CLIENTE' });
    const segunda = await eu.pedir('post', rota, { quem: 'CLIENTE' });
    const mudar = await eu.pedir('patch', `/horarios/${horario.id}`, {
      hora: '15:00',
    });

    expect(primeira.dados.status).toBe('CANCELADO');
    expect([segunda.status, segunda.erro.motivo]).toEqual([
      409,
      'JA_CANCELADO',
    ]);
    expect([mudar.status, mudar.erro.motivo]).toEqual([409, 'CANCELADO']);
    const gravado = await api.prisma.horario.findUniqueOrThrow({
      where: { id: horario.id },
    });
    expect(gravado.canceladoPor).toBe('CLIENTE');
    expect(gravado.canceladoEm).not.toBeNull();
    expect((await marcar()).status).toBe(201);
  });

  it('o que já começou não se desmarca nem se muda', async () => {
    const { id } = await passado(10);

    const cancelar = await eu.pedir('post', `/horarios/${id}/cancelamento`, {
      quem: 'CLIENTE',
    });
    const mudar = await eu.pedir('patch', `/horarios/${id}`, { dia });

    expect([cancelar.status, cancelar.erro.motivo]).toEqual([409, 'JA_PASSOU']);
    expect([mudar.status, mudar.erro.motivo]).toEqual([409, 'JA_PASSOU']);
  });

  it('a falta vale depois do começo, repete sem mudar e pode ser desfeita', async () => {
    const { dados: futuro } = await marcar();
    const { id } = await passado(10);
    const rota = `/horarios/${id}/falta`;

    const cedo = await eu.pedir('put', `/horarios/${futuro.id}/falta`);
    expect([cedo.status, cedo.erro.motivo]).toEqual([409, 'AINDA_NAO_COMECOU']);
    expect((await eu.pedir('put', rota)).dados.status).toBe('FALTOU');
    expect((await eu.pedir('put', rota)).dados.status).toBe('FALTOU');
    expect(
      await api.prisma.historico.count({
        where: { horarioId: id, acao: 'FALTOU' },
      }),
    ).toBe(1);
    expect((await eu.pedir('delete', rota)).dados.status).toBe('AGENDADO');
  });

  it('não desfaz a falta se outro entrou no lugar', async () => {
    const { id } = await passado(10);
    await eu.pedir('put', `/horarios/${id}/falta`);
    await passado(5);

    const { status, erro } = await eu.pedir('delete', `/horarios/${id}/falta`);

    expect([status, erro.motivo]).toEqual([409, 'OCUPADO']);
  });

  it('pede período de até 92 dias', async () => {
    const pedir = (ate: string) =>
      eu.pedir('get', `/horarios?de=${dia}&ate=${ate}`);

    expect((await pedir(somarDias(dia, 91))).status).toBe(200);
    expect((await pedir(somarDias(dia, 92))).status).toBe(400);
    expect((await pedir(somarDias(dia, -1))).status).toBe(400);
    expect((await eu.pedir('get', '/horarios')).status).toBe(400);
  });

  it('de outra conta, tudo é 404 e nada muda', async () => {
    const { dados: horario } = await marcar();
    const outra = await api.entrar('Outra');
    const rota = `/horarios/${horario.id}`;

    const respostas = await Promise.all([
      outra.pedir('get', rota),
      outra.pedir('patch', rota, { hora: '15:00' }),
      outra.pedir('post', `${rota}/cancelamento`, { quem: 'CLIENTE' }),
      outra.pedir('put', `${rota}/falta`),
      outra.pedir('delete', `${rota}/falta`),
      outra.pedir('post', '/horarios', {
        clienteId: paula.id,
        servicoId: retorno.id,
        dia,
        hora: '09:00',
      }),
    ]);

    expect(respostas.map((r) => r.status)).toEqual(Array(6).fill(404));
    expect((await eu.pedir('get', rota)).dados).toMatchObject(horario);
    await request(api.app.getHttpServer()).get('/horarios').expect(401);
  });

  it('não marca misturando cadastros de contas diferentes', async () => {
    const outra = await api.entrar('Outra');
    const deFora = {
      cliente: (await outra.pedir('post', '/clientes', { nome: 'Igor' })).dados,
      servico: (
        await outra.pedir('post', '/servicos', { nome: 'Aula', duracaoMin: 45 })
      ).dados,
    };
    for (const [clienteId, servicoId] of [
      [deFora.cliente.id, retorno.id],
      [paula.id, deFora.servico.id],
    ]) {
      const pedido = { clienteId, servicoId, dia, hora: '09:00' };
      expect((await eu.pedir('post', '/horarios', pedido)).status).toBe(404);
      const serie = await eu.pedir('post', '/series', {
        clienteId,
        servicoId,
        primeiroDia: dia,
        hora: '09:00',
        intervaloSemanas: 1,
      });
      expect(serie.status).toBe(404);
    }
    expect(
      await api.prisma.horario.count({ where: { userId: eu.dono.id } }),
    ).toBe(0);
  });
});
