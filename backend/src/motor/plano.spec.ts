import { emHora, emMinutos, somarDias } from '../common/datas';
import {
  HOJE,
  problemas,
  sorteador,
  sortearAgenda,
  sortearPedido,
  type Sorteio,
} from '../../test/apoio/sorteio';
import { verdade } from '../../test/apoio/verdade';
import { livresDoDia } from './livres';
import { limitesDaBusca, montarPlano, type PlanoMontado } from './plano';
import type { Agenda, Pedido } from './tipos';

const QUI = '2027-01-14';
const SEX = '2027-01-15';
const SEG = '2027-01-18';
const busca = limitesDaBusca(QUI);

/** Dias com só estas faixas livres. */
const livre = (dias: Record<string, string[]>): Agenda => ({
  menorServico: 30,
  livres: new Map(
    Object.entries(dias).map(([dia, faixas]) => [
      dia,
      livresDoDia({
        expediente: faixas.map((f) => {
          const [de, ate] = f.split('-').map(emMinutos);
          return { de, ate };
        }),
        horarios: [],
        bloqueios: [],
        fechado: false,
        desde: 0,
      }),
    ]),
  ),
});
const quem = (
  nome: string,
  hora: string,
  duracao: number,
  mais: Partial<Pedido> = {},
): Pedido => ({
  id: nome,
  clienteId: nome,
  nome,
  duracao,
  tipo: 'MOVER',
  dia: QUI,
  min: emMinutos(hora),
  ...mais,
});
const lugares = (p: PlanoMontado) =>
  Object.fromEntries(
    p.propostas.map((s) => [s.pedidoId, `${s.dia} ${emHora(s.de)}`]),
  );

describe('plano do dia', () => {
  const agenda4 = livre({ [SEX]: ['09:00-10:30', '14:00-14:30'] });
  const ana = quem('Ana', '09:00', 30);
  const bia = quem('Bia', '10:00', 90);

  it('exemplo 4: na ordem, alguém fica de fora; no conjunto, não', () => {
    const ordem = montarPlano(agenda4, [ana, bia], {
      ...busca,
      jeito: 'ORDEM',
    });
    expect([ordem.custo, ordem.semVaga.length]).toEqual([3, 1]);
    expect(ordem.semVaga[0].motivo.texto).toBe(
      'Só cabia no lugar proposto para Ana',
    );

    const conjunto = montarPlano(agenda4, [ana, bia], busca);
    expect([conjunto.custo, conjunto.semVaga.length]).toEqual([18, 0]);
    expect(lugares(conjunto)).toEqual({
      Ana: `${SEX} 14:00`,
      Bia: `${SEX} 09:00`,
    });
    expect(conjunto.propostas[1].motivos[0].texto).toBe(
      'Era a única vaga em que cabia',
    );
  });

  it('exemplo 6: o conjunto acha um plano em que ninguém muda de turno', () => {
    const agenda = livre({
      [QUI]: ['11:00-12:00'],
      [SEX]: ['14:00-15:30'],
      [SEG]: ['15:00-17:00'],
    });
    const pedidos = [
      quem('Lia', '14:00', 60),
      quem('Max', '15:00', 60),
      quem('Nina', '16:00', 60),
    ];
    const ordem = montarPlano(agenda, pedidos, { ...busca, jeito: 'ORDEM' });
    expect(ordem.custo).toBe(27);
    expect(lugares(ordem).Max).toBe(`${QUI} 11:00`);

    const conjunto = montarPlano(agenda, pedidos, busca);
    expect(conjunto.custo).toBe(23);
    expect(lugares(conjunto)).toEqual({
      Lia: `${SEX} 14:00`,
      Max: `${SEG} 15:00`,
      Nina: `${SEG} 16:00`,
    });
  });

  it('o que o profissional escolheu entra antes e não se mexe', () => {
    const plano = montarPlano(agenda4, [ana, bia], {
      ...busca,
      fixados: [{ pedidoId: 'Ana', lugar: { dia: SEX, de: 545 } }],
    });
    expect(lugares(plano)).toEqual({ Ana: `${SEX} 09:05` });

    const aMao = montarPlano(agenda4, [ana, bia], {
      ...busca,
      fixados: [{ pedidoId: 'Bia', lugar: null }],
    });
    expect(lugares(aMao)).toEqual({ Ana: `${SEX} 09:00` });
    expect(aMao.semVaga[0].motivo.codigo).toBe('A_MAO');
  });

  it('só vai além de 14 dias quem ficou sem vaga', () => {
    const longe = somarDias(QUI, 20);
    const agenda = livre({ [SEX]: ['09:00-10:00'], [longe]: ['09:00-12:00'] });
    const plano = montarPlano(agenda, [ana, bia], busca);
    expect(lugares(plano)).toEqual({
      Ana: `${SEX} 09:00`,
      Bia: `${longe} 10:30`,
    });
  });

  it('diz por que não achou', () => {
    const plano = montarPlano(
      livre({ [SEX]: ['09:00-10:00'] }),
      [bia, { ...ana, diasOcupados: new Set([SEX]) }],
      busca,
    );
    expect(plano.semVaga.map((s) => s.motivo.texto)).toEqual([
      'Nenhum espaço de 1h30 livre até sábado, 13/02',
      'Só cabe em dias em que Ana já tem outro horário',
    ]);
  });

  it('a mesma pessoa com dois horários vai para dias diferentes', () => {
    const plano = montarPlano(
      livre({ [SEX]: ['09:00-12:00'], [SEG]: ['09:00-12:00'] }),
      [
        quem('Ana 1', '09:00', 30, { clienteId: 'ana' }),
        quem('Ana 2', '15:00', 30, { clienteId: 'ana' }),
      ],
      busca,
    );
    expect(new Set(plano.propostas.map((s) => s.dia)).size).toBe(2);
  });
});

/** De 2 a 8 pessoas, às vezes a mesma duas vezes. */
const sortearPessoas = (s: Sorteio, quantas = s.inteiro(2, 8)) =>
  Array.from({ length: quantas }, (_, i) =>
    sortearPedido(s, String(i), {
      nome: `Pessoa ${i}`,
      ...(i > 0 && s.real() < 0.1 && { clienteId: 'cliente-0' }),
    }),
  );

describe('5.000 dias bloqueados sorteados', () => {
  it('ninguém cruza, todo motivo é verdade, e o conjunto nunca é pior', () => {
    let melhor = 0;
    let propostas = 0;
    for (let semente = 1; semente <= 5000; semente++) {
      const s = sorteador(semente);
      const { mapa, agenda } = sortearAgenda(s);
      const pessoas = sortearPessoas(s);
      const limites = {
        ultimoDia: somarDias(HOJE, 5),
        ultimoRecurso: somarDias(HOJE, 8),
      };
      const plano = montarPlano(agenda, pessoas, limites);
      const ordem = montarPlano(agenda, pessoas, {
        ...limites,
        jeito: 'ORDEM',
      });
      const erros: string[] = [];

      for (const [i, o] of plano.propostas.entries()) {
        const p = pessoas.find((x) => x.id === o.pedidoId)!;
        erros.push(...problemas(mapa.get(o.dia), p, o));
        for (const outro of plano.propostas.slice(i + 1)) {
          if (outro.dia !== o.dia) continue;
          if (o.de < outro.ate && outro.de < o.ate) erros.push('cruzou');
          const dela = pessoas.find((x) => x.id === outro.pedidoId)!;
          if (dela.clienteId === p.clienteId) erros.push('dois no mesmo dia');
        }
        // O motivo vale com os outros já nos lugares deles
        const semEla = {
          ...agenda,
          livres: new Map(
            [...agenda.livres.keys()].map((dia) => [
              dia,
              livresDoDia({
                ...mapa.get(dia)!,
                horarios: [
                  ...mapa.get(dia)!.horarios,
                  ...plano.propostas.filter((x) => x !== o && x.dia === dia),
                ],
              }),
            ]),
          ),
        };
        for (const m of o.motivos) {
          if (m.codigo !== 'UNICA' && !verdade(m, o, p, semEla)) {
            erros.push(`mentira: ${m.texto}`);
          }
        }
        if (!o.motivos.length) erros.push('sem motivo');
      }
      propostas += plano.propostas.length;
      if (plano.propostas.length + plano.semVaga.length !== pessoas.length) {
        erros.push('sumiu alguém');
      }
      const diferenca =
        plano.semVaga.length - ordem.semVaga.length ||
        plano.custo - ordem.custo;
      if (diferenca > 0) erros.push('pior que na ordem');
      if (diferenca < 0) melhor++;
      if (erros.length) throw new Error(`semente ${semente}: ${erros.join()}`);

      if (semente % 10 === 0) {
        const misturado = montarPlano(
          { ...agenda, livres: new Map(s.embaralhar([...agenda.livres])) },
          s.embaralhar(pessoas),
          limites,
        );
        expect(lugares(misturado)).toEqual(lugares(plano));
      }
    }
    expect(propostas).toBeGreaterThan(5000);
    expect(melhor).toBeGreaterThan(500);
  }, 120_000);
});
