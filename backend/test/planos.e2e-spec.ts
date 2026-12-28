import { instante, somarDias } from '../src/common/datas';
import type {
  ItemSaida,
  PlanoSaida,
  PropostaSaida,
} from '../src/planos/planos.saida';
import { subirApi, type Api, type Sessao } from './apoio/api';
import { diaComum, gravarHorario } from './apoio/conta';

describe('não vou atender', () => {
  let api: Api;
  let eu: Sessao;
  const dia = diaComum(20);
  const depois = diaComum(21);

  beforeAll(async () => {
    api = await subirApi();
  });
  afterAll(() => api.fechar());
  beforeEach(async () => {
    eu = await api.entrar();
  });

  const gravar = (cliente: string, d: string, hora: string, duracaoMin = 60) =>
    gravarHorario(api.prisma, eu.dono.id, d, hora, { cliente, duracaoMin });
  const horarios = () =>
    api.prisma.horario.findMany({
      where: { userId: eu.dono.id },
      orderBy: { inicio: 'asc' },
    });
  const simular = async (mais: object = {}) =>
    (await eu.pedir('post', '/planos/simulacao', { dia, ...mais })).dados;
  const itens = (lista: ItemSaida[]) =>
    lista.map(({ horario, para }) => ({
      horarioId: horario.id,
      para: para && { dia: para.dia, hora: para.hora },
    }));
  /** Bloqueia o dia aceitando o que o motor sugeriu. */
  const criar = async (): Promise<PlanoSaida> => {
    const { itens: lista } = await simular();
    const { dados } = await eu.pedir('post', '/planos', {
      dia,
      itens: itens(lista),
    });
    return dados;
  };
  const vencer = (id: string) =>
    api.prisma.proposta.update({
      where: { id },
      data: { venceEm: new Date(Date.now() - 1000) },
    });

  it('simular mostra para onde vai cada um e não grava nada', async () => {
    await gravar('Renato', dia, '08:00');
    await gravar('Débora', dia, '09:00', 45);
    const antes = await horarios();

    const plano = await simular();

    expect(plano).toMatchObject({ dia, de: '00:00', ate: '24:00' });
    expect(plano.itens).toHaveLength(2);
    for (const item of plano.itens as ItemSaida[]) {
      expect(item.para!.dia).not.toBe(dia);
      expect(item.para!.motivos.length).toBeGreaterThan(0);
      expect(item.outras.length).toBeGreaterThan(0);
    }
    expect(await horarios()).toEqual(antes);
    expect(
      await api.prisma.bloqueio.count({ where: { userId: eu.dono.id } }),
    ).toBe(0);
  });

  it('meio dia: só mexe em quem está no período, e o resto do dia vale', async () => {
    const manha = await gravar('Ana', dia, '09:00');
    const tarde = await gravar('Bia', dia, '14:00');

    const plano = await simular({ de: '13:00', ate: '18:00' });

    expect(plano.itens).toHaveLength(1);
    expect(plano.itens[0].horario.id).toBe(tarde.id);
    expect(plano.itens[0].para).toMatchObject({ dia, hora: '12:00' });
    expect(manha.status).toBe('AGENDADO');
  });

  it('reserva tudo de uma vez, com mensagem, prazo e histórico', async () => {
    const renato = await gravar('Renato', dia, '08:00');

    const plano = await criar();
    const [p] = plano.propostas;

    expect(p).toMatchObject({ status: 'AGUARDANDO', horarioId: renato.id });
    expect(p.mensagem!.texto).toMatch(
      /^Oi, Renato! Não vou conseguir atender .+ às 08:00\. Separei .+: \{link\}$/,
    );
    expect(p.mensagem!.token).toMatch(/^[\w-]{43}$/);
    const lista = await horarios();
    expect(lista.map((h) => h.status).sort()).toEqual([
      'RESERVADO',
      'SUSPENSO',
    ]);
    const gravada = await api.prisma.proposta.findUniqueOrThrow({
      where: { id: p.id },
    });
    expect(JSON.stringify(gravada)).not.toContain(p.mensagem!.token);
    const horas = (+gravada.venceEm! - Date.now()) / 3_600_000;
    expect(horas).toBeGreaterThan(23.9);
    expect(horas).toBeLessThanOrEqual(24);

    const aberto = await eu.pedir('get', `/horarios/${renato.id}`);
    expect(aberto.dados.historico[0].acao).toBe('SUSPENSO');
    expect(aberto.dados.planoId).toBe(plano.id);
    // O mesmo link volta ao abrir de novo
    const outraVez = await eu.pedir('get', `/planos/${plano.id}`);
    expect(outraVez.dados).toEqual(plano);
  });

  it('a vaga reservada não aceita outro, e o dia fica bloqueado', async () => {
    await gravar('Renato', dia, '08:00');
    const { propostas } = await criar();
    const novo = await gravar('Outro', somarDias(dia, 40), '08:00');

    const nela = await eu.pedir('patch', `/horarios/${novo.id}`, {
      ...propostas[0].para,
      mesmoAssim: true,
    });
    const noDia = await eu.pedir('patch', `/horarios/${novo.id}`, {
      dia,
      hora: '15:00',
    });

    expect([nela.status, nela.erro.motivo]).toEqual([409, 'OCUPADO']);
    expect([noDia.status, noDia.erro.motivo]).toEqual([409, 'BLOQUEADO']);
  });

  it('a agenda mudou desde a simulação: nada é gravado pela metade', async () => {
    await gravar('Renato', dia, '08:00');
    await gravar('Débora', dia, '09:00');
    const { itens: lista } = await simular();
    const pedido = itens(lista);
    // Alguém toma a vaga do segundo
    await gravar('Intruso', pedido[1].para!.dia, pedido[1].para!.hora);
    const antes = await horarios();

    const { status, erro } = await eu.pedir('post', '/planos', {
      dia,
      itens: pedido,
    });

    expect([status, erro.motivo]).toEqual([409, 'PLANO_MUDOU']);
    const refeito: ItemSaida[] = erro.dados.simulacao.itens;
    expect(refeito[0].para).toMatchObject(pedido[0].para!);
    expect(refeito[1].para).not.toMatchObject(pedido[1].para!);
    expect(await horarios()).toEqual(antes);
    expect(
      await api.prisma.bloqueio.count({ where: { userId: eu.dono.id } }),
    ).toBe(0);

    // Também para quem entrou no dia depois
    await gravar('Nova', dia, '15:00');
    const faltando = await eu.pedir('post', '/planos', {
      dia,
      itens: itens(refeito),
    });
    expect(faltando.erro.motivo).toBe('PLANO_MUDOU');
  });

  it('trocar um refaz os outros em volta, e nulo é resolver à mão', async () => {
    await gravar('Renato', dia, '08:00');
    await gravar('Débora', dia, '09:00');
    const [renato, debora]: ItemSaida[] = (await simular()).itens;

    const { itens: troca } = await simular({
      fixados: [
        { horarioId: renato.horario.id, para: null },
        {
          horarioId: debora.horario.id,
          para: { dia: debora.outras[0].dia, hora: debora.outras[0].hora },
        },
      ],
    });

    expect(troca[0]).toMatchObject({
      para: null,
      semVaga: { codigo: 'A_MAO' },
    });
    expect(troca[1].para).toMatchObject({
      dia: debora.outras[0].dia,
      hora: debora.outras[0].hora,
    });
  });

  it('a reserva vence sozinha: some da agenda e volta a ser vaga', async () => {
    await gravar('Renato', dia, '08:00');
    const { id, propostas } = await criar();
    const { dia: novoDia, hora } = propostas[0].para!;
    await vencer(propostas[0].id);

    // Antes de qualquer gravação, ninguém lê a reserva vencida
    const noDia = await eu.pedir(
      'get',
      `/horarios?de=${novoDia}&ate=${novoDia}`,
    );
    expect(noDia.dados).toEqual([]);
    const plano = await eu.pedir('get', `/planos/${id}`);
    expect(plano.dados.propostas[0]).toMatchObject({
      status: 'VENCIDA',
      mensagem: null,
    });

    const outro = await gravar('Outro', somarDias(dia, 40), '08:00');
    const mudou = await eu.pedir('patch', `/horarios/${outro.id}`, {
      dia: novoDia,
      hora,
    });
    expect(mudou.status).toBe(200);
    expect(
      await api.prisma.proposta.findUnique({ where: { id: propostas[0].id } }),
    ).toMatchObject({ status: 'VENCIDA', reservaId: null });
  });

  it('reservar de novo troca a vaga e o link', async () => {
    await gravar('Renato', dia, '08:00');
    const { propostas } = await criar();
    const [antes] = propostas;
    await vencer(antes.id);
    const opcoes = await eu.pedir('get', `/propostas/${antes.id}/opcoes`);
    const nova = opcoes.dados[1];

    const { status, dados } = await eu.pedir(
      'post',
      `/propostas/${antes.id}/reserva`,
      { dia: nova.dia, hora: nova.hora },
    );

    expect(status).toBe(200);
    const [p]: PropostaSaida[] = dados.propostas;
    expect(p).toMatchObject({
      status: 'AGUARDANDO',
      para: { dia: nova.dia, hora: nova.hora },
    });
    expect(p.mensagem!.token).not.toBe(antes.mensagem!.token);
    expect((await horarios()).map((h) => h.status).sort()).toEqual([
      'RESERVADO',
      'SUSPENSO',
    ]);
  });

  it('remarcar à mão, até na própria vaga reservada, encerra a proposta', async () => {
    const renato = await gravar('Renato', dia, '08:00');
    const { id, propostas } = await criar();

    const { status, dados } = await eu.pedir(
      'patch',
      `/horarios/${renato.id}`,
      propostas[0].para!,
    );

    expect([status, dados.status]).toEqual([200, 'AGENDADO']);
    expect(await horarios()).toHaveLength(1);
    const plano = await eu.pedir('get', `/planos/${id}`);
    expect(plano.dados.propostas[0].status).toBe('RESOLVIDA');
    expect((await eu.pedir('get', '/planos?abertos=true')).dados).toEqual([]);
    const mensagem = await eu.pedir(
      'post',
      `/propostas/${propostas[0].id}/mensagem`,
    );
    expect(mensagem.erro.motivo).toBe('SEM_LINK');
  });

  it('desmarcar um suspenso solta a vaga e conta como do profissional', async () => {
    const renato = await gravar('Renato', dia, '08:00');
    await criar();
    await eu.pedir('post', `/horarios/${renato.id}/cancelamento`, {
      quem: 'CLIENTE',
    });
    expect(await horarios()).toMatchObject([
      { status: 'CANCELADO', canceladoPor: 'PROFISSIONAL' },
    ]);
  });

  it('bloquear um dia com vaga reservada avisa e solta a reserva', async () => {
    await gravar('Renato', dia, '08:00');
    const { id, propostas } = await criar();
    const novoDia = propostas[0].para!.dia;

    const aviso = await simular({ dia: novoDia });
    expect(aviso.reservasPerdidas).toEqual(['Renato']);
    const { status } = await eu.pedir('post', '/bloqueios', { dia: novoDia });

    expect(status).toBe(201);
    const plano = await eu.pedir('get', `/planos/${id}`);
    expect(plano.dados.propostas[0].status).toBe('SEM_VAGA');
    expect((await horarios()).map((h) => h.status)).toEqual(['SUSPENSO']);
  });

  it('bloqueio simples: recusa com gente dentro, e só desfaz sem pendência', async () => {
    await gravar('Renato', dia, '08:00');
    const cheio = await eu.pedir('post', '/bloqueios', { dia });
    expect(cheio.erro.motivo).toBe('TEM_HORARIOS');

    const vazio = await eu.pedir('post', '/bloqueios', {
      dia,
      de: '12:00',
      ate: '14:00',
      motivo: 'Médico',
    });
    expect(vazio.dados).toMatchObject({ dia, de: '12:00', ate: '14:00' });
    expect(
      (await eu.pedir('delete', `/bloqueios/${vazio.dados.id}`)).status,
    ).toBe(200);

    await criar();
    const { dados } = await eu.pedir('get', `/bloqueios?de=${dia}&ate=${dia}`);
    expect(dados).toHaveLength(1);
    const preso = await eu.pedir('delete', `/bloqueios/${dados[0].id}`);
    expect(preso.erro.motivo).toBe('PLANO_ABERTO');
  });

  it('bloquear o mesmo período de novo não cria outro bloqueio', async () => {
    const bloqueios = async () =>
      (await eu.pedir('get', `/bloqueios?de=${dia}&ate=${dia}`)).dados;
    const [a, b] = await Promise.all([
      eu.pedir('post', '/bloqueios', { dia }),
      eu.pedir('post', '/bloqueios', { dia }),
    ]);
    expect([a.status, b.status]).toEqual([201, 201]);
    expect(b.dados.id).toBe(a.dados.id);

    // Marcou alguém "mesmo assim" no dia fechado e fechou o dia de novo
    const horarioIds: string[] = [];
    for (const [cliente, hora] of [
      ['Renato', '08:00'],
      ['Débora', '09:00'],
    ]) {
      horarioIds.push((await gravar(cliente, dia, hora)).id);
      const { id } = await criar();
      expect(await bloqueios()).toMatchObject([
        { id: a.dados.id, planoId: id },
      ]);
    }
    // Só reabre o dia quando os dois planos acabam
    const reabrir = () => eu.pedir('delete', `/bloqueios/${a.dados.id}`);
    for (const horarioId of horarioIds.reverse()) {
      expect((await reabrir()).erro.motivo).toBe('PLANO_ABERTO');
      await eu.pedir('post', `/horarios/${horarioId}/cancelamento`, {
        quem: 'PROFISSIONAL',
      });
    }
    expect((await reabrir()).status).toBe(200);
  });

  it('mais de 60 pessoas pede para dividir', async () => {
    const { id: clienteId } = await api.prisma.cliente.create({
      data: { userId: eu.dono.id, nome: 'Fila' },
    });
    const { id: servicoId } = await api.prisma.servico.create({
      data: { userId: eu.dono.id, nome: 'Rápido', duracaoMin: 5 },
    });
    await api.prisma.horario.createMany({
      data: Array.from({ length: 61 }, (_, i) => ({
        userId: eu.dono.id,
        clienteId,
        servicoId,
        inicio: instante(dia, 480 + i * 5),
        fim: instante(dia, 485 + i * 5),
      })),
    });
    const { status, erro } = await eu.pedir('post', '/planos/simulacao', {
      dia,
    });
    expect(status).toBe(400);
    expect(erro.message).toContain('Divida o período');
  });

  it('período errado é 400, e nada de outra conta aparece', async () => {
    await gravar('Renato', dia, '08:00');
    const { id, propostas } = await criar();
    const [{ id: bloqueio }] = (
      await eu.pedir('get', `/bloqueios?de=${dia}&ate=${dia}`)
    ).dados;
    for (const corpo of [
      { dia: '2020-01-01' },
      { dia, de: '10:00' },
      { dia, de: '10:00', ate: '10:00' },
    ]) {
      const { status } = await eu.pedir('post', '/planos/simulacao', corpo);
      expect(status).toBe(400);
    }

    const outra = await api.entrar();
    const p = propostas[0].id;
    const rotas = [
      outra.pedir('get', `/planos/${id}`),
      outra.pedir('post', `/propostas/${p}/mensagem`),
      outra.pedir('get', `/propostas/${p}/opcoes`),
      outra.pedir('post', `/propostas/${p}/reserva`, {
        dia: depois,
        hora: '08:00',
      }),
      outra.pedir('delete', `/bloqueios/${bloqueio}`),
    ];
    for (const r of await Promise.all(rotas)) expect(r.status).toBe(404);
    expect((await outra.pedir('get', '/planos')).dados).toEqual([]);
    expect(
      (await outra.pedir('get', `/bloqueios?de=${dia}&ate=${dia}`)).dados,
    ).toEqual([]);
  });
});
