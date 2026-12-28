import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { agoraNoBrasil } from '../common/datas';
import { expedienteInicial } from '../expediente/expediente';
import { PrismaService } from '../prisma/prisma.service';
import { repetido } from '../user/user.service';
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
      throw new ConflictException('Email já cadastrado');
    }

    if (
      dto.whatsappNumber &&
      (await this.prisma.user.findUnique({
        where: { whatsappNumber: dto.whatsappNumber },
      }))
    ) {
      throw new ConflictException('Número do WhatsApp já cadastrado');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user
      .create({
        data: {
          name: dto.name,
          email: dto.email,
          password: hashedPassword,
          whatsappNumber: dto.whatsappNumber,
          expedientes: { create: expedienteInicial(agoraNoBrasil().dia) },
        },
      })
      .catch((erro: unknown) => {
        // Dois cadastros iguais ao mesmo tempo passam pela conferência acima
        if (repetido(erro, 'email')) {
          throw new ConflictException('Email já cadastrado');
        }
        if (repetido(erro, 'whatsappNumber')) {
          throw new ConflictException('Número do WhatsApp já cadastrado');
        }
        throw erro;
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
}
