import { Test, TestingModule } from '@nestjs/testing';
import { ScheduleController } from './schedule.controller';
import { ScheduleService } from './schedule.service';
import { CreateScheduleDto } from './dto/create-schedule.dto';

describe('ScheduleController', () => {
  let controller: ScheduleController;
  let scheduleService: ScheduleService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ScheduleController],
      providers: [
        {
          provide: ScheduleService,
          useValue: {
            createSchedule: jest.fn(),
            getSchedules: jest.fn(),
            cancelSchedule: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<ScheduleController>(ScheduleController);
    scheduleService = module.get<ScheduleService>(ScheduleService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call scheduleService.createSchedule', async () => {
      const req: Partial<Request> & { user: { id: string } } = {
        user: { id: '1' },
      };
      const dto: CreateScheduleDto = {
        date: '2023-01-01',
        startTime: '10:00',
        endTime: '11:00',
        clientName: 'Client',
      };
      const result = {
        id: '1',
        date: new Date(dto.date),
        startTime: dto.startTime,
        endTime: dto.endTime,
        clientName: dto.clientName,
        status: 'AGENDADO',
        userId: '1',
      };

      jest.spyOn(scheduleService, 'createSchedule').mockResolvedValue(result);

      const response = await controller.create(req, dto);

      expect(scheduleService.createSchedule).toHaveBeenCalledWith(
        req.user.id,
        dto,
      );
      expect(response).toEqual(result);
    });
  });

  describe('getAll', () => {
    it('should call scheduleService.getSchedules', async () => {
      const req: Partial<Request> & { user: { id: string } } = {
        user: { id: '1' },
      };
      const result = [
        {
          id: '1',
          date: new Date(),
          startTime: '10:00',
          endTime: '11:00',
          clientName: 'Client',
          status: 'AGENDADO',
          userId: '1',
        },
      ];

      jest.spyOn(scheduleService, 'getSchedules').mockResolvedValue(result);

      const response = await controller.getAll(req);

      expect(scheduleService.getSchedules).toHaveBeenCalledWith(req.user.id);
      expect(response).toEqual(result);
    });
  });

  describe('cancel', () => {
    it('should call scheduleService.cancelSchedule', async () => {
      const req: Partial<Request> & { user: { id: string } } = {
        user: { id: '1' },
      };
      const id = '1';
      const result = {
        id,
        date: new Date(),
        startTime: '10:00',
        endTime: '11:00',
        clientName: 'Client',
        status: 'CANCELADO',
        userId: '1',
      };

      jest.spyOn(scheduleService, 'cancelSchedule').mockResolvedValue(result);

      const response = await controller.cancel(req, id);

      expect(scheduleService.cancelSchedule).toHaveBeenCalledWith(
        req.user.id,
        id,
      );
      expect(response).toEqual(result);
    });
  });
});
