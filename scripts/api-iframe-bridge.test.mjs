import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const api = readFileSync(new URL("../api.js", import.meta.url), "utf8");
const gas = readFileSync(new URL("../Code.gs", import.meta.url), "utf8");

test("Apps Script bridge posts directly to the portal top-level window", () => {
  assert.ok(gas.includes("window.top.postMessage("));
  assert.ok(!gas.includes("window.parent.postMessage("));
});

test("client accepts only the portal window as the sender", () => {
  const start = api.indexOf("function isPortalBridgeSource(source) {");
  const end = api.indexOf("\\n}\\n", start);
  assert.ok(start >= 0 && end > start, "portal-window source validator must exist");
  const source = api.slice(start, end + 2);
  const portalWindow = {};
  const sandbox = { window: portalWindow };
  vm.runInNewContext(source + ";this.check=isPortalBridgeSource;", sandbox);
  assert.equal(sandbox.check(portalWindow), true);
  assert.equal(sandbox.check({}), false);
  assert.equal(sandbox.check(null), false);
});

test("client accepts trusted Google HtmlService origins and rejects unrelated origins", () => {
  const start = api.indexOf("function isTrustedBridgeOrigin(origin) {");
  const end = api.indexOf("\n}\n", start);
  assert.ok(start >= 0 && end > start, "trusted-origin validator must exist");
  const source = api.slice(start, end + 2);
  const sandbox = { URL };
  vm.runInNewContext(source + ";this.check=isTrustedBridgeOrigin;", sandbox);

  assert.equal(sandbox.check("https://script.google.com"), true);
  assert.equal(sandbox.check("https://googleusercontent.com"), true);
  assert.equal(sandbox.check("https://n-abc.googleusercontent.com"), true);
  assert.equal(sandbox.check("https://evil.example"), false);
  assert.equal(sandbox.check("http://script.google.com"), false);
  assert.equal(sandbox.check(""), false);
});

test("every accepted bridge message is still bound to the exact request nonce", () => {
  assert.ok(api.includes("isPortalBridgeSource(event.source)"));
  assert.ok(api.includes("isTrustedBridgeOrigin(event.origin)"));
  assert.match(api, /if \\(!isPortalBridgeSource\\(event\\.source\\) \\|\\| !isTrustedBridgeOrigin\\(event\\.origin\\)\\)/);
  assert.ok(api.includes('message.channel !== "mdk-portal-api"'));
  assert.ok(api.includes("if (message.nonce !== nonce) {"));
  assert.ok(api.includes("bridgeDiagnostics.nonceRejected++"));
  assert.ok(api.includes('addField("portalNonce", nonce)'));
});


test("iframe timeout reports bridge message, source and nonce diagnostics", () => {
  assert.ok(api.includes("bridgeDiagnostics = {messages: 0, sourceRejected: 0, nonceRejected: 0, lastOrigin: \"\"}"));
  assert.ok(api.includes("bridgeDiagnostics.sourceRejected++"));
  assert.ok(api.includes("bridgeDiagnostics.nonceRejected++"));
  assert.ok(api.includes("чужой источник="));
  assert.ok(api.includes("неверный nonce="));
});
