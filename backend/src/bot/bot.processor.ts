import { Injectable } from '@nestjs/common';
import { BotStep } from './types';
import type {
  IBotProcessor,
  BotSessionData,
  BotResponse,
  ScheduleData,
} from './types';
import { ValidationService } from './validation.service';
import { MessageProvider } from './message.provider';
import { ScheduleService } from './schedule.service';

@Injectable()
export class BotProcessor implements IBotProcessor {
  constructor(
    private readonly validationService: ValidationService,
    private readonly messageProvider: MessageProvider,
    private readonly scheduleService: ScheduleService,
  ) {}

  async processMessage(
    session: BotSessionData,
    message: string,
  ): Promise<BotResponse> {
    try {
      switch (session.step) {
        case BotStep.WELCOME:
          return this.handleWelcome();

        case BotStep.MAIN_MENU:
          return this.handleMainMenu(session, message);

        case BotStep.REQUEST_CLIENT_NAME:
          return this.handleClientName(session, message);

        case BotStep.REQUEST_SERVICE:
          return this.handleService(session, message);

        case BotStep.REQUEST_DATE:
          return this.handleDate(session, message);

        case BotStep.REQUEST_TIME:
          return this.handleTime(session, message);

        case BotStep.REQUEST_DURATION:
          return this.handleDuration(session, message);

        case BotStep.CONFIRMATION:
          return this.handleConfirmation(session, message);

        case BotStep.REQUEST_SCHEDULE_ID:
          return this.handleScheduleId(session, message);

        default:
          return this.createResponse(
            BotStep.WELCOME,
            this.messageProvider.getWelcomeMessage(),
          );
      }
    } catch (error) {
      console.error('❌ Erro no processamento da mensagem:', error);
      return this.createResponse(
        session.step,
        this.messageProvider.getErrorMessage(),
      );
    }
  }

  private handleWelcome(): BotResponse {
    return this.createResponse(
      BotStep.MAIN_MENU,
      this.messageProvider.getMainMenu(),
    );
  }

  private async handleMainMenu(
    session: BotSessionData,
    message: string,
  ): Promise<BotResponse> {
    const option = message.trim();

    switch (option) {
      case '1':
        return this.createResponse(
          BotStep.REQUEST_CLIENT_NAME,
          this.messageProvider.getRequestClientName(),
        );

      case '2': {
        const phoneNumber = session.phoneNumber || '';
        const schedules =
          await this.scheduleService.getSchedulesByPhone(phoneNumber);

        if (schedules.length === 0) {
          return this.createResponse(
            BotStep.MAIN_MENU,
            this.messageProvider.getNoSchedulesFound(),
          );
        } else {
          const schedulesList =
            this.messageProvider.getSchedulesList(schedules);
          return this.createResponse(BotStep.MAIN_MENU, schedulesList);
        }
      }

      case '3': {
        const phoneNumberCancel = session.phoneNumber || '';
        const schedulesCancel =
          await this.scheduleService.getSchedulesByPhone(phoneNumberCancel);

        if (schedulesCancel.length === 0) {
          return this.createResponse(
            BotStep.MAIN_MENU,
            'Você não tem agendamentos para cancelar.',
          );
        } else {
          session.tempData.schedulesToCancel = schedulesCancel;
          const schedulesListCancel =
            this.messageProvider.getSchedulesList(schedulesCancel);
          return this.createResponse(
            BotStep.REQUEST_SCHEDULE_ID,
            schedulesListCancel +
              '\n\nDigite o número do agendamento que deseja cancelar:\n\n💡 Digite "CANCELAR" para voltar ao menu.',
          );
        }
      }

      case '4':
        return this.createResponse(
          BotStep.MAIN_MENU,
          'Funcionalidade em desenvolvimento.',
        );

      case '0':
        return this.createResponse(
          BotStep.WELCOME,
          this.messageProvider.getGoodbye(),
        );

      default:
        return this.createResponse(
          BotStep.MAIN_MENU,
          this.messageProvider.getMainMenu(),
        );
    }
  }

  private handleClientName(
    session: BotSessionData,
    message: string,
  ): BotResponse {
    const name = message.trim();

    if (name.toUpperCase() === 'CANCELAR') {
      session.tempData = {};
      return this.createResponse(
        BotStep.MAIN_MENU,
        this.messageProvider.getMainMenu(),
      );
    }

    if (!this.validationService.isValidName(name)) {
      return this.createResponse(
        BotStep.REQUEST_CLIENT_NAME,
        this.messageProvider.getInvalidName(),
      );
    }

    session.tempData = { ...session.tempData, clientName: name };
    return this.createResponse(
      BotStep.REQUEST_SERVICE,
      this.messageProvider.getRequestService(),
    );
  }

  private handleService(session: BotSessionData, message: string): BotResponse {
    const service = message.trim();

    if (service.toUpperCase() === 'CANCELAR') {
      session.tempData = {};
      return this.createResponse(
        BotStep.MAIN_MENU,
        this.messageProvider.getMainMenu(),
      );
    }

    if (!this.validationService.isValidService(service)) {
      return this.createResponse(
        BotStep.REQUEST_SERVICE,
        this.messageProvider.getInvalidService(),
      );
    }

    session.tempData = { ...session.tempData, service };
    return this.createResponse(
      BotStep.REQUEST_DATE,
      this.messageProvider.getRequestDate(),
    );
  }

  private handleDate(session: BotSessionData, message: string): BotResponse {
    const date = message.trim();

    if (date.toUpperCase() === 'CANCELAR') {
      session.tempData = {};
      return this.createResponse(
        BotStep.MAIN_MENU,
        this.messageProvider.getMainMenu(),
      );
    }

    if (!this.validationService.isValidDate(date)) {
      return this.createResponse(
        BotStep.REQUEST_DATE,
        this.messageProvider.getInvalidDate(),
      );
    }

    if (!this.validationService.isFutureDate(date)) {
      return this.createResponse(
        BotStep.REQUEST_DATE,
        this.messageProvider.getDateNotFuture(),
      );
    }

    session.tempData = { ...session.tempData, date };
    return this.createResponse(
      BotStep.REQUEST_TIME,
      this.messageProvider.getRequestTime(),
    );
  }

  private handleTime(session: BotSessionData, message: string): BotResponse {
    const time = message.trim();

    if (!this.validationService.isValidTime(time)) {
      return this.createResponse(
        BotStep.REQUEST_TIME,
        this.messageProvider.getInvalidTime(),
      );
    }

    if (!this.validationService.isBusinessHours(time)) {
      return this.createResponse(
        BotStep.REQUEST_TIME,
        this.messageProvider.getTimeNotBusinessHours(),
      );
    }

    session.tempData = { ...session.tempData, time };
    return this.createResponse(
      BotStep.REQUEST_DURATION,
      this.messageProvider.getRequestDuration(),
    );
  }

  private handleDuration(
    session: BotSessionData,
    message: string,
  ): BotResponse {
    const duration = this.validationService.parseDuration(message);

    if (duration === null) {
      return this.createResponse(
        BotStep.REQUEST_DURATION,
        this.messageProvider.getInvalidDuration(),
      );
    }

    session.tempData = { ...session.tempData, duration };

    const tempData = session.tempData as ScheduleData;
    const confirmationMessage = this.messageProvider.getConfirmationMessage({
      clientName: tempData.clientName,
      phoneNumber: session.phoneNumber || '',
      service: tempData.service,
      date: tempData.date,
      time: tempData.time,
      duration,
    });

    return this.createResponse(BotStep.CONFIRMATION, confirmationMessage);
  }

  private async handleConfirmation(
    session: BotSessionData,
    message: string,
  ): Promise<BotResponse> {
    const option = message.trim();

    if (option === '1') {
      const tempData = session.tempData as ScheduleData;
      const result = await this.scheduleService.createSchedule({
        clientName: tempData.clientName,
        phoneNumber: session.phoneNumber || '',
        service: tempData.service,
        date: tempData.date,
        time: tempData.time,
        duration: tempData.duration,
      });

      if (result.success) {
        session.tempData = {};
        return this.createResponse(
          BotStep.MAIN_MENU,
          this.messageProvider.getScheduleCreated(),
        );
      } else {
        if (result.error === 'SCHEDULE_CONFLICT') {
          return this.createResponse(
            BotStep.REQUEST_TIME,
            this.messageProvider.getScheduleConflict(),
          );
        }
        return this.createResponse(
          BotStep.CONFIRMATION,
          this.messageProvider.getScheduleFailed(),
        );
      }
    } else if (option === '2') {
      session.tempData = {};
      return this.createResponse(
        BotStep.MAIN_MENU,
        '❌ Agendamento cancelado.',
      );
    } else {
      const tempData = session.tempData as ScheduleData;
      const confirmationMessage = this.messageProvider.getConfirmationMessage({
        clientName: tempData.clientName,
        phoneNumber: session.phoneNumber || '',
        service: tempData.service,
        date: tempData.date,
        time: tempData.time,
        duration: tempData.duration,
      });
      return this.createResponse(
        BotStep.CONFIRMATION,
        this.messageProvider.getInvalidOption() + '\n\n' + confirmationMessage,
      );
    }
  }

  private async handleScheduleId(
    session: BotSessionData,
    message: string,
  ): Promise<BotResponse> {
    const trimmed = message.trim().toUpperCase();

    if (trimmed === 'CANCELAR') {
      return this.createResponse(
        BotStep.MAIN_MENU,
        this.messageProvider.getMainMenu(),
      );
    }

    const schedules = session.tempData.schedulesToCancel;
    if (!schedules || schedules.length === 0) {
      return this.createResponse(
        BotStep.MAIN_MENU,
        'Sessão expirada. Por favor, selecione novamente.\n\n' +
          this.messageProvider.getMainMenu(),
      );
    }

    const index = parseInt(message.trim(), 10) - 1;
    if (isNaN(index) || index < 0 || index >= schedules.length) {
      return this.createResponse(
        BotStep.REQUEST_SCHEDULE_ID,
        'Número inválido. Digite um número válido da lista:\n\n' +
          this.messageProvider.getSchedulesList(schedules) +
          '\n\nDigite o número do agendamento que deseja cancelar:\n\n💡 Digite "CANCELAR" para voltar ao menu.',
      );
    }

    const scheduleToCancel = schedules[index];
    const phoneNumber = session.phoneNumber || '';
    const result = await this.scheduleService.cancelSchedule(
      scheduleToCancel.id,
      phoneNumber,
    );

    if (result.success) {
      delete session.tempData.schedulesToCancel;
      return this.createResponse(
        BotStep.MAIN_MENU,
        this.messageProvider.getScheduleCancelled(),
      );
    } else {
      delete session.tempData.schedulesToCancel;
      if (result.error === 'SCHEDULE_NOT_FOUND') {
        return this.createResponse(
          BotStep.REQUEST_SCHEDULE_ID,
          this.messageProvider.getScheduleNotFound(),
        );
      }
      return this.createResponse(
        BotStep.MAIN_MENU,
        this.messageProvider.getCancelFailed(),
      );
    }
  }

  private createResponse(step: BotStep, message: string): BotResponse {
    return { step, message };
  }
}
