import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const base = process.env.BASE_URL || "http://127.0.0.1:5174/";
const localOrigin = new URL(base).origin;
const browser = await chromium.launch({ channel: process.env.BROWSER || "chrome", args: ["--enable-unsafe-swiftshader"] });
const errors = [];
const externalRequests = [];
await mkdir("screenshots", { recursive: true });

async function capture(page, name) {
  await page.waitForFunction(
    () =>
      document.querySelector(".world-canvas canvas[data-ready=yes]") ||
      document.querySelector(".fallback-map") ||
      !document.querySelector(".world-canvas"),
    null,
    { timeout: 12000 },
  );
  await page.mouse.move(1, 1);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(180);
  await page.screenshot({ path: `screenshots/product-${name}.png`, fullPage: true });
}

async function audit(page, stage) {
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  if (result.violations.length) {
    console.error(`Accessibility violations at ${stage}: ${JSON.stringify(result.violations.map((item) => ({ id: item.id, impact: item.impact, nodes: item.nodes.map((node) => ({ target: node.target, html: node.html, summary: node.failureSummary })) })), null, 2)}`);
  }
  assert.deepEqual(result.violations.map((item) => `${item.id} (${item.nodes.length})`), [], `axe WCAG audit failed at ${stage}`);
}

async function collectAll(page) {
  await page.getByRole("tab", { name: /Evidence/ }).click();
  const rows = page.locator(".evidence-entry");
  const count = await rows.count();
  assert.ok(count >= 4);
  for (let index = 0; index < count; index++) {
    const record = rows.nth(index).locator(".collect-button");
    if ((await record.getAttribute("aria-pressed")) === "true") continue;
    await record.click();
  }
  assert.match(await page.locator(".mission-progress").innerText(), new RegExp(`${count}/${count} EVIDENCE`));
}

async function acknowledge(page) {
  await page.getByRole("tab", { name: /SIEM/ }).click();
  const firstEvent = page.locator(".siem-event").first();
  await firstEvent.locator("summary").click();
  assert.ok(await firstEvent.locator(".event-detail").isVisible());
  assert.ok((await firstEvent.locator(".event-detail").innerText()).length > 40);
  await page.getByRole("button", { name: "ACKNOWLEDGE ALERT" }).click();
  await assertVisibleText(page, "ALERT ACKNOWLEDGED");
}

async function assertVisibleText(page, text) {
  await page.getByText(text, { exact: false }).first().waitFor({ state: "visible" });
}

async function completeMission(page, { title, finding, response, note, screenshot, firewall = false }) {
  await assertVisibleText(page, title);
  await collectAll(page);
  await acknowledge(page);
  await page.getByRole("tab", { name: /Response/ }).click();
  if (firewall) {
    await page.getByRole("button", { name: "SAVE RULE / REVIEW MATCH" }).click();
    await assertVisibleText(page, "Rule test failed");
    await page.getByLabel("VIRTUAL SOURCE").selectOption("WS-14");
    await page.getByLabel("DOCUMENTATION DESTINATION").selectOption("203.0.113.44");
    await page.getByLabel("PROTOCOL").selectOption("TCP");
    await page.getByLabel("PORT").fill("443");
    await page.getByLabel("DECISION").selectOption("block");
    await page.getByRole("button", { name: "TEST AND SAVE RULE" }).click();
    await assertVisibleText(page, "192.168.20.10:443");
  }
  for (const label of response) {
    const option = page.locator(".action-option").filter({ hasText: label }).locator("input");
    await option.check();
  }
  await audit(page, `${title} response controls`);
  if (firewall) await capture(page, "m02-firewall");
  await page.getByRole("tab", { name: /Report/ }).click();
  await page.getByRole("radio", { name: finding }).check();
  await page.getByLabel("ANALYST NOTES / OPTIONAL, LOCAL ONLY").fill(note);
  await assertVisibleText(page, "SUPPORTED BY THE RECORDED EVIDENCE");
  await audit(page, `${title} incident report`);
  await page.getByRole("button", { name: "SUBMIT INCIDENT REPORT" }).click();
  await assertVisibleText(page, "Mission debrief");
  assert.equal(await page.locator(".score-seal b").innerText(), "100");
  await audit(page, `${title} mission debrief`);
  if (screenshot) await capture(page, `${screenshot}-debrief`);
}

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (!request.url().startsWith(localOrigin) && !request.url().startsWith("data:")) externalRequests.push(request.url());
  });
  await page.goto(base);
  await page.getByRole("heading", { name: /CYBER.*SHIELD/ }).waitFor();
  await capture(page, "entry");
  await audit(page, "cinematic entry");
  const entryResources = await page.evaluate(() => performance.getEntriesByType("resource").map((entry) => entry.name));
  assert.ok(!entryResources.some((url) => /\/assets\/(Scene|three-engine|r3f-runtime)-|\/src\/Scene\.tsx/.test(url)), "3D runtime must remain unloaded at the entry screen");

  await page.getByRole("button", { name: /sound on, mute sound effects/i }).click();
  assert.equal(await page.getByRole("button", { name: /sound off, unmute sound effects/i }).getAttribute("aria-pressed"), "false");
  await page.getByRole("button", { name: /sound off, unmute sound effects/i }).click();
  assert.equal(await page.getByRole("button", { name: /sound on, mute sound effects/i }).getAttribute("aria-pressed"), "true");
  await page.getByRole("button", { name: "ENTER NORTHWATCH" }).click();
  await assertVisibleText(page, "Headquarters");
  await capture(page, "headquarters");
  await audit(page, "Northwatch headquarters");
  await page.getByRole("button", { name: "Open settings" }).click();
  await page.locator(".settings-dialog[open]").waitFor();
  await audit(page, "facility settings");
  const reducedMotion = page.locator(".settings-dialog .setting-row input[type=checkbox]").nth(1);
  assert.equal(await reducedMotion.isChecked(), true);
  await reducedMotion.uncheck();
  await page.locator(".settings-dialog select").selectOption("low");
  await page.keyboard.press("Escape");
  await page.locator(".settings-dialog[open]").waitFor({ state: "hidden" });
  await page.waitForSelector(".world-canvas canvas[data-ready=yes]");
  const loaded3d = await page.evaluate(() => performance.getEntriesByType("resource").map((entry) => entry.name));
  assert.ok(loaded3d.some((url) => /\/assets\/(Scene|three-engine|r3f-runtime)-|\/src\/Scene\.tsx/.test(url)), "3D modules should load after entering an environment");

  await page.getByRole("button", { name: /OPEN TRAINING ACADEMY/ }).click();
  await assertVisibleText(page, "Practice the reasoning.");
  await page.locator(".lesson-answer").nth(1).click();
  await assertVisibleText(page, "Review the source record");
  await page.locator(".lesson-answer").filter({ hasText: "A likely phishing attempt was blocked" }).click();
  await assertVisibleText(page, "Correct.");
  await audit(page, "Training Academy");
  await page.getByRole("button", { name: /CYBERSHIELD AI MISSION OPERATIONS/ }).click();

  await page.getByRole("button", { name: "OPEN MISSION BRIEF" }).click();
  await assertVisibleText(page, "The Suspicious Email");
  await page.getByRole("button", { name: "BEGIN EVIDENCE REVIEW" }).click();
  await page.locator(".evidence-open").first().click();
  await page.getByRole("button", { name: "ADD TO CASE FILE" }).click();
  await page.getByRole("button", { name: /REQUEST GUIDANCE/ }).click();
  await assertVisibleText(page, "Start with verifiable evidence");
  await audit(page, "M01 evidence and guidance");
  await collectAll(page);
  await acknowledge(page);
  await page.getByRole("tab", { name: /Response/ }).click();
  for (const label of ["Quarantine message MSG-0714", "Block the sending domain at the mail gateway"]) {
    await page.locator(".action-option").filter({ hasText: label }).locator("input").check();
  }
  await page.getByRole("tab", { name: /Report/ }).click();
  await page.getByRole("radio", { name: "Likely phishing attempt; link blocked before credential entry." }).check();
  await page.getByLabel("ANALYST NOTES / OPTIONAL, LOCAL ONLY").fill("Header mismatch corroborated; proxy denied the request; no credential entry or new session recorded.");
  await page.getByRole("button", { name: "SUBMIT INCIDENT REPORT" }).click();
  await assertVisibleText(page, "Mission debrief");
  assert.equal(await page.locator(".score-seal b").innerText(), "97");
  await capture(page, "m01-debrief");
  await audit(page, "M01 after-action debrief");
  await page.getByRole("button", { name: /NEXT OPERATION \/ M02/ }).click();
  await completeMission(page, {
    title: "Traffic After Hours",
    finding: "Repeated unapproved outbound flow; scope is one virtual destination.",
    response: ["Block the unapproved destination", "Preserve the internal update service"],
    note: "Periodic synthetic attempts to the documentation address; no payload or attribution established.",
    screenshot: "m02",
    firewall: true,
  });
  await page.getByRole("button", { name: /NEXT OPERATION \/ M03/ }).click();
  await completeMission(page, {
    title: "Digital Footprints",
    finding: "The exhibit matches its manifest; the timeline confirms a blocked request.",
    response: ["Preserve the original as read-only", "Record analyst and transfer in chain of custody"],
    note: "SHA-256 matches the synthetic manifest; browser metadata aligns with a proxy DENY.",
    screenshot: "m03-trace-lab",
  });
  await page.getByRole("button", { name: /NEXT OPERATION \/ M04/ }).click();
  await completeMission(page, {
    title: "Identity Under Pressure",
    finding: "Unrequested MFA challenge; one pending session needs protection.",
    response: ["Revoke the pending unverified session", "Require phishing-resistant MFA for the lab account"],
    note: "Five denied prompts and no approvals. Revoke one pending token; retain the expected session.",
    screenshot: "m04-identity",
  });

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("cybershield-simulation-v1")));
  assert.equal(saved.progress.M04.completed, true);
  assert.equal(saved.progress.M04.reportNotes, "Five denied prompts and no approvals. Revoke one pending token; retain the expected session.");
  await page.reload();
  await assertVisibleText(page, "4 / 4");
  assert.deepEqual(externalRequests, []);
  assert.deepEqual(errors, []);
  await context.close();

  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  const mobile = await mobileContext.newPage();
  mobile.setDefaultTimeout(10000);
  mobile.on("pageerror", (error) => errors.push(error.message));
  await mobile.goto(base);
  await capture(mobile, "mobile-entry");
  await audit(mobile, "mobile entry");
  await mobile.getByRole("button", { name: "ENTER NORTHWATCH" }).click();
  await assertVisibleText(mobile, "Headquarters");
  const mobileOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(mobileOverflow <= 1, `mobile layout overflows by ${mobileOverflow}px`);
  await capture(mobile, "mobile-headquarters");
  const mobileHotspotsAbovePanel = await mobile.evaluate(() => {
    const panelTop = document.querySelector(".command-panel")?.getBoundingClientRect().top ?? Infinity;
    return [...document.querySelectorAll(".world-pin")].filter((pin) => {
      const rect = pin.getBoundingClientRect();
      return getComputedStyle(pin).visibility === "visible" && rect.bottom <= panelTop;
    }).length;
  });
  assert.ok(mobileHotspotsAbovePanel >= 2, `mobile 3D scene should retain visible hotspots above the mission panel; got ${mobileHotspotsAbovePanel}`);
  await mobile.locator(".environment-dock button").nth(1).click();
  await mobile.waitForFunction(() => document.querySelector(".world-canvas canvas[data-ready=yes]"));
  await capture(mobile, "mobile-deep-vault");
  const vaultPinsAbovePanel = await mobile.evaluate(() => {
    const panelTop = document.querySelector(".command-panel")?.getBoundingClientRect().top ?? Infinity;
    return [...document.querySelectorAll(".world-pin")].filter((pin) => {
      const rect = pin.getBoundingClientRect();
      return getComputedStyle(pin).visibility === "visible" && rect.bottom <= panelTop;
    }).length;
  });
  assert.ok(vaultPinsAbovePanel >= 1, `mobile Deep Vault should expose a 3D facility interaction above the panel; got ${vaultPinsAbovePanel}`);
  await mobile.locator(".environment-dock button").nth(2).click();
  await mobile.waitForFunction(() => document.querySelector(".world-canvas canvas[data-ready=yes]"));
  await capture(mobile, "mobile-trace-lab");
  await audit(mobile, "mobile Trace Lab environment");
  await mobile.locator(".environment-dock button").first().click();
  await mobile.getByRole("button", { name: "OPEN MISSION BRIEF" }).click();
  await assertVisibleText(mobile, "The Suspicious Email");
  await audit(mobile, "mobile mission brief");
  await mobileContext.close();

  const fallbackContext = await browser.newContext({ viewport: { width: 1200, height: 800 }, reducedMotion: "reduce" });
  const fallback = await fallbackContext.newPage();
  fallback.setDefaultTimeout(10000);
  fallback.on("pageerror", (error) => errors.push(error.message));
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      if (kind === "webgl2") return null;
      return original.call(this, kind, ...args);
    };
  });
  await fallback.goto(base);
  await fallback.getByRole("button", { name: "ENTER NORTHWATCH" }).click();
  await fallback.getByRole("region", { name: "Northwatch accessible 2D device map" }).waitFor();
  await audit(fallback, "2D fallback");
  await fallback.getByRole("button", { name: /WS-14 \/ workstation/ }).click();
  await assertVisibleText(fallback, "The Suspicious Email");
  await fallback.getByRole("tab", { name: /Evidence/ }).waitFor();
  await capture(fallback, "fallback");
  await fallbackContext.close();
  assert.deepEqual(errors, []);
  console.log("Full product journeys, accessibility, responsive layout, offline data checks and 2D fallback passed.");
} finally {
  await browser.close();
}
