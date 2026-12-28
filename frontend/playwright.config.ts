import { defineConfig } from "@playwright/test";

const { TEST_DATABASE_URL, PORTA_API = "3100", PORTA_SITE = "3101" } =
  process.env;

// Os testes gravam: nunca no banco do .env
if (!TEST_DATABASE_URL || !new URL(TEST_DATABASE_URL).pathname.includes("test"))
  throw new Error(
    "Defina TEST_DATABASE_URL com um banco só de testes, como postgresql://usuario:senha@localhost:5432/agendabot_testes",
  );

const site = `http://localhost:${PORTA_SITE}`;
const api = `http://localhost:${PORTA_API}`;
process.env.API = api;

/** Sobe os dois lados já compilados e percorre a tela como uma pessoa. */
export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL: site,
    // Nesta máquina, o Chrome que já existe. No CI, o Chromium do Playwright
    channel: process.env.CI ? undefined : "chrome",
    locale: "pt-BR",
    // Fora do Brasil de propósito: a agenda não depende do computador
    timezoneId: "Asia/Tokyo",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "npx prisma migrate deploy && npm run build && node dist/main",
      cwd: "../backend",
      url: `${api}/health`,
      timeout: 120_000,
      env: {
        DATABASE_URL: TEST_DATABASE_URL,
        JWT_SECRET: "segredo-so-de-teste",
        LINK_SECRET: "outro-segredo-so-de-teste",
        BOT_API_KEY: "chave-so-de-teste",
        FRONTEND_URLS: site,
        PORT: PORTA_API,
      },
    },
    {
      command: `npm run build && npm start -- -p ${PORTA_SITE}`,
      url: site,
      timeout: 240_000,
      env: { NEXT_PUBLIC_API_URL: api },
    },
  ],
});
