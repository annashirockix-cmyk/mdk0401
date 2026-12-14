import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const api = readFileSync(new URL("../api.js", import.meta.url), "utf8");
const gas = readFileSync(new URL("../Code.gs", import.meta.url), "utf8");

test("only large saveCustomContent payloads use gzip transport", () => {
  assert.match(api, /action !== "saveCustomContent" \|\| json\.length < 48000/);
  assert.match(api, /new CompressionStream\("gzip"\)/);
  assert.match(api, /\{field: "payloadGzip", value: encoded\}/);
  assert.match(api, /\{field: "payload", value: json\}/);
});

test("Apps Script decodes compressed payloads before dispatch and excludes transport metadata", () => {
  assert.match(gas, /function portalRequestParams_\(e\)/);
  assert.ok(gas.includes('contentType.indexOf("application/x-www-form-urlencoded")'));
  assert.match(gas, /requestParams\.payloadGzip/);
  assert.match(gas, /Utilities\.base64Decode/);
  assert.match(gas, /Utilities\.ungzip/);
  assert.match(gas, /getDataAsString\("UTF-8"\)/);
  assert.match(gas, /key === "payloadGzip"/);
});
