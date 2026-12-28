import { HorarioSaida } from '../horarios/horarios.saida';

export class FaixaSaida {
  /** @example "08:00" */
  de!: string;
  /** @example "18:00" */
  ate!: string;
}

export class DiaDeTrabalhoSaida {
  /** 0 domingo a 6 sábado */
  diaSemana!: number;
  faixas!: FaixaSaida[];
}

export class VersaoSaida {
  /** @example "2027-01-18" */
  valeDesde!: string;
  dias!: DiaDeTrabalhoSaida[];
}

export class ExpedienteSaida {
  atual!: VersaoSaida;
  /** A próxima mudança já combinada, se houver */
  futura!: VersaoSaida | null;
}

export class ExpedienteMudadoSaida extends ExpedienteSaida {
  /** Horários já marcados que ficaram fora. Continuam marcados */
  ficaramFora!: HorarioSaida[];
}
