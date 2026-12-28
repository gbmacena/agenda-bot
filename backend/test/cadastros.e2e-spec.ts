import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { agoraNoBrasil, somarDias } from '../src/common/datas';
import { subirApi, type Api, type Sessao } from './apoio/api';
import { gravarHorario } from './apoio/conta';

describe('cadastros', () => {
  let api: Api;
  let eu: Sessao;
  const hoje = agoraNoBrasil().dia;

  beforeAll(async () => {
    api = await subirApi();
  });
  beforeEach(async () => {
    eu = await api.entrar();
  });
  afterAll(() => api.fechar());

  const cliente = async (nome: string, telefone?: string) =>
    (await eu.pedir('post', '/clientes', { nome, telefone })).dados;

  describe('clientes', () => {
    it('cadastra limpando o nome e o número', async () => {
      const { status, dados } = await eu.pedir('post', '/clientes', {
        nome: '  Paula   Andrade ',
        telefone: '+55 (83) 98812-0417',
      });

      expect(status).toBe(201);
      expect(dados).toMatchObject({
        nome: 'Paula Andrade',
        telefone: '5583988120417',
        arquivado: false,
      });
    });

    it.each([
      [{ nome: 'P' }, 'nome'],
      [{}, 'nome'],
      [{ nome: null }, 'nome'],
      [{ nome: 'Paula', telefone: '123' }, 'telefone'],
    ])('recusa %j dizendo o campo', async (corpo, campo) => {
      const { status, erro } = await eu.pedir('post', '/clientes', corpo);

      expect(status).toBe(400);
      expect(erro.details[0].field).toBe(campo);
    });

    it('lista com a última visita e o próximo horário', async () => {
      const paula = await cliente('Paula');
      await cliente('Bia');
      const { servicoId } = await gravarHorario(
        api.prisma,
        eu.dono.id,
        somarDias(hoje, -10),
        '10:00',
        { clienteId: paula.id },
      );
      const mais = { clienteId: paula.id, servicoId };
      await gravarHorario(
        api.prisma,
        eu.dono.id,
        somarDias(hoje, -3),
        '10:00',
        {
          ...mais,
          status: 'FALTOU',
        },
      );
      await gravarHorario(
        api.prisma,
        eu.dono.id,
        somarDias(hoje, 5),
        '10:00',
        mais,
      );
      await gravarHorario(
        api.prisma,
        eu.dono.id,
        somarDias(hoje, 9),
        '10:00',
        mais,
      );

      const { dados } = await eu.pedir('get', '/clientes');

      expect(dados).toEqual([
        expect.objectContaining({
          nome: 'Bia',
          ultimaVisita: null,
          proximo: null,
        }),
        expect.objectContaining({
          nome: 'Paula',
          ultimaVisita: somarDias(hoje, -10),
          proximo: `${somarDias(hoje, 5)} 10:00`,
        }),
      ]);
      const busca = await eu.pedir('get', '/clientes?busca=AUL');
      expect(busca.dados).toHaveLength(1);
    });

    it('só arquiva quem não tem horário pela frente', async () => {
      const paula = await cliente('Paula');
      const horario = await gravarHorario(
        api.prisma,
        eu.dono.id,
        somarDias(hoje, 5),
        '10:00',
        { clienteId: paula.id },
      );
      const arquivar = () =>
        eu.pedir('patch', `/clientes/${paula.id}`, { arquivado: true });

      const antes = await arquivar();
      await api.prisma.horario.update({
        where: { id: horario.id },
        data: { status: 'CANCELADO' },
      });
      const depois = await arquivar();

      expect(antes.status).toBe(409);
      expect(antes.erro.motivo).toBe('TEM_HORARIO_FUTURO');
      expect(depois.dados.arquivado).toBe(true);
      expect((await eu.pedir('get', '/clientes')).dados).toEqual([]);
      expect(
        (await eu.pedir('get', '/clientes?arquivados=true')).dados,
      ).toHaveLength(1);
    });

    it('junta dois cadastros: os horários e o telefone passam', async () => {
      const ana = await cliente('Ana Souza');
      const repetida = await cliente('Ana', '5583988120417');
      await gravarHorario(api.prisma, eu.dono.id, hoje, '10:00', {
        clienteId: repetida.id,
      });

      const { status, dados } = await eu.pedir(
        'post',
        `/clientes/${ana.id}/juncao`,
        { outroId: repetida.id },
      );

      expect(status).toBe(200);
      expect(dados).toMatchObject({
        nome: 'Ana Souza',
        telefone: '5583988120417',
        horariosMovidos: 1,
      });
      expect((await eu.pedir('get', `/clientes/${repetida.id}`)).status).toBe(
        404,
      );
      const mesmo = await eu.pedir('post', `/clientes/${ana.id}/juncao`, {
        outroId: ana.id,
      });
      expect(mesmo.status).toBe(400);
    });
  });

  it('juntar alguém em uso a um arquivado traz a pessoa de volta', async () => {
    const novo = async (arquivado: boolean) => {
      const { id } = (await eu.pedir('post', '/clientes', { nome: 'Ana' }))
        .dados;
      await eu.pedir('patch', `/clientes/${id}`, { arquivado });
      return id as string;
    };
    for (const [ficava, saia, fica] of [
      [true, false, false],
      [false, true, false],
      [true, true, true],
    ]) {
      const { dados } = await eu.pedir(
        'post',
        `/clientes/${await novo(ficava)}/juncao`,
        { outroId: await novo(saia) },
      );
      expect(dados.arquivado).toBe(fica);
    }
  });

  describe('serviços', () => {
    it('cadastra, muda o preço e arquiva', async () => {
      const novo = await eu.pedir('post', '/servicos', {
        nome: 'Retorno',
        duracaoMin: 45,
      });
      expect(novo.status).toBe(201);
      expect(novo.dados.precoCentavos).toBeNull();

      const mudado = await eu.pedir('patch', `/servicos/${novo.dados.id}`, {
        precoCentavos: 9000,
        arquivado: true,
      });
      expect(mudado.dados).toMatchObject({
        nome: 'Retorno',
        duracaoMin: 45,
        precoCentavos: 9000,
        arquivado: true,
      });
    });

    it.each([4, 7, 605, 30.5, '45', null])(
      'recusa a duração %p',
      async (duracaoMin) => {
        const { status } = await eu.pedir('post', '/servicos', {
          nome: 'Retorno',
          duracaoMin,
        });
        expect(status).toBe(400);
      },
    );
  });

  describe('expediente', () => {
    const semana = (de: string, ate: string) =>
      [1, 2, 3, 4, 5, 6, 0].map((diaSemana) => ({
        diaSemana,
        faixas: [{ de, ate }],
      }));

    it('guarda a mudança futura sem mexer na atual e diz quem ficou fora', async () => {
      await eu.pedir('put', '/expediente', {
        valeDesde: hoje,
        dias: semana('08:00', '18:00'),
      });
      const dentro = somarDias(hoje, 3);
      const fora = somarDias(hoje, 10);
      await gravarHorario(api.prisma, eu.dono.id, dentro, '17:00');
      await gravarHorario(api.prisma, eu.dono.id, fora, '17:00');

      const { status, dados } = await eu.pedir('put', '/expediente', {
        valeDesde: somarDias(hoje, 7),
        dias: semana('08:00', '12:00'),
      });

      expect(status).toBe(200);
      expect(dados.atual.dias[1].faixas).toEqual([
        { de: '08:00', ate: '18:00' },
      ]);
      expect(dados.futura.valeDesde).toBe(somarDias(hoje, 7));
      expect(dados.ficaramFora.map((h: { dia: string }) => h.dia)).toEqual([
        fora,
      ]);
    });

    it('conta nova começa pela versão que já valia', async () => {
      const { dados } = await eu.pedir('get', '/expediente');
      expect(dados.futura).toBeNull();
      expect(dados.atual.dias).toHaveLength(7);
    });

    it('aceita semana sem nenhum dia de trabalho', async () => {
      const { dados } = await eu.pedir('put', '/expediente', {
        valeDesde: hoje,
        dias: [],
      });
      expect(dados.atual).toEqual({ valeDesde: hoje, dias: [] });
    });

    it.each([
      [
        'cruzado',
        [
          { de: '08:00', ate: '12:00' },
          { de: '11:00', ate: '15:00' },
        ],
      ],
      ['invertido', [{ de: '12:00', ate: '08:00' }]],
      ['hora que não existe', [{ de: '08:00', ate: '25:00' }]],
    ])('recusa período %s', async (_, faixas) => {
      const { status } = await eu.pedir('put', '/expediente', {
        valeDesde: hoje,
        dias: [{ diaSemana: 1, faixas }],
      });
      expect(status).toBe(400);
    });

    it('não muda o passado', async () => {
      const { status } = await eu.pedir('put', '/expediente', {
        valeDesde: somarDias(hoje, -1),
        dias: [],
      });
      expect(status).toBe(400);
    });
  });

  describe('conta', () => {
    const nova = (numero: string) => ({
      name: 'Marina',
      email: `${numero}@exemplo.com`,
      password: 'senha123',
      whatsappNumber: numero,
    });
    const cadastrar = (corpo: object) =>
      request(api.app.getHttpServer()).post('/auth/register').send(corpo);

    it('nasce atendendo de segunda a sexta e não repete e-mail nem número', async () => {
      const numero = `55${Date.now().toString().slice(-11)}`;
      const respostas = await Promise.all([
        cadastrar(nova(numero)),
        cadastrar(nova(numero)),
      ]);

      expect(respostas.map((r) => r.status).sort()).toEqual([201, 409]);
      const conta = await api.prisma.user.findUniqueOrThrow({
        where: { whatsappNumber: numero },
        include: { expedientes: true },
      });
      expect(conta.expedientes.map((e) => e.diaSemana).sort()).toEqual([
        1, 2, 3, 4, 5,
      ]);
      const mudar = await eu.pedir('patch', '/user/profile', {
        whatsappNumber: numero,
      });
      expect(mudar.status).toBe(409);
    });

    it('o WhatsApp pode ficar sem, mas não pela metade', async () => {
      const semNumero = (email: string, whatsappNumber?: string | null) => ({
        ...nova('0'),
        email: `${email}-${randomUUID()}@exemplo.com`,
        whatsappNumber,
      });
      // Duas contas: sem número não é número repetido
      for (const [email, vazio] of [
        ['falta', undefined],
        ['nulo', null],
        ['vazio', ''],
      ] as const) {
        const { status, body } = await cadastrar(semNumero(email, vazio));
        expect(status).toBe(201);
        expect(body.data.whatsappNumber).toBeNull();
      }
      const { status, body } = await cadastrar(semNumero('meio', '55119'));
      expect(status).toBe(400);
      expect(body.error.details[0].field).toBe('whatsappNumber');
    });

    it('muda só o que veio', async () => {
      const { dados } = await eu.pedir('patch', '/user/profile', {
        atendeFeriado: true,
      });
      expect(dados).toMatchObject({
        name: 'Marina Duarte',
        atendeFeriado: true,
      });
      expect(dados).not.toHaveProperty('password');
    });
  });

  it('de outra conta, tudo é 404 e nada muda', async () => {
    const paula = await cliente('Paula');
    const servico = (
      await eu.pedir('post', '/servicos', { nome: 'Retorno', duracaoMin: 45 })
    ).dados;
    const outra = await api.entrar('Outra');
    const minha = (await outra.pedir('post', '/clientes', { nome: 'Minha' }))
      .dados;

    const respostas = await Promise.all([
      outra.pedir('get', `/clientes/${paula.id}`),
      outra.pedir('patch', `/clientes/${paula.id}`, { nome: 'Trocado' }),
      outra.pedir('post', `/clientes/${paula.id}/juncao`, {
        outroId: minha.id,
      }),
      outra.pedir('post', `/clientes/${minha.id}/juncao`, {
        outroId: paula.id,
      }),
      outra.pedir('patch', `/servicos/${servico.id}`, { nome: 'Trocado' }),
    ]);

    expect(respostas.map((r) => r.status)).toEqual([404, 404, 404, 404, 404]);
    expect((await eu.pedir('get', '/clientes')).dados[0].nome).toBe('Paula');
    expect((await eu.pedir('get', '/servicos')).dados[0].nome).toBe('Retorno');
  });

  it.each(['/clientes', '/servicos', '/expediente', '/user/profile'])(
    'sem sessão, %s devolve 401',
    async (rota) => {
      await request(api.app.getHttpServer()).get(rota).expect(401);
    },
  );
});
