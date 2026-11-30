import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");

test("student materials refresh periodically and when the page becomes visible", () => {
  const app = read("app.js");
  assert.match(app, /window\.setupStudentMaterialsAutoRefresh = function \(\)/);
  assert.match(app, /setInterval\(function \(\) \{\s*window\.refreshVisibleStudentMaterials\(false\);\s*\}, 60000\)/);
  assert.match(app, /document\.addEventListener\("visibilitychange", refreshWhenVisible\)/);
  assert.match(app, /window\.addEventListener\("focus", refreshWhenVisible\)/);
  assert.match(app, /window\.addEventListener\("pageshow", refreshWhenVisible\)/);
  assert.match(app, /window\.setupStudentMaterialsAutoRefresh\(\)/);
  assert.match(app, /window\.loadGlobalCustomContent\(function \(success\)/);
});

test("student content refresh rerenders only the home page and lecture view when content changed", () => {
  const app = read("app.js");
  assert.match(app, /before !== window\.studentMaterialsRevision\(\)/);
  assert.match(app, /var isHome = parts\.length === 0/);
  assert.match(app, /var isLectureView = parts\[0\] === "topic" && \(!parts\[3\] \|\| parts\[3\] === "lectures"\)/);
  assert.match(app, /!document\.querySelector\("#app input:focus, #app textarea:focus, #app \[contenteditable='true'\]:focus"\)/);
  assert.match(app, /window\.router\(\)/);
});

test("student material refresh preserves the existing offline snapshot on failed requests", () => {
  const app = read("app.js");
  const loaderStart = app.indexOf("window.loadGlobalCustomContent = function(callback)");
  const loaderEnd = app.indexOf("// Refresh published student materials", loaderStart);
  const loader = app.slice(loaderStart, loaderEnd);
  assert.ok(loaderStart >= 0 && loaderEnd > loaderStart);
  assert.match(loader, /A normal network failure must not sign the user out or erase the last/);
  assert.match(loader, /OfflineMaterialsCache\.load\(identity\)/);
  assert.match(loader, /Нет связи\. Открыты сохранённые лекции, файлы и объявления/);
});

test("service worker cache is refreshed for automatic student content synchronization", () => {
  const worker = read("service-worker.js");
  assert.match(worker, /portal-cache-v[0-9]+/);
  assert.match(worker, /\.\/app\.js/);
  assert.match(worker, /\.\/course-announcements\.js/);
});
