export class LugarDoConvite {
  /** @example "2027-01-15" */
  dia!: string;
  /** @example "14:00" */
  hora!: string;
}

/** O que o link mostra. Nunca o nome nem o telefone de cliente algum. */
export class ConviteSaida {
  /** AGUARDANDO, ACEITA, RECUSADA, VENCIDA, SEM_VAGA ou RESOLVIDA */
  estado!: string;
  /** Quem atende */
  quem!: string;
  /** Só dígitos, com 55. Nulo quando não cadastrou */
  whatsapp!: string | null;
  /** @example "Retorno" */
  servico!: string;
  duracaoMin!: number;
  /** O horário que não vai acontecer */
  antes!: LugarDoConvite;
  /** A vaga reservada ou, depois de aceito, o horário marcado */
  lugar!: LugarDoConvite | null;
  venceEm!: Date | null;
  /** Até seis outras vagas, só enquanto se espera a resposta */
  opcoes!: LugarDoConvite[];
}
