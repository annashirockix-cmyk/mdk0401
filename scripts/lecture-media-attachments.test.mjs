import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = name => readFileSync(new URL("../" + name, import.meta.url), "utf8");

test("lecture editor accepts direct photo and presentation files alongside chunked video", () => {
  const editor = read("course-admin.js");
  assert.match(editor, /id="lectureFileInput"[^>]*multiple/);
  assert.match(editor, /\.zip/);
  assert.match(editor, /\.pptx/);
  assert.match(editor, /\.jpg/);
  assert.match(editor, /image\/webp/);
  assert.match(editor, /без ссылок/);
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

test("server validates photos and presentations and keeps private storage and size limits", () => {
  const code = read("Code.gs");
  assert.match(code, /application\/zip/);
  assert.match(code, /application\/x-zip-compressed/);
  assert.match(code, /application\/vnd\.openxmlformats-officedocument\.presentationml\.presentation/);
  assert.match(code, /application\/vnd\.ms-powerpoint/);
  assert.match(code, /image\/jpeg/);
  assert.match(code, /image\/png/);
  assert.match(code, /image\/webp/);
  assert.match(code, /Содержимое файла не похоже на ZIP-архив/);
  assert.match(code, /Содержимое файла не похоже на PPTX/);
  assert.match(code, /bytes\.length > 3500000/);
  assert.match(code, /assertPortalPrivateFile_\(file, folder/);
});
