import type { Prisma } from '@prisma/client';
import { emHora, noBrasil, DIA_MIN } from '../common/datas';
import { diaFalado, noDia } from '../common/texto';
import { tokenDe } from '../convites/token';
import {
  comNomes,
  HorarioSaida,
  mostrarHorario,
  QuemSaida,
} from '../horarios/horarios.saida';
import { MotivoSaida, OpcaoSaida } from '../sugestoes/sugestoes.saida';
import { EM_ABERTO } from './reservas';

export class PeriodoSaida {
  /** @example "2027-01-14" */
  dia!: string;
  /** @example "00:00" */
  de!: string;
  /** @example "24:00" */
  ate!: string;
}

export class ItemSaida {
  horario!: HorarioSaida;
  /** Nulo quando não achou lugar ou quando é para resolver à mão */
  para!: OpcaoSaida | null;
  /** Por que não achou. Nulo quando achou */
  semVaga!: MotivoSaida | null;
  /** Outros lugares, para trocar */
  outras!: OpcaoSaida[];
}

export class SimulacaoSaida extends PeriodoSaida {
  itens!: ItemSaida[];
  /** Quem tinha vaga reservada nesse período e vai ficar sem ela */
  reservasPerdidas!: string[];
}

export class MensagemSaida {
  /** Com {link} no lugar do endereço, que o site completa */
  texto!: string;
  token!: string;
}

export class PropostaSaida {
  id!: string;
  horarioId!: string;
  /** AGUARDANDO, ACEITA, RECUSADA, VENCIDA, SEM_VAGA ou RESOLVIDA */
  status!: string;
  cliente!: QuemSaida & { telefone: string | null };
  servico!: QuemSaida;
  duracaoMin!: number;
  /** Onde estava */
  de!: { dia: string; hora: string };
  /** O sugerido ou, depois de aceito, o escolhido */
  para!: { dia: string; hora: string } | null;
  /** O cliente aceitou outro, e não o sugerido */
  escolheuOutro!: boolean;
  motivos!: MotivoSaida[];
  venceEm!: Date | null;
  abertaEm!: Date | null;
  /** Só enquanto se espera a resposta */
  mensagem!: MensagemSaida | null;
}

export class PlanoSaida extends PeriodoSaida {
  id!: string;
  propostas!: PropostaSaida[];
}

export const comPropostas = {
  propostas: {
    include: { horario: { include: comNomes } },
    orderBy: { originalInicio: 'asc' },
  },
} as const satisfies Prisma.PlanoInclude;

type PlanoCompleto = Prisma.PlanoGetPayload<{ include: typeof comPropostas }>;

export function mostrarPeriodo({ inicio, fim }: { inicio: Date; fim: Date }) {
  const { dia, min } = noBrasil(inicio);
  const ate = min + (fim.getTime() - inicio.getTime()) / 60_000;
  return { dia, de: emHora(min), ate: emHora(Math.min(ate, DIA_MIN)) };
}

export function mostrarPlano(p: PlanoCompleto, agora: Date): PlanoSaida {
  return {
    id: p.id,
    ...mostrarPeriodo(p),
    propostas: p.propostas.map((x) => mostrarProposta(x, agora)),
  };
}

const lugar = (inicio: Date) => {
  const { dia, hora } = noBrasil(inicio);
  return { dia, hora };
};

/** Vencida para quem lê, mesmo antes de alguém gravar isso. */
export const statusDe = (
  p: { status: string; venceEm: Date | null },
  agora: Date,
) => (p.status === 'AGUARDANDO' && p.venceEm! <= agora ? 'VENCIDA' : p.status);

function mostrarProposta(
  p: PlanoCompleto['propostas'][number],
  agora: Date,
): PropostaSaida {
  const h = mostrarHorario(p.horario);
  const status = statusDe(p, agora);
  const para = p.escolhidoInicio ?? p.sugeridoInicio;
  return {
    id: p.id,
    horarioId: h.id,
    status,
    cliente: h.cliente,
    servico: h.servico,
    duracaoMin: h.duracaoMin,
    de: lugar(p.originalInicio),
    para: para && lugar(para),
    escolheuOutro:
      status === 'ACEITA' && +p.escolhidoInicio! !== +p.sugeridoInicio!,
    motivos: p.motivos as unknown as MotivoSaida[],
    venceEm: p.venceEm,
    abertaEm: p.abertaEm,
    mensagem:
      status === 'AGUARDANDO'
        ? {
            texto: mensagem(h.cliente.nome, p),
            token: tokenDe(p.id, p.versaoLink),
          }
        : null,
  };
}

function mensagem(
  nome: string,
  p: {
    originalInicio: Date;
    sugeridoInicio: Date | null;
    venceEm: Date | null;
  },
) {
  const antes = lugar(p.originalInicio);
  const novo = lugar(p.sugeridoInicio!);
  const prazo = lugar(p.venceEm!);
  // Dia escrito, e não "amanhã": a mensagem pode ser lida depois
  return (
    `Oi, ${nome}! Não vou conseguir atender ${noDia(antes.dia)}, às ${antes.hora}. ` +
    `Separei ${diaFalado(novo.dia)}, às ${novo.hora} para você. ` +
    `Confirme ou escolha outro horário até ${diaFalado(prazo.dia)}, às ${prazo.hora}: {link}`
  );
}

export const emAberto = (status: string) =>
  (EM_ABERTO as readonly string[]).includes(status);

export class BloqueioSaida extends PeriodoSaida {
  id!: string;
  motivo!: string | null;
  /** O plano que nasceu com ele */
  planoId!: string | null;
}
