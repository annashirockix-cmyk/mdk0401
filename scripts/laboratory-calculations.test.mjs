import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const read = (name) => fs.readFileSync(new URL("../" + name, import.meta.url), "utf8");

test("machining lab calculates turning, milling and drilling with working length and main time", () => {
  const sandbox = { window: {} };
  vm.runInNewContext(read("machining-simulator.js"), sandbox);
  const calculate = sandbox.window.calculateMachining;
  const turning = calculate({ mode: "turn", vc: 120, diameter: 50, feed: 0.2, length: 80, allowance: 5, passes: 2, quantity: 1 });
  assert.equal(turning.success, true);
  assert.ok(Math.abs(turning.n - 763.9437) < 0.01);
  assert.ok(Math.abs(turning.workingLength - 85) < 0.001);
  assert.ok(Math.abs(turning.mainTime - 1.112) < 0.01);

  const milling = calculate({ mode: "mill", vc: 100, diameter: 10, feed: 0.05, teeth: 4, length: 40, allowance: 5, passes: 1, quantity: 1, width: 6 });
  assert.equal(milling.success, true);
  assert.ok(milling.feedPerMinute > 600 && milling.feedPerMinute < 650);

  const drilling = calculate({ mode: "drill", vc: 60, diameter: 8, feed: 0.15, length: 20, allowance: 2, passes: 1, quantity: 5, depth: 20 });
  assert.equal(drilling.success, true);
  assert.ok(drilling.mainTime > 0.3 && drilling.mainTime < 0.32);
});

test("machining lab rejects unsafe or incomplete numeric inputs", () => {
  const sandbox = { window: {} };
  vm.runInNewContext(read("machining-simulator.js"), sandbox);
  const result = sandbox.window.calculateMachining({ mode: "drill", vc: 0, diameter: 0, feed: -1, length: 0, depth: 0 });
  assert.equal(result.success, false);
  assert.ok(result.errors.length >= 4);
});

test("normalization lab calculates time components and batch norm transparently", () => {
  const sandbox = { window: {} };
  vm.runInNewContext(read("normalization-lab.js"), sandbox);
  const result = sandbox.window.calculateNormalization({
    steps: [{ title: "Точение", main: 2, aux: 1 }, { title: "Контроль", main: 3, aux: 1 }],
    prep: 10, batch: 5, servicePct: 5, restPct: 4, coefficient: 1.1
  });
  assert.equal(result.success, true);
  assert.equal(result.main, 5);
  assert.equal(result.aux, 2);
  assert.ok(Math.abs(result.operational - 7.7) < 0.001);
  assert.ok(Math.abs(result.service - 0.385) < 0.001);
  assert.ok(Math.abs(result.rest - 0.308) < 0.001);
  assert.ok(Math.abs(result.unit - 8.393) < 0.001);
  assert.ok(Math.abs(result.unitWithPrep - 10.393) < 0.001);
  assert.ok(Math.abs(result.batchTotal - 51.965) < 0.001);
});

test("normalization lab rejects invalid batch size and percentages", () => {
  const sandbox = { window: {} };
  vm.runInNewContext(read("normalization-lab.js"), sandbox);
  const result = sandbox.window.calculateNormalization({ steps: [{ main: 1, aux: 1 }], prep: 0, batch: 0, servicePct: 150, restPct: -1, coefficient: 1 });
  assert.equal(result.success, false);
  assert.ok(result.errors.length >= 3);
});

test("laboratory hub and router expose a separate normalization lab route", () => {
  const hub = read("laboratory.js"), app = read("app.js"), html = read("index.html"), worker = read("service-worker.js");
  assert.match(hub, /Лаборатория нормирования/);
  assert.match(hub, /#\/normalization-lab/);
  assert.match(app, /page === "normalization-lab" && window\.renderNormalizationLab/);
  assert.match(html, /normalization-lab\.js\?v=1/);
  assert.match(worker, /portal-cache-v\d+/);
  assert.match(worker, /\.\/normalization-lab\.js/);
});

