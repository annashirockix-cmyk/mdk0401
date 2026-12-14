import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = name => readFileSync(new URL("../" + name, import.meta.url), "utf8");

test("lecture editor accepts several files including ZIP alongside video", () => {
  const editor = read("course-admin.js");
  assert.match(editor, /id="lectureFileInput"[^>]*multiple/);
  assert.match(editor, /\.zip/);\n  assert.match(editor, /\.pptx/);\n  assert.match(editor, /\.jpg/);\n  assert.match(editor, /image\\/webp/);\n  assert.match(editor, /без ссылок/);
  assert.match(editor, /for\s*\(const file of files\)/);
  assert.match(editor, /uploadCourseVideoChunk/);
  assert.match(editor, /uploadCourseFile/);
});

test("lecture view renders a visible inline video player and separate download controls", () => {
  const app = read("app.js");
  assert.match(app, /var player = document\.createElement\("video"\)/);
  assert.match(app, /player\.controls = true/);
  assert.match(app, /Загрузить видео в плеер/);
  assert.match(app, /getCourseVideoChunk/);
  assert.match(app, /⬇ Скачать/);
  assert.match(app, /Материалы лекции/);
});

test("server accepts ZIP archives but keeps the private course-file path and size limit", () => {
  const code = read("Code.gs");
  assert.match(code, /application\/zip/);
  assert.match(code, /application\/x-zip-compressed/);
  assert.match(code, /Содержимое файла не похоже на ZIP-архив/);
  assert.match(code, /bytes\.length > 3500000/);
  assert.match(code, /assertPortalPrivateFile_\(file, folder/);
  assert.match(code, /hasCourseAccess_\(user, courseId\)/);
});
