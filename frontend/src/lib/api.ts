import axios, { AxiosInstance, AxiosResponse } from "axios";
import {
  Adiantamentos,
  ApiResponse,
  RegisterData,
  LoginData,
  AuthResponse,
  User,
  Cliente,
  ClienteAberto,
  ClienteDaLista,
  DiaDeTrabalho,
  Expediente,
  Horario,
  HorarioAberto,
  Servico,
  Sugestoes,
} from "@/types";

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000",
      // A hospedagem gratuita pode levar mais de 40 s para acordar
      timeout: 60_000,
      headers: {
        "Content-Type": "application/json",
      },
    });

    this.client.interceptors.request.use((config) => {
      const token = localStorage.getItem("token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          const token = localStorage.getItem("token");
          if (token && !window.location.pathname.includes("/auth/login")) {
            localStorage.removeItem("token");
            window.location.href = "/auth/login?sessao=vencida";
          }
        }
        return Promise.reject(error);
      },
    );
  }

  async register(data: RegisterData): Promise<ApiResponse<User>> {
    const response: AxiosResponse<ApiResponse<User>> = await this.client.post(
      "/auth/register",
      data,
    );
    return response.data;
  }

  async login(data: LoginData): Promise<ApiResponse<AuthResponse>> {
    const response: AxiosResponse<ApiResponse<AuthResponse>> =
      await this.client.post("/auth/login", data);
    return response.data;
  }

  private async pedir<T>(
    method: "get" | "post" | "put" | "patch" | "delete",
    url: string,
    data?: object,
  ): Promise<T> {
    const response = await this.client.request<{ data: T }>({
      method,
      url,
      ...(method === "get" ? { params: data } : { data }),
    });
    return response.data.data;
  }

  /** Os horários de um período, com o primeiro e o último dia incluídos. */
  getHorarios = (de: string, ate: string) =>
    this.pedir<Horario[]>("get", "/horarios", { de, ate });

  getHorario = (id: string) =>
    this.pedir<HorarioAberto>("get", `/horarios/${id}`);
  marcar = (dados: Lugar & { clienteId: string; servicoId: string }) =>
    this.pedir<Horario>("post", "/horarios", dados);
  mudarHorario = (id: string, dados: Partial<Lugar> & { servicoId?: string }) =>
    this.pedir<Horario>("patch", `/horarios/${id}`, dados);
  desmarcar = (id: string, quem: "CLIENTE" | "PROFISSIONAL") =>
    this.pedir<Horario>("post", `/horarios/${id}/cancelamento`, { quem });
  faltou = (id: string) =>
    this.pedir<Horario>("put", `/horarios/${id}/falta`);
  desfazerFalta = (id: string) =>
    this.pedir<Horario>("delete", `/horarios/${id}/falta`);

  getSugestoes = (dados: {
    clienteId: string;
    servicoId: string;
    aPartirDe: string;
  }) =>
    this.pedir<Sugestoes>("get", `/sugestoes?${new URLSearchParams(dados)}`);

  getAdiantamentos = (dados: {
    dia: string;
    de: string;
    ate: string;
    menosCliente: string;
  }) =>
    this.pedir<Adiantamentos>(
      "get",
      `/adiantamentos?${new URLSearchParams(dados)}`,
    );

  getClientes = (arquivados = false) =>
    this.pedir<ClienteDaLista[]>("get", "/clientes", { arquivados });
  getCliente = (id: string) =>
    this.pedir<ClienteAberto>("get", `/clientes/${id}`);
  criarCliente = (dados: DadosDoCliente) =>
    this.pedir<Cliente>("post", "/clientes", dados);
  mudarCliente = (
    id: string,
    dados: Partial<DadosDoCliente> & { arquivado?: boolean },
  ) => this.pedir<Cliente>("patch", `/clientes/${id}`, dados);
  juntarClientes = (id: string, outroId: string) =>
    this.pedir<Cliente & { horariosMovidos: number }>(
      "post",
      `/clientes/${id}/juncao`,
      { outroId },
    );

  getServicos = () => this.pedir<Servico[]>("get", "/servicos");
  criarServico = (dados: DadosDoServico) =>
    this.pedir<Servico>("post", "/servicos", dados);
  mudarServico = (
    id: string,
    dados: Partial<DadosDoServico> & { arquivado?: boolean },
  ) => this.pedir<Servico>("patch", `/servicos/${id}`, dados);

  getExpediente = () => this.pedir<Expediente>("get", "/expediente");
  mudarExpediente = (valeDesde: string, dias: DiaDeTrabalho[]) =>
    this.pedir<Expediente & { ficaramFora: Horario[] }>("put", "/expediente", {
      valeDesde,
      dias,
    });

  getPerfil = () => this.pedir<User>("get", "/user/profile");
  mudarPerfil = (
    dados: Partial<Pick<User, "name" | "whatsappNumber" | "atendeFeriado">>,
  ) => this.pedir<User>("patch", "/user/profile", dados);
}

/** Onde e por quanto tempo. "mesmoAssim" libera fora do expediente, bloqueio e feriado. */
export interface Lugar {
  dia: string;
  hora: string;
  duracaoMin?: number;
  mesmoAssim?: boolean;
}

export type DadosDoCliente = Pick<Cliente, "nome" | "telefone">;
export type DadosDoServico = Omit<Servico, "id" | "arquivado">;

export const apiClient = new ApiClient();
