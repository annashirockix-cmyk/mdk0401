import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (name) => fs.readFileSync(new URL("../" + name, import.meta.url), "utf8");
const code = read("Code.gs");
const api = read("api.js");
const page = read("teacher-storage.js");
const css = read("teacher-storage.css");

test("personal cloud file listing is authenticated and read-only", () => {
  const start = code.indexOf("function getPersonalCloudFiles_(data)");
  const end = code.indexOf("function getTeacherCloudStorage_(data)", start);
  assert.ok(start >= 0 && end > start);
  const fn = code.slice(start, end);
  assert.match(fn, /const user = auth_\(data\)/);
  assert.match(fn, /\["teacher", "admin", "student"\]/);
  assert.match(fn, /files: items/);
  assert.doesNotMatch(fn, /teacherCloudDeleteFile_|teacherCloudUploadFile_|DriveApp|PropertiesService\.getScriptProperties\(\)\.setProperty/);
  for (const provider of ["google", "yandex", "onedrive", "dropbox"]) assert.ok(fn.includes('key === "' + provider + '"'));
});

test("personal cloud list endpoint is routed and exposed through API", () => {
  assert.match(code, /case "getpersonalcloudfiles": result = getPersonalCloudFiles_\(data\); break;/);
  assert.match(api, /getPersonalCloudFiles:function\(provider\)\{return fetchAPI\("getPersonalCloudFiles",\{provider:provider\},"GET"\);\}/);
});

test("storage cabinet displays only escaped metadata from the read-only list", () => {
  assert.match(page, /data-list=/);
  assert.match(page, /window\.API\.getPersonalCloudFiles\(provider\)/);
  assert.match(page, /esc\(file\.name\)/);
  assert.match(page, /teacherStorageFiles/);
  assert.match(css, /\.teacher-storage-files/);
  assert.match(page, /Это только просмотр списка/);
});


test("personal cloud downloads verify ownership in the app folder and enforce a small size cap", () => {
  assert.match(code, /function downloadPersonalCloudFile_\(data\)/);
  assert.match(code, /Файл не найден в личной папке приложения/);
  assert.match(code, /2 \* 1024 \* 1024/);
  assert.match(code, /contentBase64: Utilities\.base64Encode\(bytes\)/);
  assert.match(code, /case "downloadpersonalcloudfile": result = downloadPersonalCloudFile_\(data\); break;/);
  assert.match(api, /downloadPersonalCloudFile:function\(provider,fileId\)/);
  assert.match(page, /data-download-file=/);
  assert.match(page, /window\.API\.downloadPersonalCloudFile\(provider,file\.id\)/);
});
