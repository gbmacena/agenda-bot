import { HorarioSaida } from '../horarios/horarios.saida';

export class ClienteSaida {
  id!: string;
  /** @example "Paula Andrade" */
  nome!: string;
  /** @example "5583988120417" */
  telefone!: string | null;
  arquivado!: boolean;
}

export class ClienteDaListaSaida extends ClienteSaida {
  /**
   * Dia do último atendimento
   * @example "2026-12-18"
   */
  ultimaVisita!: string | null;
  /** O próximo horário marcado, como "2027-01-15 14:00" */
  proximo!: string | null;
}

export class ClienteAbertoSaida extends ClienteSaida {
  /** Os 50 mais recentes, do mais novo ao mais antigo */
  horarios!: HorarioSaida[];
}

export class JuncaoSaida extends ClienteSaida {
  /** Quantos horários passaram para este cadastro */
  horariosMovidos!: number;
}
