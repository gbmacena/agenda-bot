export enum BotStep {
  WELCOME = 'WELCOME',
  MAIN_MENU = 'MAIN_MENU',
  REQUEST_CLIENT_NAME = 'REQUEST_CLIENT_NAME',
  REQUEST_PHONE_NUMBER = 'REQUEST_PHONE_NUMBER',
  REQUEST_SERVICE = 'REQUEST_SERVICE',
  REQUEST_DATE = 'REQUEST_DATE',
  REQUEST_TIME = 'REQUEST_TIME',
  REQUEST_DURATION = 'REQUEST_DURATION',
  CONFIRMATION = 'CONFIRMATION',
  VIEW_SCHEDULES_MENU = 'VIEW_SCHEDULES_MENU',
  CANCEL_SCHEDULE_MENU = 'CANCEL_SCHEDULE_MENU',
  REQUEST_SCHEDULE_ID = 'REQUEST_SCHEDULE_ID',
  WHATSAPP_VERIFICATION = 'WHATSAPP_VERIFICATION',
}

export interface BotResponse {
  step: BotStep;
  message: string;
}

export interface TempData {
  clientName?: string;
  phoneNumber?: string;
  service?: string;
  date?: string;
  time?: string;
  duration?: number;
  schedulesToCancel?: Array<{
    id: string;
    clientName: string;
    service: string;
    date: string;
    time: string;
    duration: number;
  }>;
}

export interface BotSessionData {
  id: string;
  phoneNumber: string;
  step: BotStep;
  tempData: TempData;
}

export interface ScheduleData {
  clientName: string;
  phoneNumber: string;
  service: string;
  date: string;
  time: string;
  duration: number;
}

export interface IMessageProvider {
  getWelcomeMessage(): string;
  getMainMenu(): string;
  getInvalidOption(): string;
  getRequestClientName(): string;
  getRequestService(): string;
  getRequestDate(): string;
  getInvalidDate(): string;
  getRequestTime(): string;
  getInvalidTime(): string;
  getRequestDuration(): string;
  getInvalidDuration(): string;
  getDurationTooLong(): string;
  getConfirmationMessage(data: {
    clientName: string;
    phoneNumber: string;
    service: string;
    date: string;
    time: string;
    duration: number;
  }): string;
  getScheduleCreated(): string;
  getScheduleFailed(): string;
  getViewSchedulesMenu(): string;
  getNoSchedulesFound(): string;
  getSchedulesList(
    schedules: Array<{
      id: string;
      clientName: string;
      service: string;
      date: string;
      time: string;
      duration: number;
    }>,
  ): string;
  getSchedulesListWithId(
    schedules: Array<{
      id: string;
      clientName: string;
      service: string;
      date: string;
      time: string;
      duration: number;
    }>,
  ): string;
  getRequestScheduleId(): string;
  getInvalidScheduleId(): string;
  getScheduleCancelled(): string;
  getScheduleNotFound(): string;
  getCancelFailed(): string;
  getBackToMainMenu(): string;
  getGoodbye(): string;
  getErrorMessage(): string;
  getInvalidName(): string;
  getInvalidService(): string;
  getDateNotFuture(): string;
  getTimeNotBusinessHours(): string;
  getTimeAlreadyPassed(): string;
  getScheduleConflict(): string;
}

export interface IValidationService {
  isValidPhoneNumber(phoneNumber: string): boolean;
  isValidTime(time: string): boolean;
  isBusinessHours(time: string): boolean;
  isValidDate(date: string): boolean;
  isFutureDate(date: string): boolean;
  isPastTime(date: string, time: string): boolean;
  endsSameDay(time: string, duration: number): boolean;
  isValidName(name: string): boolean;
  isValidService(service: string): boolean;
  parseDuration(input: string): number | null;
}

export interface IScheduleService {
  createSchedule(data: {
    clientName: string;
    phoneNumber: string;
    service: string;
    date: string;
    time: string;
    duration: number;
  }): Promise<{ success: boolean; error?: string }>;
  getSchedulesByPhone(phoneNumber: string): Promise<
    Array<{
      id: string;
      clientName: string;
      service: string;
      date: string;
      time: string;
      duration: number;
    }>
  >;
  cancelSchedule(
    scheduleId: string,
    phoneNumber: string,
  ): Promise<{ success: boolean; error?: string }>;
}

export interface IBotProcessor {
  processMessage(
    session: BotSessionData,
    message: string,
  ): Promise<BotResponse>;
}
