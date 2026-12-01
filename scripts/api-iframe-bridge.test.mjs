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

test("client accepts the request iframe and nested HtmlService frames only", () => {
  const start = api.indexOf("function isBridgeFrameSource(source, frameWindow) {");
  const end = api.indexOf("\n}\n\nfunction fetchAPI", start);
  assert.ok(start >= 0 && end > start, "nested-frame source validator must exist");
  const source = api.slice(start, end + 2);
  const sandbox = {};
  vm.runInNewContext(source + ";this.check=isBridgeFrameSource;", sandbox);

  const unrelated = { frames: [] };
  const nested = { frames: [] };
  const wrapper = { frames: [nested] };
  const requestFrame = { frames: [wrapper] };

  assert.equal(sandbox.check(requestFrame, requestFrame), true);
  assert.equal(sandbox.check(wrapper, requestFrame), true);
  assert.equal(sandbox.check(nested, requestFrame), true);
  assert.equal(sandbox.check(unrelated, requestFrame), false);
  assert.equal(sandbox.check(null, requestFrame), false);
});

test("every accepted bridge message is still bound to the exact request nonce", () => {
  assert.ok(api.includes("isBridgeFrameSource(event.source, iframe.contentWindow)"));
  assert.ok(api.includes('message.channel !== "mdk-portal-api" || message.nonce !== nonce'));
  assert.ok(api.includes('addField("portalNonce", nonce)'));
});
