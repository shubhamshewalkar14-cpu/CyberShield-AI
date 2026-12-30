import assert from "node:assert/strict";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const assetsDir = path.resolve("dist/assets");
const bundleNames = (await readdir(assetsDir)).filter((name) => name.endsWith(".js"));
const bundles = await Promise.all(bundleNames.map(async (name) => ({ name, bytes: (await stat(path.join(assetsDir, name))).size })));
const largest = Math.max(...bundles.map((bundle) => bundle.bytes));
assert.ok(largest < 500 * 1024, `JavaScript chunk exceeded 500 KiB: ${bundles.find((bundle) => bundle.bytes === largest)?.name} (${largest} bytes)`);
const html = await readFile(path.resolve("dist/index.html"), "utf8");
const entry = html.match(/src="([^"]+\.js)"/);
assert.ok(entry, "Product HTML must reference a built application entry module");
const entryName = path.basename(entry[1]);
const entryBytes = bundles.find((bundle) => bundle.name === entryName)?.bytes;
assert.ok(entryBytes && entryBytes < 150 * 1024, `Product entry should remain below 150 KiB; got ${entryBytes ?? "no entry bundle"}`);
const initialModules = [...html.matchAll(/(?:src|href)="([^"]+\.js)"/g)].map((match) => path.basename(match[1]));
const initialBytes = initialModules.reduce((sum, name) => sum + (bundles.find((bundle) => bundle.name === name)?.bytes ?? 0), 0);
assert.ok(initialBytes < 350 * 1024, `Initial product JavaScript graph should remain below 350 KiB; got ${initialBytes}`);
assert.ok(!/Scene-|three-engine-|r3f-runtime-/.test(html), "The 3D scene/runtime must not be module-preloaded by the entry document");
assert.ok(bundles.some((bundle) => bundle.name.startsWith("Scene-")), "The 3D scene must be emitted as a separately lazy-loadable module");
for (const page of ["review.html", "prototypes.html"]) {
  await stat(path.resolve("dist", page));
}
const captures = await readdir(path.resolve("dist/screenshots"));
assert.ok(captures.includes("a-entry.jpg"), "The production concept gallery must retain its screenshots");
console.log(`Bundle audit passed: ${bundles.length} JS chunks; entry ${entryBytes} B; initial JS graph ${initialBytes} B; largest ${largest} B; 3D lazy-loaded; gallery pages and captures included.`);
