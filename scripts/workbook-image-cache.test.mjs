import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const serviceWorker = fs.readFileSync(path.join(root, "service-worker.js"), "utf8");
const workbooks = fs.readFileSync(path.join(root, "workbooks.js"), "utf8");

test("Wikimedia workbook photos are cached after first successful online load", () => {
  assert.match(serviceWorker, /portal-cache-v[0-9]+/);
  assert.match(serviceWorker, /url\.hostname === 'commons\.wikimedia\.org'/);
  assert.match(serviceWorker, /url\.pathname\.includes\('\/wiki\/Special:FilePath\/'\)/);
  assert.match(serviceWorker, /networkResponse\.status === 200 \|\| networkResponse\.type === 'opaque'/);
  assert.match(serviceWorker, /event\.waitUntil\(caches\.open\(CACHE_NAME\)\.then\(\(cache\) => cache\.put\(request, responseToCache\)\)\.catch\(\(\) => undefined\)\)/);
  assert.match(serviceWorker, /caches\.match\(request, \{ ignoreSearch: true \}\)/);
});

test("only the dedicated Wikimedia file endpoint is eligible for external photo caching", () => {
  assert.doesNotMatch(serviceWorker, /url\.hostname\.includes\('wikimedia\.org'\)/);
  assert.match(workbooks, /commons\.wikimedia\.org\/wiki\/Special:FilePath\//);
  assert.match(workbooks, /Источник и лицензия/);
});


test("CNC workbook photos are mapped to the matching topic and credited", () => {
  assert.ok(workbooks.includes("Special:FilePath/Cnc%20lathe.png?width=1200"));
  assert.ok(workbooks.includes("Special:FilePath/Machine%20guarding.jpg?width=1200"));
  assert.ok(workbooks.includes("Special:FilePath/Professional%20drilling%20metal%20closeup.jpg?width=1000"));
  assert.ok(!workbooks.includes("Special:FilePath/Lathe%20machinist.jpg"));
  assert.ok(workbooks.includes("Фото: Somesomething243 · CC BY-SA 4.0"));
  assert.ok(workbooks.includes("Фото: Machine 1456 · CC0 1.0"));
  assert.ok(workbooks.includes("Фото: Shixart1985 · CC BY 2.0"));
});
