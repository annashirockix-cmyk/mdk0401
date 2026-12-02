import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const admin = readFileSync(new URL("../course-admin.js", import.meta.url), "utf8");
const data = readFileSync(new URL("../data-mastercam.js", import.meta.url), "utf8");

test("Mastercam cleanup does not exempt the whole overview section", () => {
  const start = admin.indexOf('const keepSection=function(section){', admin.indexOf('if(isAdmin()&&$("bulkHideMastercamLectures")'));
  const end = admin.indexOf('const keepTitles=', start);
  assert.ok(start >= 0 && end > start, "Mastercam keep-section rule exists");
  const rule = admin.slice(start, end);
  assert.match(rule, /id==="mc-practicals"/);
  assert.match(rule, /практические уроки 1/);
  assert.doesNotMatch(rule, /обзор интерфейса и настройка/);
});

test("Mastercam cleanup hides built-in overrides only and leaves tests in source data", () => {
  assert.ok(admin.includes('x.isBuiltInOverride===true'));
  assert.ok(admin.includes('type:"lecture"'));
  assert.ok(data.includes('test: tests || []'));
  assert.ok(data.includes('tq("Зачем нужна утилита Zip2Go?"'));
});

test("Mastercam practical video section is explicitly protected", () => {
  const practicals = readFileSync(new URL("../mastercam-practicals.js", import.meta.url), "utf8");
  assert.ok(practicals.includes('id: "mc-practicals"'));
  assert.ok(practicals.includes('title: "Практические уроки 1–5"'));
});
