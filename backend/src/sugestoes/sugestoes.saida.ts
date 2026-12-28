import { QuemSaida } from '../horarios/horarios.saida';
import { emHora } from '../common/datas';
import type { Motivo } from '../motor/tipos';

export class MotivoSaida {
  /** @example "ENCOSTA" */
  codigo!: string;
  /** @example "Encosta no horário das 14:00, sem deixar buraco" */
  texto!: string;
  /** Um ponto fraco do lugar, e não uma vantagem */
  contra!: boolean;
}

export class OpcaoSaida {
  /** @example "2027-01-15" */
  dia!: string;
  /** @example "14:00" */
  hora!: string;
  motivos!: MotivoSaida[];
}

export class SugestoesSaida {
  /** Até que dia se procurou */
  ate!: string;
  /** Até três, da melhor para a pior */
  opcoes!: OpcaoSaida[];
}

export const mostrarOpcao = (o: {
  dia: string;
  de: number;
  motivos: Motivo[];
}): OpcaoSaida => ({ dia: o.dia, hora: emHora(o.de), motivos: o.motivos });

export class LugarSaida {
  /** @example "2027-01-14" */
  dia!: string;
  /** @example "14:00" */
  hora!: string;
}

export class CandidatoSaida {
  horarioId!: string;
  cliente!: QuemSaida & { telefone: string | null };
  servico!: QuemSaida;
  /** Onde está hoje */
  de!: LugarSaida;
  /** Para onde viria */
  para!: LugarSaida;
  motivos!: MotivoSaida[];
  /** Pronta para o profissional enviar. O sistema não envia nada */
  mensagem!: string;
}

export class VagaSaida {
  dia!: string;
  de!: string;
  ate!: string;
}

export class AdiantamentosSaida {
  /** O espaço livre inteiro. Nulo quando já foi ocupado ou passou */
  vaga!: VagaSaida | null;
  /** Até cinco, do melhor para o pior */
  candidatos!: CandidatoSaida[];
}
