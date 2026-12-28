import {
  DIA_MIN,
  instante,
  meiaNoiteUTC,
  noBrasil,
  somarDias,
  type Dia,
} from '../common/datas';
import { feriado } from '../common/feriados';
import { faixasDoDia, type Faixa } from '../expediente/expediente';
import { OCUPAM, type Transacao } from '../horarios/agenda-travada';
import { semVencidas } from '../planos/reservas';
import { previstos } from '../series/gerar';
import {
  livresDoDia,
  MINUTOS_PARA_O_PROFISSIONAL,
  primeiroLugar,
} from './livres';
import type { Agenda, Livre } from './tipos';

interface Janela {
  de: Dia;
  /** O último dia, incluído */
  ate: Dia;
  agora: Date;
  /** Horários que não contam como ocupados: os que estão sendo mudados */
  menos?: string[];
  /** Bloqueios que ainda não foram gravados */
  bloquear?: { inicio: Date; fim: Date }[];
  /** Quantos minutos à frente está o primeiro lugar a oferecer */
  antecedencia?: number;
}

/** Lê do banco só a janela pedida e entrega ao motor em dias e minutos. */
export async function carregarAgenda(
  tx: Transacao,
  userId: string,
  {
    de,
    ate,
    agora,
    menos = [],
    bloquear = [],
    antecedencia = MINUTOS_PARA_O_PROFISSIONAL,
  }: Janela,
): Promise<Agenda> {
  const periodo = {
    inicio: { lt: instante(somarDias(ate, 1), 0) },
    fim: { gt: instante(de, 0) },
  };
  const conta = await tx.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      atendeFeriado: true,
      expedientes: true,
      bloqueios: { where: periodo, select: { inicio: true, fim: true } },
      horarios: {
        where: {
          ...periodo,
          status: { in: [...OCUPAM] },
          id: { notIn: menos },
          ...semVencidas(agora),
        },
        select: { inicio: true, fim: true },
      },
      series: { where: { geradaAte: { lt: meiaNoiteUTC(ate) } } },
      servicos: {
        where: { arquivadoEm: null },
        select: { duracaoMin: true },
        orderBy: { duracaoMin: 'asc' },
        take: 1,
      },
    },
  });

  const horarios = porDia([
    ...conta.horarios,
    ...previstos(conta.series, de, ate),
  ]);
  const bloqueios = porDia([...conta.bloqueios, ...bloquear]);
  const primeiro = primeiroLugar(agora, antecedencia);
  const livres = new Map<Dia, Livre[]>();
  for (let dia = de; dia <= ate; dia = somarDias(dia, 1)) {
    if (dia < primeiro.dia) continue;
    livres.set(
      dia,
      livresDoDia({
        expediente: faixasDoDia(conta.expedientes, dia),
        horarios: horarios.get(dia) ?? [],
        bloqueios: bloqueios.get(dia) ?? [],
        fechado: !conta.atendeFeriado && feriado(dia) !== null,
        desde: dia === primeiro.dia ? primeiro.min : 0,
      }),
    );
  }
  return { livres, menorServico: conta.servicos[0]?.duracaoMin ?? 30 };
}

/** Separa por dia. O que passa da meia-noite vira um pedaço em cada dia. */
function porDia(periodos: { inicio: Date; fim: Date }[]) {
  const dias = new Map<Dia, Faixa[]>();
  for (const { inicio, fim } of periodos) {
    let { dia, min } = noBrasil(inicio);
    let falta = (fim.getTime() - inicio.getTime()) / 60_000;
    while (falta > 0) {
      const ate = Math.min(min + falta, DIA_MIN);
      dias.set(dia, [...(dias.get(dia) ?? []), { de: min, ate }]);
      falta -= ate - min;
      min = 0;
      dia = somarDias(dia, 1);
    }
  }
  return dias;
}
