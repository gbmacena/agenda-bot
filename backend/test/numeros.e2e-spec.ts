import type { Origem, Prisma, StatusHorario } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { agoraNoBrasil, somarDias } from '../src/common/datas';
import { NumerosService } from '../src/numeros/numeros.service';
import type { SumidosSaida } from '../src/numeros/numeros.saida';
import { subirApi, type Api, type Sessao } from './apoio/api';
import { gravarHorario } from './apoio/conta';

/** Sorteio que se repete: a semente que falhar pode ser rodada de novo. */
function sorteio(semente: number) {
  const zeroAUm = () => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  const entre = (a: number, b: number) => a + Math.floor(zeroAUm() * (b - a));
  return { entre, um: <T>(lista: T[]) => lista[entre(0, lista.length)] };
}

// Daqui até a conta, nada vem de src/: é a segunda opinião.
const MIN = 60_000;
/** Minuto corrido em que o relógio do Brasil marca este dia e hora. */
const min = (dia: string, hora = '00:00') =>
  Date.parse(`${dia}T${hora}:00-03:00`) / MIN;
const local = (m: number) => new Date((m - 180) * MIN).toISOString();
const semana = (m: number) => new Date((m - 180) * MIN).getUTCDay();
const FERIADOS = [
  '2026-09-07',
  '2026-10-12',
  '2026-11-02',
  '2026-11-15',
  '2026-11-20',
  '2026-12-25',
];
const AGORA = min('2026-12-16', '10:37'); // quarta
const decimal = (n: number) => Math.round(n * 10) / 10;

interface Linha {
  id: string;
  de: number;
  ate: number;
  status: StatusHorario;
  preco: number | null;
  por: Origem | null;
  desmarcado: number | null;
  cliente: string;
  servico: string;
}

/** Percorre minuto a minuto e vê, em cada um, o que o banco diz. */
async function aMao(api: Api, userId: string, mes: string) {
  const horarios = await api.prisma.$queryRaw<Linha[]>`
    SELECT h.id, h.status, h."precoCentavos" AS preco, h."canceladoPor" AS por,
           (extract(epoch FROM h.inicio) / 60)::float8 AS de,
           (extract(epoch FROM h.fim) / 60)::float8 AS ate,
           extract(epoch FROM h."canceladoEm")::float8 AS desmarcado,
           c.nome AS cliente, s.nome AS servico
    FROM "Schedule" h
    JOIN "Cliente" c ON c.id = h."clienteId"
    JOIN "Servico" s ON s.id = h."servicoId"
    WHERE h."userId" = ${userId} ORDER BY h.inicio`;
  const bloqueios = await api.prisma.$queryRaw<{ de: number; ate: number }[]>`
    SELECT floor(extract(epoch FROM coalesce(
             -- Criado no meio de um atendimento, vale depois dele
             (SELECT h.fim FROM "Schedule" h
              WHERE h."userId" = b."userId" AND h.status = 'AGENDADO'
                AND b.inicio < b."criadoEm"
                AND h.inicio < b."criadoEm" AND h.fim > b."criadoEm"),
             greatest(b.inicio, b."criadoEm"))) / 60)::float8 AS de,
           (extract(epoch FROM b.fim) / 60)::float8 AS ate
    FROM "Bloqueio" b WHERE b."userId" = ${userId}`;
  const expedientes = await api.prisma.$queryRaw<
    { desde: string; dia: number; de: number; ate: number }[]
  >`SELECT "valeDesde"::text AS desde, "diaSemana" AS dia, "deMin" AS de, "ateMin" AS ate
    FROM "Expediente" WHERE "userId" = ${userId}`;

  const dentro = (m: number) => (x: { de: number; ate: number }) =>
    x.de <= m && m < x.ate;
  const passados = horarios.filter((h) => h.ate <= AGORA);
  const vieram = passados.filter((h) => h.status === 'AGENDADO');
  const faltas = passados.filter((h) => h.status === 'FALTOU');
  const agora = horarios.find(
    (h) => h.status === 'AGENDADO' && h.de < AGORA && h.ate > AGORA,
  );
  const aberto = (m: number) => {
    const texto = local(m);
    const dia = texto.slice(0, 10);
    if (FERIADOS.includes(dia) || bloqueios.some(dentro(m))) return false;
    const doDia =
      Number(texto.slice(11, 13)) * 60 + Number(texto.slice(14, 16));
    const versoes = expedientes.map((e) => e.desde).filter((d) => d <= dia);
    const versao = versoes.sort().at(-1);
    return expedientes.some(
      (e) => e.desde === versao && e.dia === semana(m) && dentro(doDia)(e),
    );
  };
  const contar = (de: number, ate: number) => {
    let disponivel = 0;
    let ocupado = 0;
    for (let m = de; m < ate; m++) {
      if (!aberto(m)) continue;
      disponivel++;
      if (vieram.some(dentro(m))) ocupado++;
    }
    return { disponivel, ocupado, parte: (100 * ocupado) / disponivel };
  };

  const corrente = mes === '2026-12';
  const [inicio, fim] = corrente
    ? [min('2026-12-01'), min('2027-01-01')]
    : [min('2026-11-01'), min('2026-12-01')];
  const atual = contar(inicio, corrente ? (agora?.de ?? AGORA) : fim);
  const antes = corrente
    ? contar(min('2026-11-01'), min('2026-11-16', '10:37'))
    : contar(min('2026-10-01'), min('2026-11-01'));

  const vazios = new Map<
    string,
    { dias: Set<string>; livre: number; disponivel: number }
  >();
  for (let m = min('2026-10-19'); m < min('2026-12-14'); m++) {
    if (!aberto(m)) continue;
    const hora = Number(local(m).slice(11, 13));
    const turno = hora < 12 ? 'MANHA' : hora < 18 ? 'TARDE' : 'NOITE';
    const chave = `${semana(m)} ${turno}`;
    const v = vazios.get(chave) ?? { dias: new Set(), livre: 0, disponivel: 0 };
    v.dias.add(local(m).slice(0, 10));
    v.disponivel++;
    if (!vieram.some(dentro(m))) v.livre++;
    vazios.set(chave, v);
  }

  /** De quem é cada minuto vazio, e quanto vale. */
  const perder = (quais: Linha[], conta: (m: number) => boolean) => {
    const minutos = new Map<Linha, number>();
    for (let m = inicio; m < Math.min(fim, AGORA); m++) {
      const dono = quais.find(dentro(m));
      if (dono && conta(m)) minutos.set(dono, (minutos.get(dono) ?? 0) + 1);
    }
    const r = { quantos: 0, minutos: 0, centavos: 0, semPreco: 0 };
    for (const [h, m] of minutos) {
      r.quantos++;
      r.minutos += m;
      if (h.preco === null) r.semPreco++;
      else r.centavos += Math.round((h.preco * m) / (h.ate - h.de));
    }
    return r;
  };
  const doMes = (h: Linha) => local(h.de).startsWith(mes);
  const somar = (campo: 'cliente' | 'servico') => {
    const r: Record<string, { vezes: number; centavos: number }> = {};
    for (const h of vieram.filter(doMes)) {
      r[h[campo]] ??= { vezes: 0, centavos: 0 };
      r[h[campo]].vezes++;
      r[h[campo]].centavos += h.preco ?? 0;
    }
    return r;
  };
  return {
    ocupacao: {
      disponivelMin: atual.disponivel,
      ocupadoMin: atual.ocupado,
      porcento: decimal(atual.parte),
      pontos: decimal(atual.parte - antes.parte),
    },
    vazios: [...vazios]
      .filter(([, v]) => v.dias.size >= 4 && v.livre)
      .map(([chave, v]) => ({
        chave,
        livreMin: v.livre,
        porcento: decimal((100 * v.livre) / v.disponivel),
      }))
      .sort((a, b) => b.porcento - a.porcento || b.livreMin - a.livreMin)
      .slice(0, 3),
    faltas: perder(faltas.filter(doMes), (m) => !vieram.some(dentro(m))),
    desmarcados: perder(
      passados
        .filter((h) => h.status === 'CANCELADO' && h.por === 'CLIENTE')
        .filter(doMes)
        .sort((a, b) => b.desmarcado! - a.desmarcado!),
      (m) => aberto(m) && !vieram.some(dentro(m)) && !faltas.some(dentro(m)),
    ),
    clientes: somar('cliente'),
    servicos: somar('servico'),
  };
}

describe('números do mês', () => {
  let api: Api;
  let eu: Sessao;

  beforeAll(async () => {
    api = await subirApi();
  });
  afterAll(() => api.fechar());
  beforeEach(async () => {
    eu = await api.entrar();
  });

  /** Três meses de agenda, com tudo o que atrapalha a conta. */
  async function encher(semente: number) {
    const { entre, um } = sorteio(semente);
    const userId = eu.dono.id;
    const em = (dia: string, m: number) => new Date((min(dia) + m) * MIN);
    await api.prisma.user.update({
      where: { id: userId },
      data: { createdAt: em('2026-09-01', 0) },
    });
    await api.prisma.expediente.deleteMany({ where: { userId } });
    for (const desde of ['2026-08-01', `2026-11-${entre(10, 28)}`]) {
      await api.prisma.expediente.createMany({
        data: [1, 2, 3, 4, 5, 6].flatMap((diaSemana) => {
          const abre = entre(84, 110) * 5;
          return [
            { deMin: abre, ateMin: 720 },
            { deMin: 780, ateMin: entre(200, 250) * 5 },
          ].map((f) => ({
            ...f,
            userId,
            diaSemana,
            valeDesde: new Date(desde),
          }));
        }),
      });
    }
    const pessoas = ['Ana', 'Bia', 'Caio', 'Davi', 'Édson', 'Fábio', 'Gil'];
    const clientes = pessoas.map((nome) => ({
      id: randomUUID(),
      userId,
      nome,
    }));
    const servicos = ['Retorno', 'Avaliação', 'Sessão'].map((nome) => ({
      id: randomUUID(),
      userId,
      nome,
      duracaoMin: 60,
    }));
    await api.prisma.cliente.createMany({ data: clientes });
    await api.prisma.servico.createMany({ data: servicos });

    const linha = (dia: string, de: number, ate: number) => ({
      userId,
      clienteId: um(clientes).id,
      servicoId: um(servicos).id,
      precoCentavos: um([null, 3333, 7990, 10000, 12550]),
      inicio: em(dia, de),
      fim: em(dia, ate),
    });
    const horarios: Prisma.HorarioCreateManyInput[] = [];
    const bloqueios: Prisma.BloqueioCreateManyInput[] = [];
    let ordem = 0;
    for (let dia = '2026-10-01'; dia < '2026-12-29'; dia = somarDias(dia, 1)) {
      if (!entre(0, 9)) {
        const de = entre(60, 200) * 5;
        bloqueios.push({
          userId,
          inicio: em(dia, de),
          fim: em(dia, de + entre(6, 60) * 5),
          // Uns da véspera, outros com o dia já andando
          criadoEm: new Date(+em(dia, de + um([-1440, -60, 7, 25])) + 21_300),
        });
      }
      for (let m = entre(80, 120) * 5; m < 1260; ) {
        const ate = m + um([25, 30, 45, 60, 90]);
        const status = um<StatusHorario>([
          ...(['AGENDADO', 'AGENDADO', 'AGENDADO', 'AGENDADO'] as const),
          'FALTOU',
          'SUSPENSO',
        ]);
        // Um horário certo em andamento, em metade dos sorteios
        const cruza = dia === '2026-12-16' && m < 637 && ate > 637;
        if (!cruza || semente % 2) {
          horarios.push({
            ...linha(dia, m, ate),
            status: cruza ? ('AGENDADO' as const) : status,
          });
        }
        m = ate + um([0, 0, 15, 40, 120]);
      }
      // Desmarcados podem cair em cima de qualquer coisa, e uns dos outros
      for (let i = entre(0, 4); i > 0; i--) {
        const de = entre(90, 240) * 5;
        horarios.push({
          ...linha(dia, de, de + um([30, 60, 75])),
          status: 'CANCELADO' as const,
          canceladoPor: um<Origem | null>([
            'CLIENTE',
            'CLIENTE',
            'PROFISSIONAL',
            null,
          ]),
          canceladoEm: new Date((min('2026-09-20') + ordem++) * MIN),
        });
      }
    }
    await api.prisma.bloqueio.createMany({ data: bloqueios });
    await api.prisma.horario.createMany({ data: horarios });
  }

  const daApi = async (mes: string) => {
    const r = await api.app
      .get(NumerosService)
      .doMes(eu.dono.id, mes, new Date(AGORA * MIN));
    const nomes = (lista: typeof r.servicos) =>
      Object.fromEntries(
        lista.map((g) => [g.nome, { vezes: g.vezes, centavos: g.centavos }]),
      );
    return {
      ocupacao: r.ocupacao,
      vazios: r.vazios.lista.map(({ diaSemana, turno, ...v }) => ({
        chave: `${diaSemana} ${turno}`,
        ...v,
      })),
      ...r.perdas,
      melhores: r.melhores,
      servicos: nomes(r.servicos),
    };
  };

  it.each([1, 2, 3, 4])(
    'mês sorteado %i bate com a conta minuto a minuto',
    async (semente) => {
      await encher(semente);
      for (const mes of ['2026-11', '2026-12']) {
        const { clientes, ...esperado } = await aMao(api, eu.dono.id, mes);
        const { melhores, ...visto } = await daApi(mes);
        expect(visto).toEqual(esperado);
        // Sem isto, um sorteio vazio passaria
        expect(esperado.faltas.minutos).toBeGreaterThan(0);
        expect(esperado.desmarcados.centavos).toBeGreaterThan(0);
        expect(melhores.map((m) => [m.nome, m.vezes, m.centavos])).toEqual(
          Object.entries(clientes)
            .map(([nome, c]) => [nome, c.vezes, c.centavos] as const)
            .sort((a, b) => b[2] - a[2] || b[1] - a[1])
            .slice(0, 5),
        );
      }
    },
    60_000,
  );

  it('mudar o preço e o expediente hoje não muda o mês que passou', async () => {
    const hoje = agoraNoBrasil().dia;
    const mes = somarDias(`${hoje.slice(0, 7)}-01`, -1).slice(0, 7);
    const h = await gravarHorario(
      api.prisma,
      eu.dono.id,
      `${mes}-10`,
      '09:00',
      {
        precoCentavos: 9000,
      },
    );
    const antes = await eu.pedir('get', `/numeros?mes=${mes}`);
    expect(antes.status).toBe(200);
    expect(antes.dados).toMatchObject({
      desde: mes,
      atendidos: 1,
      ocupacao: { ocupadoMin: 60 },
      servicos: [{ nome: 'Retorno', vezes: 1, centavos: 9000 }],
    });

    const servico = await eu.pedir('patch', `/servicos/${h.servicoId}`, {
      nome: 'Retorno',
      duracaoMin: 30,
      precoCentavos: 20000,
    });
    expect(servico.status).toBe(200);
    const expediente = await eu.pedir('put', '/expediente', {
      valeDesde: hoje,
      dias: [{ diaSemana: 1, faixas: [{ de: '10:00', ate: '11:00' }] }],
    });
    expect(expediente.status).toBe(200);
    expect((await eu.pedir('get', `/numeros?mes=${mes}`)).dados).toEqual(
      antes.dados,
    );
  });

  it('a conta de outra pessoa não entra; mês futuro ou torto é recusado', async () => {
    const outra = await api.entrar();
    const dia = somarDias(agoraNoBrasil().dia, -1);
    await gravarHorario(api.prisma, outra.dono.id, dia, '09:00');
    const meu = await eu.pedir('get', `/numeros?mes=${dia.slice(0, 7)}`);
    expect(meu.dados).toMatchObject({ atendidos: 0, melhores: [] });

    const depois = somarDias(agoraNoBrasil().dia, 32).slice(0, 7);
    for (const mes of [depois, '2026-13', '']) {
      expect((await eu.pedir('get', `/numeros?mes=${mes}`)).status).toBe(400);
    }
  });

  describe('quem sumiu', () => {
    const hoje = agoraNoBrasil().dia;
    const antes = (dias: number) => somarDias(hoje, -dias);
    /** Uma pessoa que veio há tantos dias, uma vez para cada número. */
    async function pessoa(nome: string, ...ha: number[]) {
      const primeira = await gravarHorario(
        api.prisma,
        eu.dono.id,
        antes(ha[0]),
        '09:00',
        { cliente: nome, duracaoMin: 5 },
      );
      const { clienteId, servicoId } = primeira;
      for (const dias of ha.slice(1)) {
        await gravarHorario(api.prisma, eu.dono.id, antes(dias), '09:00', {
          clienteId,
          servicoId,
          duracaoMin: 5,
        });
      }
      return { clienteId, servicoId };
    }
    const sumidos = async () =>
      (await eu.pedir('get', '/numeros/sumidos')).dados as SumidosSaida;

    it('mostra o costume, há quanto tempo e dois horários que existem', async () => {
      const { clienteId, servicoId } = await pessoa('Paula', 105, 85, 65, 45);
      await pessoa('Só duas vezes', 80, 60);
      await pessoa('No ritmo', 53, 33, 13);
      const { total, lista } = await sumidos();

      expect(total).toBe(1);
      expect(lista).toEqual([
        {
          id: clienteId,
          nome: 'Paula',
          telefone: null,
          servicoId,
          ultimaVisita: antes(45),
          aCada: 20,
          semVir: 45,
          mensagem: expect.any(String),
        },
      ]);
      const { opcoes } = (
        await eu.pedir(
          'get',
          `/sugestoes?clienteId=${clienteId}&servicoId=${servicoId}`,
        )
      ).dados;
      const [a, b] = (opcoes as { dia: string; hora: string }[]).map(
        (o) => `${o.dia.slice(8)}/${o.dia.slice(5, 7)}, às ${o.hora}`,
      );
      expect(lista[0].mensagem).toMatch(/^Oi, Paula! Faz um tempo/);
      expect(lista[0].mensagem).toContain(a);
      expect(lista[0].mensagem).toContain(b);
      expect(lista[0].mensagem).toMatch(/Algum serve para você\?$/);
    });

    it('quem já vai voltar, foi arquivado ou só faltou não aparece', async () => {
      const [volta, espera, fora, fixo, faltou] = [
        await pessoa('Volta', 106, 86, 66),
        await pessoa('Espera', 107, 87, 67),
        await pessoa('Fora', 108, 88, 68),
        await pessoa('Fixo', 109, 89, 69),
        await pessoa('Faltou', 110, 90, 70),
      ];
      expect((await sumidos()).total).toBe(5);

      const gravar = (
        quem: typeof volta,
        dia: string,
        status: 'AGENDADO' | 'SUSPENSO' | 'FALTOU',
      ) =>
        gravarHorario(api.prisma, eu.dono.id, dia, '10:00', {
          ...quem,
          status,
        });
      await gravar(volta, somarDias(hoje, 3), 'AGENDADO');
      await gravar(espera, somarDias(hoje, 4), 'SUSPENSO');
      await gravar(faltou, antes(2), 'FALTOU');
      await api.prisma.cliente.update({
        where: { id: fora.clienteId },
        data: { arquivadoEm: new Date() },
      });
      await api.prisma.serie.create({
        data: {
          userId: eu.dono.id,
          ...fixo,
          primeiroDia: new Date(antes(69)),
          inicioMin: 540,
          geradaAte: new Date(antes(69)),
          duracaoMin: 5,
          intervaloSemanas: 1,
        },
      });
      // Falta não é visita: quem faltou continua sem vir
      expect((await sumidos()).lista.map((p) => p.nome)).toEqual(['Faltou']);
    });

    it('no máximo dez, dos mais atrasados em relação ao próprio costume', async () => {
      for (let i = 0; i < 12; i++) {
        await pessoa(`P${i}`, 200 + i, 180 + i, 160 + i);
      }
      const { total, lista } = await sumidos();
      expect(total).toBe(12);
      expect(lista.map((p) => p.semVir)).toEqual(
        [11, 10, 9, 8, 7, 6, 5, 4, 3, 2].map((i) => 160 + i),
      );
    });

    it('sem vaga nenhuma, a mensagem só pergunta', async () => {
      await pessoa('Paula', 105, 85, 65, 45);
      await api.prisma.expediente.deleteMany({
        where: { userId: eu.dono.id },
      });
      expect((await sumidos()).lista[0].mensagem).toBe(
        'Oi, Paula! Faz um tempo que você não vem. Quer marcar um horário?',
      );
    });
  });
});
