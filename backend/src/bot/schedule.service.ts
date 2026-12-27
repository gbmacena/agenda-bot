import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { agoraNoBrasil, diaISO, meiaNoiteUTC } from '../common/datas';
import { IScheduleService } from './types';

@Injectable()
export class ScheduleService implements IScheduleService {
  constructor(private readonly prisma: PrismaService) {}

  async createSchedule(data: {
    clientName: string;
    phoneNumber: string;
    service: string;
    date: string;
    time: string;
    duration: number;
  }): Promise<{ success: boolean; scheduleId?: number; error?: string }> {
    try {
      const user = await this.findUserByPhoneNumber(data.phoneNumber);

      if (!user) {
        return { success: false, error: 'USER_NOT_FOUND' };
      }

      const conflict = await this.checkScheduleConflict(
        user.id,
        data.date,
        data.time,
        data.duration,
      );
      if (conflict) {
        return { success: false, error: 'SCHEDULE_CONFLICT' };
      }

      const schedule = await this.prisma.schedule.create({
        data: {
          userId: user.id,
          clientName: data.clientName,
          service: data.service,
          date: meiaNoiteUTC(diaISO(data.date)),
          startTime: data.time,
          endTime: this.addDuration(data.time, data.duration),
          duration: data.duration,
        },
      });

      return { success: true, scheduleId: parseInt(schedule.id) };
    } catch (error) {
      console.error('Erro ao criar agendamento:', error);
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  async getSchedulesByPhone(phoneNumber: string): Promise<
    Array<{
      id: string;
      clientName: string;
      service: string;
      date: string;
      time: string;
      duration: number;
    }>
  > {
    try {
      const user = await this.findUserByPhoneNumber(phoneNumber);

      if (!user) {
        return [];
      }

      const schedules = await this.prisma.schedule.findMany({
        where: {
          userId: user.id,
          status: 'AGENDADO',
          date: {
            gte: meiaNoiteUTC(agoraNoBrasil().dia),
          },
        },
        orderBy: {
          date: 'asc',
        },
        take: 10,
      });

      return schedules.map((schedule) => ({
        id: schedule.id,
        clientName: schedule.clientName,
        service: schedule.service || 'Serviço não especificado',
        date: schedule.date.toLocaleDateString('pt-BR', { timeZone: 'UTC' }),
        time: schedule.startTime,
        duration: schedule.duration || 0,
      }));
    } catch (error) {
      console.error('Erro ao buscar agendamentos:', error);
      return [];
    }
  }

  async cancelSchedule(
    scheduleId: string,
    phoneNumber: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const user = await this.findUserByPhoneNumber(phoneNumber);

      if (!user) {
        return { success: false, error: 'USER_NOT_FOUND' };
      }

      const schedule = await this.prisma.schedule.findFirst({
        where: {
          id: scheduleId,
          userId: user.id,
          status: 'AGENDADO',
          date: {
            gte: meiaNoiteUTC(agoraNoBrasil().dia),
          },
        },
      });

      if (!schedule) {
        return { success: false, error: 'SCHEDULE_NOT_FOUND' };
      }

      await this.prisma.schedule.update({
        where: { id: scheduleId },
        data: { status: 'CANCELADO' },
      });

      return { success: true };
    } catch (error) {
      console.error('Erro ao cancelar agendamento:', error);
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  private async checkScheduleConflict(
    userId: string,
    date: string,
    time: string,
    duration: number,
  ): Promise<boolean> {
    try {
      const scheduleDate = meiaNoiteUTC(diaISO(date));
      const [startHour, startMinute] = time.split(':').map(Number);
      const startTime = startHour * 60 + startMinute;
      const endTime = startTime + duration;

      const schedules = await this.prisma.schedule.findMany({
        where: {
          userId,
          date: scheduleDate,
          status: 'AGENDADO',
        },
      });

      for (const schedule of schedules) {
        const [schedHour, schedMinute] = schedule.startTime
          .split(':')
          .map(Number);
        const schedStart = schedHour * 60 + schedMinute;
        const schedEnd = schedStart + (schedule.duration || 0);

        if (startTime < schedEnd && endTime > schedStart) {
          return true;
        }
      }

      return false;
    } catch (error) {
      console.error('Erro ao verificar conflito:', error);
      return false;
    }
  }

  private addDuration(time: string, durationMinutes: number): string {
    const [hours, minutes] = time.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + durationMinutes;
    const newHours = Math.floor(totalMinutes / 60) % 24;
    const newMinutes = totalMinutes % 60;
    return `${newHours.toString().padStart(2, '0')}:${newMinutes.toString().padStart(2, '0')}`;
  }

  private normalizePhoneNumber(phoneNumber: string): string {
    if (!phoneNumber || typeof phoneNumber !== 'string') {
      throw new Error('Invalid phone number: must be a non-empty string');
    }

    let normalized = phoneNumber.replace(/\D/g, '');

    if (!normalized.startsWith('55') && normalized.length === 11) {
      normalized = '55' + normalized;
    }

    return normalized;
  }

  private async findUserByPhoneNumber(phoneNumber: string) {
    const normalizedPhoneNumber = this.normalizePhoneNumber(phoneNumber);

    let user = await this.prisma.user.findFirst({
      where: { whatsappNumber: normalizedPhoneNumber },
      select: { id: true, name: true, whatsappNumber: true },
    });

    if (user) {
      return user;
    }

    if (
      normalizedPhoneNumber.startsWith('55') &&
      normalizedPhoneNumber.length === 12
    ) {
      const withNine =
        normalizedPhoneNumber.slice(0, 4) +
        '9' +
        normalizedPhoneNumber.slice(4);

      user = await this.prisma.user.findFirst({
        where: { whatsappNumber: withNine },
        select: { id: true, name: true, whatsappNumber: true },
      });

      if (user) {
        return user;
      }
    }

    if (
      normalizedPhoneNumber.startsWith('55') &&
      normalizedPhoneNumber.length === 13
    ) {
      const withoutNine =
        normalizedPhoneNumber.slice(0, 4) + normalizedPhoneNumber.slice(5);

      user = await this.prisma.user.findFirst({
        where: { whatsappNumber: withoutNine },
        select: { id: true, name: true, whatsappNumber: true },
      });

      if (user) {
        return user;
      }
    }

    return null;
  }
}
