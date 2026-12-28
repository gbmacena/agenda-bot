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
  whatsappNumber: string;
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
}

export type ViewMode = "day" | "week" | "month";

export interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
}
