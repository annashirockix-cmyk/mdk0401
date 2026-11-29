import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../app.js", import.meta.url), "utf8");

test("student lecture video player is wired to protected chunk delivery", () => {
  assert.ok(source.includes('String(item.lectureId || "") === String(lec.id || "")'));
  assert.ok(source.includes('player.controls = true; player.playsInline = true; player.preload = "none"'));
  assert.ok(source.includes("window.API.getCourseVideoChunk(fileItem.id, fileItem.fileRef, partIndex)"));
  assert.ok(source.includes('if (!chunkCount || chunkCount > 160)'));
  assert.ok(source.includes('new Blob(parts, { type: fileItem.mimeType || "video/mp4" })'));
  assert.ok(source.includes("URL.revokeObjectURL(player.dataset.objectUrl)"));
  assert.ok(source.includes("player.dataset.objectUrl = videoUrl; player.src = videoUrl; player.load()"));
  assert.ok(source.includes('hint.textContent = "Не удалось загрузить видео: "'));
  assert.ok(source.includes('loadButton.textContent = "Повторить загрузку видео"'));
});

test("lecture videos and ordinary attachments use separate playback and download flows", () => {
  assert.ok(source.includes('var isVideo = /^video\\//i.test(String(fileItem.mimeType || ""))'));
  assert.ok(source.includes('var downloadButton = document.createElement("button")'));
  assert.ok(source.includes("window.API.getCourseFile(fileItem.id, fileItem.fileRef)"));
});
