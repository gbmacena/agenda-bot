import request from 'supertest';
import {
  agoraNoBrasil,
  instante,
  meiaNoiteUTC,
  noBrasil,
  somarDias,
} from '../src/common/datas';
import { feriado } from '../src/common/feriados';
import { gerar } from '../src/series/gerar';
import type { SerieSaida } from '../src/series/series.saida';
import { subirApi, type Api, type Sessao } from './apoio/api';
import { diaComum, gravarHorario } from './apoio/conta';
import { fecharDia } from './apoio/plano';

describe('clientes fixos', () => {
  let api: Api;
  let eu: Sessao;
  let paula: { id: string };
  let retorno: { id: string };
  const hoje = agoraNoBrasil().dia;
  const primeiro = diaComum(8);
  const semana = (n: number) => somarDias(primeiro, 7 * n);
  /** Todas as datas semanais até 90 dias, com o feriado de cada uma. */
  const semanais = Array.from({ length: 13 }, (_, i) => semana(i)).filter(
    (d) => d <= somarDias(hoje, 90),
  );
  const uteis = semanais.filter((d) => !feriado(d));

  beforeAll(async () => {
    api = await subirApi();
  });
  afterAll(() => api.fechar());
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

  const corpo = (mais: object = {}) => ({
    clienteId: paula.id,
    servicoId: retorno.id,
    primeiroDia: primeiro,
    hora: '14:00',
    intervaloSemanas: 1,
    ...mais,
  });
  const criar = (mais: object = {}) => eu.pedir('post', '/series', corpo(mais));
  const linhas = () =>
    api.prisma.horario.findMany({
      where: { userId: eu.dono.id, serieId: { not: null } },
      orderBy: { inicio: 'asc' },
    });
  const dias = async () =>
    (await linhas()).map((h) => h.serieDia!.toISOString().slice(0, 10));
  const bloquear = (dia: string) =>
    api.prisma.bloqueio.create({
      data: {
        userId: eu.dono.id,
        inicio: instante(dia, 0),
        fim: instante(dia, 1440),
      },
    });

  it('vira horário comum até 90 dias, com preço, duração e histórico', async () => {
    const { status, dados } = await criar();

    expect(status).toBe(201);
    expect(dados).toMatchObject({
      hora: '14:00',
      duracaoMin: 45,
      intervaloSemanas: 1,
      ate: null,
      proximo: { dia: primeiro },
    });
    expect(await dias()).toEqual(uteis);
    const [h] = await linhas();
    expect(h).toMatchObject({ precoCentavos: 9000, status: 'AGENDADO' });
    expect(+h.fim - +h.inicio).toBe(45 * 60_000);
    const aberto = await eu.pedir('get', `/horarios/${h.id}`);
    expect(aberto.dados).toMatchObject({
      serie: { id: dados.id, intervaloSemanas: 1 },
      historico: [{ acao: 'CRIADO', autor: 'PROFISSIONAL' }],
    });
  });

  it('simula sem gravar: diz o problema de cada data e outra hora no mesmo dia', async () => {
    await gravarHorario(api.prisma, eu.dono.id, semana(1), '14:15');
    await bloquear(semana(2));

    const { dados } = await eu.pedir('post', '/series/simulacao', corpo());

    const data = (d: string) =>
      dados.datas.find((x: { dia: string }) => x.dia === d);
    expect(dados.datas.map((d: { dia: string }) => d.dia)).toEqual(semanais);
    expect(data(primeiro)).toEqual({
      dia: primeiro,
      situacao: 'OK',
      alternativa: null,
    });
    // Até as 14:15 está livre: o mais perto termina quando o outro começa
    expect(data(semana(1))).toMatchObject({
      situacao: feriado(semana(1)) ? 'FERIADO' : 'CONFLITO',
      alternativa: feriado(semana(1)) ? null : '13:30',
    });
    expect(data(semana(2)).alternativa).toBeNull();
    for (const d of semanais.filter(feriado)) {
      expect(data(d).situacao).toBe('FERIADO');
    }
    expect(await linhas()).toHaveLength(0);
  });

  it('conflito não impede: vira aviso, e a alternativa escolhida entra', async () => {
    const [, b, c] = uteis;
    await gravarHorario(api.prisma, eu.dono.id, b, '14:00');
    await gravarHorario(api.prisma, eu.dono.id, c, '14:00');

    const { status, dados } = await criar({
      escolhas: [{ dia: b, hora: '15:00' }],
    });

    expect(status).toBe(201);
    expect(await dias()).toEqual(uteis.filter((d) => d !== c));
    expect(
      dados.pulos.filter((p: { motivo: string }) => p.motivo !== 'FERIADO'),
    ).toMatchObject([{ dia: c, motivo: 'CONFLITO', hora: '14:00' }]);
    const pendentes = await eu.pedir('post', '/series/geracao');
    expect(pendentes.dados).toHaveLength(1);

    const pulo = dados.pulos.find((p: { dia: string }) => p.dia === c);
    for (let i = 0; i < 2; i++) {
      const r = await eu.pedir('put', `/series/pulos/${pulo.id}/resolvido`);
      expect(r.status).toBe(200);
    }
    expect((await eu.pedir('post', '/series/geracao')).dados).toEqual([]);
  });

  it('o mesmo pedido de novo devolve a mesma repetição', async () => {
    const [a, b] = await Promise.all([criar(), criar()]);
    expect([a.status, b.status]).toEqual([201, 201]);
    expect(a.dados.id).toBe(b.dados.id);
    expect(await dias()).toEqual(uteis);
  });

  it('completa o que falta quando sobram menos de 60 dias, uma vez só', async () => {
    await criar();
    const serie = await api.prisma.serie.findFirstOrThrow({
      where: { userId: eu.dono.id },
    });
    const voltar = async (dia: string) => {
      await api.prisma.horario.deleteMany({
        where: { serieId: serie.id, serieDia: { gt: meiaNoiteUTC(dia) } },
      });
      await api.prisma.serie.update({
        where: { id: serie.id },
        data: { geradaAte: meiaNoiteUTC(dia) },
      });
      await api.prisma.seriePulo.deleteMany({ where: { serieId: serie.id } });
    };

    await voltar(somarDias(hoje, 65));
    await eu.pedir('post', '/series/geracao');
    expect(await dias()).toEqual(uteis.filter((d) => d <= somarDias(hoje, 65)));

    await voltar(somarDias(hoje, 30));
    // Qualquer gravação completa, não só a rota própria
    await Promise.all([
      eu.pedir('post', '/series/geracao'),
      eu.pedir('patch', `/clientes/${paula.id}`, { nome: 'Paula A' }),
      eu.pedir('post', '/series/geracao'),
    ]);
    expect(await dias()).toEqual(uteis);
  });

  it('conta parada por meses: o que passou não vira atendimento', async () => {
    await api.prisma.serie.create({
      data: {
        userId: eu.dono.id,
        clienteId: paula.id,
        servicoId: retorno.id,
        primeiroDia: meiaNoiteUTC(somarDias(primeiro, -140)),
        inicioMin: 840,
        duracaoMin: 45,
        intervaloSemanas: 2,
        geradaAte: meiaNoiteUTC(somarDias(primeiro, -70)),
      },
    });
    await eu.pedir('post', '/series/geracao');
    const quinzenais = semanais.filter((_, i) => i % 2 === 0);
    expect(await dias()).toEqual(quinzenais.filter((d) => !feriado(d)));
  });

  it('feriado não vira horário, a menos que a conta atenda', async () => {
    // Quartas de abril de 2027, com Tiradentes no meio
    const quartas = ['2027-04-07', '2027-04-14', '2027-04-21', '2027-04-28'];
    const agora = instante('2027-04-01', 600);
    const nova = async () => {
      const serie = await api.prisma.serie.create({
        data: {
          userId: eu.dono.id,
          clienteId: paula.id,
          servicoId: retorno.id,
          primeiroDia: meiaNoiteUTC(quartas[0]),
          inicioMin: 840,
          duracaoMin: 45,
          intervaloSemanas: 1,
          geradaAte: meiaNoiteUTC('2027-06-30'),
        },
      });
      await gerar(api.prisma, serie, quartas, agora, 'PROFISSIONAL');
      return api.prisma.serie.findUniqueOrThrow({
        where: { id: serie.id },
        include: { pulos: true, horarios: { orderBy: { inicio: 'asc' } } },
      });
    };

    const fechada = await nova();
    expect(fechada.horarios.map((h) => noBrasil(h.inicio).dia)).toEqual(
      quartas.filter((d) => d !== '2027-04-21'),
    );
    expect(fechada.pulos).toMatchObject([
      { dia: meiaNoiteUTC('2027-04-21'), motivo: 'FERIADO' },
    ]);

    await api.prisma.serie.delete({ where: { id: fechada.id } });
    await api.prisma.horario.deleteMany({ where: { userId: eu.dono.id } });
    await api.prisma.user.update({
      where: { id: eu.dono.id },
      data: { atendeFeriado: true },
    });
    const aberta = await nova();
    expect(aberta.horarios).toHaveLength(4);
    expect(aberta.pulos).toEqual([]);
  });

  it('além do que já virou linha, a regra guarda o lugar', async () => {
    await criar({ hora: '08:00' });
    let n = 13;
    while (feriado(semana(n)) || semana(n) <= somarDias(hoje, 90)) n++;
    const outro = (await eu.pedir('post', '/clientes', { nome: 'Igor' })).dados;
    const longe = {
      clienteId: outro.id,
      servicoId: retorno.id,
      dia: semana(n),
      hora: '08:30',
    };

    const recusado = await eu.pedir('post', '/horarios', longe);
    expect([recusado.status, recusado.erro.motivo]).toEqual([
      409,
      'LUGAR_DE_FIXO',
    ]);
    const { dados } = await eu.pedir(
      'get',
      `/sugestoes?clienteId=${outro.id}&servicoId=${retorno.id}&aPartirDe=${semana(n)}`,
    );
    for (const o of dados.opcoes) {
      if (o.dia !== semana(n)) continue;
      expect(o.hora >= '08:45').toBe(true);
    }
    const mesmo = await eu.pedir('post', '/horarios', {
      ...longe,
      mesmoAssim: true,
    });
    expect(mesmo.status).toBe(201);
  });

  it('recusa o que não faz sentido, sem deixar nada pela metade', async () => {
    const casos: [object, number, string?][] = [
      [{ intervaloSemanas: 5 }, 400],
      [{ intervaloSemanas: 0 }, 400],
      [{ ate: somarDias(primeiro, -1) }, 400],
      [{ primeiroDia: somarDias(hoje, 91) }, 400],
      [{ escolhas: [{ dia: somarDias(primeiro, 1), hora: '10:00' }] }, 400],
      [{ primeiroDia: somarDias(hoje, -7) }, 409, 'PASSADO'],
      [{ hora: '19:00' }, 409, 'FORA_DO_EXPEDIENTE'],
    ];
    for (const [mais, status, motivo] of casos) {
      const r = await criar(mais);
      expect([r.status, r.erro.motivo]).toEqual([status, motivo]);
    }
    for (const d of semanais) {
      await gravarHorario(api.prisma, eu.dono.id, d, '14:00');
    }
    expect((await criar()).erro.motivo).toBe('SEM_DATAS');
    expect(
      await api.prisma.serie.count({ where: { userId: eu.dono.id } }),
    ).toBe(0);
    expect((await criar({ hora: '19:00', mesmoAssim: true })).status).toBe(201);
  });

  it('não arquiva quem é fixo, e juntar cadastros leva a repetição', async () => {
    const { dados } = await criar();
    const r = await eu.pedir('patch', `/clientes/${paula.id}`, {
      arquivado: true,
    });
    expect(r.erro.motivo).toBe('TEM_HORARIO_FUTURO');
    // Mesmo sem nenhuma data gerada, a repetição ainda vai gerar
    await api.prisma.horario.deleteMany({ where: { clienteId: paula.id } });
    const semDatas = await eu.pedir('patch', `/clientes/${paula.id}`, {
      arquivado: true,
    });
    expect(semDatas.erro.motivo).toBe('TEM_HORARIO_FUTURO');

    const outra = (await eu.pedir('post', '/clientes', { nome: 'Paula B' }))
      .dados;
    await eu.pedir('post', `/clientes/${outra.id}/juncao`, {
      outroId: paula.id,
    });
    const lista = await eu.pedir('get', `/series?clienteId=${outra.id}`);
    expect(lista.dados.map((s: SerieSaida) => s.id)).toEqual([dados.id]);
  });

  describe('mudar e encerrar', () => {
    let id: string;
    /** O dia da semana seguinte, para não cair no mesmo lugar. */
    const outroDia = (d: string) => somarDias(d, 1);
    const foto = async (ate: string) =>
      (await linhas()).filter((h) => h.inicio < instante(ate, 0));
    const naData = async (d: string) =>
      (await linhas()).find((h) => +h.serieDia! === +meiaNoiteUTC(d))!;
    const mudar = async ({
      de,
      ...mais
    }: {
      de: string;
      [campo: string]: unknown;
    }) =>
      eu.pedir('post', `/series/${id}/mudanca`, {
        horarioId: (await naData(de)).id,
        ...mais,
      });
    const encerrar = async (de: string) =>
      eu.pedir('post', `/series/${id}/encerramento`, {
        horarioId: (await naData(de)).id,
        quem: 'CLIENTE',
      });
    /** "Só esta", para outro lugar. */
    const mover = async (d: string, para: object) => {
      const h = await naData(d);
      const r = await eu.pedir('patch', `/horarios/${h.id}`, para);
      expect(r.status).toBe(200);
      return h.id;
    };
    const valendo = async () =>
      (await linhas())
        .filter((h) => h.status === 'AGENDADO')
        .map((h) => noBrasil(h.inicio).dia);

    beforeEach(async () => {
      id = (await criar()).dados.id;
    });

    it('só esta: muda uma, e as outras ficam', async () => {
      const [, b] = uteis;
      const h = await naData(b);
      const r = await eu.pedir('patch', `/horarios/${h.id}`, { hora: '16:00' });

      expect(r.status).toBe(200);
      expect(await naData(b)).toMatchObject({ id: h.id, mexido: true });
      expect(await dias()).toEqual(uteis);
      const horas = (await linhas()).map((l) => +l.inicio % 86_400_000);
      expect(horas.filter((x) => x === horas[0])).toHaveLength(
        uteis.length - 1,
      );
    });

    it('todas as próximas: novo dia e hora daqui em diante, e o passado igual', async () => {
      const c = uteis[2];
      const antes = await foto(c);

      const { status, dados } = await mudar({
        de: c,
        dia: outroDia(c),
        hora: '15:30',
        mesmoAssim: true,
      });

      expect(status).toBe(200);
      expect(await foto(c)).toEqual(antes);
      const depois = (await linhas()).filter((h) => h.serieId === dados.id);
      const esperadas = semanais
        .filter((d) => d >= c)
        .map(outroDia)
        .filter((d) => d <= somarDias(hoje, 90))
        .filter((d) => d === outroDia(c) || !feriado(d));
      expect(depois.map((h) => h.serieDia!.toISOString().slice(0, 10))).toEqual(
        esperadas,
      );
      expect(await linhas()).toHaveLength(antes.length + esperadas.length);
      expect(dados).toMatchObject({ hora: '15:30', mantidos: [] });
      const ativas = (await eu.pedir('get', '/series')).dados;
      expect(ativas.map((s: SerieSaida) => s.id)).toContain(dados.id);
    });

    it('respeita a data que alguém já mexeu, inclusive a desmarcada', async () => {
      const [, b, c, d] = uteis;
      const mexida = await naData(c);
      await eu.pedir('patch', `/horarios/${mexida.id}`, { hora: '09:00' });
      const desmarcada = await naData(d);
      await eu.pedir('post', `/horarios/${desmarcada.id}/cancelamento`, {
        quem: 'CLIENTE',
      });

      const { dados } = await mudar({ de: b, hora: '16:00' });

      expect(dados.mantidos).toEqual([c]);
      expect(await naData(c)).toMatchObject({ id: mexida.id, serieId: id });
      expect(await naData(d)).toMatchObject({ status: 'CANCELADO' });
      // Uma linha por data: a semana mexida não ganhou outra
      expect(await dias()).toEqual(uteis);
    });

    it('troca o serviço e o ritmo, com o preço novo', async () => {
      const longo = (
        await eu.pedir('post', '/servicos', {
          nome: 'Reunião',
          duracaoMin: 90,
          precoCentavos: 20000,
        })
      ).dados;
      const { dados } = await mudar({
        de: uteis[0],
        servicoId: longo.id,
        intervaloSemanas: 2,
      });
      expect(dados).toMatchObject({
        duracaoMin: 90,
        intervaloSemanas: 2,
        servico: { nome: 'Reunião' },
      });
      const agora = await linhas();
      expect(agora.every((h) => h.precoCentavos === 20000)).toBe(true);
      const de = semanais.indexOf(uteis[0]);
      expect(await dias()).toEqual(
        semanais.filter((x, i) => i >= de && (i - de) % 2 === 0 && !feriado(x)),
      );
    });

    it('se a primeira não cabe, nada muda', async () => {
      const b = uteis[1];
      await gravarHorario(api.prisma, eu.dono.id, b, '16:00');
      const antes = await linhas();

      const r = await mudar({ de: b, hora: '16:15' });

      expect([r.status, r.erro.motivo]).toEqual([409, 'OCUPADO']);
      expect(await linhas()).toEqual(antes);
      expect((await mudar({ de: b, hora: '19:00' })).erro.motivo).toBe(
        'FORA_DO_EXPEDIENTE',
      );
      expect(await linhas()).toEqual(antes);
    });

    it('encerrar desmarca uma e apaga as próximas: uma perda, não várias', async () => {
      const c = uteis[2];
      const r = await encerrar(c);

      expect(r.status).toBe(200);
      const todas = await linhas();
      expect(todas.map((h) => h.status)).toEqual([
        'AGENDADO',
        'AGENDADO',
        'CANCELADO',
      ]);
      expect(todas[2]).toMatchObject({ canceladoPor: 'CLIENTE' });
      await eu.pedir('post', '/series/geracao');
      expect(await linhas()).toHaveLength(3);
      const outra = await encerrar(c);
      expect(outra.erro.motivo).toBe('ENCERRADA');
    });

    describe('quando o horário clicado já tinha mudado de dia', () => {
      it.each([
        ['para antes, na mesma semana', -1],
        ['para depois, na mesma semana', 2],
        ['para depois da data seguinte', 9],
        ['para antes da data anterior', -8],
      ])('%s', async (_, desvio) => {
        const c = uteis[1];
        const dia = somarDias(c, desvio);
        const clicado = await mover(c, { dia, hora: '17:00' });
        const antes = (await valendo()).filter((d) => d < dia);

        const r = await encerrar(c);

        expect(r.status).toBe(200);
        expect(await valendo()).toEqual(antes);
        const h = (await linhas()).find((l) => l.id === clicado)!;
        expect(h.status).toBe('CANCELADO');
        expect(noBrasil(h.inicio).dia).toBe(dia);
      });

      it('mudar leva o clicado e o que vem depois dele', async () => {
        const c = uteis[1];
        const dia = somarDias(c, 9);
        const clicado = await mover(c, { dia, hora: '17:00' });
        const antes = (await valendo()).filter((d) => d < dia);
        const novo = somarDias(c, 10);

        const { status, dados } = await mudar({
          de: c,
          dia: novo,
          hora: '16:00',
          mesmoAssim: true,
        });

        expect(status).toBe(200);
        const novas = (await linhas()).filter((h) => h.serieId === dados.id);
        expect(novas[0].serieDia).toEqual(meiaNoiteUTC(novo));
        expect(await valendo()).toEqual([
          ...antes,
          ...novas.map((h) => noBrasil(h.inicio).dia),
        ]);
        expect((await linhas()).some((h) => h.id === clicado)).toBe(false);
      });

      it('a data prevista já passou, e o clicado ainda entra', async () => {
        const daqui3 = diaComum(3);
        const [h] = await linhas();
        await api.prisma.horario.update({
          where: { id: h.id },
          data: {
            serieDia: meiaNoiteUTC(somarDias(hoje, -1)),
            inicio: instante(daqui3, 600),
            fim: instante(daqui3, 645),
            mexido: true,
          },
        });
        const r = await eu.pedir('post', `/series/${id}/encerramento`, {
          horarioId: h.id,
          quem: 'CLIENTE',
        });
        expect(r.status).toBe(200);
        expect(await linhas()).toMatchObject([
          { id: h.id, status: 'CANCELADO' },
        ]);
      });

      it('na semana de outro já mexido, o clicado não some', async () => {
        const [, b, c] = uteis;
        await mover(c, { hora: '09:00' });
        const { dados } = await mudar({
          de: b,
          dia: outroDia(c),
          mesmoAssim: true,
        });
        expect(dados.proximo.dia).toBe(outroDia(c));
        expect(dados.mantidos).toEqual([c]);
      });
    });

    it('o que ficou para trás de uma mudança alcança a repetição nova', async () => {
      const [a, b, c] = uteis;
      const mantido = await mover(c, { hora: '09:00' });
      await mudar({ de: b, hora: '16:00' });

      const r = await eu.pedir('post', `/series/${id}/encerramento`, {
        horarioId: mantido,
        quem: 'CLIENTE',
      });

      expect(r.status).toBe(200);
      expect(await valendo()).toEqual([a, b]);
      await eu.pedir('post', '/series/geracao');
      expect(await valendo()).toEqual([a, b]);
    });

    it('não começa antes de uma data que continua marcada', async () => {
      const antes = await linhas();
      const [, b, c] = uteis;
      const r = await mudar({ de: c, dia: somarDias(b, -1), mesmoAssim: true });
      expect(r.status).toBe(400);
      expect(r.erro.message).toContain('continua marcad');
      expect(await linhas()).toEqual(antes);
    });

    it('encerrada na próxima data some da lista e libera o arquivamento', async () => {
      await eu.pedir('post', `/series/${id}/encerramento`, {
        quem: 'PROFISSIONAL',
      });
      expect((await eu.pedir('get', '/series')).dados).toEqual([]);
      const r = await eu.pedir('patch', `/clientes/${paula.id}`, {
        arquivado: true,
      });
      expect(r.status).toBe(200);
    });

    it('o aceite pelo link conta como mexido', async () => {
      const b = uteis[1];
      const plano = await fecharDia(eu, b);
      const { mensagem, para, horarioId } = plano.propostas[0];
      await request(api.app.getHttpServer())
        .post(`/convites/${mensagem!.token}/aceite`)
        .send({ dia: para!.dia, hora: para!.hora })
        .expect(200);

      const { dados } = await mudar({ de: uteis[2], hora: '09:00' });
      expect(dados.mantidos).toEqual([]);
      expect(await naData(b)).toMatchObject({ id: horarioId, mexido: true });
    });

    it('mudar e encerrar ao mesmo tempo: um vence, e nada sobra dobrado', async () => {
      for (let i = 0; i < 6; i++) {
        const base = semana(0);
        const hora = `${String(8 + i).padStart(2, '0')}:00`;
        const { dados } = await criar({ hora, primeiroDia: base });
        const [m, e] = await Promise.all([
          eu.pedir('post', `/series/${dados.id}/mudanca`, {
            horarioId: dados.proximo.horarioId,
            hora: '17:00',
            mesmoAssim: true,
          }),
          eu.pedir('post', `/series/${dados.id}/encerramento`, {
            horarioId: dados.proximo.horarioId,
            quem: 'CLIENTE',
          }),
        ]);
        expect([m.status, e.status].sort()).toEqual([200, 409]);
        if (m.status === 200) {
          await eu.pedir('post', `/series/${m.dados.id}/encerramento`, {
            quem: 'CLIENTE',
          });
        }
        const valendo = (await linhas()).filter(
          (h) => h.status === 'AGENDADO' && h.serieId !== id,
        );
        expect(valendo).toEqual([]);
      }
    });
  });

  it('outra conta não vê nem mexe', async () => {
    const { dados } = await criar();
    const outra = await api.entrar();
    expect((await outra.pedir('get', '/series')).dados).toEqual([]);
    expect((await outra.pedir('post', '/series', corpo())).status).toBe(404);
    const [pulo] = dados.pulos;
    if (pulo) {
      const r = await outra.pedir('put', `/series/pulos/${pulo.id}/resolvido`);
      expect(r.status).toBe(404);
    }
  });
});
