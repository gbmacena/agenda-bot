const base = require('./jest.config');

/** Testes que precisam do PostgreSQL de verdade: disputa, restrição e migração. */
module.exports = {
  ...base,
  testMatch: ['**/*.int-spec.ts'],
  globalSetup: '<rootDir>/test/apoio/preparar-banco.js',
  testTimeout: 30_000,
};
