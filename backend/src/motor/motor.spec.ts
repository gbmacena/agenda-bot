import { emHora, emMinutos } from '../common/datas';
import {
  HOJE,
  problemas,
  sorteador,
  sortearAgenda,
  sortearPedido,
} from '../../test/apoio/sorteio';
import { habito } from './habito';
import { livresDoDia, primeiroLugar } from './livres';
import { melhoresHorarios } from './melhores-horarios';
import { quemAdianta } from './quem-adianta';
import { verdade } from '../../test/apoio/verdade';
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
    ['14:00:00', 30, `${QUA} 14:30`],
    ['14:00:01', 30, `${QUA} 14:45`],
    ['14:29:00', 120, `${QUA} 16:30`],
    ['23:40:00', 30, `${QUI} 00:15`],
    ['22:00:00', 120, `${QUI} 00:00`],
  ])('às %s, com %i minutos à frente, começa em %s', (hora, min, esperado) => {
    const agora = new Date(`${QUA}T${hora}-03:00`);
    const visto = primeiroLugar(agora, min);
    expect(`${visto.dia} ${visto.hora}`).toBe(esperado);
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

describe('quem adianta', () => {
  const [faixa] = dia(['14:00-15:00']);
  const vaga = { dia: QUI, faixa, menorServico: 30 };
  const quem = (id: string, d: string, hora: string, duracao: number) => ({
    id,
    clienteId: id,
    nome: id,
    duracao,
    tipo: 'MOVER' as const,
    dia: d,
    min: emMinutos(hora),
  });

  it('exemplo 5: do mais parecido ao que deixa buraco', () => {
    const lista = quemAdianta(vaga, [
      quem('Fábio', SEX, '15:00', 45),
      quem('Hugo', '2027-01-16', '10:00', 90),
      { ...quem('Gil', SEX, '14:00', 60), fixo: true },
      quem('Duda', SEX, '09:00', 60),
      quem('Eva', '2027-01-18', '14:00', 30),
      quem('Caio', SEX, '14:00', 60),
    ]);
    expect(
      lista.map((s) => `${s.pedidoId} ${emHora(s.de)} (${s.custo})`),
    ).toEqual([
      'Caio 14:00 (-1)',
      'Gil 14:00 (9)',
      'Eva 14:00 (12)',
      'Duda 14:00 (17)',
      'Fábio 14:15 (20)',
    ]);
    expect(textos(lista[0])).toEqual([
      'Mesma hora de antes',
      'Só um dia antes',
    ]);
    expect(textos(lista[3]).at(-1)).toBe('Passa da manhã para a tarde');
    expect(textos(lista[4]).at(-1)).toMatch(/^Deixa 15 min livres/);
  });

  it('quem não tem telefone fica atrás, e quem já vem no dia não entra', () => {
    const lista = quemAdianta(vaga, [
      { ...quem('Caio', SEX, '14:00', 60), semTelefone: true },
      { ...quem('Bia', SEX, '14:00', 60), diasOcupados: new Set([QUI]) },
      quem('Duda', SEX, '09:00', 60),
    ]);
    expect(lista.map((s) => s.pedidoId)).toEqual(['Duda', 'Caio']);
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

describe('5.000 vagas sorteadas', () => {
  it('ao desmarcar, quem adianta cabe, e a ordem não muda', () => {
    let achados = 0;
    let vizinhos = 0;
    for (let semente = 1; semente <= 5000; semente++) {
      const s = sorteador(semente);
      const { mapa, agenda } = sortearAgenda(s);
      const dias = [...agenda.livres].filter(([, l]) => l.length);
      if (!dias.length) continue;
      const [d, livres] = s.um(dias);
      const faixa = s.um(livres);
      // Quem vem logo depois da vaga também pode adiantar, e sai de onde está
      const doDia = mapa.get(d)!;
      const depois = doDia.horarios.find((h) => h.de === faixa.ate);
      const semEle = {
        ...doDia,
        horarios: doDia.horarios.filter((h) => h !== depois),
      };
      const livresSemEle = livresDoDia(semEle);
      const vaga = {
        dia: d,
        faixa,
        menorServico: agenda.menorServico,
        semEle: new Map(
          depois && [
            [
              'vizinho',
              livresSemEle.find((l) => l.de <= faixa.de && faixa.ate <= l.ate)!,
            ],
          ],
        ),
      };
      const pedidos = Array.from({ length: 6 }, (_, i) =>
        sortearPedido(s, String(i), {
          dia: `2027-01-${s.inteiro(20, 28)}`,
          semTelefone: s.real() < 0.2,
        }),
      );
      if (depois) {
        pedidos.push(
          sortearPedido(s, 'vizinho', {
            dia: d,
            min: depois.de,
            duracao: depois.ate - depois.de,
            diasOcupados: new Set(),
          }),
        );
      }
      const lista = quemAdianta(vaga, pedidos);
      achados += lista.length;
      for (const o of lista) {
        const p = pedidos.find((x) => x.id === o.pedidoId)!;
        const ehVizinho = p.id === 'vizinho';
        if (ehVizinho) vizinhos++;
        const erros = problemas(ehVizinho ? semEle : doDia, p, o);
        if (o.ate > faixa.ate) erros.push('fora da vaga');
        const vista = ehVizinho
          ? { ...agenda, livres: new Map([[d, livresSemEle]]) }
          : agenda;
        for (const m of o.motivos) {
          if (!verdade(m, o, p, vista)) erros.push(`mentira: ${m.texto}`);
        }
        if (!o.motivos.length) erros.push('sem motivo');
        if (erros.length)
          throw new Error(`semente ${semente}: ${erros.join()}`);
      }
      expect(quemAdianta(vaga, s.embaralhar(pedidos))).toEqual(lista);
    }
    expect(achados).toBeGreaterThan(5000);
    expect(vizinhos).toBeGreaterThan(200);
  });
});
