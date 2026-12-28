export interface Ambiente {
  porta: number;
  /** De quais endereços o navegador pode chamar a API. */
  sites: string[];
  /** Quantos proxies ficam na frente. Sem isso, o limite por IP contaria o do proxy. */
  proxies: number;
}

const OBRIGATORIAS = ['DATABASE_URL', 'JWT_SECRET', 'LINK_SECRET'];

/** Lê as variáveis de ambiente e se recusa a subir se faltar alguma. */
export function lerAmbiente(env: NodeJS.ProcessEnv): Ambiente {
  const faltam = OBRIGATORIAS.filter((nome) => !env[nome]?.trim());
  if (faltam.length) {
    throw new Error(`Falta definir no ambiente: ${faltam.join(', ')}`);
  }
  const proxies = Number(env.TRUST_PROXY || 0);
  if (!Number.isInteger(proxies) || proxies < 0) {
    throw new Error('TRUST_PROXY é o número de proxies, como 1');
  }
  return {
    porta: Number(env.PORT || 3000),
    sites: (env.FRONTEND_URLS || 'http://localhost:3001,http://127.0.0.1:3001')
      .split(',')
      .map((url) => url.trim().replace(/\/$/, ''))
      .filter(Boolean),
    proxies,
  };
}
