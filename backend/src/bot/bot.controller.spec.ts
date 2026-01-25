import { Test, TestingModule } from '@nestjs/testing';
import { BotController } from './bot.controller';
import { BotService } from './bot.service';
import { BotMessageDto } from './dto/bot-message.dto';

describe('BotController', () => {
  let controller: BotController;
  let botService: BotService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BotController],
      providers: [
        {
          provide: BotService,
          useValue: {
            processMessage: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<BotController>(BotController);
    botService = module.get<BotService>(BotService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('processMessage', () => {
    it('should call botService.processMessage with correct params', async () => {
      const dto: BotMessageDto = { phoneNumber: '123456789', message: 'oi' };
      const result = 'Mensagem recebida';

      jest.spyOn(botService, 'processMessage').mockResolvedValue(result);

      const response = await controller.processMessage(dto);

      expect(botService.processMessage).toHaveBeenCalledWith(
        dto.phoneNumber,
        dto.message,
      );
      expect(response).toEqual({
        success: true,
        response: result,
        timestamp: expect.any(String),
      });
    });
  });
});
