import axios, { AxiosInstance, AxiosResponse } from "axios";
import {
  ApiResponse,
  RegisterData,
  LoginData,
  AuthResponse,
  User,
  Horario,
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

  /** Os horários de um período, com o primeiro e o último dia incluídos. */
  async getHorarios(de: string, ate: string): Promise<Horario[]> {
    const response = await this.client.get<ApiResponse<Horario[]>>(
      "/horarios",
      { params: { de, ate } },
    );
    return response.data.data ?? [];
  }
}

export const apiClient = new ApiClient();
