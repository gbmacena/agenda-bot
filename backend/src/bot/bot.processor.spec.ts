import { BotProcessor } from './bot.processor';
import { MessageProvider } from './message.provider';
import { MESSAGES } from './messages';
import { ScheduleService } from './schedule.service';
import { BotStep } from './types';
import { ValidationService } from './validation.service';

describe('BotProcessor', () => {
  const processor = new BotProcessor(
    new ValidationService(),
    new MessageProvider(),
    {} as ScheduleService,
  );

  it.each([
    BotStep.REQUEST_CLIENT_NAME,
    BotStep.REQUEST_SERVICE,
    BotStep.REQUEST_DATE,
    BotStep.REQUEST_TIME,
    BotStep.REQUEST_DURATION,
    BotStep.CONFIRMATION,
    BotStep.REQUEST_SCHEDULE_ID,
  ])('CANCELAR volta ao menu na etapa %s', async (step) => {
    const session = {
      id: '1',
      phoneNumber: '5583988120417',
      step,
      tempData: { clientName: 'Ana' },
    };

    const resposta = await processor.processMessage(session, ' cancelar ');

    expect(resposta).toEqual({
      step: BotStep.MAIN_MENU,
      message: MESSAGES.MAIN_MENU,
    });
    expect(session.tempData).toEqual({});
  });
});
