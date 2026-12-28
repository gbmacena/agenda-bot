import { emHora, emMinutos } from '../common/datas';
import {
  HOJE,
  problemas,
  sorteador,
  sortearAgenda,
  sortearPedido,
} from '../../test/apoio/sorteio';
import { habito } from './habito';
import { livresDoDia, primeiroMinuto } from './livres';
import { melhoresHorarios } from './melhores-horarios';
import type { Agenda, Pedido, Sugestao } from './tipos';

const QUA = '2027-01-13';
const QUI = '2027-01-14';
const SEX = '2027-01-15';

const f = (texto: string) => {
  const [de, ate] = texto.split('-').map(emMinutos);
  return { de, ate };
};
/** Um dia de agenda: o expediente e o que já está ocupado. */
const dia = (expediente: string[], ocupado: string[] = []) =>
  livresDoDia({
    expediente: expediente.map(f),
    horarios: ocupado.map(f),
    bloqueios: [],
    fechado: false,
    desde: 0,
  });
const agenda = (dias: [string, ReturnType<typeof dia>][]): Agenda => ({
  livres: new Map(dias),
  menorServico: 30,
});
const marcar = (mais: Partial<Pedido> = {}): Pedido => ({
  id: '1',
  clienteId: '1',
  nome: 'Paula',
  duracao: 60,
  tipo: 'MARCAR',
  dia: QUA,
  ...mais,
});
const curto = (lista: Sugestao[]) =>
  lista.map((s) => `${s.dia} ${emHora(s.de)} (${s.custo})`);
const textos = (s: Sugestao) => s.motivos.map((m) => m.texto);

describe('livres do dia', () => {
  it('junta faixas que se encostam e corta ocupados, bloqueios e passado', () => {
    const livres = livresDoDia({
      expediente: [f('08:00-12:00'), f('12:00-14:00'), f('15:00-18:00')],
      horarios: [f('09:00-10:00'), f('09:30-10:30')],
      bloqueios: [f('17:00-19:00')],
      fechado: false,
      desde: emMinutos('08:15'),
    });
    expect(livres.map((l) => `${emHora(l.de)}-${emHora(l.ate)}`)).toEqual([
      '08:15-09:00',
      '10:30-14:00',
      '15:00-17:00',
    ]);
  });

  it('feriado não tem faixa', () => {
    expect(
      livresDoDia({
        expediente: [f('08:00-12:00')],
        horarios: [],
        bloqueios: [],
        fechado: true,
        desde: 0,
      }),
    ).toEqual([]);
  });

  it.each([
    ['14:29', '14:30'],
    ['14:30', '14:45'],
    ['14:31', '14:45'],
  ])('às %s, o primeiro começo possível é %s', (agora, primeiro) => {
    expect(emHora(primeiroMinuto(emMinutos(agora)))).toBe(primeiro);
  });
});

describe('melhores horários', () => {
  it('exemplo 1: preencher vence encostar', () => {
    const lista = melhoresHorarios(
      agenda([
        [QUA, dia(['08:00-18:00'], ['09:00-10:00'])],
        [QUI, dia(['08:00-18:00'])],
      ]),
      marcar(),
    );
    expect(curto(lista)).toEqual([
      `${QUA} 08:00 (-4)`,
      `${QUA} 17:00 (0)`,
      `${QUI} 08:00 (3)`,
    ]);
    expect(lista.map(textos)).toEqual([
      ['Preenche o espaço inteiro entre 08:00 e 09:00'],
      ['No fim do expediente, sem deixar buraco'],
      ['No começo do expediente, sem deixar buraco'],
    ]);
  });

  it('exemplo 2: vale esperar um dia para não deixar buraco', () => {
    const lista = melhoresHorarios(
      agenda([
        [QUA, dia(['13:00-14:00'])],
        [QUI, dia(['09:00-09:45'])],
      ]),
      marcar({ duracao: 45 }),
    );
    expect(curto(lista)).toEqual([`${QUI} 09:00 (-1)`, `${QUA} 13:00 (16)`]);
    expect(textos(lista[1])).toEqual([
      'Deixa 15 min livres, pouco para qualquer serviço seu',
    ]);
  });

  it('exemplo 3: o hábito pesa, mas não manda', () => {
    const lista = melhoresHorarios(
      agenda([
        [QUA, dia(['08:00-18:00'])],
        [SEX, dia(['08:00-18:00'], ['10:00-14:00'])],
      ]),
      marcar({ min: emMinutos('14:00'), diaSemanaHabitual: 5 }),
    );
    expect(curto(lista)).toEqual([
      `${SEX} 14:00 (6)`,
      `${QUA} 14:00 (10)`,
      `${QUA} 11:45 (14)`,
    ]);
    expect(textos(lista[0])[0]).toBe('É quando Paula costuma vir');
    expect(textos(lista[0])[1]).toBe(
      'Encosta no horário das 10:00, sem deixar buraco',
    );
  });

  it('sem lugar, lista vazia', () => {
    expect(
      melhoresHorarios(
        agenda([[QUA, dia(['08:00-09:00'])]]),
        marcar({ duracao: 90 }),
      ),
    ).toEqual([]);
  });
});

describe('hábito', () => {
  const visitas = (...lista: string[]) =>
    lista.map((v) => {
      const [d, h] = v.split(' ');
      return { dia: d, min: emMinutos(h) };
    });

  it('usa a hora do meio e o dia mais comum das últimas 6', () => {
    expect(
      habito(
        visitas(
          '2026-01-05 08:00', // velha demais para contar
          '2026-11-06 14:00',
          '2026-11-13 14:00',
          '2026-11-20 14:30',
          '2026-11-27 14:00',
          '2026-12-04 09:00',
          '2026-12-09 14:00',
        ),
      ),
    ).toEqual({ min: emMinutos('14:00'), diaSemanaHabitual: 5 });
  });

  it('não inventa costume', () => {
    expect(habito(visitas('2026-11-06 14:00', '2026-11-13 14:00'))).toEqual({});
    expect(
      habito(
        visitas(
          '2026-11-02 08:00',
          '2026-11-10 11:00',
          '2026-11-18 14:00',
          '2026-11-26 17:00',
        ),
      ),
    ).toEqual({ min: undefined, diaSemanaHabitual: undefined });
  });
});

describe('5.000 agendas sorteadas', () => {
  it('ao marcar, todo lugar sugerido existe e todo motivo é verdade', () => {
    let sugeridos = 0;
    for (let semente = 1; semente <= 5000; semente++) {
      const s = sorteador(semente);
      const { mapa, agenda } = sortearAgenda(s);
      const pedido = sortearPedido(s, '1', {
        tipo: 'MARCAR',
        diaSemanaHabitual: s.um([undefined, 1, 3, 5]),
        dia: HOJE,
      });
      const lista = melhoresHorarios(agenda, pedido);
      sugeridos += lista.length;
      for (const o of lista) {
        const erros = problemas(mapa.get(o.dia), pedido, o);
        for (const m of o.motivos) {
          if (!verdade(m, o, pedido, agenda)) erros.push(`mentira: ${m.texto}`);
        }
        if (!o.motivos.length) erros.push('sem motivo');
        if (erros.length)
          throw new Error(`semente ${semente}: ${erros.join()}`);
      }
      // A ordem em que o banco devolve os dias não muda nada
      const outra = {
        ...agenda,
        livres: new Map(s.embaralhar([...agenda.livres])),
      };
      expect(melhoresHorarios(outra, pedido)).toEqual(lista);
    }
    // Garante que o teste não passou por não haver o que conferir
    expect(sugeridos).toBeGreaterThan(5000);
  });
});

/** Confere o texto do motivo contra o lugar, lendo o próprio texto. */
export function verdade(
  m: { codigo: string; texto: string },
  o: Sugestao,
  p: Pedido,
  { livres, menorServico }: Agenda,
) {
  const faixa = livres.get(o.dia)!.find((l) => l.de <= o.de && o.ate <= l.ate)!;
  const horas = [...m.texto.matchAll(/\d\d:\d\d/g)].map(([h]) => emMinutos(h));
  const sobras = [o.de - faixa.de, faixa.ate - o.ate];
  const buraco = sobras.some((s) => s > 0 && s < menorServico);
  const turno = (x: number) => (x < 720 ? 0 : x < 1080 ? 1 : 2);
  switch (m.codigo) {
    case 'PREENCHE':
      return (
        horas[0] === o.de && horas[1] === o.ate && !sobras[0] && !sobras[1]
      );
    case 'ENCOSTA':
      return !buraco && (sobras[0] === 0 || sobras[1] === 0);
    case 'BURACO':
      return buraco;
    case 'LIVRE':
      return !buraco;
    case 'HORA_IGUAL':
      return o.de === p.min;
    case 'PERTO':
      return o.dias <= 1;
    case 'MUDA_TURNO':
      return turno(o.de) !== turno(p.min!);
    case 'HABITO': {
      const semana = new Date(`${o.dia}T00:00Z`).getUTCDay();
      const hora = Math.abs(o.de - (p.min ?? 9999)) <= 15;
      return /dia da semana/.test(m.texto)
        ? semana === p.diaSemanaHabitual
        : /Na hora/.test(m.texto)
          ? hora
          : hora && semana === p.diaSemanaHabitual;
    }
    default:
      return false;
  }
}
