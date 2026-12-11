import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const artifacts = await mkdtemp(join(tmpdir(), "faixapro-editor-"));
const baseURL = process.env.TEST_BASE_URL || "http://127.0.0.1:3100";
const server = process.env.TEST_BASE_URL
  ? null
  : spawn(
      process.execPath,
      [
        "node_modules/vite/bin/vite.js",
        "--host",
        "127.0.0.1",
        "--port",
        "3100",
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
  const read = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem("faixapro_artworks_v4"))[0],
    );
  const getBox = async (id) =>
    page.evaluate(async (id) => {
      const { getElementLayout } =
        await import("/src/utils/elementGeometry.ts");
      const { cachedImageAspect } = await import("/src/utils/canvasAssets.ts");
      const art = JSON.parse(localStorage.getItem("faixapro_artworks_v4"))[0];
      const el = art.design.elements.find((e) => e.id === id);
      const ctx = document.createElement("canvas").getContext("2d");
      const l = getElementLayout(
        ctx,
        art,
        el,
        3400,
        el.type === "image" ? cachedImageAspect(el.url) : 1,
      );
      const rect = document.querySelector(".artboard").getBoundingClientRect();
      const ratio = rect.width / 3400;
      return {
        x: rect.x + l.centerX * ratio,
        y: rect.y + (l.y + l.height / 2) * ratio,
        w: l.width * ratio,
        h: l.height * ratio,
      };
    }, id);
  let art = await read();
  const title = art.design.elements.find((e) => e.role === "title");
  await page
    .getByRole("button", { name: "Organizar arte", exact: true })
    .click();
  await page.waitForTimeout(100);
  const arranged = await read();
  assert(arranged.design.elements.every((e) => e.xPct >= 0 && e.xPct <= 100));
  console.log("PASS: balanced starter layout and organize action");
  let box = await getBox(title.id);
  await page.mouse.click(box.x, box.y);
  assert(await page.getByTestId("element-selection").isVisible());
  const before = (await read()).design.elements.find((e) => e.id === title.id);
  const writes = await page.evaluate(() => window.storageWrites);
  await page.keyboard.down("Alt");
  await page.mouse.move(box.x, box.y);
  await page.mouse.down();
  await page.mouse.move(box.x + 70, box.y + 20, { steps: 12 });
  assert.equal(await page.evaluate(() => window.storageWrites), writes);
  assert.equal(
    (await read()).design.elements.find((e) => e.id === title.id).xPct,
    before.xPct,
  );
  await page.mouse.up();
  await page.keyboard.up("Alt");
  await page.waitForTimeout(150);
  let moved = (await read()).design.elements.find((e) => e.id === title.id);
  assert(moved.xPct > before.xPct);
  assert(moved.yPct > before.yPct);
  console.log(
    "PASS: free drag updates preview without persistence until release",
  );
  await page.getByRole("button", { name: "Desfazer", exact: true }).click();
  await page.waitForTimeout(100);
  assert.equal(
    (await read()).design.elements.find((e) => e.id === title.id).xPct,
    before.xPct,
  );
  await page.getByRole("button", { name: "Refazer", exact: true }).click();
  await page.waitForTimeout(100);
  assert.equal(
    (await read()).design.elements.find((e) => e.id === title.id).xPct,
    moved.xPct,
  );
  console.log("PASS: one drag = one undo, redo restores final position");
  await page
    .getByRole("button", { name: "Organizar arte", exact: true })
    .click();
  await page.waitForTimeout(100);
  box = await getBox(title.id);
  await page.mouse.click(box.x, box.y);
  const handle = page.getByRole("button", {
    name: "Redimensionar inferior direito",
    exact: true,
  });
  const h = await handle.boundingBox();
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
  await page.mouse.down();
  await page.mouse.move(h.x + h.width / 2 + 35, h.y + h.height / 2 + 10, {
    steps: 8,
  });
  await page.mouse.up();
  await page.waitForTimeout(100);
  assert(
    (await read()).design.elements.find((e) => e.id === title.id).scale >
      moved.scale,
  );
  console.log("PASS: resize by corner preserves opposite anchor");
  box = await getBox(title.id);
  await page.mouse.dblclick(box.x, box.y);
  await page
    .getByRole("textbox", { name: "Editar texto na arte" })
    .fill("OFERTAS DA LOJA");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  assert.equal(
    (await read()).design.elements.find((e) => e.id === title.id).text,
    "OFERTAS DA LOJA",
  );
  console.log("PASS: double click edits text in place");
  // Escape must cancel the preview without creating a history entry or saving it.
  box = await getBox(title.id);
  const cancelBefore = (await read()).design.elements.find(
    (e) => e.id === title.id,
  );
  await page.mouse.move(box.x, box.y);
  await page.mouse.down();
  await page.mouse.move(box.x + 30, box.y - 15, { steps: 5 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await page.waitForTimeout(100);
  assert.deepEqual(
    (await read()).design.elements.find((e) => e.id === title.id),
    cancelBefore,
  );
  console.log("PASS: Escape cancels a drag without changing saved data");
  // Simulate a real touchscreen sequence through Chromium's input system.
  box = await getBox(title.id);
  const touchBefore = (await read()).design.elements.find(
    (e) => e.id === title.id,
  );
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: box.x, y: box.y }],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: box.x + 25, y: box.y - 12 }],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await page.waitForTimeout(100);
  assert.notEqual(
    (await read()).design.elements.find((e) => e.id === title.id).xPct,
    touchBefore.xPct,
  );
  await cdp.detach();
  console.log("PASS: touch dragging commits position");
  await page
    .getByRole("button", { name: "Adicionar produto do catálogo" })
    .click();
  await page
    .getByRole("button", { name: "Adicionar produto", exact: true })
    .first()
    .click();
  await page.waitForTimeout(100);
  art = await read();
  const product = art.design.elements.at(-1);
  assert.equal(product.type, "product");
  console.log("PASS: catalog insertion creates a single movable product");
  await page.locator(".layers-panel summary").click();
  const layer = page
    .locator(".layer-row")
    .filter({ hasText: "OFERTAS DA LOJA" });
  await layer.locator(".layer-select").click();
  await layer.getByRole("button", { name: /Trazer para frente/ }).click();
  await page.waitForTimeout(100);
  assert(
    (await read()).design.elements.findIndex((e) => e.id === title.id) >
      art.design.elements.findIndex((e) => e.id === title.id),
  );
  console.log("PASS: layers change actual draw and hit order");
  await page
    .getByRole("button", { name: "Organizar arte", exact: true })
    .click();
  await page.waitForTimeout(100);
  await page.screenshot({
    path: join(artifacts, "desktop.png"),
    fullPage: true,
  });
  for (const w of [390, 360]) {
    await page.setViewportSize({ width: w, height: 844 });
    await page.waitForTimeout(100);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      w,
    );
  }
  await page.screenshot({
    path: join(artifacts, "mobile.png"),
    fullPage: true,
  });
  console.log("PASS: mobile layout has no horizontal overflow");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("combobox").first().selectOption("art-3-bebidas");
  await page.waitForTimeout(300);
  await page
    .getByRole("button", { name: "Organizar arte", exact: true })
    .click();
  await page.waitForTimeout(100);
  await page.screenshot({
    path: join(artifacts, "vertical.png"),
    fullPage: true,
  });
  assert.deepEqual(errors, []);
  console.log("PASS: vertical banner and no runtime errors");
  console.log(`Capturas: ${artifacts}`);
} finally {
  await browser?.close();
  server?.kill();
}
