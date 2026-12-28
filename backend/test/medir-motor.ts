/**
 * Compara as duas formas de montar o plano e mede o tempo: npm run medir.
 * Mesma semente, mesmas agendas. Os tempos mudam de uma máquina para outra.
 */
import { cpus } from 'node:os';
import { diaDaSemana, somarDias } from '../src/common/datas';
import { livresDoDia } from '../src/motor/livres';
import { limitesDaBusca, montarPlano } from '../src/motor/plano';
import type { Agenda, Pedido } from '../src/motor/tipos';
import { DURACOES, encher, sorteador } from './apoio/sorteio';

const QUINTA = '2027-01-14';
const SEMENTES = 200;

/** Dias úteis das 8h às 18h, com uma parte já tomada, e as pessoas da quinta. */
function caso(semente: number, parte: number, quantas: number, uteis: number) {
  const s = sorteador(semente);
  const livres = new Map();
  for (let i = 1; livres.size < uteis; i++) {
    const dia = somarDias(QUINTA, i);
    if ([0, 6].includes(diaDaSemana(dia))) continue;
    const expediente = [{ de: 480, ate: 1080 }];
    livres.set(
      dia,
      livresDoDia({
        expediente,
        horarios: encher(s, expediente, parte),
        bloqueios: [],
        fechado: false,
        desde: 0,
      }),
    );
  }
  const pessoas = Array.from(
    { length: quantas },
    (_, i): Pedido => ({
      id: String(i).padStart(2, '0'),
      clienteId: String(i),
      nome: `Pessoa ${i}`,
      tipo: 'MOVER',
      duracao: s.um(DURACOES),
      dia: QUINTA,
      min: 480 + 15 * s.inteiro(0, 32),
    }),
  );
  return { agenda: { livres, menorServico: 30 } as Agenda, pessoas };
}

const media = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
const ms = (v: number) => `${v.toFixed(0)} ms`;

console.log(
  `${cpus()[0].model}, ${cpus().length} núcleos, Node ${process.version}\n`,
);
console.log('8 pessoas, 9 dias úteis, 200 agendas por linha');
for (const parte of [0.5, 0.8, 0.9]) {
  const total = { a: 0, b: 0, melhor: 0, pior: 0 };
  const custos: [number, number][] = [];
  for (let semente = 1; semente <= SEMENTES; semente++) {
    const { agenda, pessoas } = caso(semente, parte, 8, 9);
    const busca = limitesDaBusca(QUINTA);
    const a = montarPlano(agenda, pessoas, { ...busca, jeito: 'ORDEM' });
    const b = montarPlano(agenda, pessoas, busca);
    total.a += a.semVaga.length;
    total.b += b.semVaga.length;
    const diferenca = b.semVaga.length - a.semVaga.length || b.custo - a.custo;
    if (diferenca < 0) total.melhor++;
    if (diferenca > 0) total.pior++;
    // Custo só se compara com o mesmo tanto de gente atendida
    if (a.semVaga.length === b.semVaga.length) custos.push([a.custo, b.custo]);
  }
  console.log(
    `${parte * 100}% ocupada: sem vaga ${total.a} na ordem, ${total.b} no conjunto;`,
    `custo médio ${media(custos.map((c) => c[0])).toFixed(1)} e ${media(custos.map((c) => c[1])).toFixed(1)};`,
    `conjunto melhor em ${total.melhor}, pior em ${total.pior}`,
  );
}

console.log(
  '\nTempo para montar o plano no conjunto, 22 dias úteis, 20 agendas',
);
for (const quantas of [8, 30, 60]) {
  for (const parte of [0.5, 0.8]) {
    const tempos = Array.from({ length: 20 }, (_, i) => {
      const { agenda, pessoas } = caso(i + 1, parte, quantas, 22);
      const inicio = performance.now();
      montarPlano(agenda, pessoas, limitesDaBusca(QUINTA));
      return performance.now() - inicio;
    }).sort((a, b) => a - b);
    console.log(
      `${quantas} pessoas, ${parte * 100}% ocupada: mediana ${ms(tempos[10])}, pior ${ms(tempos[19])}`,
    );
  }
}
