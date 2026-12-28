import type { APIRequestContext, Locator, Page } from "@playwright/test";
import { randomInt, randomUUID } from "node:crypto";
import { hojeEmSaoPaulo } from "../src/lib/agora";

const API = process.env.API!;
const DIA = 86_400_000;

export const somarDias = (dia: string, n: number) =>
  new Date(Date.parse(dia) + n * DIA).toISOString().slice(0, 10);

/** O dia da semana pedido (0 é domingo), daqui a pelo menos tantos dias. */
export function proximo(diaSemana: number, daquiA: number) {
  let dia = somarDias(hojeEmSaoPaulo(), daquiA);
  while (new Date(dia).getUTCDay() !== diaSemana) dia = somarDias(dia, 1);
  return dia;
}

/** Passa as semanas da agenda, esperando cada uma chegar. */
export async function irAteVer(page: Page, alvo: Locator) {
  for (let i = 0; i < 4; i++) {
    const aqui = await alvo
      .waitFor({ timeout: 1000 })
      .then(() => true)
      .catch(() => false);
    if (aqui) return;
    const semana = page.waitForResponse(/\/horarios\?/);
    await page.getByRole("button", { name: "Próxima semana" }).click();
    await semana;
  }
}

/** Uma conta nova que atende todo dia, das 8h às 18h, com um serviço. */
export async function criarConta(request: APIRequestContext) {
  const email = `${randomUUID()}@exemplo.com`;
  const senha = "senha-de-teste";
  let token = "";
  const pedir = async (
    metodo: "post" | "put" | "get",
    rota: string,
    data?: object,
  ) => {
    const r = await request[metodo](API + rota, {
      data,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!r.ok()) throw new Error(`${rota}: ${await r.text()}`);
    return (await r.json()).data;
  };

  await pedir("post", "/auth/register", {
    name: "Marina Duarte",
    email,
    password: senha,
    whatsappNumber: `55119${randomInt(1e7, 1e8)}`,
  });
  token = (await pedir("post", "/auth/login", { email, password: senha }))
    .access_token;
  await pedir("put", "/expediente", {
    valeDesde: hojeEmSaoPaulo(),
    dias: [0, 1, 2, 3, 4, 5, 6].map((diaSemana) => ({
      diaSemana,
      faixas: [{ de: "08:00", ate: "18:00" }],
    })),
  });
  const servico = await pedir("post", "/servicos", {
    nome: "Retorno",
    duracaoMin: 60,
  });

  return {
    pedir,
    cliente: (nome: string) =>
      pedir("post", "/clientes", { nome, telefone: "5500900000000" }),
    /** Mesmo em feriado: o teste passa em qualquer época do ano. */
    marcar: (clienteId: string, dia: string, hora: string) =>
      pedir("post", "/horarios", {
        clienteId,
        servicoId: servico.id,
        dia,
        hora,
        mesmoAssim: true,
      }),
    async entrar(page: Page) {
      await page.goto("/auth/login");
      await page.getByLabel("E-mail").fill(email);
      await page.getByLabel("Senha", { exact: true }).fill(senha);
      await page.getByRole("button", { name: "Entrar" }).click();
      await page.waitForURL("**/dashboard");
    },
  };
}
