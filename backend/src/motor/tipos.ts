import type { Dia } from '../common/datas';
import type { Faixa } from '../expediente/expediente';

/**
 * O que existe na beirada de uma faixa livre: o começo do horário vizinho, em
 * minutos, a ponta do expediente, ou outra coisa (pausa, bloqueio, agora).
 */
export type Beirada = number | 'EXPEDIENTE' | null;

export interface Livre extends Faixa {
  antes: Beirada;
  depois: Beirada;
}

export interface Agenda {
  /** Já sem ocupados, bloqueios, feriados e passado. */
  livres: ReadonlyMap<Dia, readonly Livre[]>;
  /** A menor duração entre os serviços ativos. Sobra menor que ela é inútil. */
  menorServico: number;
}

export interface Pedido {
  id: string;
  clienteId: string;
  nome: string;
  duracao: number;
  /**
   * De onde vem o dia e a hora de referência. MARCAR: do dia desejado e do
   * hábito. MOVER: do horário que já existe. DESEJADO: do lugar que se tentou.
   */
  tipo: 'MARCAR' | 'MOVER' | 'DESEJADO';
  dia: Dia;
  min?: number;
  /** 0 domingo a 6 sábado */
  diaSemanaHabitual?: number;
  fixo?: boolean;
  semTelefone?: boolean;
  /** Dias em que esta pessoa já tem outro horário. Nunca dois no mesmo dia. */
  diasOcupados?: ReadonlySet<Dia>;
}

/** Um lugar possível, com a conta feita. */
export interface Opcao extends Faixa {
  dia: Dia;
  /** O que o lugar faz com o dia mais o que custa para a pessoa. */
  custo: number;
  /** Só a parte da pessoa: não muda com o resto da agenda. */
  pessoa: number;
  dias: number;
  minutos: number;
}

export interface Motivo {
  codigo: string;
  texto: string;
  contra: boolean;
}

export interface Sugestao extends Opcao {
  pedidoId: string;
  motivos: Motivo[];
}
