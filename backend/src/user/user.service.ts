import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        whatsappNumber: true,
        createdAt: true,
      },
    });
    if (!user) {
      throw new BadRequestException('Usuário não encontrado');
    }
    return user;
  }

  async updateWhatsappNumber(userId: string, whatsappNumber: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new BadRequestException('Usuário não encontrado');
    }
    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: { whatsappNumber },
        select: {
          id: true,
          name: true,
          email: true,
          whatsappNumber: true,
        },
      });
    } catch (error) {
      if (
        error instanceof PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new BadRequestException('Número WhatsApp já cadastrado');
      }
      throw error;
    }
  }
}
