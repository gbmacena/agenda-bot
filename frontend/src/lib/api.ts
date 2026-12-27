import axios, { AxiosInstance, AxiosResponse } from "axios";
import {
  ApiResponse,
  RegisterData,
  LoginData,
  AuthResponse,
  User,
  Schedule,
  CreateScheduleData,
  AvailableTime,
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

  async connectWhatsApp(
    phoneNumber: string,
  ): Promise<ApiResponse<{ message: string }>> {
    const response: AxiosResponse<ApiResponse<{ message: string }>> =
      await this.client.post("/auth/whatsapp/connect", { phoneNumber });
    return response.data;
  }

  async getProfile(): Promise<ApiResponse<User>> {
    const response: AxiosResponse<ApiResponse<User>> =
      await this.client.get("/user/profile");
    return response.data;
  }

  async updateWhatsapp(whatsappNumber: string): Promise<ApiResponse<User>> {
    const response: AxiosResponse<ApiResponse<User>> = await this.client.put(
      "/user/whatsapp",
      { whatsappNumber },
    );
    return response.data;
  }

  async getSchedules(): Promise<ApiResponse<Schedule[]>> {
    const response: AxiosResponse<ApiResponse<Schedule[]>> =
      await this.client.get("/schedule");
    return response.data;
  }

  async createSchedule(
    data: CreateScheduleData,
  ): Promise<ApiResponse<Schedule>> {
    const response: AxiosResponse<ApiResponse<Schedule>> =
      await this.client.post("/schedule", data);
    return response.data;
  }

  async getAvailableTimes(date: string): Promise<ApiResponse<AvailableTime[]>> {
    const response: AxiosResponse<ApiResponse<AvailableTime[]>> =
      await this.client.get(`/schedule/available/${date}`);
    return response.data;
  }

  async cancelSchedule(scheduleId: string): Promise<ApiResponse<void>> {
    const response: AxiosResponse<ApiResponse<void>> = await this.client.delete(
      `/schedule/${scheduleId}`,
    );
    return response.data;
  }
}

export const apiClient = new ApiClient();
