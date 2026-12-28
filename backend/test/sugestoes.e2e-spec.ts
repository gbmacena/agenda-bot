import { somarDias } from '../src/common/datas';
import { subirApi, type Api, type Sessao } from './apoio/api';
import { diaComum, gravarHorario } from './apoio/conta';

describe('sugestões ao marcar', () => {
  let api: Api;
  let eu: Sessao;
  let paula: { id: string };
  let retorno: { id: string };
  const dia = diaComum(20);

  beforeAll(async () => {
    api = await subirApi();
  });
  afterAll(() => api.fechar());

  beforeEach(async () => {
    eu = await api.entrar();
    paula = (await eu.pedir('post', '/clientes', { nome: 'Paula Andrade' }))
      .dados;
    retorno = (
      await eu.pedir('post', '/servicos', { nome: 'Retorno', duracaoMin: 60 })
    ).dados;
  });

  const ocupar = (d: string, hora: string, duracaoMin: number, mais = {}) =>
    gravarHorario(api.prisma, eu.dono.id, d, hora, {
      duracaoMin,
      servicoId: retorno.id,
      ...mais,
    });
  const sugestoes = (mais = '') =>
    eu.pedir(
      'get',
      `/sugestoes?clienteId=${paula.id}&servicoId=${retorno.id}&aPartirDe=${dia}${mais}`,
    );

  it('devolve três opções com motivo, e nenhuma grava nada', async () => {
    await ocupar(dia, '09:00', 60);

    const { status, dados } = await sugestoes();

    expect(status).toBe(200);
    expect(dados.opcoes).toHaveLength(3);
    expect(dados.opcoes[0]).toEqual({
      dia,
      hora: '08:00',
      motivos: [
        {
          codigo: 'PREENCHE',
          texto: 'Preenche o espaço inteiro entre 08:00 e 09:00',
          contra: false,
        },
      ],
    });
    expect(
      await api.prisma.horario.count({ where: { userId: eu.dono.id } }),
    ).toBe(1);
  });

  it('respeita bloqueio e horário que o cliente já tem no dia', async () => {
    await api.prisma.bloqueio.create({
      data: {
        userId: eu.dono.id,
        inicio: new Date(`${dia}T08:00:00-03:00`),
        fim: new Date(`${dia}T13:00:00-03:00`),
      },
    });
    const { dados } = await sugestoes();
    expect(dados.opcoes[0]).toMatchObject({ dia, hora: '13:00' });

    await ocupar(dia, '16:00', 60, { clienteId: paula.id });
    const depois = await sugestoes();
    expect(
      depois.dados.opcoes.map((o: { dia: string }) => o.dia),
    ).not.toContain(dia);
  });

  it('procura em 30 dias quando 14 não bastam, e diz até onde olhou', async () => {
    await api.prisma.bloqueio.create({
      data: {
        userId: eu.dono.id,
        inicio: new Date(`${dia}T00:00:00-03:00`),
        fim: new Date(`${somarDias(dia, 16)}T00:00:00-03:00`),
      },
    });
    const { dados } = await sugestoes();
    expect(dados.opcoes[0].dia >= somarDias(dia, 16)).toBe(true);
    expect(dados.ate).toBe(somarDias(dia, 29));

    const nenhum = await sugestoes('&duracaoMin=600');
    expect(nenhum.dados.opcoes[0]).toBeDefined();
    await api.prisma.expediente.updateMany({
      where: { userId: eu.dono.id },
      data: { ateMin: 900 },
    });
    expect((await sugestoes('&duracaoMin=600')).dados.opcoes).toEqual([]);
  });

  it('o 409 de lugar ocupado já traz outras opções, perto do que se tentou', async () => {
    await ocupar(dia, '14:00', 60);

    const { status, erro } = await eu.pedir('post', '/horarios', {
      clienteId: paula.id,
      servicoId: retorno.id,
      dia,
      hora: '14:00',
    });

    expect([status, erro.motivo]).toEqual([409, 'OCUPADO']);
    expect(erro.dados.opcoes).toHaveLength(3);
    expect(erro.dados.opcoes[0]).toMatchObject({ dia, hora: '13:00' });
  });

  it('cliente ou serviço de outra conta é 404', async () => {
    const outra = await api.entrar();
    const { status } = await outra.pedir(
      'get',
      `/sugestoes?clienteId=${paula.id}&servicoId=${retorno.id}`,
    );
    expect(status).toBe(404);
  });
});

describe('quem pode adiantar', () => {
  let api: Api;
  let eu: Sessao;
  const dia = diaComum(20);
  const outro = diaComum(22);

  beforeAll(async () => {
    api = await subirApi();
  });
  afterAll(() => api.fechar());
  beforeEach(async () => {
    eu = await api.entrar();
    // O dia inteiro tomado, menos das 14:00 às 15:00
    await gravarHorario(api.prisma, eu.dono.id, dia, '08:00', {
      duracaoMin: 360,
    });
    await gravarHorario(api.prisma, eu.dono.id, dia, '15:00', {
      duracaoMin: 180,
    });
  });

  const pedir = (mais = '') =>
    eu.pedir('get', `/adiantamentos?dia=${dia}&de=14:00&ate=15:00${mais}`);

  it('mostra quem cabe, com a mensagem pronta e sem mudar nada', async () => {
    const caio = await gravarHorario(api.prisma, eu.dono.id, outro, '14:00', {
      cliente: 'Caio',
    });
    await gravarHorario(api.prisma, eu.dono.id, outro, '08:00', {
      cliente: 'Não cabe',
      duracaoMin: 90,
    });
    await gravarHorario(api.prisma, eu.dono.id, outro, '16:00', {
      cliente: 'Desmarcado',
      status: 'CANCELADO',
    });

    const { status, dados } = await pedir();

    expect(status).toBe(200);
    expect(dados.vaga).toEqual({ dia, de: '14:00', ate: '15:00' });
    expect(dados.candidatos).toHaveLength(1);
    expect(dados.candidatos[0]).toMatchObject({
      horarioId: caio.id,
      de: { dia: outro, hora: '14:00' },
      para: { dia, hora: '14:00' },
    });
    expect(dados.candidatos[0].mensagem).toMatch(
      /^Oi, Caio! Abriu um horário n[ao] .+, às 14:00\./,
    );
    expect(
      (await api.prisma.horario.findUniqueOrThrow({ where: { id: caio.id } }))
        .inicio,
    ).toEqual(caio.inicio);

    const sem = await pedir(`&menosCliente=${caio.clienteId}`);
    expect(sem.dados.candidatos).toEqual([]);
  });

  it('quem vem logo depois da vaga não encosta em si mesmo', async () => {
    await api.prisma.horario.deleteMany({ where: { userId: eu.dono.id } });
    await gravarHorario(api.prisma, eu.dono.id, dia, '08:00', {
      duracaoMin: 360,
    });
    await gravarHorario(api.prisma, eu.dono.id, dia, '15:00', {
      cliente: 'Bia',
      duracaoMin: 45,
    });

    const { dados } = await pedir();

    // Sem Bia às 15:00, o espaço vai até o fim do dia: nada fica preenchido
    expect(dados.candidatos).toMatchObject([
      {
        cliente: { nome: 'Bia' },
        para: { dia, hora: '14:00' },
        motivos: [
          { texto: 'No mesmo dia' },
          { texto: 'Encosta no horário das 08:00, sem deixar buraco' },
        ],
      },
    ]);
  });

  it('vaga que já foi ocupada devolve lista vazia, e não erro', async () => {
    await gravarHorario(api.prisma, eu.dono.id, dia, '14:00');
    const { status, dados } = await pedir();
    expect(status).toBe(200);
    expect(dados).toEqual({ vaga: null, candidatos: [] });
  });

  it('não mostra cliente de outra conta', async () => {
    const outra = await api.entrar();
    await gravarHorario(api.prisma, outra.dono.id, outro, '14:00');
    expect((await pedir()).dados.candidatos).toEqual([]);
  });
});
