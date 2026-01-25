import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from './user.service';
import { PrismaService } from '../prisma/prisma.service';

describe('UserService', () => {
  let service: UserService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: PrismaService,
          useValue: {
            user: {
              findUnique: jest.fn(),
              update: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getProfile', () => {
    it('should return user profile', async () => {
      const userId = '1';
      const profile = {
        id: userId,
        name: 'User',
        email: 'user@example.com',
        whatsappNumber: null,
        createdAt: new Date(),
        password: 'hashed',
      };

      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(profile);

      const result = await service.getProfile(userId);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          whatsappNumber: true,
          createdAt: true,
        },
      });
      expect(result).toEqual(profile);
    });
  });

  describe('updateWhatsappNumber', () => {
    it('should update whatsapp number', async () => {
      const userId = '1';
      const whatsappNumber = '123456789';
      const existingUser = {
        id: userId,
        name: 'User',
        email: 'user@example.com',
        whatsappNumber: null,
        createdAt: new Date(),
        password: 'hashed',
      };
      const updatedUser = {
        ...existingUser,
        whatsappNumber,
      };

      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(existingUser);
      jest.spyOn(prisma.user, 'update').mockResolvedValue(updatedUser);

      const result = await service.updateWhatsappNumber(userId, whatsappNumber);

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: { whatsappNumber },
        select: {
          id: true,
          name: true,
          email: true,
          whatsappNumber: true,
        },
      });
      expect(result).toEqual(updatedUser);
    });
  });
});
