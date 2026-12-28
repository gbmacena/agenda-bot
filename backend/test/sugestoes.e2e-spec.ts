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
