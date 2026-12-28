import { lerAmbiente } from './ambiente';

describe('ambiente', () => {
  const minimo = {
    DATABASE_URL: 'postgresql://banco',
    JWT_SECRET: 'segredo',
    LINK_SECRET: 'outro segredo',
  };

  it('diz tudo o que falta de uma vez', () => {
    expect(() => lerAmbiente({ JWT_SECRET: ' ' })).toThrow(
      'Falta definir no ambiente: DATABASE_URL, JWT_SECRET, LINK_SECRET',
    );
  });

  it('separa os sites por vírgula e tira a barra do fim', () => {
    const { sites, proxies } = lerAmbiente({
      ...minimo,
      FRONTEND_URLS: 'https://agenda.exemplo.com/, http://localhost:3001',
      TRUST_PROXY: '1',
    });

    expect(sites).toEqual([
      'https://agenda.exemplo.com',
      'http://localhost:3001',
    ]);
    expect(proxies).toBe(1);
  });

  it('sem TRUST_PROXY não confia em nenhum, e não aceita "true"', () => {
    expect(lerAmbiente(minimo).proxies).toBe(0);
    expect(() => lerAmbiente({ ...minimo, TRUST_PROXY: 'true' })).toThrow();
  });
});
