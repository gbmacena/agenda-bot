import { Injectable } from '@nestjs/common';
import { IMessageProvider } from './types';
import { MESSAGES } from './messages';

@Injectable()
export class MessageProvider implements IMessageProvider {
  getWelcomeMessage(): string {
    return MESSAGES.WELCOME;
  }

  getMainMenu(): string {
    return MESSAGES.MAIN_MENU;
  }

  getInvalidOption(): string {
    return MESSAGES.INVALID_OPTION;
  }

  getRequestClientName(): string {
    return MESSAGES.REQUEST_CLIENT_NAME;
  }

  getRequestService(): string {
    return MESSAGES.REQUEST_SERVICE;
  }

  getRequestDate(): string {
    return MESSAGES.REQUEST_DATE;
  }

  getInvalidDate(): string {
    return MESSAGES.INVALID_DATE;
  }

  getRequestTime(): string {
    return MESSAGES.REQUEST_TIME;
  }

  getInvalidTime(): string {
    return MESSAGES.INVALID_TIME;
  }

  getRequestDuration(): string {
    return MESSAGES.REQUEST_DURATION;
  }

  getInvalidDuration(): string {
    return MESSAGES.INVALID_DURATION;
  }

  getDurationTooLong(): string {
    return MESSAGES.DURATION_TOO_LONG;
  }

  getConfirmationMessage(data: {
    clientName: string;
    phoneNumber: string;
    service: string;
    date: string;
    time: string;
    duration: number;
  }): string {
    return MESSAGES.CONFIRMATION(data);
  }

  getScheduleCreated(): string {
    return MESSAGES.SCHEDULE_CREATED;
  }

  getScheduleFailed(): string {
    return MESSAGES.SCHEDULE_FAILED;
  }

  getViewSchedulesMenu(): string {
    return MESSAGES.VIEW_SCHEDULES_MENU;
  }

  getNoSchedulesFound(): string {
    return MESSAGES.NO_SCHEDULES_FOUND;
  }

  getSchedulesList(
    schedules: Array<{
      id: string;
      clientName: string;
      service: string;
      date: string;
      time: string;
      duration: number;
    }>,
  ): string {
    return MESSAGES.SCHEDULES_LIST(schedules);
  }

  getSchedulesListWithId(
    schedules: Array<{
      id: string;
      clientName: string;
      service: string;
      date: string;
      time: string;
      duration: number;
    }>,
  ): string {
    return MESSAGES.SCHEDULES_LIST_WITH_ID(schedules);
  }

  getRequestScheduleId(): string {
    return MESSAGES.REQUEST_SCHEDULE_ID;
  }

  getInvalidScheduleId(): string {
    return MESSAGES.INVALID_SCHEDULE_ID;
  }

  getScheduleCancelled(): string {
    return MESSAGES.SCHEDULE_CANCELLED;
  }

  getScheduleNotFound(): string {
    return MESSAGES.SCHEDULE_NOT_FOUND;
  }

  getCancelFailed(): string {
    return MESSAGES.CANCEL_FAILED;
  }

  getBackToMainMenu(): string {
    return MESSAGES.BACK_TO_MAIN_MENU;
  }

  getGoodbye(): string {
    return MESSAGES.GOODBYE;
  }

  getErrorMessage(): string {
    return MESSAGES.ERROR;
  }

  getInvalidName(): string {
    return MESSAGES.INVALID_NAME;
  }

  getInvalidService(): string {
    return MESSAGES.INVALID_SERVICE;
  }

  getDateNotFuture(): string {
    return MESSAGES.DATE_NOT_FUTURE;
  }

  getTimeNotBusinessHours(): string {
    return MESSAGES.TIME_NOT_BUSINESS_HOURS;
  }

  getTimeAlreadyPassed(): string {
    return MESSAGES.TIME_ALREADY_PASSED;
  }

  getScheduleConflict(): string {
    return MESSAGES.SCHEDULE_CONFLICT;
  }
}
