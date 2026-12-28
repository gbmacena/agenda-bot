import type { Origem, StatusHorario } from '@prisma/client';
import {
  DIA_MIN,
  diaDaSemana,
  diasEntre,
  instante,
  noBrasil,
  somarDias,
  type Dia,
} from '../common/datas';
import { feriado } from '../common/feriados';
import {
  faixasDoDia,
  type Faixa,
  type Linha as LinhaDoExpediente,
} from '../expediente/expediente';
import { segundaDe } from '../series/datas-da-serie';
import { comum, menos, total, unir } from './faixas';

export interface HorarioLido {
  id: string;
  inicio: Date;
  fim: Date;
  status: StatusHorario;
  precoCentavos: number | null;
  canceladoEm: Date | null;
  canceladoPor: Origem | null;
  cliente: { id: string; nome: string };
  servico: { id: string; nome: string };
}

export interface Conta {
  agora: Date;
  /** Antes dele não há disponibilidade a contar. */
  inicioDeUso: Dia;
  atendeFeriado: boolean;
  expedientes: LinhaDoExpediente[];
  bloqueios: { inicio: Date; fim: Date; criadoEm: Date }[];
  horarios: HorarioLido[];
}

/** Os instantes viram minutos corridos e inteiros, para somar dias sem caso especial. */
const minuto = (d: Date) => Math.floor(d.getTime() / 60_000);
const faixa = (h: { inicio: Date; fim: Date }): Faixa => ({
  de: minuto(h.inicio),
  ate: minuto(h.fim),
});

const atendido = (h: HorarioLido, agora: Date) =>
  h.status === 'AGENDADO' && h.fim <= agora;

/**
 * Fechar o dia que já começou vale dali em diante, depois de quem estava sendo
 * atendido: o que já foi trabalhado continua na conta.
 */
function fechado(c: Conta): Faixa[] {
  return c.bloqueios.map(({ inicio, fim, criadoEm }) => {
    if (criadoEm <= inicio) return faixa({ inicio, fim });
    const andamento = c.horarios.find(
      (h) => h.status === 'AGENDADO' && h.inicio < criadoEm && h.fim > criadoEm,
    );
    return faixa({ inicio: andamento?.fim ?? criadoEm, fim });
  });
}

/** O expediente de um período, sem bloqueio nem feriado em que não se atende. */
function disponivel(c: Conta, de: Dia, ate: Dia, limite: Date): Faixa[] {
  const dias: Faixa[] = [];
  const primeiro = de > c.inicioDeUso ? de : c.inicioDeUso;
  for (let dia = primeiro; dia <= ate; dia = somarDias(dia, 1)) {
    if (!c.atendeFeriado && feriado(dia)) continue;
    for (const f of faixasDoDia(c.expedientes, dia)) {
      dias.push({
        de: minuto(instante(dia, f.de)),
        ate: Math.min(minuto(instante(dia, f.ate)), minuto(limite)),
      });
    }
  }
  return menos(dias, fechado(c));
}

export interface Mes {
  de: Dia;
  ate: Dia;
}

/** "2027-02" vira o primeiro e o último dia. */
export function lerMes(mes: string): Mes {
  const de = `${mes}-01`;
  return { de, ate: somarDias(mesSeguinte(de), -1) };
}
const mesSeguinte = (primeiro: Dia) =>
  `${somarDias(primeiro, 31).slice(0, 7)}-01`;

/** O mês anterior. No mês corrente, só até o mesmo dia e a mesma hora. */
function anterior({ de }: Mes, agora: Date) {
  const mes = lerMes(somarDias(de, -1).slice(0, 7));
  const hoje = noBrasil(agora);
  if (hoje.dia >= mesSeguinte(de)) {
    return { ...mes, limite: instante(somarDias(mes.ate, 1), 0) };
  }
  const mesmoDia = `${mes.de.slice(0, 8)}${hoje.dia.slice(8)}`;
  return mesmoDia > mes.ate
    ? { ...mes, limite: instante(mes.ate, DIA_MIN) }
    : { ...mes, ate: mesmoDia, limite: instante(mesmoDia, hoje.min) };
}

function ocupacaoEntre(c: Conta, de: Dia, ate: Dia, limite: Date) {
  // Quem está sendo atendido agora ainda não entra, nem o tempo dele
  const andamento = c.horarios.find(
    (h) => h.status === 'AGENDADO' && h.inicio < limite && h.fim > limite,
  );
  const aberto = disponivel(
    c,
    de,
    ate,
    andamento && +limite === +c.agora ? andamento.inicio : limite,
  );
  const ocupado = comum(
    aberto,
    c.horarios.filter((h) => atendido(h, c.agora)).map(faixa),
  );
  return { disponivelMin: total(aberto), ocupadoMin: total(ocupado) };
}

export function ocupacao(c: Conta, mes: Mes) {
  const atual = ocupacaoEntre(c, mes.de, mes.ate, c.agora);
  const outro = anterior(mes, c.agora);
  const antes =
    c.inicioDeUso <= outro.de
      ? ocupacaoEntre(c, outro.de, outro.ate, outro.limite)
      : null;
  const parte = (o: { disponivelMin: number; ocupadoMin: number }) =>
    o.disponivelMin ? (100 * o.ocupadoMin) / o.disponivelMin : null;
  const agora = parte(atual);
  const passado = antes && parte(antes);
  return {
    ...atual,
    porcento: agora === null ? null : arredondar(agora),
    pontos:
      agora === null || passado === null ? null : arredondar(agora - passado),
  };
}

const arredondar = (n: number) => Math.round(n * 10) / 10;

const SEMANAS = 8;
const MINIMO_DE_SEMANAS = 4;
export const TURNOS = ['MANHA', 'TARDE', 'NOITE'] as const;
const LIMITES = [0, 12 * 60, 18 * 60, DIA_MIN];

/** Onde a agenda mais fica livre, nas últimas 8 semanas completas. */
export function maisVazios(c: Conta) {
  const fim = segundaDe(noBrasil(c.agora).dia);
  // A semana em que a pessoa começou só conta se foi inteira
  const primeira = segundaDe(somarDias(c.inicioDeUso, 6));
  const oitava = somarDias(fim, -7 * SEMANAS);
  const de = primeira > oitava ? primeira : oitava;
  if (diasEntre(de, fim) < 7 * MINIMO_DE_SEMANAS) {
    return {
      lista: [],
      aPartirDe: somarDias(primeira, 7 * MINIMO_DE_SEMANAS),
    };
  }

  const aberto = disponivel(c, de, somarDias(fim, -1), c.agora);
  const livre = menos(
    aberto,
    c.horarios.filter((h) => atendido(h, c.agora)).map(faixa),
  );
  const celas = new Map<
    string,
    {
      diaSemana: number;
      turno: (typeof TURNOS)[number];
      vezes: number;
      disponivelMin: number;
      livreMin: number;
    }
  >();
  for (let dia = de; dia < fim; dia = somarDias(dia, 1)) {
    TURNOS.forEach((turno, i) => {
      const parte = [
        {
          de: minuto(instante(dia, LIMITES[i])),
          ate: minuto(instante(dia, LIMITES[i + 1])),
        },
      ];
      const disponivelMin = total(comum(aberto, parte));
      if (!disponivelMin) return;
      const diaSemana = diaDaSemana(dia);
      const chave = `${diaSemana} ${turno}`;
      const cela = celas.get(chave) ?? {
        diaSemana,
        turno,
        vezes: 0,
        disponivelMin: 0,
        livreMin: 0,
      };
      cela.vezes++;
      cela.disponivelMin += disponivelMin;
      cela.livreMin += total(comum(livre, parte));
      celas.set(chave, cela);
    });
  }
  const lista = [...celas.values()]
    .filter((x) => x.vezes >= 4 && x.livreMin > 0)
    .map(({ diaSemana, turno, disponivelMin, livreMin }) => ({
      diaSemana,
      turno,
      livreMin,
      porcento: arredondar((100 * livreMin) / disponivelMin),
    }))
    .sort(
      (a, b) =>
        b.porcento - a.porcento ||
        b.livreMin - a.livreMin ||
        ((a.diaSemana + 6) % 7) - ((b.diaSemana + 6) % 7),
    )
    .slice(0, 3);
  return { lista, aPartirDe: null };
}

const noMes = ({ inicio }: HorarioLido, { de, ate }: Mes) => {
  const { dia } = noBrasil(inicio);
  return de <= dia && dia <= ate;
};

/**
 * O tempo que ficou vazio por falta ou desmarcação. A mesma hora nunca conta
 * duas vezes, e o valor é proporcional à parte que ninguém ocupou.
 */
export function perdas(c: Conta, mes: Mes) {
  const passados = c.horarios.filter((h) => h.fim <= c.agora);
  const usados = passados.filter((h) => atendido(h, c.agora)).map(faixa);
  const faltas = passados.filter((h) => h.status === 'FALTOU');

  const somar = (
    linhas: HorarioLido[],
    aberto: Faixa[] | null,
    tomado: Faixa[],
  ) => {
    let ocupado = unir(tomado);
    const soma = { quantos: 0, minutos: 0, centavos: 0, semPreco: 0 };
    for (const h of linhas) {
      const inteiro = faixa(h);
      const vazio = menos(
        aberto ? comum([inteiro], aberto) : [inteiro],
        ocupado,
      );
      ocupado = unir([...ocupado, ...vazio]);
      const minutos = total(vazio);
      if (!minutos) continue;
      soma.quantos++;
      soma.minutos += minutos;
      if (h.precoCentavos === null) soma.semPreco++;
      else {
        soma.centavos += Math.round(
          (h.precoCentavos * minutos) / (inteiro.ate - inteiro.de),
        );
      }
    }
    return soma;
  };

  return {
    faltas: somar(
      faltas.filter((h) => noMes(h, mes)),
      null,
      usados,
    ),
    desmarcados: somar(
      passados
        .filter(
          (h) =>
            h.status === 'CANCELADO' &&
            h.canceladoPor === 'CLIENTE' &&
            noMes(h, mes),
        )
        // Dois no mesmo lugar: vale o último, que deixou a vaga vazia
        .sort((a, b) => +(b.canceladoEm ?? 0) - +(a.canceladoEm ?? 0)),
      disponivel(c, mes.de, mes.ate, c.agora),
      [...usados, ...faltas.map(faixa)],
    ),
  };
}

function agrupar(
  linhas: HorarioLido[],
  por: (h: HorarioLido) => { id: string; nome: string },
) {
  const grupos = new Map<
    string,
    {
      id: string;
      nome: string;
      vezes: number;
      centavos: number;
      semPreco: number;
    }
  >();
  for (const h of linhas) {
    const { id, nome } = por(h);
    const g = grupos.get(id) ?? {
      id,
      nome,
      vezes: 0,
      centavos: 0,
      semPreco: 0,
    };
    g.vezes++;
    if (h.precoCentavos === null) g.semPreco++;
    else g.centavos += h.precoCentavos;
    grupos.set(id, g);
  }
  return [...grupos.values()].sort(
    (a, b) =>
      b.centavos - a.centavos ||
      b.vezes - a.vezes ||
      a.nome.localeCompare(b.nome, 'pt-BR') ||
      (a.id < b.id ? -1 : 1),
  );
}

export function porClienteEServico(c: Conta, mes: Mes) {
  const doMes = c.horarios.filter((h) => atendido(h, c.agora) && noMes(h, mes));
  return {
    atendidos: doMes.length,
    melhores: agrupar(doMes, (h) => h.cliente).slice(0, 5),
    servicos: agrupar(doMes, (h) => h.servico),
  };
}
