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
