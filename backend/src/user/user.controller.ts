import { Controller, Get, Put, Body, UseGuards, Request } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/jwt.guard';

@ApiTags('user')
@ApiBearerAuth('JWT-auth')
@Controller('user')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private userService: UserService) {}

  @Get('profile')
  @ApiOperation({ summary: 'Get user profile' })
  @ApiResponse({
    status: 200,
    description: 'Profile retrieved',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'uuid' },
            name: { type: 'string', example: 'João Silva' },
            email: { type: 'string', example: 'joao@example.com' },
            whatsappNumber: {
              type: 'string',
              nullable: true,
              example: '11987654321',
            },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
    schema: {
      type: 'object',
      properties: {
        error: {
          type: 'object',
          properties: {
            code: { type: 'number', example: 401 },
            message: { type: 'string', example: 'Não autorizado' },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  async getProfile(@Request() req: Request & { user: { id: string } }) {
    return this.userService.getProfile(req.user.id);
  }

  @Put('whatsapp')
  @ApiOperation({ summary: 'Update user WhatsApp number' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        whatsappNumber: { type: 'string', example: '11987654321' },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'WhatsApp updated',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'uuid' },
            name: { type: 'string', example: 'João Silva' },
            email: { type: 'string', example: 'joao@example.com' },
            whatsappNumber: { type: 'string', example: '11987654321' },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error or duplicate WhatsApp',
    schema: {
      type: 'object',
      properties: {
        error: {
          type: 'object',
          properties: {
            code: { type: 'number', example: 400 },
            message: {
              type: 'string',
              example: 'Número WhatsApp já cadastrado',
            },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  async updateWhatsapp(
    @Request() req: Request & { user: { id: string } },
    @Body() body: { whatsappNumber: string },
  ) {
    return this.userService.updateWhatsappNumber(
      req.user.id,
      body.whatsappNumber,
    );
  }
}
