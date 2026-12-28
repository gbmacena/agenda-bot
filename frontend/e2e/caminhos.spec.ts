import { expect, test } from "@playwright/test";
import { criarConta, proximo, somarDias } from "./apoio";

test("não atender na quinta: reservar, o cliente confirmar no celular, ver no painel", async ({
  page,
  request,
  browser,
  baseURL,
}) => {
  const conta = await criarConta(request);
  const quinta = proximo(4, 7);
  for (const [nome, hora] of [
    ["Paula Andrade", "10:00"],
    ["Igor Fontes", "14:00"],
  ]) {
    await conta.marcar((await conta.cliente(nome)).id, quinta, hora);
  }

  await conta.entrar(page);
  await page.getByRole("link", { name: "Não vou atender" }).click();
  await page.getByLabel("Dia", { exact: true }).fill(quinta);
  await expect(page.getByText("Paula Andrade")).toBeVisible();
  await page.getByRole("button", { name: "Reservar e preparar" }).click();
  await expect(page.getByText("0 de 2 resolvidos")).toBeVisible();

  // Nada é enviado: o botão só abre a conversa com o texto pronto
  const paula = page.getByRole("listitem").filter({ hasText: "Paula Andrade" });
  const conversa = await paula
    .getByRole("link", { name: /WhatsApp/ })
    .getAttribute("href");
  const texto = new URL(conversa!).searchParams.get("text")!;
  const link = texto.match(/http\S+\/remarcar\/[\w-]{43}/)![0];
  expect(link).toContain(baseURL);

  const celular = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  await celular.goto(link);
  await expect(celular.getByRole("heading")).toContainText(
    "Marina Duarte não vai atender quinta",
  );
  expect(
    await celular.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  // Escolher outro não confirma sozinho
  const outra = celular.locator("label").nth(1);
  await outra.click();
  await expect(celular.getByText("só fica sua depois")).toBeVisible();
  const [dia, hora] = (await outra.innerText()).split("\n");
  await celular.getByRole("button", { name: /^Confirmar/ }).click();
  await expect(
    celular.getByRole("heading", { name: "Confirmado" }),
  ).toBeFocused();
  await celular.reload();
  await expect(
    celular.getByRole("heading", { name: "Confirmado" }),
  ).toBeVisible();

  await page.reload();
  await expect(page.getByText("1 de 2 resolvidos")).toBeVisible();
  await expect(paula).toContainText(`Escolheu outro: ${dia}, ${hora}`);
});

test("marcar, desmarcar e mover alguém para a vaga", async ({
  page,
  request,
}) => {
  const conta = await criarConta(request);
  const quarta = proximo(3, 7);
  await conta.cliente("Paula Andrade");
  const igor = await conta.cliente("Igor Fontes");
  const depois = await conta.marcar(igor.id, somarDias(quarta, 7), "10:00");

  await conta.entrar(page);
  await page.getByRole("button", { name: "Marcar", exact: true }).click();
  const janela = page.getByRole("dialog");
  await janela.getByRole("combobox", { name: "Cliente" }).fill("paula");
  await page.keyboard.press("Enter");
  await janela.getByText("Outro dia e hora").click();
  await janela.getByLabel("Dia", { exact: true }).fill(quarta);
  await janela.getByLabel("Hora", { exact: true }).fill("10:00");
  await janela.getByRole("button", { name: "Marcar", exact: true }).click();
  // Em semana de feriado, a API pergunta antes
  const mesmoAssim = janela.getByRole("button", { name: /mesmo assim/i });
  const marcado = page.getByText(/^Paula Andrade: quarta/);
  await expect(mesmoAssim.or(marcado)).toBeVisible();
  if (await mesmoAssim.isVisible()) await mesmoAssim.click();
  await expect(marcado).toBeVisible();

  const balao = page.getByRole("button", { name: /Paula Andrade/ }).first();
  for (let i = 0; i < 3 && !(await balao.isVisible()); i++) {
    await page.getByRole("button", { name: "Próxima semana" }).click();
    await page.waitForLoadState("networkidle");
  }
  await balao.click();
  await janela.getByRole("button", { name: "Desmarcar" }).click();
  await janela.getByRole("button", { name: "O cliente" }).click();
  await expect(
    janela.getByRole("heading", { name: "Vaga aberta" }),
  ).toBeVisible();
  await janela
    .getByRole("button", { name: "Mover Igor Fontes para cá" })
    .click();
  await expect(page.getByText(/^Igor Fontes: quarta/)).toBeVisible();

  expect(await conta.pedir("get", `/horarios/${depois.id}`)).toMatchObject({
    dia: quarta,
    hora: "10:00",
  });
});
