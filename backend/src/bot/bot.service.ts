import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BotStep } from './types';
import type { BotSessionData } from './types';
import { BotProcessor } from './bot.processor';
import { MessageProvider } from './message.provider';

@Injectable()
export class BotService {
  private readonly logger = new Logger(BotService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly botProcessor: BotProcessor,
    private readonly messageProvider: MessageProvider,
  ) {}

  async processMessage(phoneNumber: string, message: string): Promise<string> {
    try {
      if (
        !phoneNumber ||
        typeof phoneNumber !== 'string' ||
        phoneNumber.trim() === ''
      ) {
        return 'Erro: Número de telefone inválido.';
      }

      const user = await this.findUserByPhoneNumber(phoneNumber);
      if (!user) {
        await this.prisma.botSession.deleteMany({
          where: { phoneNumber },
        });
        return this.getUserNotFoundMessage();
      }

      const session = await this.getOrCreateSession(phoneNumber);

      const response = await this.botProcessor.processMessage(session, message);

      if (response.step !== session.step) {
        await this.updateSession(phoneNumber, response.step, session.tempData);
      }

      return response.message;
    } catch (error) {
      console.error(`Erro ao processar mensagem: ${error}`);
      return this.messageProvider.getErrorMessage();
    }
  }

  private async findUserByPhoneNumber(phoneNumber: string) {
    const normalizedPhoneNumber = this.normalizePhoneNumber(phoneNumber);

    let user = await this.prisma.user.findFirst({
      where: { whatsappNumber: normalizedPhoneNumber },
      select: { id: true, name: true, whatsappNumber: true },
    });

    if (user) {
      return user;
    }

    if (
      normalizedPhoneNumber.startsWith('55') &&
      normalizedPhoneNumber.length === 12
    ) {
      const withNine =
        normalizedPhoneNumber.slice(0, 4) +
        '9' +
        normalizedPhoneNumber.slice(4);

      user = await this.prisma.user.findFirst({
        where: { whatsappNumber: withNine },
        select: { id: true, name: true, whatsappNumber: true },
      });

      if (user) {
        return user;
      }
    }

    if (
      normalizedPhoneNumber.startsWith('55') &&
      normalizedPhoneNumber.length === 13
    ) {
      const withoutNine =
        normalizedPhoneNumber.slice(0, 4) + normalizedPhoneNumber.slice(5);

      user = await this.prisma.user.findFirst({
        where: { whatsappNumber: withoutNine },
        select: { id: true, name: true, whatsappNumber: true },
      });

      if (user) {
        return user;
      }
    }

    return null;
  }

  private normalizePhoneNumber(phoneNumber: string): string {
    if (!phoneNumber || typeof phoneNumber !== 'string') {
      return '';
    }

    let normalized = phoneNumber.replace(/\D/g, '');

    if (!normalized.startsWith('55') && normalized.length === 11) {
      normalized = '55' + normalized;
    }

    return normalized;
  }

  async getOrCreateSession(phoneNumber: string): Promise<BotSessionData> {
    let session = await this.prisma.botSession.findUnique({
      where: { phoneNumber },
    });

    if (!session) {
      session = await this.prisma.botSession.create({
        data: {
          phoneNumber,
          currentStep: BotStep.WELCOME,
        },
      });
    }

    return {
      id: session.id,
      phoneNumber: session.phoneNumber,
      step: session.currentStep as BotStep,
      tempData: (session.tempData as Record<string, any>) || {},
    };
  }

  private async updateSession(
    phoneNumber: string,
    step: BotStep,
    tempData?: Record<string, any>,
  ): Promise<void> {
    const updateData: {
      currentStep: BotStep;
      tempData?: Record<string, any>;
    } = { currentStep: step };
    if (tempData !== undefined) {
      updateData.tempData = tempData;
    }

    await this.prisma.botSession.update({
      where: { phoneNumber },
      data: updateData,
    });
  }

  private isValidPhoneNumber(phoneNumber: string): boolean {
    const phoneRegex = /^\d{10,15}$/;
    return phoneRegex.test(phoneNumber.replace(/\D/g, ''));
  }

  private getUserNotFoundMessage(): string {
    return `Olá! 👋 Para agendar um horário, você precisa ter uma conta no sistema.

📱 Crie sua conta em nosso site ou aplicativo.

Ou entre em contato conosco para mais informações!`;
  }
}
