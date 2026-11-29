import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../app.js", import.meta.url), "utf8");

test("student lecture video player is wired to protected chunk delivery", () => {
  assert.match(source, /lectureFiles\s*=\s*\(window\.customContent[\s\S]*?item\.lectureId[\s\S]*?lec\.id/);
  assert.match(source, /var isVideo\s*=\s*\/~video\\\//i?);
});
