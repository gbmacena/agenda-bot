import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { jaPassou, meiaNoiteUTC } from '../common/datas';
import { CreateScheduleDto } from './dto/create-schedule.dto';

@Injectable()
export class ScheduleService {
  constructor(private prisma: PrismaService) {}

  async createSchedule(userId: string, dto: CreateScheduleDto) {
    const dia = dto.date.slice(0, 10);
    const scheduleDate = meiaNoiteUTC(dia);
    if (jaPassou(dia, dto.startTime)) {
      throw new BadRequestException('Data deve ser no futuro');
    }

    if (dto.startTime >= dto.endTime) {
      throw new BadRequestException(
        'Horário de início deve ser anterior ao horário de fim',
      );
    }

    const conflictingSchedule = await this.prisma.schedule.findFirst({
      where: {
        userId,
        date: scheduleDate,
        status: 'AGENDADO',
        OR: [
          {
            AND: [
              { startTime: { lte: dto.startTime } },
              { endTime: { gt: dto.startTime } },
            ],
          },
          {
            AND: [
              { startTime: { lt: dto.endTime } },
              { endTime: { gte: dto.endTime } },
            ],
          },
          {
            AND: [
              { startTime: { gte: dto.startTime } },
              { endTime: { lte: dto.endTime } },
            ],
          },
        ],
      },
    });

    if (conflictingSchedule) {
      throw new BadRequestException(
        'Horário conflitante com agendamento existente',
      );
    }

    return this.prisma.schedule.create({
      data: {
        date: scheduleDate,
        startTime: dto.startTime,
        endTime: dto.endTime,
        clientName: dto.clientName,
        service: dto.service,
        userId,
      },
    });
  }

  async getSchedules(userId: string) {
    return this.prisma.schedule.findMany({
      where: { userId },
      orderBy: { date: 'asc' },
    });
  }

  async cancelSchedule(userId: string, scheduleId: string) {
    const schedule = await this.prisma.schedule.findFirst({
      where: { id: scheduleId, userId },
    });
    if (!schedule) {
      throw new BadRequestException('Agendamento não encontrado');
    }
    return this.prisma.schedule.update({
      where: { id: scheduleId },
      data: { status: 'CANCELADO' },
    });
  }
}
