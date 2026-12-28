const { execSync } = require('node:child_process');

/**
 * Os testes gravam e apagam. Por isso só rodam no banco de TEST_DATABASE_URL,
 * que precisa ter "test" no nome, e nunca no do .env.
 */
module.exports = function prepararBanco() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || !new URL(url).pathname.includes('test')) {
    throw new Error(
      'Defina TEST_DATABASE_URL com um banco só de testes, como postgresql://usuario:senha@localhost:5432/agendabot_testes',
    );
  }
  process.env.DATABASE_URL = url;
  process.env.JWT_SECRET ??= 'segredo-so-de-teste';
  process.env.LINK_SECRET ??= 'outro-segredo-so-de-teste';
  execSync('npx prisma migrate deploy', { stdio: 'pipe', env: process.env });
};
