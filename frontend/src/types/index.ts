export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: number;
    message: string;
    /** Nos 409, o que impediu, como "OCUPADO". */
    motivo?: string;
    dados?: Record<string, unknown>;
    details?: Array<{
      field: string;
      errors: string[];
    }>;
  };
  timestamp: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  /** Aparece no link do cliente. Pode ficar sem. */
  whatsappNumber: string | null;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  user: User;
}

export interface User {
  id: string;
  name: string;
  email: string;
  whatsappNumber: string | null;
  atendeFeriado?: boolean;
  createdAt: string;
}

export type StatusHorario =
  | "AGENDADO"
  | "SUSPENSO"
  | "RESERVADO"
  | "CANCELADO"
  | "FALTOU";

export interface Horario {
  id: string;
  /** Como "2027-01-15" e "14:00", no fuso de São Paulo. */
  dia: string;
  hora: string;
  duracaoMin: number;
  status: StatusHorario;
  precoCentavos: number | null;
  conflitoAntigo: boolean;
  cliente: { id: string; nome: string; telefone: string | null };
  servico: { id: string; nome: string };
  /** O plano que está cuidando deste horário. */
  planoId: string | null;
  /** Quando faz parte de um cliente fixo. "dia" é o que a regra previa. */
  serie: { id: string; dia: string; intervaloSemanas: number } | null;
}

/** Um horário que se repete. */
export interface Serie {
  id: string;
  cliente: { id: string; nome: string };
  servico: { id: string; nome: string };
  /** 0 domingo a 6 sábado */
  diaSemana: number;
  hora: string;
  duracaoMin: number;
  intervaloSemanas: number;
  proximo: { dia: string; hora: string; serieDia: string } | null;
  /** Datas que não viraram horário e que ninguém resolveu. */
  pulos: Pulo[];
}

export interface Pulo {
  id: string;
  dia: string;
  hora: string;
  motivo: "FERIADO" | "BLOQUEIO" | "CONFLITO";
}

export interface SimulacaoDaSerie {
  datas: {
    dia: string;
    situacao: "OK" | Pulo["motivo"];
    /** Outra hora livre no mesmo dia. */
    alternativa: string | null;
  }[];
  foraDoExpediente: boolean;
}

export type ViewMode = "day" | "week" | "month";

export interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
}

export interface Cliente {
  id: string;
  nome: string;
  telefone: string | null;
  arquivado: boolean;
}

export interface ClienteDaLista extends Cliente {
  /** Como "2026-12-18" */
  ultimaVisita: string | null;
  /** Como "2027-01-15 14:00" */
  proximo: string | null;
}

export interface ClienteAberto extends Cliente {
  horarios: Horario[];
}

export interface Servico {
  id: string;
  nome: string;
  duracaoMin: number;
  precoCentavos: number | null;
  arquivado: boolean;
}

export interface Faixa {
  de: string;
  ate: string;
}

export interface DiaDeTrabalho {
  /** 0 domingo a 6 sábado */
  diaSemana: number;
  faixas: Faixa[];
}

export interface VersaoDoExpediente {
  valeDesde: string;
  dias: DiaDeTrabalho[];
}

export interface Expediente {
  atual: VersaoDoExpediente;
  futura: VersaoDoExpediente | null;
}

export interface Mudanca {
  em: string;
  autor: "PROFISSIONAL" | "CLIENTE" | "SISTEMA";
  acao: string;
  de: { dia: string; hora: string; servico: string | null } | null;
  para: { dia: string; hora: string; servico: string | null } | null;
}

export interface HorarioAberto extends Horario {
  historico: Mudanca[];
}

export interface Motivo {
  codigo: string;
  texto: string;
  contra: boolean;
}

/** Um lugar sugerido na agenda. */
export interface Opcao {
  dia: string;
  hora: string;
  motivos: Motivo[];
}

export interface Sugestoes {
  opcoes: Opcao[];
  /** Até que dia se procurou. */
  ate: string;
}

export interface Candidato {
  horarioId: string;
  cliente: { id: string; nome: string; telefone: string | null };
  servico: { id: string; nome: string };
  de: { dia: string; hora: string };
  para: { dia: string; hora: string };
  motivos: Motivo[];
  mensagem: string;
}

export interface Adiantamentos {
  vaga: { dia: string; de: string; ate: string } | null;
  candidatos: Candidato[];
}

export interface ItemDoPlano {
  horario: Horario;
  para: Opcao | null;
  semVaga: Motivo | null;
  outras: Opcao[];
}

export interface Simulacao {
  dia: string;
  de: string;
  ate: string;
  itens: ItemDoPlano[];
  /** Quem perde a vaga reservada se o período for bloqueado. */
  reservasPerdidas: string[];
}

export type StatusProposta =
  | "AGUARDANDO"
  | "ACEITA"
  | "RECUSADA"
  | "VENCIDA"
  | "SEM_VAGA"
  | "RESOLVIDA";

export interface Proposta {
  id: string;
  horarioId: string;
  status: StatusProposta;
  cliente: { id: string; nome: string; telefone: string | null };
  servico: { id: string; nome: string };
  duracaoMin: number;
  de: { dia: string; hora: string };
  para: { dia: string; hora: string } | null;
  escolheuOutro: boolean;
  motivos: Motivo[];
  venceEm: string | null;
  abertaEm: string | null;
  mensagem: { texto: string; token: string } | null;
}

export interface PlanoAberto {
  id: string;
  dia: string;
  de: string;
  ate: string;
  propostas: Proposta[];
}

export interface Bloqueio {
  id: string;
  dia: string;
  de: string;
  ate: string;
  motivo: string | null;
  planoId: string | null;
}

export interface LugarDoConvite {
  dia: string;
  hora: string;
}

/** O que o link do cliente mostra. */
export interface ConviteAberto {
  estado: StatusProposta;
  quem: string;
  whatsapp: string | null;
  servico: string;
  duracaoMin: number;
  antes: LugarDoConvite;
  lugar: LugarDoConvite | null;
  venceEm: string | null;
  opcoes: LugarDoConvite[];
}

export type Turno = "MANHA" | "TARDE" | "NOITE";

export interface Perda {
  quantos: number;
  minutos: number;
  centavos: number;
  semPreco: number;
}

/** Quantas vezes e quanto, por cliente ou por serviço. */
export interface Grupo {
  id: string;
  nome: string;
  vezes: number;
  centavos: number;
  semPreco: number;
}

/** Só o que já passou, em um mês. */
export interface Numeros {
  mes: string;
  /** O primeiro mês com algo a contar. */
  desde: string;
  atendidos: number;
  ocupacao: {
    porcento: number | null;
    pontos: number | null;
    ocupadoMin: number;
    disponivelMin: number;
  };
  vazios: {
    lista: {
      diaSemana: number;
      turno: Turno;
      porcento: number;
      livreMin: number;
    }[];
    aPartirDe: string | null;
  };
  perdas: { faltas: Perda; desmarcados: Perda };
  melhores: Grupo[];
  servicos: Grupo[];
}

export interface Sumidos {
  total: number;
  lista: {
    id: string;
    nome: string;
    telefone: string | null;
    /** O da última visita. */
    servicoId: string;
    ultimaVisita: string;
    aCada: number;
    semVir: number;
    mensagem: string;
  }[];
}
