import type { StatusHorario } from '@prisma/client';
import { emMinutos, instante, meiaNoiteUTC, somarDias } from '../common/datas';
import {
  lerMes,
  maisVazios,
  ocupacao,
  perdas,
  porClienteEServico,
  type Conta,
  type HorarioLido,
} from './calcular';
import { comum, menos, total } from './faixas';

let n = 0;
const h = (
  dia: string,
  de: string,
  ate: string,
  mais: Partial<HorarioLido> & { status?: StatusHorario } = {},
): HorarioLido => ({
  id: String(n++),
  inicio: instante(dia, emMinutos(de)),
  fim: instante(dia, emMinutos(ate)),
  status: 'AGENDADO',
  precoCentavos: null,
  canceladoEm: null,
  canceladoPor: null,
  cliente: { id: 'ana', nome: 'Ana' },
  servico: { id: 'retorno', nome: 'Retorno' },
  ...mais,
});
const desmarcado = (dia: string, de: string, ate: string, mais = {}) =>
  h(dia, de, ate, {
    status: 'CANCELADO',
    canceladoPor: 'CLIENTE',
    canceladoEm: instante(dia, 0),
    ...mais,
  });

/** Só um dia de expediente no mês: quinta, 14-01-2027. */
const DIA = '2027-01-14';
const conta = (mais: Partial<Conta> = {}): Conta => ({
  agora: instante('2027-02-10', 600),
  inicioDeUso: '2026-12-01',
  atendeFeriado: false,
  expedientes: [
    { valeDesde: meiaNoiteUTC(DIA), diaSemana: 4, deMin: 480, ateMin: 1080 },
    {
      valeDesde: meiaNoiteUTC(somarDias(DIA, 1)),
      diaSemana: null,
      deMin: null,
      ateMin: null,
    },
  ],
  bloqueios: [
    {
      inicio: instante(DIA, 720),
      fim: instante(DIA, 780),
      criadoEm: instante('2027-01-01', 0),
    },
  ],
  horarios: [
    h(DIA, '08:00', '09:00'),
    h(DIA, '09:00', '10:30'),
    h(DIA, '18:00', '19:00'),
    h(DIA, '16:00', '17:00', { status: 'FALTOU', precoCentavos: 8000 }),
    desmarcado(DIA, '14:00', '15:00', { precoCentavos: 10000 }),
    h(DIA, '14:30', '15:00'),
  ],
  ...mais,
});
const janeiro = lerMes('2027-01');

describe('faixas', () => {
  it('soma, corta e cruza sem contar duas vezes', () => {
    const a = [
      { de: 0, ate: 10 },
      { de: 5, ate: 20 },
      { de: 30, ate: 40 },
    ];
    const b = [
      { de: 8, ate: 12 },
      { de: 35, ate: 50 },
    ];
    expect(comum(a, b)).toEqual([
      { de: 8, ate: 12 },
      { de: 35, ate: 40 },
    ]);
    expect(menos(a, b)).toEqual([
      { de: 0, ate: 8 },
      { de: 12, ate: 20 },
      { de: 30, ate: 35 },
    ]);
    expect(total(menos(a, b)) + total(comum(a, b))).toBe(30);
  });
});

describe('números do mês', () => {
  it('o exemplo do plano: 33,3% e 1h30 com R$ 130 perdidos', () => {
    expect(ocupacao(conta(), janeiro)).toMatchObject({
      disponivelMin: 540,
      ocupadoMin: 180,
      porcento: 33.3,
    });
    expect(perdas(conta(), janeiro)).toEqual({
      faltas: { quantos: 1, minutos: 60, centavos: 8000, semPreco: 0 },
      desmarcados: { quantos: 1, minutos: 30, centavos: 5000, semPreco: 0 },
    });
  });

  it('sem expediente não divide por zero; feriado só conta para quem atende', () => {
    expect(ocupacao(conta({ expedientes: [] }), janeiro)).toMatchObject({
      porcento: null,
      pontos: null,
    });
    // 1º de janeiro de 2027 é sexta
    const sextas = conta({
      expedientes: [
        {
          valeDesde: meiaNoiteUTC('2026-01-01'),
          diaSemana: 5,
          deMin: 480,
          ateMin: 540,
        },
      ],
      bloqueios: [],
    });
    expect(ocupacao(sextas, janeiro).disponivelMin).toBe(4 * 60);
    expect(
      ocupacao({ ...sextas, atendeFeriado: true }, janeiro).disponivelMin,
    ).toBe(5 * 60);
  });

  it('no mês corrente compara os mesmos dias, até a mesma hora', () => {
    const c = conta({
      agora: instante('2027-01-12', 600), // terça, 10:00
      bloqueios: [],
      expedientes: [0, 1, 2, 3, 4, 5, 6].map((diaSemana) => ({
        valeDesde: meiaNoiteUTC('2026-01-01'),
        diaSemana,
        deMin: 480,
        ateMin: 1080,
      })),
      horarios: [
        h('2027-01-11', '08:00', '18:00'),
        h('2026-12-12', '08:00', '10:00'),
        h('2026-12-12', '10:00', '18:00'), // depois da mesma hora
        h('2026-12-20', '08:00', '18:00'), // depois do mesmo dia
      ],
    });
    // Janeiro: 10 dias inteiros, sem o feriado, mais 2 horas
    const r = ocupacao(c, janeiro);
    expect(r).toMatchObject({ disponivelMin: 6120, ocupadoMin: 600 });
    // Dezembro: 11 dias mais 2 horas, com 2 horas ocupadas: 1,8%
    expect(r.pontos).toBe(8);
    expect(ocupacao({ ...c, inicioDeUso: '2026-12-02' }, janeiro).pontos).toBe(
      null,
    );
  });

  it('com o relógio no meio do minuto, a conta continua em minutos inteiros', () => {
    const c = conta({
      agora: new Date(+instante(DIA, emMinutos('10:20')) + 11_057),
      horarios: [desmarcado(DIA, '10:00', '11:00')],
    });
    expect(ocupacao(c, janeiro)).toMatchObject({
      disponivelMin: 140,
      ocupadoMin: 0,
    });
  });

  it('fechar o resto do dia não apaga a manhã já trabalhada', () => {
    const fechado = (hora: string) =>
      conta({
        horarios: [h(DIA, '08:00', '09:00'), h(DIA, '10:00', '11:00')],
        bloqueios: [
          {
            inicio: instante(DIA, 0),
            fim: instante(DIA, 1440),
            criadoEm: new Date(+instante(DIA, emMinutos(hora)) + 40_000),
          },
        ],
      });
    expect(ocupacao(fechado('09:30'), janeiro)).toMatchObject({
      disponivelMin: 90,
      ocupadoMin: 60,
    });
    // No meio de um atendimento, vale depois dele
    expect(ocupacao(fechado('10:20'), janeiro)).toMatchObject({
      disponivelMin: 180,
      ocupadoMin: 120,
    });
  });

  it('dia 31 compara com o mês mais curto inteiro', () => {
    const c = conta({
      agora: instante('2027-03-31', 600),
      bloqueios: [],
      expedientes: [
        {
          valeDesde: meiaNoiteUTC('2026-01-01'),
          diaSemana: 0,
          deMin: 480,
          ateMin: 540,
        },
      ],
      horarios: [h('2027-02-28', '08:00', '09:00')],
    });
    // Fevereiro tem 4 domingos: 25%. Março, nenhum atendido
    expect(ocupacao(c, lerMes('2027-03')).pontos).toBe(-25);
  });

  it('antes de começar a usar não há tempo livre a contar', () => {
    expect(ocupacao(conta({ inicioDeUso: DIA }), janeiro).porcento).toBe(33.3);
    expect(
      ocupacao(conta({ inicioDeUso: somarDias(DIA, 1) }), janeiro).porcento,
    ).toBeNull();
  });

  it('quem está sendo atendido agora não derruba a ocupação', () => {
    const c = conta({
      agora: instante(DIA, emMinutos('09:45')),
      horarios: [h(DIA, '08:00', '09:00'), h(DIA, '09:00', '10:00')],
    });
    expect(ocupacao(c, janeiro).porcento).toBe(100);
  });

  it('a mesma vaga vazia não conta duas vezes', () => {
    const c = conta({
      horarios: [
        desmarcado(DIA, '14:00', '15:00', {
          precoCentavos: 10000,
          canceladoEm: instante('2027-01-10', 0),
        }),
        // Entrou depois no lugar, por mais tempo, e também desmarcou
        desmarcado(DIA, '14:30', '16:00', {
          precoCentavos: 9000,
          canceladoEm: instante('2027-01-12', 0),
        }),
        // Do profissional, sem autor e fora do expediente: nada
        desmarcado(DIA, '08:00', '09:00', { canceladoPor: 'PROFISSIONAL' }),
        desmarcado(DIA, '09:00', '10:00', { canceladoPor: null }),
        desmarcado(DIA, '19:00', '20:00'),
        // Sem preço: entra nas horas
        desmarcado(DIA, '16:30', '17:00'),
      ],
    });
    expect(perdas(c, janeiro).desmarcados).toEqual({
      quantos: 3,
      minutos: 90 + 30 + 30,
      centavos: 9000 + 5000,
      semPreco: 1,
    });
  });

  it('melhores clientes por valor; sem preço nenhum, por visitas', () => {
    const quem = (nome: string, vezes: number, precoCentavos: number | null) =>
      Array.from({ length: vezes }, (_, i) =>
        h(DIA, `${10 + i}:00`, `${11 + i}:00`, {
          cliente: { id: nome, nome },
          precoCentavos,
        }),
      );
    const nomes = (horarios: HorarioLido[]) =>
      porClienteEServico(conta({ horarios }), janeiro).melhores.map(
        (m) => m.nome,
      );
    expect(nomes([...quem('Bia', 3, 1000), ...quem('Caio', 1, 5000)])).toEqual([
      'Caio',
      'Bia',
    ]);
    expect(nomes([...quem('Caio', 1, null), ...quem('Bia', 3, null)])).toEqual([
      'Bia',
      'Caio',
    ]);
    // Mesmo valor: quem veio mais. Só o nome empata o que sobrar
    expect(nomes([...quem('Ana', 1, 200), ...quem('Bia', 2, 100)])).toEqual([
      'Bia',
      'Ana',
    ]);
    expect(nomes([...quem('Édson', 1, 10), ...quem('Bia', 1, 10)])).toEqual([
      'Bia',
      'Édson',
    ]);
  });

  describe('dias mais vazios', () => {
    // Terça das 8h às 14h, por 8 semanas até 10-01-2027
    const tercas = Array.from({ length: 8 }, (_, i) =>
      somarDias('2026-11-17', 7 * i),
    );
    const c = conta({
      agora: instante('2027-01-13', 600),
      inicioDeUso: '2026-01-01',
      bloqueios: [],
      expedientes: [
        {
          valeDesde: meiaNoiteUTC('2026-01-01'),
          diaSemana: 2,
          deMin: 480,
          ateMin: 840,
        },
      ],
      horarios: tercas.flatMap((d) => [
        h(d, '08:00', '11:00'),
        h(d, '12:00', '12:30'),
      ]),
    });

    it('separa por turno e ignora a semana corrente', () => {
      const comAgora = {
        ...c,
        horarios: [...c.horarios, h('2027-01-12', '08:00', '14:00')],
      };
      expect(maisVazios(comAgora)).toEqual({
        aPartirDe: null,
        lista: [
          { diaSemana: 2, turno: 'TARDE', livreMin: 8 * 90, porcento: 75 },
          { diaSemana: 2, turno: 'MANHA', livreMin: 8 * 60, porcento: 25 },
        ],
      });
    });

    it('um dia que quase não teve expediente não entra', () => {
      const quarta = {
        valeDesde: meiaNoiteUTC('2026-12-21'),
        diaSemana: 3,
        deMin: 480,
        ateMin: 600,
      };
      const terca = { ...c.expedientes[0], valeDesde: quarta.valeDesde };
      // Só três quartas até 10-01, todas livres
      const { lista } = maisVazios({
        ...c,
        expedientes: [...c.expedientes, terca, quarta],
      });
      expect(lista.map((v) => v.diaSemana)).toEqual([2, 2]);
    });

    it('com menos de 4 semanas inteiras, diz quando aparece', () => {
      // Começou na quarta, 16-12: a primeira semana inteira é a do dia 21
      expect(maisVazios({ ...c, inicioDeUso: '2026-12-16' })).toEqual({
        lista: [],
        aPartirDe: '2027-01-18',
      });
      expect(
        maisVazios({ ...c, inicioDeUso: '2026-12-14' }).aPartirDe,
      ).toBeNull();
    });
  });
});
