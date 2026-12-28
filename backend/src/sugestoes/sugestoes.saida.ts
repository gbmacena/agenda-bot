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
