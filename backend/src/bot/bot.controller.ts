import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
} from '@nestjs/swagger';
import { BotService } from './bot.service';

class BotMessageDto {
  phoneNumber: string;
  message: string;
}

@ApiTags('bot')
@Controller('bot')
export class BotController {
  constructor(private botService: BotService) {}

  @Post('message')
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
  async processMessage(@Body() data: { phoneNumber: string; message: string }) {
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

  @Get('session/:phoneNumber')
  @ApiOperation({ summary: 'Get or create bot session' })
  @ApiParam({
    name: 'phoneNumber',
    description: 'Phone number for the session',
    example: '5511999999999',
  })
  @ApiResponse({
    status: 200,
    description: 'Session retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'uuid' },
            phoneNumber: { type: 'string', example: '5511999999999' },
            currentStep: { type: 'string', example: 'awaiting_name' },
            tempData: { type: 'object', nullable: true },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Error retrieving session',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string', example: 'Erro ao obter sessão' },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  async getSession(@Param('phoneNumber') phoneNumber: string) {
    try {
      const session = await this.botService.getOrCreateSession(phoneNumber);
      return {
        success: true,
        data: session,
        timestamp: new Date().toISOString(),
      };
    } catch {
      return {
        success: false,
        error: 'Erro ao obter sessão',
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
