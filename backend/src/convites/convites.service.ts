import { Injectable, NotFoundException } from '@nestjs/common';
import { Conflito } from '../common/conflito';
import { emHora, emMinutos, instante, noBrasil } from '../common/datas';
import { comAgendaTravada, type Transacao } from '../horarios/agenda-travada';
import { registrar } from '../horarios/historico';
import { periodo } from '../horarios/regras';
import { MINUTOS_PARA_O_CLIENTE } from '../motor/livres';
import {
  comHorario,
  vagasPara,
  type PropostaCompleta,
} from '../planos/opcoes-da-proposta';
import type { LugarDto } from '../planos/planos.dto';
import { statusDe } from '../planos/planos.saida';
import { soltar } from '../planos/reservas';
import { PrismaService } from '../prisma/prisma.service';
import type { ConviteSaida } from './convites.saida';
import { hashDe } from './token';

@Injectable()
export class ConvitesService {
  constructor(private prisma: PrismaService) {}

  /** Não altera nada: a prévia do WhatsApp abre a página sozinha. */
  async abrir(token: string): Promise<ConviteSaida> {
    const agora = new Date();
    return mostrar(
      this.prisma,
      await achar(this.prisma, { tokenHash: hashValido(token) }),
      agora,
    );
  }

  aceitar(token: string, escolha: LugarDto): Promise<ConviteSaida> {
    return this.responder(token, async (tx, p, agora) => {
      const novo = instante(escolha.dia, emMinutos(escolha.hora));
      // A resposta se perdeu no caminho e a pessoa tocou de novo
      if (p.status === 'ACEITA' && +novo === +p.escolhidoInicio!) return;
      exigirEspera(p);

      const vagas = await vagasPara(tx, p, agora, MINUTOS_PARA_O_CLIENTE);
      const min = emMinutos(escolha.hora);
      const reservado = +novo === +p.sugeridoInicio!;
      if (!reservado && !(await vagas.cabe({ dia: escolha.dia, min }))) {
        throw new Conflito(
          'VAGA_OCUPADA',
          'Acabaram de ocupar esse horário. Escolha outro.',
          { opcoes: (await vagas.melhores()).map(semMotivo) },
        );
      }

      const antes = p.horario;
      // Primeiro a vaga reservada sai, depois o horário entra: a restrição do
      // banco é conferida a cada comando
      await soltar(tx, [p], 'ACEITA');
      await tx.proposta.update({
        where: { id: p.id },
        data: { escolhidoInicio: novo, respondidaEm: agora },
      });
      const depois = await tx.horario.update({
        where: { id: antes.id },
        data: {
          ...periodo({
            dia: escolha.dia,
            min,
            duracao: duracaoDe(antes),
          }),
          status: 'AGENDADO',
          conflitoAntigo: false,
          mexido: antes.serieId !== null,
        },
      });
      await registrar(tx, antes.id, 'CLIENTE', 'MOVIDO', antes, depois);
    });
  }

  recusar(token: string): Promise<ConviteSaida> {
    return this.responder(token, async (tx, p, agora) => {
      if (p.status === 'RECUSADA') return;
      exigirEspera(p);
      await soltar(tx, [p], 'RECUSADA');
      await tx.proposta.update({
        where: { id: p.id },
        data: { respondidaEm: agora },
      });
    });
  }

  /**
   * Acha o dono pelo link sem travar, trava a agenda dele e lê a proposta de
   * novo: entre abrir a página e tocar, tudo pode ter mudado.
   */
  private async responder(
    token: string,
    acao: (tx: Transacao, p: PropostaCompleta, agora: Date) => Promise<void>,
  ) {
    const tokenHash = hashValido(token);
    const { plano } = await achar(this.prisma, { tokenHash });
    return comAgendaTravada(this.prisma, plano.userId, async (tx, agora) => {
      const p = await achar(tx, { tokenHash });
      await acao(tx, p, agora);
      return mostrar(tx, await achar(tx, { id: p.id }), agora);
    });
  }
}

const naoExiste = () => new NotFoundException('Este link não abre mais.');

/** Torto, inexistente ou de uma reserva antiga: sempre o mesmo 404. */
function hashValido(token: string) {
  if (!/^[\w-]{43}$/.test(token)) throw naoExiste();
  return hashDe(token);
}

async function achar(
  tx: Transacao,
  onde: { tokenHash: string } | { id: string },
): Promise<PropostaCompleta> {
  const proposta = await tx.proposta.findUnique({
    where: onde,
    include: comHorario,
  });
  if (!proposta) throw naoExiste();
  return proposta;
}

function exigirEspera(p: PropostaCompleta) {
  switch (p.status) {
    case 'AGUARDANDO':
      return;
    case 'VENCIDA':
      throw new Conflito('VENCIDO', 'O prazo para responder passou.');
    case 'ACEITA':
    case 'RECUSADA':
      throw new Conflito('JA_RESPONDIDO', 'Você já respondeu.');
    default:
      throw new Conflito('RESOLVIDO', 'Este horário já foi resolvido.');
  }
}

const duracaoDe = (h: { inicio: Date; fim: Date }) =>
  (+h.fim - +h.inicio) / 60_000;

/** O motivo fala da agenda de quem atende: não vai para o cliente. */
const semMotivo = (o: { dia: string; de: number }) => ({
  dia: o.dia,
  hora: emHora(o.de),
});

const lugar = (inicio: Date) => {
  const { dia, hora } = noBrasil(inicio);
  return { dia, hora };
};

async function mostrar(
  tx: Transacao,
  p: PropostaCompleta,
  agora: Date,
): Promise<ConviteSaida> {
  let estado = statusDe(p, agora);
  // Aceito e depois desmarcado ou bloqueado: não dá para dizer que está marcado
  if (
    estado === 'ACEITA' &&
    ['CANCELADO', 'SUSPENSO'].includes(p.horario.status)
  ) {
    estado = 'RESOLVIDA';
  }
  const esperando = estado === 'AGUARDANDO';
  return {
    estado,
    quem: p.plano.user.name,
    whatsapp: p.plano.user.whatsappNumber,
    servico: p.horario.servico.nome,
    duracaoMin: duracaoDe(p.horario),
    antes: lugar(p.originalInicio),
    lugar: esperando
      ? lugar(p.sugeridoInicio!)
      : estado === 'ACEITA'
        ? lugar(p.horario.inicio)
        : null,
    venceEm: esperando ? p.venceEm : null,
    opcoes: esperando
      ? (
          await (
            await vagasPara(tx, p, agora, MINUTOS_PARA_O_CLIENTE)
          ).melhores()
        ).map(semMotivo)
      : [],
  };
}
