import { Test, TestingModule } from '@nestjs/testing';
import { ScheduleService } from './schedule.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { BadRequestException } from '@nestjs/common';

describe('ScheduleService', () => {
  let service: ScheduleService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScheduleService,
        {
          provide: PrismaService,
          useValue: {
            $transaction: jest.fn((fn: (tx: unknown) => unknown) => fn(prisma)),
            $queryRaw: jest.fn().mockResolvedValue([{ id: '1' }]),
            horario: {
              findFirst: jest.fn(),
              create: jest.fn(),
              findMany: jest.fn(),
              update: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<ScheduleService>(ScheduleService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createSchedule', () => {
    it('should create schedule successfully', async () => {
      const userId = '1';
      const dto: CreateScheduleDto = {
        date: '2030-01-01',
        startTime: '10:00',
        endTime: '11:00',
        clientName: 'Client',
      };
      const createdSchedule = {
        id: '1',
        date: new Date(dto.date),
        startTime: dto.startTime,
        endTime: dto.endTime,
        clientName: dto.clientName,
        userId,
        status: 'AGENDADO',
      };

      jest.spyOn(prisma.horario, 'findFirst').mockResolvedValue(null);
      jest.spyOn(prisma.horario, 'create').mockResolvedValue(createdSchedule);

      const result = await service.createSchedule(userId, dto);

      expect(prisma.horario.findFirst).toHaveBeenCalled();
      expect(prisma.horario.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          inicio: new Date('2030-01-01T13:00:00Z'),
          fim: new Date('2030-01-01T14:00:00Z'),
          userId,
        }),
      });
      expect(result).toEqual(createdSchedule);
    });

    it('should throw BadRequestException if conflict exists', async () => {
      const userId = '1';
      const dto: CreateScheduleDto = {
        date: '2030-01-01',
        startTime: '10:00',
        endTime: '11:00',
        clientName: 'Client',
      };
      const conflictingSchedule = {
        id: '1',
        date: new Date(dto.date),
        startTime: dto.startTime,
        endTime: dto.endTime,
        clientName: dto.clientName,
        userId,
        status: 'AGENDADO',
      };

      jest
        .spyOn(prisma.horario, 'findFirst')
        .mockResolvedValue(conflictingSchedule);

      await expect(service.createSchedule(userId, dto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('getSchedules', () => {
    it('should return user schedules', async () => {
      const userId = '1';
      const schedules = [
        {
          id: '1',
          date: new Date(),
          startTime: '10:00',
          endTime: '11:00',
          clientName: 'Client',
          status: 'AGENDADO',
          userId,
        },
      ];

      jest.spyOn(prisma.horario, 'findMany').mockResolvedValue(schedules);

      const result = await service.getSchedules(userId);

      expect(prisma.horario.findMany).toHaveBeenCalledWith({
        where: { userId },
        orderBy: { date: 'asc' },
      });
      expect(result).toEqual(schedules);
    });
  });

  describe('cancelSchedule', () => {
    it('should cancel schedule successfully', async () => {
      const userId = '1';
      const scheduleId = '1';
      const schedule = {
        id: scheduleId,
        date: new Date(),
        startTime: '10:00',
        endTime: '11:00',
        clientName: 'Client',
        status: 'AGENDADO',
        userId,
      };
      const updatedSchedule = { ...schedule, status: 'CANCELADO' };

      jest.spyOn(prisma.horario, 'findFirst').mockResolvedValue(schedule);
      jest.spyOn(prisma.horario, 'update').mockResolvedValue(updatedSchedule);

      const result = await service.cancelSchedule(userId, scheduleId);

      expect(prisma.horario.findFirst).toHaveBeenCalledWith({
        where: { id: scheduleId, userId },
      });
      expect(prisma.horario.update).toHaveBeenCalledWith({
        where: { id: scheduleId },
        data: { status: 'CANCELADO' },
      });
      expect(result).toEqual(updatedSchedule);
    });

    it('should throw BadRequestException if schedule not found', async () => {
      const userId = '1';
      const scheduleId = '1';

      jest.spyOn(prisma.horario, 'findFirst').mockResolvedValue(null);

      await expect(service.cancelSchedule(userId, scheduleId)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
