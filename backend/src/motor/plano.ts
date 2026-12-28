import type { Dia } from '../common/datas';
import { somarDias } from '../common/datas';
import { diaFalado } from '../common/texto';
import { duracaoEscrita, explicar, faixaDe } from './explicar';
import { melhoresHorarios } from './melhores-horarios';
import { tirar } from './livres';
import {
  avaliar,
  cruza,
  custoDoDia,
  melhorPrimeiro,
  opcoesDoDia,
} from './opcoes';
import type { Agenda, Livre, Motivo, Opcao, Pedido, Sugestao } from './tipos';

/** O limite é por contagem, e não por tempo: o resultado se repete. */
const VOLTAS = 10;
const TENTATIVAS = 5_000;

/** Um lugar que o profissional já escolheu. Nulo é "resolver à mão". */
export interface Fixado {
  pedidoId: string;
  lugar: { dia: Dia; de: number } | null;
}

export interface SemVaga {
  pedidoId: string;
  motivo: Motivo;
}

export interface PlanoMontado {
  propostas: Sugestao[];
  semVaga: SemVaga[];
  /** Para trocar: outros lugares de cada um, com os demais onde estão. */
  outras: Map<string, Sugestao[]>;
  custo: number;
}

interface EstadoDoDia {
  livres: readonly Livre[];
  chave: string;
  custo: number;
}

/**
 * Um plano pela metade: quem está onde e como ficou cada dia. O dia é sempre
 * refeito da base menos os lugares dados, então o custo não depende da ordem
 * em que as pessoas entraram.
 */
class Montagem {
  constructor(
    private readonly agenda: Agenda,
    private readonly pedidos: ReadonlyMap<string, Pedido>,
    /** Opções já calculadas, por pessoa e por jeito do dia. Vale para todas as cópias. */
    private readonly memoria = new Map<string, Opcao[]>(),
    private readonly dias = new Map<Dia, EstadoDoDia>(),
    readonly lugares = new Map<string, Opcao>(),
  ) {
    if (!dias.size) for (const dia of agenda.livres.keys()) this.refazer(dia);
  }

  copia() {
    return new Montagem(
      this.agenda,
      this.pedidos,
      this.memoria,
      new Map(this.dias),
      new Map(this.lugares),
    );
  }

  private refazer(dia: Dia) {
    let livres = this.agenda.livres.get(dia)!;
    for (const o of this.lugares.values()) {
      if (o.dia === dia) livres = tirar(livres, o, true);
    }
    this.dias.set(dia, {
      livres,
      chave: livres.map((f) => `${f.de}-${f.ate}`).join(),
      custo: custoDoDia(livres, this.agenda.menorServico),
    });
  }

  por(id: string, o: Opcao) {
    this.lugares.set(id, o);
    this.refazer(o.dia);
  }

  tirar(id: string) {
    const o = this.lugares.get(id);
    if (!o) return;
    this.lugares.delete(id);
    this.refazer(o.dia);
  }

  livresDe(dia: Dia): readonly Livre[] {
    return this.dias.get(dia)?.livres ?? [];
  }

  /** O que os lugares mudam nos dias mais o que custam para as pessoas. */
  get custo() {
    let total = 0;
    for (const o of this.lugares.values()) total += o.pessoa;
    for (const { custo } of this.dias.values()) total += custo;
    return total;
  }

  /** A mesma pessoa pode ter dois horários no período: nunca no mesmo dia novo. */
  jaTemNoDia(p: Pedido, dia: Dia) {
    for (const [id, o] of this.lugares) {
      if (o.dia === dia && this.pedidos.get(id)!.clienteId === p.clienteId) {
        return true;
      }
    }
    return false;
  }

  private noDia(p: Pedido, dia: Dia) {
    const { livres, chave } = this.dias.get(dia)!;
    const nome = `${p.id} ${dia} ${chave}`;
    let opcoes = this.memoria.get(nome);
    if (!opcoes) {
      opcoes = opcoesDoDia(p, dia, livres, this.agenda.menorServico);
      this.memoria.set(nome, opcoes);
    }
    return opcoes;
  }

  melhor(p: Pedido, ultimoDia: Dia): Opcao | null {
    let melhor: Opcao | null = null;
    for (const dia of this.dias.keys()) {
      if (dia > ultimoDia) continue;
      const [o] = this.noDia(p, dia);
      if (!o || (melhor && melhorPrimeiro(melhor, o) <= 0)) continue;
      if (!this.jaTemNoDia(p, dia)) melhor = o;
    }
    return melhor;
  }

  /** Quanto a pessoa perde se não ficar com a primeira opção. Sem segunda, tudo. */
  perda(p: Pedido, primeira: Opcao, ultimoDia: Dia) {
    let segunda = Infinity;
    for (const dia of this.dias.keys()) {
      if (dia > ultimoDia || this.jaTemNoDia(p, dia)) continue;
      const o = this.noDia(p, dia).find((x) => !cruza(x, primeira));
      if (o) segunda = Math.min(segunda, o.custo);
    }
    return segunda - primeira.custo;
  }
}

/** Menos gente sem vaga primeiro. Depois, menor custo. */
const ganhaDe = (a: Montagem, b: Montagem) =>
  a.lugares.size !== b.lugares.size
    ? a.lugares.size > b.lugares.size
    : a.custo < b.custo;

type Limite = (p: Pedido) => Dia;

/** A. Um por vez, na ordem do dia, cada um no melhor lugar que sobrou. */
function naOrdem(m: Montagem, pedidos: Pedido[], limite: Limite) {
  for (const p of pedidos) {
    if (m.lugares.has(p.id)) continue;
    const o = m.melhor(p, limite(p));
    if (o) m.por(p.id, o);
  }
  return m;
}

/** Começa por quem perderia mais se ficasse sem a primeira opção. */
function porPerda(m: Montagem, pedidos: Pedido[], limite: Limite) {
  const faltam = new Set(pedidos.filter((p) => !m.lugares.has(p.id)));
  while (faltam.size) {
    let vez: { p: Pedido; o: Opcao; perda: number } | null = null;
    for (const p of faltam) {
      const o = m.melhor(p, limite(p));
      if (!o) {
        // O que está tomado aqui não volta a abrir
        faltam.delete(p);
        continue;
      }
      const perda = m.perda(p, o, limite(p));
      // No empate, quem vem antes no dia
      if (!vez || perda > vez.perda) vez = { p, o, perda };
    }
    if (!vez) break;
    m.por(vez.p.id, vez.o);
    faltam.delete(vez.p);
  }
  return m;
}

/** Tira cada par e recoloca nas duas ordens. Só fica com o que melhora. */
function trocarPares(inicial: Montagem, pedidos: Pedido[], limite: Limite) {
  let atual = inicial;
  let tentativas = 0;
  for (let volta = 0; volta < VOLTAS; volta++) {
    let mudou = false;
    for (let i = 0; i < pedidos.length; i++) {
      for (let j = i + 1; j < pedidos.length; j++) {
        const [a, b] = [pedidos[i], pedidos[j]];
        if (!atual.lugares.has(a.id) && !atual.lugares.has(b.id)) continue;
        for (const par of [
          [a, b],
          [b, a],
        ]) {
          if (tentativas++ >= TENTATIVAS) return atual;
          const tentativa = atual.copia();
          for (const p of par) tentativa.tirar(p.id);
          naOrdem(tentativa, par, limite);
          if (ganhaDe(tentativa, atual)) {
            atual = tentativa;
            mudou = true;
          }
        }
      }
    }
    if (!mudou) break;
  }
  return atual;
}

/** Os dois passos do conjunto, e de novo quem ficou de fora: uma troca pode abrir lugar. */
const olhandoTudo = (m: Montagem, pedidos: Pedido[], limite: Limite) =>
  naOrdem(trocarPares(m, pedidos, limite), pedidos, limite);

interface Busca {
  /** Até aqui, para todos */
  ultimoDia: Dia;
  /** Até aqui, só para quem ficou sem vaga */
  ultimoRecurso: Dia;
}

/**
 * Monta o plano inteiro. "olhando o conjunto" parte do plano na ordem e só
 * aceita melhora, então nunca fica pior que ele. Não garante o melhor plano
 * possível: isso exigiria testar combinações demais.
 */
export function montarPlano(
  agenda: Agenda,
  todos: Pedido[],
  {
    ultimoDia,
    ultimoRecurso,
    fixados = [],
    jeito = 'CONJUNTO',
    outras = 0,
  }: Busca & {
    fixados?: Fixado[];
    jeito?: 'ORDEM' | 'CONJUNTO';
    outras?: number;
  },
): PlanoMontado {
  const pedidos = new Map(todos.map((p) => [p.id, p]));
  const base = new Montagem(agenda, pedidos);
  const custoDaBase = base.custo;
  const aMao = new Set<string>();
  const presos = new Set<string>();

  for (const { pedidoId, lugar } of fixados) {
    const p = pedidos.get(pedidoId);
    if (!p) continue;
    if (!lugar) {
      aMao.add(p.id);
      continue;
    }
    // O lugar escolhido pode ter sido tomado: aí a pessoa volta para a busca
    const o = lugarFixado(base, agenda, p, lugar);
    if (!o) continue;
    base.por(p.id, o);
    presos.add(p.id);
  }

  const soltos = todos
    .filter((p) => !aMao.has(p.id) && !presos.has(p.id))
    .sort(
      (a, b) =>
        (a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0) ||
        (a.min ?? 0) - (b.min ?? 0) ||
        (a.id < b.id ? -1 : 1),
    );

  const perto: Limite = () => ultimoDia;
  /** Quem ficou sem vaga perto pode ir mais longe. */
  const longe = (m: Montagem): Limite => {
    const quem = new Set(
      soltos.filter((p) => !m.lugares.has(p.id)).map((p) => p.id),
    );
    return (p) => (quem.has(p.id) ? ultimoRecurso : ultimoDia);
  };

  const ordemPerto = naOrdem(base.copia(), soltos, perto);
  const ordem = naOrdem(ordemPerto.copia(), soltos, longe(ordemPerto));
  let final = ordem;
  if (jeito === 'CONJUNTO') {
    const perda = porPerda(base.copia(), soltos, perto);
    let conjunto = olhandoTudo(
      ganhaDe(perda, ordemPerto) ? perda : ordemPerto,
      soltos,
      perto,
    );
    if (conjunto.lugares.size < soltos.length + presos.size) {
      const limite = longe(conjunto);
      conjunto = olhandoTudo(
        porPerda(conjunto.copia(), soltos, limite),
        soltos,
        limite,
      );
    }
    if (ganhaDe(conjunto, ordem)) final = conjunto;
  }

  return {
    outras: new Map(
      outras
        ? todos.map((p) => [p.id, outrosLugares(final, agenda, p, outras)])
        : [],
    ),
    custo: final.custo - custoDaBase,
    propostas: todos.flatMap((p) => {
      const o = final.lugares.get(p.id);
      return o ? [explicarNoPlano(final, agenda, p, o)] : [];
    }),
    semVaga: todos
      .filter((p) => !final.lugares.has(p.id))
      .map((p) => ({
        pedidoId: p.id,
        motivo: porQueNao(final, agenda, p, pedidos, ultimoRecurso, aMao),
      })),
  };
}

/** Aqui vale qualquer minuto, não só os múltiplos de 15 da busca. */
function lugarFixado(
  m: Montagem,
  { menorServico }: Agenda,
  p: Pedido,
  { dia, de }: { dia: Dia; de: number },
): Opcao | null {
  if (p.diasOcupados?.has(dia) || m.jaTemNoDia(p, dia)) return null;
  const faixa = m
    .livresDe(dia)
    .find((f) => f.de <= de && de + p.duracao <= f.ate);
  return faixa ? avaliar(p, dia, faixa, de, menorServico) : null;
}

/** Os motivos valem para o plano pronto, com todos nos seus lugares. */
function explicarNoPlano(
  m: Montagem,
  agenda: Agenda,
  p: Pedido,
  o: Opcao,
): Sugestao {
  const naBase = [...agenda.livres].flatMap(([dia, livres]) =>
    opcoesDoDia(p, dia, livres, agenda.menorServico),
  );
  const unica = naBase.length === 1;
  const semEla = m.copia();
  semEla.tirar(p.id);
  return {
    ...o,
    pedidoId: p.id,
    motivos: explicar(
      p,
      o,
      faixaDe(semEla.livresDe(o.dia), o),
      agenda.menorServico,
      { unica },
    ),
  };
}

function outrosLugares(
  m: Montagem,
  { livres, menorServico }: Agenda,
  p: Pedido,
  quantos: number,
) {
  const atual = m.lugares.get(p.id);
  const semEla = m.copia();
  semEla.tirar(p.id);
  const dias = [...livres.keys()].filter((dia) => !semEla.jaTemNoDia(p, dia));
  return melhoresHorarios(
    {
      livres: new Map(dias.map((dia) => [dia, semEla.livresDe(dia)])),
      menorServico,
    },
    p,
    quantos + 1,
  )
    .filter((o) => o.dia !== atual?.dia || o.de !== atual.de)
    .slice(0, quantos);
}

function porQueNao(
  m: Montagem,
  agenda: Agenda,
  p: Pedido,
  pedidos: ReadonlyMap<string, Pedido>,
  ultimoRecurso: Dia,
  aMao: ReadonlySet<string>,
): Motivo {
  const motivo = (codigo: string, texto: string) => ({
    codigo,
    texto,
    contra: true,
  });
  const naBase = (quem: Pedido) =>
    [...agenda.livres].flatMap(([dia, livres]) =>
      opcoesDoDia(quem, dia, livres, agenda.menorServico),
    );
  const cabia = naBase(p);
  if (!cabia.length) {
    return naBase({ ...p, diasOcupados: undefined }).length
      ? motivo(
          'MESMO_DIA',
          `Só cabe em dias em que ${p.nome} já tem outro horário`,
        )
      : motivo(
          'SEM_ESPACO',
          `Nenhum espaço de ${duracaoEscrita(p.duracao)} livre até ${diaFalado(ultimoRecurso)}`,
        );
  }
  if (aMao.has(p.id)) {
    return motivo('A_MAO', 'Você vai resolver com a pessoa');
  }
  const quem = new Set<string>();
  for (const [id, o] of m.lugares) {
    if (cabia.some((c) => cruza(c, o))) quem.add(pedidos.get(id)!.nome);
  }
  if (!quem.size) {
    return motivo(
      'MESMO_DIA',
      `Só cabe em dias em que ${p.nome} já tem outro horário`,
    );
  }
  return quem.size === 1
    ? motivo('OUTRA_PESSOA', `Só cabia no lugar proposto para ${[...quem][0]}`)
    : motivo(
        'OUTRA_PESSOA',
        'Só cabia em lugares propostos para outras pessoas',
      );
}

/** O último dia da busca normal e o do último recurso, contados do bloqueio. */
export const limitesDaBusca = (dia: Dia): Busca => ({
  ultimoDia: somarDias(dia, 14),
  ultimoRecurso: somarDias(dia, 30),
});
