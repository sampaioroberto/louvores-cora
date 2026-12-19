import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { pdfContents } from "../tests/pdf/pdfContents";
test("keeps original, event and personal keys isolated and prints the personal key", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./#/admin");
  await page
    .getByRole("textbox", { name: "E-mail", exact: true })
    .fill("admin@acervo.local.test");
  await page
    .getByLabel("Senha", { exact: true })
    .fill("Local-Musical-Test-2026!");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.getByRole("combobox").selectOption("chords");
  await page.getByRole("button", { name: "Digitar", exact: true }).click();
  const title = "Tom E2E " + Date.now();
  await page.getByRole("textbox", { name: "Título", exact: true }).fill(title);
  await page
    .getByRole("textbox", { name: "Cifra", exact: true })
    .fill("[Intro] C F C G/B\nC Am F G C\nVoz autoral para testar");
  await page.getByRole("button", { name: "Usar tom C", exact: true }).click();
  await expect(
    page.getByRole("combobox", { name: "Tom original", exact: true }),
  ).toHaveValue("C");
  await page
    .getByRole("checkbox", {
      name: "Conferi o texto, as quebras de linha e o alinhamento.",
      exact: true,
    })
    .check();
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Título", exact: true }),
  ).toHaveValue("");
  await page
    .getByRole("navigation", { name: "Administração do site", exact: true })
    .getByRole("link", { name: "Eventos", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Organizar visita", exact: true })
    .click();
  await page.getByLabel("Data", { exact: true }).fill("2026-12-20");
  await page
    .getByRole("combobox", { name: "Tipo de música", exact: true })
    .selectOption("chords");
  await page
    .getByRole("button", { name: "Adicionar cifra de " + title, exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Tom do evento de " + title, exact: true })
    .selectOption("D");
  const savedResponse = page.waitForResponse(
    (r) =>
      r.url().endsWith("/rest/v1/rpc/save_event") &&
      r.request().method() === "POST",
  );
  await page
    .getByRole("button", { name: "Publicar evento", exact: true })
    .click();
  const saved = (await (await savedResponse).json()) as { id: string };
  await expect(
    page.getByText("Evento publicado.", { exact: true }),
  ).toBeVisible();
  await page.goto("./#/admin");
  await page.getByRole("combobox").selectOption("chords");
  await page
    .getByRole("button", { name: "Editar " + title, exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Conteúdo", exact: true })
    .fill("Tom: C\n[Intro] C F C G/B\nC Am F G C\nNova revisão sincronizada");
  await page
    .getByRole("checkbox", {
      name: "Conferi o conteúdo antes de publicar.",
      exact: true,
    })
    .check();
  await page
    .getByRole("button", { name: "Publicar alterações", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Editar música", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Sair", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Entrar na administração", exact: true }),
  ).toBeVisible();
  await page.goto("./#/events/" + saved.id);
  await page
    .getByRole("button", { name: "Visualizar cifra de " + title, exact: true })
    .click();
  const tone = page.getByRole("combobox", {
    name: "Tom de " + title,
    exact: true,
  });
  await expect(tone).toHaveValue("D");
  await tone.selectOption("E");
  await expect(page.locator("pre.song-content")).toContainText("E A E B/D#");
  await tone.selectOption("Db");
  await expect(page.locator("pre.song-content")).toHaveText(
    "Tom: Db\n[Intro] Db Gb Db Ab/C\nDb Bbm Gb Ab Db\nNova revisão sincronizada",
  );
  await expect(page.locator(".chord-symbol").first()).toHaveCSS(
    "font-weight",
    "700",
  );
  await expect(page.locator(".chord-symbol").first()).toHaveCSS(
    "color",
    "rgb(180, 83, 9)",
  );
  await page
    .getByRole("button", { name: "PDF das cifras", exact: true })
    .click();
  await expect(
    page.getByRole("img", { name: "Página 1 do PDF", exact: true }),
  ).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar PDF", exact: true }).click();
  const filename = await (await downloadPromise).path();
  const text = (await pdfContents(new Uint8Array(await readFile(filename!))))
    .flat()
    .map((p) => p.text)
    .join(" ");
  expect(text).toContain("Tom: Db");
  expect(text).toContain("[Intro]");
  expect(text).toContain("Ab/C");
  expect(text).toContain("Nova revisão sincronizada");
  await page
    .getByRole("button", { name: "Fechar prévia", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Restaurar tom do evento", exact: true })
    .click();
  await expect(tone).toHaveValue("D");
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.reload();
  await page
    .getByRole("button", { name: "Visualizar cifra de " + title, exact: true })
    .click();
  await expect(
    page.getByRole("combobox", { name: "Tom de " + title, exact: true }),
  ).toHaveValue("D");
  await page.getByRole("link", { name: "Acervo", exact: true }).click();
  await page.getByRole("button", { name: "Cifras", exact: true }).click();
  await page.getByRole("searchbox").fill(title);
  await page
    .getByRole("button", { name: "Visualizar cifra de " + title, exact: true })
    .click();
  await expect(
    page.getByRole("combobox", { name: "Tom de " + title, exact: true }),
  ).toHaveValue("C");
});
