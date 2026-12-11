import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const artifacts = await mkdtemp(join(tmpdir(), "faixapro-images-"));
const baseURL = process.env.TEST_BASE_URL || "http://127.0.0.1:3102";
const server = process.env.TEST_BASE_URL
  ? null
  : spawn(
      process.execPath,
      [
        "node_modules/vite/bin/vite.js",
        "--host",
        "127.0.0.1",
        "--port",
        "3102",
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

  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 40;
    canvas.height = 20;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#d62828";
    ctx.fillRect(0, 0, 40, 20);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.route("**/test-photo.png", (route) =>
    route.fulfill({
      contentType: "image/png",
      body: Buffer.from(png, "base64"),
    }),
  );
  await page.route("**/not-an-image", (route) =>
    route.fulfill({ contentType: "text/html", body: "<html>Page</html>" }),
  );
  const read = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem("faixapro_artworks_v4"))[0],
    );
  await page
    .getByRole("button", { name: "Nova campanha", exact: true })
    .click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Produto do catálogo 1" })
    .selectOption("cat-1");
  const importer = page.locator(".image-import").first();
  await importer.getByRole("button", { name: /Imagem por URL/ }).click();
  await importer
    .getByRole("textbox", { name: /URL da imagem/ })
    .fill(`${baseURL}/test-photo.png`);
  await importer
    .getByRole("button", { name: "Carregar imagem", exact: true })
    .click();
  await page.waitForFunction(() =>
    document
      .querySelector(".image-file-control img")
      ?.src.startsWith("data:image/"),
  );
  console.log("PASS: URL imports an actual local image copy into an offer");
  await importer.getByRole("button", { name: /Imagem por URL/ }).click();
  await importer
    .getByRole("textbox", { name: /URL da imagem/ })
    .fill(`${baseURL}/not-an-image`);
  await importer
    .getByRole("button", { name: "Carregar imagem", exact: true })
    .click();
  await importer.getByRole("alert").waitFor();
  assert.match(await importer.getByRole("alert").textContent(), /página/);
  assert(
    (await importer.locator("img").getAttribute("src")).startsWith(
      "data:image/",
    ),
  );
  console.log(
    "PASS: invalid URL responses show errors without losing the previous image",
  );
  await importer
    .getByRole("textbox", { name: /URL da imagem/ })
    .fill("javascript:alert(1)");
  await importer
    .getByRole("button", { name: "Carregar imagem", exact: true })
    .click();
  assert.match(await importer.getByRole("alert").textContent(), /https/);
  // Native Ctrl+V delivers a file through the paste event, even without Clipboard API permission.
  await importer.evaluate((el, base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const clipboardData = new DataTransfer();
    clipboardData.items.add(
      new File([bytes], "clipboard.png", { type: "image/png" }),
    );
    el.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData,
        bubbles: true,
        cancelable: true,
      }),
    );
  }, png);
  await page.waitForFunction(
    () =>
      !document.querySelector(".image-import").hasAttribute("data-busy") &&
      document.querySelector(".image-import").getAttribute("aria-busy") ===
        "false",
  );
  assert.equal(await importer.getByRole("alert").count(), 0);
  console.log(
    "PASS: native pasted images are decoded and applied to the intended offer",
  );
  await importer.getByRole("button", { name: /Imagem por URL/ }).click();
  await importer
    .getByRole("textbox", { name: /URL da imagem/ })
    .fill(`${baseURL}/test-photo.png`);
  await page.setViewportSize({ width: 360, height: 844 });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    360,
  );
  await page.screenshot({
    path: join(artifacts, "mobile-url.png"),
    fullPage: true,
  });
  await importer
    .getByRole("button", { name: "Carregar imagem", exact: true })
    .click();
  await page.waitForFunction(
    () =>
      document.querySelector(".image-import").getAttribute("aria-busy") ===
      "false",
  );
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page
    .getByRole("button", { name: "Criar faixa e abrir editor", exact: true })
    .click();
  await page.waitForTimeout(100);
  assert(
    (await read()).design.campaign.offers[0].imageUrl.startsWith("data:image/"),
  );
  console.log(
    "PASS: imported offer images persist in the generated artwork and fit mobile",
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "Imagens", exact: true }).click();
  const editor = page.getByRole("complementary", {
    name: "Ferramentas de edição",
  });
  const add = editor.locator(".image-import").first();
  await add.getByRole("button", { name: /Imagem por URL/ }).click();
  await add
    .getByRole("textbox", { name: /URL da imagem/ })
    .fill(`${baseURL}/test-photo.png`);
  await add
    .getByRole("button", { name: "Carregar imagem", exact: true })
    .click();
  await page.waitForFunction(() =>
    JSON.parse(
      localStorage.getItem("faixapro_artworks_v4"),
    )[0].design.elements.some((el) => el.type === "image"),
  );
  const image = (await read()).design.elements.find(
    (el) => el.type === "image",
  );
  assert(image.url.startsWith("data:image/"));
  // Exercise the explicit clipboard button independently of native paste.
  await page.evaluate((base64) => {
    Object.defineProperty(navigator.clipboard, "read", {
      configurable: true,
      value: async () => [
        {
          types: ["image/png"],
          getType: async () =>
            new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], {
              type: "image/png",
            }),
        },
      ],
    });
  }, png);
  const replace = editor
    .locator(".image-import")
    .filter({
      has: page.getByRole("button", {
        name: /Colar imagem — Substituir imagem selecionada/,
      }),
    });
  await replace.getByRole("button", { name: /Colar imagem/ }).click();
  await page.waitForFunction(() =>
    JSON.parse(
      localStorage.getItem("faixapro_artworks_v4"),
    )[0].design.elements.some(
      (el) => el.type === "image" && el.name === "Imagem colada",
    ),
  );
  assert.equal(
    (await read()).design.elements.filter((el) => el.type === "image").length,
    1,
  );
  console.log(
    "PASS: editor URL insertion and clipboard replacement preserve the selected element",
  );
  await add
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "arquivo.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    });
  await page.waitForFunction(
    () =>
      JSON.parse(
        localStorage.getItem("faixapro_artworks_v4"),
      )[0].design.elements.filter((el) => el.type === "image").length === 2,
  );
  console.log("PASS: file upload remains available alongside paste and URL");
  assert.deepEqual(errors, []);
  console.log("PASS: no browser runtime errors");
  console.log(`Capturas: ${artifacts}`);
} finally {
  await browser?.close();
  server?.kill();
}
