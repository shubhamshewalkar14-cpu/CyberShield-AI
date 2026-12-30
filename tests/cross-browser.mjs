import assert from "node:assert/strict";
import { firefox, webkit } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:5174/";
for (const [name, type] of [["firefox", firefox], ["webkit", webkit]]) {
  const browser = await type.launch({ headless: true });
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(base, { waitUntil: "networkidle" });
      assert.deepEqual(await page.evaluate(() => [innerWidth, innerHeight]), [viewport.width, viewport.height]);
      await page.getByRole("button", { name: "ENTER NORTHWATCH" }).click();
      await page.getByRole("button", { name: /03 Trace Lab/ }).first().click();
      await page.waitForFunction(() => document.querySelector(".world-canvas canvas[data-ready=yes]"), null, { timeout: 15000 });
      assert.equal(await page.locator(".command-panel").count(), 1);
      assert.equal(await page.locator(".world-pin").count(), 3);
      assert.equal(await page.locator(".world-pin").first().isVisible(), true);
      await page.screenshot({ path: `screenshots/${name}-${viewport.width}x${viewport.height}.png`, fullPage: true });
      assert.deepEqual(errors, [], `${name} page errors at ${viewport.width}x${viewport.height}`);
      await context.close();
    }
    console.log(`${name}: Trace Lab desktop/mobile viewport, canvas readiness and hotspot smoke checks passed`);
  } finally {
    await browser.close();
  }
}
