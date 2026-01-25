import { Test, TestingModule } from '@nestjs/testing';
import { UserController } from './user.controller';
import { UserService } from './user.service';

describe('UserController', () => {
  let controller: UserController;
  let userService: UserService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [
        {
          provide: UserService,
          useValue: {
            getProfile: jest.fn(),
            updateWhatsappNumber: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<UserController>(UserController);
    userService = module.get<UserService>(UserService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getProfile', () => {
    it('should call userService.getProfile', async () => {
      const req: Partial<Request> & { user: { id: string } } = {
        user: { id: '1' },
      };
      const result = {
        id: '1',
        name: 'User',
        email: 'user@example.com',
        whatsappNumber: null,
        createdAt: new Date(),
      };

      jest.spyOn(userService, 'getProfile').mockResolvedValue(result);

      const response = await controller.getProfile(req);

      expect(userService.getProfile).toHaveBeenCalledWith(req.user.id);
      expect(response).toEqual(result);
    });
  });

  describe('updateWhatsapp', () => {
    it('should call userService.updateWhatsappNumber', async () => {
      const req: Partial<Request> & { user: { id: string } } = {
        user: { id: '1' },
      };
      const body = { whatsappNumber: '123456789' };
      const result = {
        id: '1',
        name: 'User',
        email: 'user@example.com',
        whatsappNumber: body.whatsappNumber,
      };

      jest.spyOn(userService, 'updateWhatsappNumber').mockResolvedValue(result);

      const response = await controller.updateWhatsapp(req, body);

      expect(userService.updateWhatsappNumber).toHaveBeenCalledWith(
        req.user.id,
        body.whatsappNumber,
      );
      expect(response).toEqual(result);
    });
  });
});
