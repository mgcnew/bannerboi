import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const artifacts = await mkdtemp(join(tmpdir(), "faixapro-campaign-"));
const baseURL = process.env.TEST_BASE_URL || "http://127.0.0.1:3101";
const server = process.env.TEST_BASE_URL
  ? null
  : spawn(
      process.execPath,
      [
        "node_modules/vite/bin/vite.js",
        "--host",
        "127.0.0.1",
        "--port",
        "3101",
        "--strictPort",
      ],
      { stdio: "ignore" },
    );
let browser;
try {
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(baseURL)).ok) break;
    } catch {}
    if (i === 39) throw new Error("O servidor de teste não iniciou.");
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    headless: true,
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("https://images.unsplash.com/**", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="150"><rect width="200" height="150" fill="#d5ddb7"/><circle cx="100" cy="75" r="50" fill="#8da867"/></svg>',
    }),
  );
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    window.storageWrites = 0;
    Storage.prototype.setItem = function (...args) {
      if (args[0] === "faixapro_artworks_v4") window.storageWrites++;
      return original.apply(this, args);
    };
  });
  await page.goto(baseURL);
  await page.waitForTimeout(1000);
  await page.evaluate(() => document.fonts.ready);

  const readAll = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem("faixapro_artworks_v4")),
    );
  const current = async () => (await readAll())[0];
  const next = () =>
    page.getByRole("button", { name: "Continuar", exact: true }).click();
  const original = await readAll();
  await page
    .getByRole("button", { name: "Nova campanha", exact: true })
    .click();
  assert.equal((await readAll()).length, original.length);
  assert(
    await page
      .getByRole("button", { name: "Exportar para gráfica", exact: true })
      .isDisabled(),
  );
  await page.screenshot({
    path: join(artifacts, "locations.png"),
    fullPage: true,
  });
  await next();
  await next();
  assert(await page.getByRole("alert").isVisible());
  assert.equal((await readAll()).length, original.length);
  console.log(
    "PASS: creation opens without saving and requires valid offer data",
  );
  await page
    .getByRole("textbox", { name: "Chamada principal", exact: true })
    .fill("FEIRÃO DO FIM DE SEMANA");
  await page
    .getByLabel("Ofertas válidas até", { exact: false })
    .fill("2026-12-20");
  await page
    .getByRole("combobox", { name: "Produto do catálogo 1" })
    .selectOption("cat-1");
  await page
    .getByRole("textbox", { name: "Preço da oferta 1", exact: true })
    .fill("45,90");
  await page
    .getByRole("button", { name: "Adicionar oferta", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Produto do catálogo 2" })
    .selectOption("cat-2");
  await page
    .getByRole("textbox", { name: "Preço anterior da oferta 2", exact: true })
    .fill("1,00");
  await next();
  assert(await page.getByRole("alert").isVisible());
  await page
    .getByRole("textbox", { name: "Preço anterior da oferta 2", exact: true })
    .fill("");
  await page
    .getByRole("textbox", { name: "Preço da oferta 2", exact: true })
    .fill("2,99");
  await page.screenshot({
    path: join(artifacts, "offers.png"),
    fullPage: true,
  });
  await next();
  assert.equal(await page.locator(".template-option").count(), 3);
  await page
    .getByRole("button", { name: /Produto em destaque A primeira/ })
    .click();
  await page.screenshot({
    path: join(artifacts, "templates.png"),
    fullPage: true,
  });
  console.log(
    "PASS: catalog, Brazilian prices, previous-price validation and three live templates",
  );
  await page
    .getByRole("button", { name: "Criar faixa e abrir editor", exact: true })
    .click();
  await page.waitForTimeout(200);
  const created = await current();
  assert.equal((await readAll()).length, original.length + 1);
  assert.equal(created.design.campaign.offers[0].price, 45.9);
  assert.equal(created.design.campaign.offers[1].price, 2.99);
  assert.equal(created.design.campaign.template, "spotlight");
  assert.equal(
    created.design.elements.filter((el) => el.type === "product").length,
    2,
  );
  assert.equal(created.design.campaign.validUntil, "2026-12-20");
  console.log(
    "PASS: structured campaign creates one editable artwork with correct data",
  );
  const product = created.design.elements.find((el) => el.type === "product");
  const pos = await page.evaluate((id) => {
    const surface = document.querySelector(".artboard").getBoundingClientRect();
    const art = JSON.parse(localStorage.getItem("faixapro_artworks_v4"))[0];
    const el = art.design.elements.find((e) => e.id === id);
    return {
      x: surface.x + (el.xPct / 100) * surface.width,
      y: surface.y + (el.yPct / 100) * surface.height,
    };
  }, product.id);
  await page.keyboard.down("Alt");
  await page.mouse.move(pos.x, pos.y);
  await page.mouse.down();
  await page.mouse.move(pos.x + 15, pos.y - 8, { steps: 5 });
  await page.mouse.up();
  await page.keyboard.up("Alt");
  await page.waitForTimeout(150);
  const positioned = (await current()).design.elements.find(
    (el) => el.id === product.id,
  );
  assert.notEqual(positioned.xPct, product.xPct);
  await page
    .getByRole("button", { name: "Editar ofertas", exact: true })
    .click();
  assert.equal(
    await page
      .getByRole("textbox", { name: "Preço da oferta 1", exact: true })
      .inputValue(),
    "45,90",
  );
  await page
    .getByRole("textbox", { name: "Preço da oferta 1", exact: true })
    .fill("44,90");
  await next();
  await page
    .getByRole("button", { name: "Salvar alterações", exact: true })
    .click();
  await page.waitForTimeout(150);
  let updated = await current();
  assert.equal((await readAll()).length, original.length + 1);
  assert.equal(
    updated.design.elements.find((el) => el.id === product.id).currentPrice,
    44.9,
  );
  assert.equal(
    updated.design.elements.find((el) => el.id === product.id).xPct,
    positioned.xPct,
  );
  assert.equal(
    updated.design.elements.find((el) => el.id === product.id).yPct,
    positioned.yPct,
  );
  await page.getByRole("button", { name: "Desfazer", exact: true }).click();
  await page.waitForTimeout(100);
  assert.equal((await current()).design.campaign.offers[0].price, 45.9);
  await page.getByRole("button", { name: "Refazer", exact: true }).click();
  await page.waitForTimeout(100);
  assert.equal((await current()).design.campaign.offers[0].price, 44.9);
  console.log(
    "PASS: table edits preserve manual positioning and undo/redo restores campaign data",
  );
  await page.reload();
  await page.waitForTimeout(300);
  assert.equal(
    await page.locator(".artwork-selector select").inputValue(),
    created.id,
  );
  await page
    .getByRole("button", { name: "Editar ofertas", exact: true })
    .click();
  assert.equal(
    await page
      .getByRole("textbox", { name: "Preço da oferta 1", exact: true })
      .inputValue(),
    "44,90",
  );
  await page
    .getByRole("button", { name: "Remover oferta 2", exact: true })
    .click();
  await next();
  await page
    .getByRole("button", { name: "Salvar alterações", exact: true })
    .click();
  await page.waitForTimeout(150);
  assert.equal(
    (await current()).design.elements.filter((el) => el.type === "product")
      .length,
    1,
  );
  console.log(
    "PASS: reload preserves active campaign and removing rows recomposes the art",
  );
  await page
    .getByRole("button", { name: "Nova campanha", exact: true })
    .click();
  await page.getByRole("button", { name: /Banner Totem Entrada/ }).click();
  await next();
  await page
    .getByRole("combobox", { name: "Produto do catálogo 1" })
    .selectOption("cat-3");
  for (const w of [390, 360]) {
    await page.setViewportSize({ width: w, height: 844 });
    await page.waitForTimeout(100);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      w,
    );
  }
  await page.screenshot({
    path: join(artifacts, "mobile-offers.png"),
    fullPage: true,
  });
  await next();
  await page.getByRole("button", { name: /Essencial Composição leve/ }).click();
  await page
    .getByRole("button", { name: "Criar faixa e abrir editor", exact: true })
    .click();
  await page.waitForTimeout(150);
  assert.equal((await current()).locationId, "banner-vertical-1");
  assert.equal((await current()).widthMeters, 0.8);
  await page.screenshot({
    path: join(artifacts, "vertical-editor.png"),
    fullPage: true,
  });
  console.log(
    "PASS: vertical creation and mobile form have no horizontal overflow",
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page
    .getByRole("button", { name: "Nova campanha", exact: true })
    .click();
  await next();
  await page
    .getByRole("textbox", { name: "Nome da oferta 1", exact: true })
    .fill("Descartar teste");
  const count = (await readAll()).length;
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("button", { name: "Voltar ao editor", exact: true })
    .click();
  assert.equal((await readAll()).length, count);
  console.log("PASS: cancelling a draft never creates an artwork");
  const geometry = await page.evaluate(async () => {
    const { buildCampaignDesign } =
      await import("/src/utils/campaignBuilder.ts");
    const { getElementLayout } = await import("/src/utils/elementGeometry.ts");
    const { cachedImageAspect } = await import("/src/utils/canvasAssets.ts");
    const ctx = document.createElement("canvas").getContext("2d");
    const failures = [];
    for (const horizontal of [true, false])
      for (const template of ["classic", "spotlight", "clean"])
        for (let count = 1; count <= 6; count++) {
          const width = horizontal ? 8.65 : 0.8,
            height = horizontal ? 0.7 : 1;
          const brief = {
            headline: "FEIRÃO DO FIM DE SEMANA",
            subtitle: "QUALIDADE E PREÇO BAIXO",
            validUntil: "2026-12-20",
            template,
            offers: Array.from({ length: count }, (_, i) => ({
              id: `${i}`,
              name: "Produto com nome longo para testar",
              price: 1234.56,
              unit: "kg",
              imageUrl: "",
            })),
          };
          const art = {
            widthMeters: width,
            heightMeters: height,
            design: buildCampaignDesign(brief, {
              widthMeters: width,
              heightMeters: height,
            }),
          };
          const rw = horizontal ? 3400 : 1600,
            rh = (rw * height) / width;
          const boxes = art.design.elements.map((el) => ({
            id: el.id,
            box: getElementLayout(ctx, art, el, rw),
          }));
          for (let i = 0; i < boxes.length; i++)
            for (let j = i + 1; j < boxes.length; j++) {
              const a = boxes[i].box,
                b = boxes[j].box;
              if (
                Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) >
                  0.5 &&
                Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) >
                  0.5
              )
                failures.push({
                  horizontal,
                  template,
                  count,
                  overlap: [boxes[i].id, boxes[j].id],
                });
            }
          for (const el of art.design.elements) {
            const l = getElementLayout(ctx, art, el, rw);
            if (
              l.x < -0.1 ||
              l.y < -0.1 ||
              l.x + l.width > rw + 0.1 ||
              l.y + l.height > rh + 0.1
            )
              failures.push({ horizontal, template, count, id: el.id, l });
          }
        }
    return failures;
  });
  assert.deepEqual(geometry, []);
  console.log(
    "PASS: all 36 template/format/count combinations stay inside the artboard",
  );
  assert.deepEqual(errors, []);
  console.log("PASS: no browser runtime errors");
  console.log(`Capturas: ${artifacts}`);
} finally {
  await browser?.close();
  server?.kill();
}
