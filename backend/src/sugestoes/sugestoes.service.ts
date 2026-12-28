import { Injectable, NotFoundException } from '@nestjs/common';
import {
  DIA_MIN,
  emHora,
  emMinutos,
  instante,
  noBrasil,
  somarDias,
} from '../common/datas';
import { diaFalado, noDia } from '../common/texto';
import { lugarDe } from '../horarios/regras';
import { comNomes, mostrarHorario } from '../horarios/horarios.saida';
import { carregarAgenda } from '../motor/carregar-agenda';
import { quemAdianta } from '../motor/quem-adianta';
import type { Livre } from '../motor/tipos';
import { PrismaService } from '../prisma/prisma.service';
import { semVencidas } from '../planos/reservas';
import { sugerir } from './sugerir';
import type { AdiantamentosDto, SugestoesDto } from './sugestoes.dto';
import type { AdiantamentosSaida } from './sugestoes.saida';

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

  /**
   * Não reserva nada: a mensagem pode ir para mais de uma pessoa, e o
   * profissional move quem responder.
   */
  async aoDesmarcar(
    userId: string,
    { dia, de, ate, menosCliente }: AdiantamentosDto,
  ): Promise<AdiantamentosSaida> {
    const agora = new Date();
    const { livres, menorServico } = await carregarAgenda(this.prisma, userId, {
      de: dia,
      ate: dia,
      agora,
    });
    // A vaga é o espaço inteiro, com o que já estava livre ao lado
    const faixa = livres
      .get(dia)
      ?.find((f) => f.de < emMinutos(ate) && f.ate > emMinutos(de));
    if (!faixa) return { vaga: null, candidatos: [] };

    const depois = await this.prisma.horario.findMany({
      where: {
        userId,
        status: 'AGENDADO',
        inicio: {
          gte: instante(dia, faixa.ate),
          lt: instante(somarDias(dia, 31), 0),
        },
        clienteId: { not: menosCliente },
      },
      include: comNomes,
    });
    const noMesmoDia = await this.prisma.horario.findMany({
      where: {
        userId,
        status: { in: ['AGENDADO', 'RESERVADO'] },
        ...semVencidas(agora),
        inicio: { gte: instante(dia, 0), lt: instante(dia, DIA_MIN) },
      },
      select: { id: true, clienteId: true },
    });

    const horarios = new Map(depois.map((h) => [h.id, h]));
    // Quem encosta na vaga sai de onde está ao adiantar
    const vizinho = depois.find((h) => +h.inicio === +instante(dia, faixa.ate));
    const semEle = new Map<string, Livre>();
    if (vizinho) {
      const agenda = await carregarAgenda(this.prisma, userId, {
        de: dia,
        ate: dia,
        agora,
        menos: [vizinho.id],
      });
      const espaco = agenda.livres
        .get(dia)
        ?.find((f) => f.de <= faixa.de && faixa.ate <= f.ate);
      if (espaco) semEle.set(vizinho.id, espaco);
    }
    const lista = quemAdianta(
      { dia, faixa, menorServico, semEle },
      depois.map((h) => ({
        id: h.id,
        clienteId: h.clienteId,
        nome: h.cliente.nome,
        tipo: 'MOVER',
        semTelefone: !h.cliente.telefone,
        fixo: h.serieId !== null,
        ...lugarDe(h),
        diasOcupados: new Set(
          noMesmoDia.some((o) => o.clienteId === h.clienteId && o.id !== h.id)
            ? [dia]
            : [],
        ),
      })),
    );
    return {
      vaga: { dia, de: emHora(faixa.de), ate: emHora(faixa.ate) },
      candidatos: lista.map((s) => {
        const h = mostrarHorario(horarios.get(s.pedidoId)!);
        const hora = emHora(s.de);
        return {
          horarioId: h.id,
          cliente: h.cliente,
          servico: h.servico,
          de: { dia: h.dia, hora: h.hora },
          para: { dia, hora },
          motivos: s.motivos,
          mensagem: `Oi, ${h.cliente.nome}! Abriu um horário ${noDia(dia)}, às ${hora}. Quer adiantar o seu de ${diaFalado(h.dia)}, às ${h.hora}? Se quiser, me responda por aqui.`,
        };
      }),
    };
  }
}
