import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiParam,
} from '@nestjs/swagger';
import { ScheduleService } from './schedule.service';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { JwtAuthGuard } from '../auth/jwt.guard';

@ApiTags('schedule')
@ApiBearerAuth('JWT-auth')
@Controller('schedule')
@UseGuards(JwtAuthGuard)
export class ScheduleController {
  constructor(private scheduleService: ScheduleService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new schedule' })
  @ApiBody({ type: CreateScheduleDto })
  @ApiResponse({
    status: 201,
    description: 'Schedule created',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'uuid' },
            date: {
              type: 'string',
              format: 'date',
              example: '2026-01-25T00:00:00.000Z',
            },
            startTime: { type: 'string', example: '10:00' },
            endTime: { type: 'string', example: '11:00' },
            clientName: { type: 'string', example: 'Cliente X' },
            status: { type: 'string', example: 'AGENDADO' },
            userId: { type: 'string', example: 'uuid' },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation errors or conflict',
    schema: {
      type: 'object',
      properties: {
        error: {
          type: 'object',
          properties: {
            code: { type: 'number', example: 400 },
            message: {
              type: 'string',
              example: 'Horário conflitante com agendamento existente',
            },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  async create(
    @Request() req: Request & { user: { id: string } },
    @Body() dto: CreateScheduleDto,
  ) {
    return this.scheduleService.createSchedule(req.user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all user schedules' })
  @ApiResponse({
    status: 200,
    description: 'Schedules retrieved',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', example: 'uuid' },
              date: {
                type: 'string',
                format: 'date',
                example: '2026-01-25T00:00:00.000Z',
              },
              startTime: { type: 'string', example: '10:00' },
              endTime: { type: 'string', example: '11:00' },
              clientName: { type: 'string', example: 'Cliente X' },
              status: { type: 'string', example: 'AGENDADO' },
              userId: { type: 'string', example: 'uuid' },
            },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  async getAll(@Request() req: Request & { user: { id: string } }) {
    return this.scheduleService.getSchedules(req.user.id);
  }

  @Put(':id/cancel')
  @ApiOperation({ summary: 'Cancel a schedule' })
  @ApiParam({ name: 'id', description: 'Schedule ID', example: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Schedule canceled',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'uuid' },
            date: {
              type: 'string',
              format: 'date',
              example: '2026-01-25T00:00:00.000Z',
            },
            startTime: { type: 'string', example: '10:00' },
            endTime: { type: 'string', example: '11:00' },
            clientName: { type: 'string', example: 'Cliente X' },
            status: { type: 'string', example: 'CANCELADO' },
            userId: { type: 'string', example: 'uuid' },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Schedule not found',
    schema: {
      type: 'object',
      properties: {
        error: {
          type: 'object',
          properties: {
            code: { type: 'number', example: 404 },
            message: { type: 'string', example: 'Agendamento não encontrado' },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  async cancel(
    @Request() req: Request & { user: { id: string } },
    @Param('id') id: string,
  ) {
    return this.scheduleService.cancelSchedule(req.user.id, id);
  }
}
