import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Recusa, Rota } from '../common/documentacao';
import { PrismaService } from '../prisma/prisma.service';

export class SaudeSaida {
  /** @example "ok" */
  banco!: string;
}

@ApiTags('saude')
@Controller('health')
export class SaudeController {
  constructor(private prisma: PrismaService) {}

  @Get()
  @Rota('A API está de pé e o banco responde', SaudeSaida)
  @Recusa(503, 'O banco não respondeu')
  async ver(): Promise<SaudeSaida> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException('O banco não respondeu');
    }
    return { banco: 'ok' };
  }
}
