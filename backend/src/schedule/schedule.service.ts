import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { jaPassou } from '../common/datas';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { marcarHorario } from './marcar-horario';

@Injectable()
export class ScheduleService {
  constructor(private prisma: PrismaService) {}

  async createSchedule(userId: string, dto: CreateScheduleDto) {
    const dia = dto.date.slice(0, 10);
    if (jaPassou(dia, dto.startTime)) {
      throw new BadRequestException('Data deve ser no futuro');
    }

    if (dto.startTime >= dto.endTime) {
      throw new BadRequestException(
        'Horário de início deve ser anterior ao horário de fim',
      );
    }

    const schedule = await marcarHorario(this.prisma, {
      dia,
      startTime: dto.startTime,
      endTime: dto.endTime,
      clientName: dto.clientName,
      service: dto.service,
      userId,
    });

    if (!schedule) {
      throw new BadRequestException(
        'Horário conflitante com agendamento existente',
      );
    }

    return schedule;
  }

  async getSchedules(userId: string) {
    return this.prisma.horario.findMany({
      where: { userId },
      orderBy: { date: 'asc' },
    });
  }

  async cancelSchedule(userId: string, scheduleId: string) {
    const schedule = await this.prisma.horario.findFirst({
      where: { id: scheduleId, userId },
    });
    if (!schedule) {
      throw new BadRequestException('Agendamento não encontrado');
    }
    return this.prisma.horario.update({
      where: { id: scheduleId },
      data: { status: 'CANCELADO' },
    });
  }
}
