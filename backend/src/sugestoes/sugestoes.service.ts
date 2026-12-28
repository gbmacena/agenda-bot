import { Injectable, NotFoundException } from '@nestjs/common';
import { noBrasil } from '../common/datas';
import { PrismaService } from '../prisma/prisma.service';
import { sugerir } from './sugerir';
import type { SugestoesDto } from './sugestoes.dto';

@Injectable()
export class SugestoesService {
  constructor(private prisma: PrismaService) {}

  /** Só lê. Quem confere de verdade é a gravação. */
  async aoMarcar(userId: string, dto: SugestoesDto) {
    const [cliente, servico] = await Promise.all([
      this.prisma.cliente.findFirst({ where: { id: dto.clienteId, userId } }),
      this.prisma.servico.findFirst({ where: { id: dto.servicoId, userId } }),
    ]);
    if (!cliente) throw new NotFoundException('Cliente não encontrado');
    if (!servico) throw new NotFoundException('Serviço não encontrado');

    const agora = new Date();
    return sugerir(this.prisma, userId, {
      cliente,
      duracao: dto.duracaoMin ?? servico.duracaoMin,
      dia: dto.aPartirDe ?? noBrasil(agora).dia,
      agora,
    });
  }
}
