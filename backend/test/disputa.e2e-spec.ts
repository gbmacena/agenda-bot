import { ConvitesService } from '../src/convites/convites.service';
import { subirApi, type Api } from './apoio/api';
import { diaComum, gravarHorario } from './apoio/conta';
import { fecharDia } from './apoio/plano';

const RODADAS = 12;
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('respostas ao mesmo tempo', () => {
  let api: Api;
  let convites: ConvitesService;
  const dia = diaComum(20);

  beforeAll(async () => {
    api = await subirApi();
    // Sem passar pelo limite por IP
    convites = api.app.get(ConvitesService);
  });
  afterAll(() => api.fechar());

  /** Um dia bloqueado com duas pessoas, cada uma com a sua reserva. */
  const montar = async () => {
    const eu = await api.entrar();
    await gravarHorario(api.prisma, eu.dono.id, dia, '10:00');
    await gravarHorario(api.prisma, eu.dono.id, dia, '14:00');
    const { propostas } = await fecharDia(eu, dia);
    return { eu, propostas, links: propostas.map((p) => p.mensagem!.token) };
  };

  it('dois links na mesma vaga: um leva, o outro segue com a sua reserva', async () => {
    for (let i = 0; i < RODADAS; i++) {
      const { propostas, links } = await montar();
      // Livre para as duas, e não reservada para nenhuma
      const vaga = (await convites.abrir(links[0])).opcoes[0];

      const respostas = await Promise.allSettled(
        links.map((l) => convites.aceitar(l, vaga)),
      );

      expect(respostas.map((r) => r.status).sort()).toEqual([
        'fulfilled',
        'rejected',
      ]);
      const perdeu = respostas.findIndex((r) => r.status === 'rejected');
      const { reason } = respostas[perdeu] as PromiseRejectedResult;
      expect(reason).toMatchObject({ motivo: 'VAGA_OCUPADA' });
      expect(reason.dados.opcoes.length).toBeGreaterThan(0);
      expect(reason.dados.opcoes).not.toContainEqual(vaga);
      expect(await convites.abrir(links[perdeu])).toMatchObject({
        estado: 'AGUARDANDO',
        lugar: {
          dia: propostas[perdeu].para!.dia,
          hora: propostas[perdeu].para!.hora,
        },
      });
    }
  });

  it('aceite, troca, recusa, mudança à mão e prazo juntos nunca deixam a agenda torta', async () => {
    const fins = new Set<string>();
    for (let i = 0; i < RODADAS; i++) {
      const { eu, propostas, links } = await montar();
      const [p] = propostas;
      const { opcoes } = await convites.abrir(links[0]);
      const lugar = { dia: p.para!.dia, hora: p.para!.hora };
      const acoes = [
        () => convites.aceitar(links[0], lugar),
        () => convites.aceitar(links[0], lugar),
        () => convites.aceitar(links[0], opcoes[0]),
        () => convites.recusar(links[0]),
        () => eu.pedir('patch', `/horarios/${p.horarioId}`, opcoes[1]),
        () =>
          eu.pedir('post', `/horarios/${p.horarioId}/cancelamento`, {
            quem: 'CLIENTE',
          }),
        () =>
          api.prisma.proposta.updateMany({
            where: { id: p.id },
            data: { venceEm: new Date(Date.now() - 1000) },
          }),
      ];
      // Cada rodada começa por uma ação diferente
      await Promise.allSettled(
        acoes.map(async (acao, n) => {
          await espera(((n + i) % acoes.length) * 3);
          return acao();
        }),
      );

      const proposta = await api.prisma.proposta.findUniqueOrThrow({
        where: { id: p.id },
        include: { horario: { include: { historico: true } } },
      });
      const { horario } = proposta;
      const caso = `rodada ${i}: ${proposta.status} e ${horario.status}`;
      fins.add(proposta.status);

      // Só quem espera resposta segura vaga
      expect([caso, !!proposta.reservaId]).toEqual([
        caso,
        proposta.status === 'AGUARDANDO',
      ]);
      const reservas = await api.prisma.horario.findMany({
        where: { userId: eu.dono.id, status: 'RESERVADO' },
        include: { reservaDe: true },
      });
      expect([caso, reservas.every((r) => r.reservaDe)]).toEqual([caso, true]);
      // Sem resposta que valha, a pessoa continua "a remarcar"
      const esperado = {
        ACEITA: ['AGENDADO', 'CANCELADO'],
        RESOLVIDA: ['AGENDADO', 'CANCELADO'],
      }[proposta.status as string] ?? ['SUSPENSO'];
      expect([caso, esperado]).toEqual([
        caso,
        expect.arrayContaining([horario.status]),
      ]);
      // O cliente responde uma vez só
      const doCliente = horario.historico.filter(
        (h) => h.autor === 'CLIENTE' && h.acao === 'MOVIDO',
      );
      expect([caso, doCliente.length]).toEqual([
        caso,
        proposta.status === 'ACEITA' ? 1 : 0,
      ]);
    }
    // As rodadas passam mesmo por finais diferentes
    expect(fins.size).toBeGreaterThan(1);
  });
});
