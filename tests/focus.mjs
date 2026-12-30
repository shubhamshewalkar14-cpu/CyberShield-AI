// Motion-on check: allow the spring and layer transitions to settle before measuring.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.BROWSER || "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    reducedMotion: "no-preference",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const base = process.env.BASE_URL || "http://127.0.0.1:5173/";
  for (const k of ["a", "b", "c"]) {
    await page.goto(base + "#" + k);
    await page.waitForSelector("main." + k + ".entry canvas[data-ready=yes]");
    await page.locator(".menu0").click();
    await page.waitForSelector(".work canvas[data-ready=yes]");
    await page.waitForTimeout(950);
    const timing = await page.evaluate(async () => {
      const gl = document.querySelector("canvas").getContext("webgl2");
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      const renderer = info
        ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
        : "unavailable";
      const started = performance.now();
      document.querySelector("#pin0").click();
      let frames = 0;
      do {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        frames++;
      } while (performance.now() - started < 1300);
      return {
        renderer,
        browserFramesPerSecond: (
          (frames * 1000) /
          (performance.now() - started)
        ).toFixed(1),
      };
    });
    console.log(k, timing);
    await page.waitForSelector(".detail");
    await page.getByRole("button", { name: "Main menu" }).click();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
