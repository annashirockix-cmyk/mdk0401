import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");

function createWindow(state) {
  const options = ["07.01", "04.01", "02.01", "02.02", "MCAM", "ENB", "ENT", "MAT", "MET", "OT", "PFI", "SPRUT_TP", "SAPR", "OTP", "NALADKA"].map(value => ({
    value, hidden: false
  }));
  const selector = { options, value: "" };
  const sandbox = {
    window: { state },
    document: { getElementById: id => id === "mdkSelector" ? selector : null },
    Array, String
  };
  vm.createContext(sandbox);
  const start = source.indexOf("window.canAccessCourse = function(courseId)");
  const end = source.indexOf("// ==========================================", start);
  assert.ok(start >= 0 && end > start, "course access functions must exist");
  new vm.Script(source.slice(start, end)).runInContext(sandbox);
  return { window: sandbox.window, selector };
}

test("legacy string course lists are tokenized exactly, not matched as substrings", () => {
  const { window } = createWindow({ student: { courses: "ENB" }, staff: null });
  assert.equal(window.canAccessCourse("ENB"), true);
  assert.equal(window.canAccessCourse("ENT"), false);
  assert.equal(window.canAccessCourse("EN"), false);
  assert.equal(window.canAccessCourse("N"), false);
});

test("legacy general English enrollment grants both English tracks", () => {
  const { window } = createWindow({ student: { courses: "07.01, EN" }, staff: null });
  assert.equal(window.canAccessCourse("07.01"), true);
  assert.equal(window.canAccessCourse("ENB"), true);
  assert.equal(window.canAccessCourse("ENT"), true);
  assert.equal(window.canAccessCourse("MAT"), false);
});

test("array course lists preserve exact access and normalize whitespace and case", () => {
  const { window } = createWindow({ student: { courses: [" 07.01 ", "mat"] }, staff: null });
  assert.equal(window.canAccessCourse("07.01"), true);
  assert.equal(window.canAccessCourse("MAT"), true);
  assert.equal(window.canAccessCourse("MATX"), false);
  assert.equal(window.canAccessCourse("ENT"), false);
});

test("administrator bypass and guest denial remain unchanged", () => {
  const guest = createWindow({ student: null, staff: null });
  assert.equal(guest.window.canAccessCourse("07.01"), false);
  const admin = createWindow({ student: null, staff: { role: "admin", courses: [] } });
  assert.equal(admin.window.canAccessCourse("SPRUT_TP"), true);
});

test("course selector hides unauthorized tracks and selects the first permitted course", () => {
  const { window, selector } = createWindow({
    student: { courses: "ENB" }, staff: null, activeCourseId: "ENT"
  });
  window.syncCourseSelector();
  assert.equal(window.state.activeCourseId, "ENB");
  assert.equal(selector.value, "ENB");
  assert.equal(selector.options.find(option => option.value === "ENB").hidden, false);
  assert.equal(selector.options.find(option => option.value === "ENT").hidden, true);
  assert.equal(selector.options.find(option => option.value === "MAT").hidden, true);
});


test("empty disciplines are loaded as blank courses and СПРУТ-ТП remains a connectable course", () => {
  const html = read("index.html");
  const empty = read("data-empty-courses.js");
  const sprut = read("data-sprut-tp.js");
  const admin = read("course-admin.js");

  for (const [id, label] of [
    ["SAPR", "САПР"],
    ["OTP", "Оформление ТП"],
    ["NALADKA", "Наладка"]
  ]) {
    assert.match(empty, new RegExp('id: "' + id + '"'));
    assert.match(html, new RegExp('<option value="' + id + '">' + label));
    assert.match(admin, new RegExp('"' + id + '":"'));
  }
  assert.match(empty, /sections: \[\]/, "new disciplines must start without legacy lessons or demo topics");
  assert.match(html, /data-empty-courses\.js\?v=\d+/);
  assert.match(html, /data-sprut-tp\.js\?v=\d+/);
  assert.match(sprut, /window\.MDK_DATA\.SPRUT_TP/);
  assert.match(admin, /const PLUGINS=\[[^\]]*"SPRUT_TP"/);
  assert.match(admin, /"SPRUT_TP":"СПРУТ-ТП"/);
});

test("new empty disciplines can be granted independently without widening access", () => {
  for (const id of ["SAPR", "OTP", "NALADKA", "SPRUT_TP"]) {
    const { window } = createWindow({ student: { courses: [id] }, staff: null });
    assert.equal(window.canAccessCourse(id), true);
    for (const other of ["SAPR", "OTP", "NALADKA", "SPRUT_TP"]) {
      if (other !== id) assert.equal(window.canAccessCourse(other), false);
    }
  }
});
