import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (name) => fs.readFileSync(new URL("../" + name, import.meta.url), "utf8");
const recorder = read("screen-recorder.js");
const app = read("app.js");
const html = read("index.html");
const worker = read("service-worker.js");
const api = read("api.js");

test("screen studio captures a display/window and optional microphone with MediaRecorder", () => {
  assert.match(recorder, /navigator\.mediaDevices\.getDisplayMedia/);
  assert.match(recorder, /navigator\.mediaDevices\.getUserMedia/);
  assert.match(recorder, /new MediaRecorder/);
  assert.match(recorder, /recorder\.pause\(\)/);
  assert.match(recorder, /recorder\.resume\(\)/);
  assert.match(recorder, /recorder\.stop\(\)/);
  assert.match(recorder, /screenPreview/);
  assert.match(recorder, /screenDownload/);
});

test("screen recordings can be attached through the existing protected chunked lecture-video upload", () => {
  assert.match(recorder, /window\.API\.startCourseVideoUpload/);
  assert.match(recorder, /window\.API\.uploadCourseVideoChunk/);
  assert.match(recorder, /window\.API\.finishCourseVideoUpload/);
  assert.match(recorder, /150\*1024\*1024/);
  assert.match(recorder, /customContent[\s\S]*?lectures/);
  assert.match(api, /startCourseVideoUpload:function/);
  assert.match(api, /uploadCourseVideoChunk:function/);
  assert.match(api, /finishCourseVideoUpload:function/);
  assert.match(recorder, /Для прикрепления сначала создайте и сохраните дополнительную лекцию/);
});

test("screen studio is a separate teacher-only route, outside the text feed", () => {
  assert.match(recorder, /function staff\(\)/);
  assert.match(recorder, /Видеозаписи хранятся отдельно от социальной ленты/);
  assert.match(app, /page === "screen-studio" && window\.renderScreenStudioPage/);
  assert.match(app, /menuScreenStudio/);
  assert.match(html, /href="#\/screen-studio"/);
  assert.match(html, /screen-recorder\.js\?v=2/);
  assert.match(worker, /portal-cache-v\d+/);
  assert.match(worker, /\.\/screen-recorder\.js/);
});



test("screen studio releases capture devices when leaving the route and freezes elapsed time during pause", () => {
  assert.match(recorder, /function cleanupStudio\(\)/);
  assert.match(recorder, /activeRecorder\.onstop=null/);
  assert.match(recorder, /window\.addEventListener\("hashchange",studioRouteCleanup\)/);
  assert.match(recorder, /if\(timer\)\{clearInterval\(timer\);timer=null;\}/);
  assert.match(recorder, /startTimer\(\);status\("Запись продолжается\."\)/);
  assert.match(recorder, /if\(!preview\|\|!app\.contains\(preview\)\)return/);
  assert.match(recorder, /if\(!\$\("screenCourse"\)\|\|!app\.contains\(\$\("screenCourse"\)\)\)return/);
});
