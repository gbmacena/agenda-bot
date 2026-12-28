export class OcupacaoSaida {
  /** @example 62.5 */
  porcento!: number | null;
  /** Diferença para o mês anterior. No mês corrente, compara os mesmos dias */
  pontos!: number | null;
  ocupadoMin!: number;
  /** Expediente, menos bloqueios e feriados */
  disponivelMin!: number;
}

export class VazioSaida {
  /** 0 domingo a 6 sábado */
  diaSemana!: number;
  /** MANHA, TARDE ou NOITE */
  turno!: string;
  porcento!: number;
  livreMin!: number;
}

export class VaziosSaida {
  /** Os 3 maiores das últimas 8 semanas completas */
  lista!: VazioSaida[];
  /** Quando ainda não há 4 semanas de uso, o dia em que haverá */
  aPartirDe!: string | null;
}

export class PerdaSaida {
  quantos!: number;
  /** Só a parte da vaga que ficou vazia */
  minutos!: number;
  centavos!: number;
  /** Quantos ficaram fora da soma em reais */
  semPreco!: number;
}

export class PerdasSaida {
  faltas!: PerdaSaida;
  desmarcados!: PerdaSaida;
}

export class GrupoSaida {
  id!: string;
  nome!: string;
  vezes!: number;
  centavos!: number;
  semPreco!: number;
}

export class SumidoSaida {
  id!: string;
  nome!: string;
  telefone!: string | null;
  /** O da última visita */
  servicoId!: string;
  ultimaVisita!: string;
  /** De quantos em quantos dias vinha */
  aCada!: number;
  semVir!: number;
  /** Pronta para o WhatsApp, com até dois horários livres */
  mensagem!: string;
}

export class NumerosSaida {
  /** @example "2027-01" */
  mes!: string;
  /** O primeiro mês com algo a contar */
  desde!: string;
  atendidos!: number;
  ocupacao!: OcupacaoSaida;
  vazios!: VaziosSaida;
  perdas!: PerdasSaida;
  /** Os 5 que mais pagaram. Sem preço nenhum, os que mais vieram */
  melhores!: GrupoSaida[];
  servicos!: GrupoSaida[];
}

export class SumidosSaida {
  total!: number;
  /** Os 10 mais atrasados em relação ao próprio costume */
  lista!: SumidoSaida[];
}
