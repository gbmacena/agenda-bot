import { Test, TestingModule } from '@nestjs/testing';
import { BotService } from './bot.service';
import { PrismaService } from '../prisma/prisma.service';
import { BotStep } from './types';
import { BotProcessor } from './bot.processor';
import { MessageProvider } from './message.provider';

const mockBotProcessor = {
  processMessage: jest.fn(),
};

const mockMessageProvider = {
  getWelcomeMessage: jest.fn(),
  getMainMenuMessage: jest.fn(),
  getConfirmationMessage: jest.fn(),
  getSchedulesList: jest.fn(),
  getErrorMessage: jest.fn(),
  getSuccessMessage: jest.fn(),
  getPromptMessage: jest.fn(),
};

describe('BotService', () => {
  let service: BotService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BotService,
        {
          provide: BotProcessor,
          useValue: mockBotProcessor,
        },
        {
          provide: MessageProvider,
          useValue: mockMessageProvider,
        },
        {
          provide: PrismaService,
          useValue: {
            botSession: {
              findUnique: jest.fn(),
              create: jest.fn(),
              update: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<BotService>(BotService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getOrCreateSession', () => {
    it('should return existing session', async () => {
      const phoneNumber = '123456789';
      const session = {
        id: '1',
        phoneNumber,
        currentStep: BotStep.WELCOME,
        tempData: {},
      };

      jest.spyOn(prisma.botSession, 'findUnique').mockResolvedValue(session);

      const result = await service.getOrCreateSession(phoneNumber);

      expect(prisma.botSession.findUnique).toHaveBeenCalledWith({
        where: { phoneNumber },
      });
      expect(result).toEqual({
        id: '1',
        phoneNumber,
        step: BotStep.WELCOME,
        tempData: {},
      });
    });

    it('should create new session if not exists', async () => {
      const phoneNumber = '123456789';
      const newSession = {
        id: '1',
        phoneNumber,
        currentStep: BotStep.WELCOME,
        tempData: {},
      };

      jest.spyOn(prisma.botSession, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.botSession, 'create').mockResolvedValue(newSession);

      const result = await service.getOrCreateSession(phoneNumber);

      expect(prisma.botSession.findUnique).toHaveBeenCalledWith({
        where: { phoneNumber },
      });
      expect(prisma.botSession.create).toHaveBeenCalledWith({
        data: { phoneNumber, currentStep: BotStep.WELCOME },
      });
      expect(result).toEqual({
        id: '1',
        phoneNumber,
        step: BotStep.WELCOME,
        tempData: {},
      });
    });
  });

  describe('updateSession', () => {
    it('should update session', async () => {
      const phoneNumber = '123456789';
      const currentStep = BotStep.MAIN_MENU;
      const tempData = { key: 'value' };
      const updatedSession = {
        id: '1',
        phoneNumber,
        currentStep,
        tempData,
        updatedAt: new Date(),
      };

      jest.spyOn(prisma.botSession, 'update').mockResolvedValue(updatedSession);

      await service.updateSession(phoneNumber, currentStep, tempData);

      expect(prisma.botSession.update).toHaveBeenCalledWith({
        where: { phoneNumber },
        data: { currentStep, tempData },
      });
    });
  });

  describe('processMessage', () => {
    it('should process message and return response', async () => {
      const phoneNumber = '123456789';
      const message = 'oi';
      const expectedResponse =
        'Olá! 👋 Sou o assistente de agendamento automático.';

      // Mock user lookup and session
      jest.spyOn(service as any, 'isValidPhoneNumber').mockReturnValue(true);
      jest
        .spyOn(service as any, 'findUserByPhoneNumber')
        .mockResolvedValue({ id: 'user1', name: 'Test User' });
      jest.spyOn(service as any, 'getOrCreateSession').mockResolvedValue({
        id: '1',
        phoneNumber,
        step: BotStep.WELCOME,
        tempData: {},
      });

      mockBotProcessor.processMessage.mockResolvedValue({
        step: BotStep.WELCOME,
        message: expectedResponse,
      });

      mockMessageProvider.getErrorMessage.mockReturnValue('Erro');

      const result = await service.processMessage(phoneNumber, message);

      expect(result).toBe(expectedResponse);
    });
  });
});
