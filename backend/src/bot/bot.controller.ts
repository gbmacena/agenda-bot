import { Controller, Post, Body, Get, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiHeader,
} from '@nestjs/swagger';
import { BotService } from './bot.service';
import { BotKeyGuard } from './bot-key.guard';
import { BotMessageDto } from './dto/bot-message.dto';

@ApiTags('bot')
@Controller('bot')
export class BotController {
  constructor(private botService: BotService) {}

  @Post('message')
  @UseGuards(BotKeyGuard)
  @ApiHeader({ name: 'x-bot-key', description: 'Shared bot key' })
  @ApiOperation({ summary: 'Process bot message' })
  @ApiBody({ type: BotMessageDto })
  @ApiResponse({
    status: 200,
    description: 'Message processed successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        response: { type: 'string', example: 'Olá! Como posso ajudar?' },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Error processing message',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string', example: 'Erro ao processar mensagem' },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  async processMessage(@Body() data: BotMessageDto) {
    try {
      const { phoneNumber, message } = data;
      const response = await this.botService.processMessage(
        phoneNumber,
        message,
      );

      return {
        success: true,
        response,
        timestamp: new Date().toISOString(),
      };
    } catch {
      return {
        success: false,
        error: 'Erro ao processar mensagem',
        timestamp: new Date().toISOString(),
      };
    }
  }

  @Get('status')
  @ApiOperation({ summary: 'Get bot status' })
  @ApiResponse({
    status: 200,
    description: 'Bot status retrieved',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'online' },
        uptime: { type: 'number', example: 123.45 },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  getStatus() {
    return {
      status: 'online',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }
}
