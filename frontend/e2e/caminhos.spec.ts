import { expect, test } from "@playwright/test";
import { criarConta, irAteVer, proximo, somarDias } from "./apoio";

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
  await irAteVer(page, balao);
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

test("cliente fixo: repetir, mudar todas as próximas e parar", async ({
  page,
  request,
}) => {
  const conta = await criarConta(request);
  const paula = await conta.cliente("Paula Andrade");
  const primeiro = proximo(3, 7);
  const datas = async () => {
    const todos = await conta.pedir("get", `/clientes/${paula.id}`);
    return todos.horarios.filter(
      (h: { status: string }) => h.status === "AGENDADO",
    ) as { dia: string; hora: string }[];
  };

  await conta.entrar(page);
  // As sugestões só chegam depois do clique, e não podem desfazer a escolha
  let soltar = () => {};
  const presas = new Promise<void>((r) => (soltar = r));
  await page.route(/\/sugestoes\?/, async (rota) => {
    await presas;
    await rota.continue();
  });
  await page.goto(`/dashboard/clientes/${paula.id}`);
  await page.getByRole("button", { name: "Marcar horário" }).click();
  const janela = page.getByRole("dialog");
  await expect(janela.getByText("Buscando os melhores")).toBeVisible();
  await janela.getByText("Outro dia e hora").click();
  soltar();
  await expect(janela.getByRole("radio")).not.toHaveCount(1);
  await expect(janela.getByLabel("Outro dia e hora")).toBeChecked();
  await janela.getByLabel("Dia", { exact: true }).fill(primeiro);
  await janela.getByLabel("Hora", { exact: true }).fill("10:00");
  await janela.getByLabel("Repetir").selectOption("Toda semana");
  await janela.getByRole("button", { name: "Ver as datas" }).click();
  expect(await datas()).toHaveLength(0);
  await janela.getByRole("button", { name: /^Marcar \d+ datas$/ }).click();
  await expect(page.getByText("Toda quarta, 10:00")).toBeVisible();
  const antes = await datas();
  expect(antes.length).toBeGreaterThan(8);

  // A agenda abre a data, e a mudança vale para as que vêm depois
  await page.getByRole("link", { name: "Agenda", exact: true }).click();
  const balao = page.getByRole("button", { name: /Paula Andrade/ }).first();
  await irAteVer(page, balao);
  await balao.click();
  await janela.getByRole("button", { name: "Mudar" }).click();
  await janela.getByText("Esta e todas as próximas").click();
  await janela.getByLabel("Hora", { exact: true }).fill("16:00");
  await janela.getByRole("button", { name: "Mudar", exact: true }).click();
  await expect(janela).toBeHidden();
  const depois = await datas();
  expect(depois.map((h) => h.dia)).toEqual(antes.map((h) => h.dia));
  expect(new Set(depois.map((h) => h.hora))).toEqual(new Set(["16:00"]));

  await page.goto(`/dashboard/clientes/${paula.id}`);
  await page.getByRole("button", { name: "Parar de repetir" }).click();
  await janela.getByRole("button", { name: "O cliente" }).click();
  await expect(page.getByText("Toda quarta")).toBeHidden();
  expect(await datas()).toHaveLength(0);
});

test("números: conta nova diz o que falta em vez de mostrar zeros", async ({
  page,
  request,
}) => {
  const conta = await criarConta(request);
  await conta.entrar(page);
  await page.getByRole("link", { name: "Números" }).click();
  await expect(page.getByText("com 4 semanas completas")).toBeVisible();
  await expect(page.getByText("Ninguém passou muito")).toBeVisible();
  // Antes do cadastro e depois de hoje não há o que ver
  for (const nome of ["Mês anterior", "Próximo mês"])
    await expect(page.getByLabel(nome, { exact: true })).toBeHidden();
});

test("dia fechado: a agenda leva a ele, e o aviso não cobre o menu do celular", async ({
  page,
  request,
}) => {
  const conta = await criarConta(request);
  const quinta = proximo(4, 7);
  await conta.pedir("post", "/bloqueios", { dia: quinta });

  await page.setViewportSize({ width: 390, height: 844 });
  await conta.entrar(page);
  const fechado = page.getByRole("button", { name: "Não atende" });
  const dia = Number(quinta.slice(8));
  await irAteVer(page, page.locator(".dias button", { hasText: `qui${dia}` }));
  await page.locator(".dias button", { hasText: `qui${dia}` }).click();
  // O texto aparece sem rolar até o fim do dia
  await expect(fechado.locator("span")).toBeInViewport();
  await fechado.click();
  await page.getByRole("button", { name: "Voltar a atender" }).click();

  const aviso = page.locator("[data-sonner-toast]");
  await expect(aviso).toContainText("Período liberado.");
  const menu = page.getByRole("navigation", { name: "Telas" });
  await expect
    .poll(async () => {
      const [a, m] = [await aviso.boundingBox(), await menu.boundingBox()];
      return !!a && !!m && a.y >= 0 && a.y + a.height <= m.y;
    })
    .toBe(true);
  await expect(fechado).toBeHidden();
});
