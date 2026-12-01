import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const api = readFileSync(new URL("../api.js", import.meta.url), "utf8");
const gas = readFileSync(new URL("../Code.gs", import.meta.url), "utf8");

test("Apps Script bridge posts directly to the portal top-level window", () => {
  assert.match(gas, /window\\.top\\.postMessage\\(.*envelope/s);
  assert.doesNotMatch(gas, /window\\.parent\\.postMessage\\(/);
});

test("client accepts the request iframe and nested HtmlService frames only", () => {
  const match = api.match(/function isBridgeFrameSource\\(source, frameWindow\\) \\{[\\s\\S]*?\\n\\}/);
  assert.ok(match, "nested-frame source validator must exist");
  const sandbox = {};
  vm.runInNewContext(match[0] + ";this.check=isBridgeFrameSource;", sandbox);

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
  assert.match(api, /isBridgeFrameSource\\(event\\.source, iframe\\.contentWindow\\)/);
  assert.match(api, /message\\.channel !== "mdk-portal-api" \\|\\| message\\.nonce !== nonce/);
  assert.match(api, /addField\\("portalNonce", nonce\\)/);
});
