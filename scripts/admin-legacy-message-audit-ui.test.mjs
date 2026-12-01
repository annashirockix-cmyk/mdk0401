import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = path => fs.readFileSync(new URL("../" + path, import.meta.url), "utf8");
const admin = read("portal-final.js");
const api = read("api.js");
const html = read("index.html");
const worker = read("service-worker.js");

test("legacy message audit is rendered only for administrator role", () => {
  assert.match(admin, /var adminIdentity = window\.state\.staff \|\| window\.state\.student/);
  assert.match(admin, /var isAdmin = !!\(adminIdentity && adminIdentity\.role === "admin"\)/);
  assert.match(admin, /isAdmin \? '[\s\S]*?legacyMessageAuditPanel/);
});

test("audit UI calls the read-only server API and displays aggregate fields only", () => {
  assert.match(admin, /window\.API\.auditLegacyMessages\(\)/);
  assert.match(admin, /report\.readOnly !== true/);
  assert.match(admin, /uniqueConversations: report\.uniqueConversations/);
  assert.match(admin, /issues: report\.issues/);
  assert.match(admin, /courseCounts: report\.courseCounts/);
  assert.match(admin, /output\.textContent = JSON\.stringify\(safeReport, null, 2\)/);
  assert.doesNotMatch(admin, /safeReport[\s\S]{0,600}(?:SenderEmail|RecipientEmail|Body|\.email|\.name)/);
  assert.match(api, /auditLegacyMessages:function\(\)[\s\S]*fetchAPI\("auditLegacyMessages"/);
});

test("audit action provides status feedback and prevents duplicate clicks", () => {
  assert.match(admin, /auditButton\.disabled = true/);
  assert.match(admin, /auditButton\.disabled = false/);
  assert.match(admin, /Данные не переносились и не изменялись/);
  assert.match(admin, /role="status" aria-live="polite"/);
});

test("admin audit assets bypass stale browser and service-worker caches", () => {
  assert.ok(html.includes("portal-final.js?v=24"));
  assert.ok(html.includes("service-worker.js?v=475"));
  assert.match(worker, /portal-cache-v485/);
});
