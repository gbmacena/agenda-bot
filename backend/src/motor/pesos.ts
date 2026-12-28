/**
 * Quanto cada coisa pesa na escolha de um horário. Custo menor é melhor.
 *
 * São um ponto de partida defensável, não uma verdade medida. Lendo assim:
 * evitar um buraco inútil vale esperar 6 dias, mas não 7.
 */
export const PESOS = {
  /** Por faixa livre do dia onde não cabe nem o menor serviço */
  INUTIL: 20,
  /** Por faixa livre do dia onde ainda cabe algum serviço */
  UTIL: 4,
  /** Por dia de distância da referência */
  DIA: 3,
  /** Por 30 minutos completos de distância da hora de referência */
  HORA: 1,
  HORA_NO_MAXIMO: 12,
  /** Mudou entre manhã, tarde e noite. Só ao mover */
  TURNO: 8,
  /** Fora do dia da semana em que a pessoa costuma vir. Só ao marcar */
  FORA_DA_SEMANA: 6,
  /** Mexer com cliente fixo */
  FIXO: 10,
  /** Quem não tem telefone é mais difícil de chamar */
  SEM_TELEFONE: 20,
} as const;
