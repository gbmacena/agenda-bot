import { somarDias } from '../../src/common/datas';
import type { Faixa } from '../../src/expediente/expediente';
import { livresDoDia, primeiroMinuto } from '../../src/motor/livres';
import type { Agenda, Livre, Pedido } from '../../src/motor/tipos';

/** Sorteio com semente (mulberry32): a mesma semente dá sempre a mesma agenda. */
export function sorteador(semente: number) {
  let s = semente;
  const real = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const inteiro = (de: number, ate: number) =>
    de + Math.floor(real() * (ate - de + 1));
  return {
    real,
    inteiro,
    um: <T>(lista: readonly T[]) => lista[inteiro(0, lista.length - 1)],
    embaralhar: <T>(lista: readonly T[]) =>
      lista
        .map((v) => [real(), v] as const)
        .sort((a, b) => a[0] - b[0])
        .map(([, v]) => v),
  };
}

export type Sorteio = ReturnType<typeof sorteador>;

export const DURACOES = [30, 45, 60, 90, 120];
export const HOJE = '2027-01-11';

export interface DiaSorteado {
  expediente: Faixa[];
  horarios: Faixa[];
  bloqueios: Faixa[];
  fechado: boolean;
  desde: number;
}

/** Horários de 5 em 5 minutos sorteados até encher a parte pedida do dia. */
export function encher(s: Sorteio, expediente: Faixa[], parte: number) {
  const total = expediente.reduce((t, f) => t + f.ate - f.de, 0);
  const horarios: Faixa[] = [];
  let ocupado = 0;
  for (let i = 0; i < 200 && ocupado < total * parte; i++) {
    const f = s.um(expediente);
    const duracao = s.um(DURACOES);
    if (duracao > f.ate - f.de) continue;
    const de = f.de + 15 * s.inteiro(0, (f.ate - f.de - duracao) / 15);
    if (horarios.some((h) => h.de < de + duracao && de < h.ate)) continue;
    horarios.push({ de, ate: de + duracao });
    ocupado += duracao;
  }
  return horarios;
}

/** Uma agenda com folgas, pausas, bloqueios, feriados e o dia de hoje pela metade. */
export function sortearAgenda(s: Sorteio, dias = 9) {
  const parte = s.um([0, 0.3, 0.6, 0.9]);
  const mapa = new Map<string, DiaSorteado>();
  for (let i = 0; i < dias; i++) {
    const expediente = s.um<Faixa[]>([
      [],
      [{ de: 480, ate: 1080 }],
      [
        { de: 480, ate: 720 },
        { de: 780, ate: 1080 },
      ],
      [
        { de: 540, ate: 720 },
        { de: 720, ate: 1260 },
      ],
    ]);
    const de = 15 * s.inteiro(30, 70);
    mapa.set(somarDias(HOJE, i), {
      expediente,
      horarios: expediente.length ? encher(s, expediente, parte) : [],
      bloqueios: s.real() < 0.2 ? [{ de, ate: de + 90 }] : [],
      fechado: s.real() < 0.1,
      desde: i === 0 ? primeiroMinuto(s.inteiro(400, 1100)) : 0,
    });
  }
  const livres = new Map<string, Livre[]>(
    [...mapa].map(([dia, d]) => [dia, livresDoDia(d)]),
  );
  const agenda: Agenda = { livres, menorServico: s.um([30, 45, 60]) };
  return { mapa, agenda };
}

export const sortearPedido = (
  s: Sorteio,
  id: string,
  mais: Partial<Pedido> = {},
): Pedido => ({
  id,
  clienteId: `cliente-${id}`,
  nome: 'Paula',
  duracao: s.um(DURACOES),
  tipo: 'MOVER',
  dia: HOJE,
  min: 480 + 15 * s.inteiro(0, 32),
  diasOcupados: new Set(
    s.real() < 0.3 ? [somarDias(HOJE, s.inteiro(0, 8))] : [],
  ),
  ...mais,
});

/** Confere um lugar contra a agenda sorteada, sem usar nada do motor. */
export function problemas(
  dia: DiaSorteado | undefined,
  pedido: Pedido,
  lugar: { dia: string; de: number; ate: number },
): string[] {
  if (!dia) return ['dia que não estava na agenda'];
  const erros: string[] = [];
  if (lugar.ate - lugar.de !== pedido.duracao) erros.push('duração trocada');
  if (dia.fechado) erros.push('feriado');
  if (lugar.de < dia.desde) erros.push('passado');
  if (pedido.diasOcupados?.has(lugar.dia)) erros.push('dois no mesmo dia');
  for (let m = lugar.de; m < lugar.ate; m += 5) {
    const dentro = (f: Faixa) => f.de <= m && m < f.ate;
    if (!dia.expediente.some(dentro)) erros.push(`fora do expediente em ${m}`);
    if (dia.horarios.some(dentro)) erros.push(`em cima de outro em ${m}`);
    if (dia.bloqueios.some(dentro)) erros.push(`em cima de bloqueio em ${m}`);
  }
  return erros;
}
