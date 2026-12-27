export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: number;
    message: string;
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

export interface Schedule {
  id: string;
  userId: string;
  clientName: string;
  service: string | null;
  date: string;
  startTime: string;
  endTime: string;
  duration: number | null;
  status?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateScheduleData {
  clientName: string;
  phoneNumber: string;
  service: string;
  date: string;
  time: string;
  duration: number;
}

export interface AvailableTime {
  time: string;
  available: boolean;
}

export type ViewMode = "day" | "week" | "month";

export interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
}

export interface ScheduleFilters {
  status?: string;
  service?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
}
