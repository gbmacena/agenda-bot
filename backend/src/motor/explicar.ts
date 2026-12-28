import { diaDaSemana, emHora } from '../common/datas';
import { mesmoTurno } from './opcoes';
import type { Livre, Motivo, Opcao, Pedido } from './tipos';

/** "45 min", "2h", "1h30" */
export function duracaoEscrita(min: number) {
  const horas = Math.floor(min / 60);
  const resto = min % 60;
  if (!horas) return `${resto} min`;
  return `${horas}h${resto ? String(resto).padStart(2, '0') : ''}`;
}

/** O que as faixas do dia dizem sobre o lugar. */
function sobreOEspaco(o: Opcao, f: Livre, menorServico: number) {
  const sobras = [o.de - f.de, f.ate - o.ate].filter(
    (s) => s > 0 && s < menorServico,
  );
  if (sobras.length) {
    return {
      contra: {
        codigo: 'BURACO',
        texto: `Deixa ${sobras.map(duracaoEscrita).join(' e ')} livres, pouco para qualquer serviço seu`,
      },
    };
  }
  if (o.de === f.de && o.ate === f.ate) {
    return {
      favor: {
        codigo: 'PREENCHE',
        texto: `Preenche o espaço inteiro entre ${emHora(f.de)} e ${emHora(f.ate)}`,
      },
    };
  }
  const vizinho =
    o.de === f.de && typeof f.antes === 'number'
      ? f.antes
      : o.ate === f.ate && typeof f.depois === 'number'
        ? f.depois
        : null;
  if (vizinho !== null) {
    return {
      favor: {
        codigo: 'ENCOSTA',
        texto: `Encosta no horário das ${emHora(vizinho)}, sem deixar buraco`,
      },
    };
  }
  const ponta =
    o.de === f.de && f.antes === 'EXPEDIENTE'
      ? 'começo'
      : o.ate === f.ate && f.depois === 'EXPEDIENTE'
        ? 'fim'
        : null;
  if (ponta) {
    return {
      favor: {
        codigo: 'ENCOSTA',
        texto: `No ${ponta} do expediente, sem deixar buraco`,
      },
    };
  }
  return {};
}

function habito(p: Pedido, o: Opcao) {
  if (p.tipo !== 'MARCAR') return null;
  const hora = p.min !== undefined && o.minutos <= 15;
  const dia = p.diaSemanaHabitual === diaDaSemana(o.dia);
  if (hora && dia) return `É quando ${p.nome} costuma vir`;
  if (hora) return `Na hora em que ${p.nome} costuma vir`;
  if (dia) return `No dia da semana em que ${p.nome} costuma vir`;
  return null;
}

const TURNOS = ['da manhã', 'da tarde', 'da noite'];
const turno = (min: number) =>
  TURNOS[min < 12 * 60 ? 0 : min < 18 * 60 ? 1 : 2];

/**
 * Por que este lugar: até dois motivos a favor, do mais forte ao mais fraco, e
 * um contra, quando pesa. Tudo o que aparece é verdade sobre o lugar.
 */
export function explicar(
  p: Pedido,
  o: Opcao,
  faixa: Livre,
  menorServico: number,
  { unica = false } = {},
): Motivo[] {
  const favor: Omit<Motivo, 'contra'>[] = [];
  const espaco = sobreOEspaco(o, faixa, menorServico);

  if (unica) {
    favor.push({ codigo: 'UNICA', texto: 'Era a única vaga em que cabia' });
  }
  const costume = habito(p, o);
  if (costume) favor.push({ codigo: 'HABITO', texto: costume });
  if (p.tipo === 'MOVER') {
    if (o.de === p.min) {
      favor.push({ codigo: 'HORA_IGUAL', texto: 'Mesma hora de antes' });
    }
    if (o.dias === 0) {
      favor.push({ codigo: 'PERTO', texto: 'No mesmo dia' });
    } else if (o.dias === 1) {
      favor.push({
        codigo: 'PERTO',
        texto: `Só um dia ${o.dia > p.dia ? 'depois' : 'antes'}`,
      });
    }
  }
  if (espaco.favor) favor.push(espaco.favor);

  const contra =
    espaco.contra ??
    (p.tipo === 'MOVER' && p.min !== undefined && !mesmoTurno(o.de, p.min)
      ? {
          codigo: 'MUDA_TURNO',
          texto: `Passa ${turno(p.min)} para ${turno(o.de).replace('da ', 'a ')}`,
        }
      : null);

  if (!favor.length && !contra) {
    favor.push({ codigo: 'LIVRE', texto: 'Livre, sem deixar buraco curto' });
  }
  return [
    ...favor.slice(0, 2).map((m) => ({ ...m, contra: false })),
    ...(contra ? [{ ...contra, contra: true }] : []),
  ];
}

/** A faixa livre em que o lugar está. */
export const faixaDe = (livres: readonly Livre[], o: Opcao) =>
  livres.find((f) => f.de <= o.de && o.ate <= f.ate)!;
