import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const browser = await chromium.launch({
  channel: process.env.BROWSER || "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
const prototypeUrl = new URL(process.env.BASE_URL || "http://127.0.0.1:5174/");
if (prototypeUrl.pathname === "/") prototypeUrl.pathname = "/prototypes.html";
await mkdir("review-temp", { recursive: true });
try {
  for (const portrait of [false, true]) {
    const viewport = portrait
      ? { width: 390, height: 844 }
      : { width: 1366, height: 768 };
    const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
    page.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    page.setDefaultTimeout(5500);
    const btn = (name) => page.getByRole("button", { name, exact: true });
    const click = async (name) => btn(name).click();
    const pin = (i) => page.locator("#pin" + i);
    const visible = async (selector) =>
      page.waitForSelector(selector, { state: "visible" });
    await page.goto(prototypeUrl.href);
    for (const [index, k] of ["a", "b", "c"].entries()) {
      if (index) {
        await click("Concepts");
        await page.locator("dialog .choice").nth(index).click();
      }
      console.log("Testing", k, viewport);
      await visible("main." + k + ".entry canvas[data-ready=yes]");
      assert(await btn("Continue Mission").isDisabled());
      await click("Training Academy");
      await click("The company logo");
      assert.match(await page.getByRole("status").innerText(), /Try again/);
      await click("The sender and reply-to domains");
      assert.match(await page.getByRole("status").innerText(), /Correct/);
      await click("Close");
      await click("Settings");
      await page.getByRole("checkbox").first().check();
      await page.keyboard.press("Escape");
      await click("Start Simulation");
      await visible(".work canvas[data-ready=yes]");
      await page.waitForTimeout(860);
      await click("Settings");
      await page.getByRole("checkbox").first().uncheck();
      await click("Close");
      await page.waitForTimeout(220);
      const pos = await pin(0).boundingBox();
      await page.mouse.move(viewport.width * 0.48, viewport.height * 0.64);
      await page.mouse.down();
      await page.mouse.move(
        viewport.width * 0.48 + 48,
        viewport.height * 0.64 + 15,
        { steps: 3 },
      );
      await page.mouse.up();
      await page.waitForTimeout(200);
      assert.notDeepEqual(await pin(0).boundingBox(), pos);
      await click(k === "b" ? "Step forward" : "Zoom in");
      await click(k === "b" ? "Step back" : "Zoom out");
      await click("Reset view");
      if (k === "a") {
        await click("Network paths");
        assert.equal(
          await btn("Network paths").getAttribute("aria-pressed"),
          "true",
        );
      }
      if (k === "c") {
        await page.getByRole("slider").press("ArrowRight");
        assert.equal(await page.getByRole("slider").inputValue(), "1.19");
        await click("Reset view");
        if (!portrait) {
          for (const choice of await page.locator(".record button").all()) {
            await choice.click();
            await click("Close evidence");
          }
        }
      }
      for (let i = 0; i < 3; i++) {
        await pin(i).click();
        await visible(".detail");
        await click("Save evidence");
        await page.waitForTimeout(180);
        if (i === 0) {
          await page.mouse.move(1, 1);
          const image = await page.screenshot();
          await sharp(image)
            .resize(portrait ? 320 : 840)
            .toFile(
              "review-temp/" + k + (portrait ? "-phone" : "") + "-inspect.jpg",
            );
        }
        await click("Close evidence");
      }
      await click("Evidence");
      assert.equal(await page.locator("dialog .choice").count(), 3);
      await page.locator("dialog .choice").first().click();
      await click("Remove from evidence");
      await click("Main menu");
      await page.reload();
      await click("Continue Mission");
      assert.equal(await page.locator(".journal b").innerText(), "2/3");
      await click("Close evidence");
      if (k === "b") {
        await click("Next rack");
        await click("Close evidence");
        await click("Previous rack");
        await click("Close evidence");
      }
      await click("Settings");
      await page.getByRole("checkbox").last().check();
      await click("Close");
      await page.waitForSelector(".flat");
      await pin(1).click();
      await click("Close evidence");
      await click("Settings");
      await page.getByRole("checkbox").last().uncheck();
      await click("Close");
      await click("Main menu");
      assert.deepEqual(errors, []);
    }
    await page.close();
  }
  console.log("All control checks passed.");
} finally {
  await browser.close();
}
