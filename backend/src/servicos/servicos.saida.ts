export class ServicoSaida {
  id!: string;
  /** @example "Retorno" */
  nome!: string;
  /** @example 45 */
  duracaoMin!: number;
  /** @example 9000 */
  precoCentavos!: number | null;
  arquivado!: boolean;
}
