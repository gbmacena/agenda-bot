import { createHash, createHmac } from 'node:crypto';

/**
 * O link é calculado, e não sorteado: assim o mesmo link volta sempre que o
 * profissional abre o plano, e o banco guarda só o hash. Sem o LINK_SECRET,
 * uma cópia do banco não abre link nenhum.
 */
export const tokenDe = (propostaId: string, versao: number) =>
  createHmac('sha256', process.env.LINK_SECRET!)
    .update(`${propostaId}.${versao}`)
    .digest('base64url');

export const hashDe = (token: string) =>
  createHash('sha256').update(token).digest('hex');
