import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existingUser) {
      throw new BadRequestException('Email já cadastrado');
    }

    // Verificar se o WhatsApp já está cadastrado
    const existingWhatsapp = await this.prisma.user.findUnique({
      where: { whatsappNumber: dto.whatsappNumber },
    });
    if (existingWhatsapp) {
      throw new BadRequestException('Número do WhatsApp já cadastrado');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        password: hashedPassword,
        whatsappNumber: dto.whatsappNumber,
      },
    });
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...result } = user;
    return result;
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user) {
      throw new UnauthorizedException('Credenciais inválidas');
    }
    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciais inválidas');
    }
    const payload = { sub: user.id, email: user.email };
    const token = this.jwtService.sign(payload);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...userWithoutPassword } = user;

    return {
      access_token: token,
      user: userWithoutPassword,
    };
  }

  async connectWhatsApp(userId: string, phoneNumber: string) {
    const existingUser = await this.prisma.user.findUnique({
      where: { whatsappNumber: phoneNumber },
    });

    if (existingUser && existingUser.id !== userId) {
      throw new BadRequestException('Número já está conectado a outra conta');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { whatsappNumber: phoneNumber },
    });

    return { success: true, message: 'WhatsApp conectado com sucesso' };
  }
}
