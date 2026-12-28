import { Injectable, NotFoundException } from '@nestjs/common';
import type { Servico } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { MudarServicoDto, NovoServicoDto } from './servicos.dto';
import type { ServicoSaida } from './servicos.saida';

const mostrar = (s: Servico): ServicoSaida => ({
  id: s.id,
  nome: s.nome,
  duracaoMin: s.duracaoMin,
  precoCentavos: s.precoCentavos,
  arquivado: s.arquivadoEm !== null,
});

@Injectable()
export class ServicosService {
  constructor(private prisma: PrismaService) {}

  async listar(userId: string) {
    const servicos = await this.prisma.servico.findMany({
      where: { userId },
      orderBy: [{ nome: 'asc' }, { id: 'asc' }],
    });
    return servicos.map(mostrar);
  }

  async criar(userId: string, dto: NovoServicoDto) {
    return mostrar(
      await this.prisma.servico.create({
        data: {
          userId,
          nome: dto.nome,
          duracaoMin: dto.duracaoMin,
          precoCentavos: dto.precoCentavos,
        },
      }),
    );
  }

  /** O que já foi marcado guarda a duração e o preço de quando foi marcado. */
  async mudar(userId: string, id: string, dto: MudarServicoDto) {
    const servico = await this.prisma.servico.findFirst({
      where: { id, userId },
    });
    if (!servico) throw new NotFoundException('Serviço não encontrado');
    return mostrar(
      await this.prisma.servico.update({
        where: { id },
        data: {
          nome: dto.nome,
          duracaoMin: dto.duracaoMin,
          precoCentavos: dto.precoCentavos,
          arquivadoEm:
            dto.arquivado === undefined
              ? undefined
              : dto.arquivado
                ? (servico.arquivadoEm ?? new Date())
                : null,
        },
      }),
    );
  }
}
