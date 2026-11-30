import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";

const read = name => fs.readFileSync(new URL("../" + name, import.meta.url), "utf8");
const server = read("Code.gs");

function extractFunction(source, signature, nextMarker) {
  const start = source.indexOf(signature);
  const end = source.indexOf(nextMarker, start);
  assert.ok(start >= 0 && end > start, `Could not locate ${signature}`);
  return source.slice(start, end).trim();
}

const normalizeSource = extractFunction(server, "function normalizeGroupName_(value)", "\nfunction bytesToHex_");
const normalizeGroupName = vm.runInNewContext("(" + normalizeSource + ")");
const visibilitySource = extractFunction(
  server,
  "function customContentVisibleToStudentGroup_(payload, user)",
  "\n  const lectureGroupTargets"
);
const visibleToGroup = vm.runInNewContext("(" + visibilitySource + ")", { normalizeGroupName_: normalizeGroupName });

test("legacy course materials without a group restriction remain visible", () => {
  const student = { group: "МДК-01" };
  for (const payload of [undefined, null, {}, { targetGroups: "" }, { targetGroups: [] }]) {
    assert.equal(visibleToGroup(payload, student), true);
  }
});

test("restricted lecture is visible only to a matching normalized student group", () => {
  const payloads = [
    { targetGroups: ["МДК-01", "МДК-03"] },
    { targetGroups: "МДК-01; МДК-03" },
    { targetGroups: "МДК-01, МДК-03" },
    { targetGroups: "МДК-01\nМДК-03" },
  ];
  for (const payload of payloads) {
    assert.equal(visibleToGroup(payload, { group: "МДК-01" }), true);
    assert.equal(visibleToGroup(payload, { group: "МДК-02" }), false);
  }
});

test("group comparison tolerates spacing, Unicode dash variants and letter case", () => {
  assert.equal(
    visibleToGroup({ targetGroups: "  мдк – 01 " }, { group: "МДК-01" }),
    true
  );
  assert.equal(
    visibleToGroup({ targetGroups: "МДК-01" }, { group: "   " }),
    false
  );
});

test("lecture attachments inherit parent lecture group restrictions on the server", () => {
  const start = server.indexOf("function getCustomContent_(data)");
  const end = server.indexOf("\nfunction ", start + 10);
  const handler = server.slice(start, end);
  assert.ok(handler.includes('String(row[3] || "") !== "lecture"'));
  assert.ok(handler.includes('lectureGroupTargets[normalizeCourseId_(row[1] || "") + "::" + String(row[0])]'));
  assert.ok(handler.includes('String(row[3] || "") === "file" && payload && payload.lectureId'));
  assert.ok(handler.includes('const parentTargets = lectureGroupTargets[courseId + "::" + String(payload.lectureId)]'));
  assert.ok(handler.includes('customContentVisibleToStudentGroup_({targetGroups: parentTargets}, user)'));
  assert.ok(handler.indexOf("lectureGroupTargets") < handler.indexOf("values.slice(1).forEach(function (row)"));
});

test("group targeting is enforced before student payload is returned and hidden from student data", () => {
  const start = server.indexOf("function getCustomContent_(data)");
  const end = server.indexOf("\nfunction ", start + 10);
  const handler = server.slice(start, end);
  const ownTargetCheck = handler.indexOf("customContentVisibleToStudentGroup_(payload, user)");
  const inheritedTargetCheck = handler.indexOf("customContentVisibleToStudentGroup_({targetGroups: parentTargets}, user)");
  const stripTargets = handler.indexOf("delete payload.targetGroups");
  assert.ok(ownTargetCheck >= 0 && inheritedTargetCheck > ownTargetCheck);
  assert.ok(stripTargets > inheritedTargetCheck, "target group metadata must be removed after server filtering");
  assert.ok(handler.includes('if (user.role === "student" && !customContentVisibleToStudentGroup_(payload, user)) return;'));
});

test("lecture editor saves optional group targeting and explains the unrestricted default", () => {
  const editor = read("course-admin.js");
  assert.ok(editor.includes('id="lectureTargetGroups"'));
  assert.ok(editor.includes("targetGroups:targetGroups"));
  assert.ok(editor.includes("МДК-01; МДК-02"));
  assert.ok(editor.includes("пусто означает все группы"));
});
