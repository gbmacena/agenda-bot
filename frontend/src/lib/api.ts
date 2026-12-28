import axios, { AxiosInstance, AxiosResponse } from "axios";
import {
  Adiantamentos,
  ApiResponse,
  Bloqueio,
  RegisterData,
  LoginData,
  AuthResponse,
  User,
  Cliente,
  ClienteAberto,
  ClienteDaLista,
  ConviteAberto,
  DiaDeTrabalho,
  Expediente,
  Horario,
  HorarioAberto,
  LugarDoConvite,
  Numeros,
  Opcao,
  PlanoAberto,
  Serie,
  Simulacao,
  SimulacaoDaSerie,
  Servico,
  Sugestoes,
  Sumidos,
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

  getSeries = (clienteId: string) =>
    this.pedir<Serie[]>("get", "/series", { clienteId });
  /** Completa as datas dos fixos e devolve quem tem data a resolver. */
  completarSeries = () => this.pedir<Serie[]>("post", "/series/geracao");
  simularSerie = (dados: DadosDaSerie) =>
    this.pedir<SimulacaoDaSerie>("post", "/series/simulacao", dados);
  criarSerie = (
    dados: DadosDaSerie & {
      mesmoAssim: boolean;
      escolhas: { dia: string; hora: string }[];
    },
  ) => this.pedir<Serie>("post", "/series", dados);
  mudarSerie = (
    id: string,
    dados: Partial<Lugar> & {
      horarioId: string;
      servicoId?: string;
      intervaloSemanas?: number;
    },
  ) =>
    this.pedir<Serie & { mantidos: string[] }>(
      "post",
      `/series/${id}/mudanca`,
      dados,
    );
  encerrarSerie = (
    id: string,
    quem: "CLIENTE" | "PROFISSIONAL",
    horarioId?: string,
  ) =>
    this.pedir<Serie>("post", `/series/${id}/encerramento`, { quem, horarioId });
  resolverPulo = (id: string) =>
    this.pedir<Serie>("put", `/series/pulos/${id}/resolvido`);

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

  simularPlano = (dados: Periodo & { fixados: Item[] }) =>
    this.pedir<Simulacao>("post", "/planos/simulacao", dados);
  criarPlano = (dados: Periodo & { itens: Item[] }) =>
    this.pedir<PlanoAberto>("post", "/planos", dados);
  getPlanosAbertos = () =>
    this.pedir<PlanoAberto[]>("get", "/planos?abertos=true");
  getPlano = (id: string) => this.pedir<PlanoAberto>("get", `/planos/${id}`);
  abriuMensagem = (propostaId: string) =>
    this.pedir<PlanoAberto>("post", `/propostas/${propostaId}/mensagem`);
  getOpcoes = (propostaId: string) =>
    this.pedir<Opcao[]>("get", `/propostas/${propostaId}/opcoes`);
  reservar = (propostaId: string, lugar: { dia: string; hora: string }) =>
    this.pedir<PlanoAberto>("post", `/propostas/${propostaId}/reserva`, lugar);

  getConvite = (token: string) =>
    this.pedir<ConviteAberto>("get", `/convites/${encodeURIComponent(token)}`);
  aceitarConvite = (token: string, lugar: LugarDoConvite) =>
    this.pedir<ConviteAberto>("post", `/convites/${token}/aceite`, lugar);
  recusarConvite = (token: string) =>
    this.pedir<ConviteAberto>("post", `/convites/${token}/recusa`);

  getBloqueios = (de: string, ate: string) =>
    this.pedir<Bloqueio[]>("get", `/bloqueios?de=${de}&ate=${ate}`);
  bloquear = (periodo: Periodo) =>
    this.pedir<Bloqueio>("post", "/bloqueios", periodo);
  desbloquear = (id: string) =>
    this.pedir<Bloqueio>("delete", `/bloqueios/${id}`);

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

  /** De um mês, como "2027-01". */
  getNumeros = (mes: string) => this.pedir<Numeros>("get", "/numeros", { mes });
  getSumidos = () => this.pedir<Sumidos>("get", "/numeros/sumidos");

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

/** Sem "de" e "ate", o dia todo. */
export interface Periodo {
  dia: string;
  de?: string;
  ate?: string;
}

interface Item {
  horarioId: string;
  para: { dia: string; hora: string } | null;
}

/** Onde e por quanto tempo. "mesmoAssim" libera tudo, menos lugar ocupado e passado. */
export interface Lugar {
  dia: string;
  hora: string;
  duracaoMin?: number;
  mesmoAssim?: boolean;
}

export interface DadosDaSerie {
  clienteId: string;
  servicoId: string;
  primeiroDia: string;
  hora: string;
  intervaloSemanas: number;
}

export type DadosDoCliente = Pick<Cliente, "nome" | "telefone">;
export type DadosDoServico = Omit<Servico, "id" | "arquivado">;

export const apiClient = new ApiClient();
