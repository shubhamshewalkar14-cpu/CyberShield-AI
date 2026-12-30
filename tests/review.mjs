import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.BROWSER || "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const prototypeUrl = new URL(process.env.BASE_URL || "http://127.0.0.1:5174/prototypes.html");
if (prototypeUrl.pathname === "/") prototypeUrl.pathname = "/prototypes.html";
const base = prototypeUrl.href;
const errors = [];
await mkdir("review-temp", { recursive: true });
try {
  for (const mobile of [false, true]) {
    const width = mobile ? 390 : 1600,
      height = mobile ? 844 : 900;
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(10000);
    page.on("pageerror", (e) => {
      console.error(e);
      errors.push(e.message);
    });
    page.on("console", (m) => {
      if (["warning", "error"].includes(m.type()))
        console.log(m.type(), m.text().slice(0, 400));
    });
    const button = (name) => page.getByRole("button", { name, exact: true });
    for (const key of ["a", "b", "c"]) {
      const prefix = key + (mobile ? "-phone" : "");
      const capture = async (name) => {
        await page.mouse.move(1, 1);
        await page.waitForSelector("canvas[data-ready=yes]");
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(420);
        const shot = await page.screenshot({ type: "jpeg", quality: 95 });
        await sharp(shot).toFile("screenshots/" + prefix + "-" + name + ".jpg");
        await sharp(shot)
          .resize(mobile ? 290 : 880)
          .toFile("review-temp/" + prefix + "-" + name + ".jpg");
      };
      await page.goto(base + "#" + key);
      await page.waitForSelector("main." + key + ".entry");
      await capture("entry");
      await button("Start Simulation").click();
      await page.waitForSelector("main.work");
      await capture("work");
      assert.equal(await page.locator(".pin:visible").count(), 3);
      console.log(prefix, "screenshots captured; all markers visible");
      await button("Main menu").click();
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
