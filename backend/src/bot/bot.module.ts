import { Module } from '@nestjs/common';
import { BotService } from './bot.service';
import { BotController } from './bot.controller';
import { BotProcessor } from './bot.processor';
import { ValidationService } from './validation.service';
import { MessageProvider } from './message.provider';
import { ScheduleService } from './schedule.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [
    BotService,
    BotProcessor,
    ValidationService,
    MessageProvider,
    ScheduleService,
  ],
  controllers: [BotController],
  exports: [BotService],
})
export class BotModule {}
