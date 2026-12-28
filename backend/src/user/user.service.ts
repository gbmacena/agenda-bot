import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { MudarPerfilDto } from './user.dto';
import type { PerfilSaida } from './user.saida';

const PERFIL = {
  id: true,
  name: true,
  email: true,
  whatsappNumber: true,
  atendeFeriado: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async getProfile(id: string): Promise<PerfilSaida> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: PERFIL,
    });
    if (!user) throw new NotFoundException('Usuário não encontrado');
    return user;
  }

  async mudar(id: string, dto: MudarPerfilDto): Promise<PerfilSaida> {
    try {
      return await this.prisma.user.update({
        where: { id },
        data: {
          name: dto.name,
          whatsappNumber: dto.whatsappNumber,
          atendeFeriado: dto.atendeFeriado,
        },
        select: PERFIL,
      });
    } catch (erro) {
      if (repetido(erro, 'whatsappNumber')) {
        throw new ConflictException('Número do WhatsApp já cadastrado');
      }
      throw erro;
    }
  }
}

/** Outra linha já tem este valor único. */
export const repetido = (erro: unknown, campo: 'email' | 'whatsappNumber') =>
  erro instanceof Prisma.PrismaClientKnownRequestError &&
  erro.code === 'P2002' &&
  String(erro.meta?.target).includes(campo);
