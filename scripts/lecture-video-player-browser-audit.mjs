import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1100, height: 850 }, acceptDownloads: true });
const page = await context.newPage();
const bytesA = Buffer.from("video-part-one");
const bytesB = Buffer.from("video-part-two");
const encoded = [bytesA, bytesB].map(part => part.toString("base64"));

try {
  await page.goto("http://127.0.0.1:4173/");
  await page.setContent('<!doctype html><html lang="ru"><head><meta charset="utf-8"></head><body><div id="crumbs"></div><main id="app"></main></body></html>');
  const setupSource = `
    window.state = { student: { role: "student", courses: ["07.01"] }, staff: null, results: {} };
    window.MDK_DATA = {
      "07.01": {
        id: "07.01",
        shortName: "МДК 07.01",
        title: "ЧПУ",
        sections: [{ topics: [{
          id: "topic-video", code: "Тема 1", title: "Видеоуроки",
          lectures: [{ id: "lecture-video", code: "1.1", title: "Урок с видео", content: "<p>Материал лекции</p>" }],
          practicals: [], selfWork: [], test: []
        }] }]
      }
    };
    window.customContent = {
      topics: [], lectures: [], tests: [], teacherMaterials: [],
      files: [
        { id: "video-1", mdkId: "07.01", topicId: "topic-video", lectureId: "lecture-video", fileName: "lesson.mp4", mimeType: "video/mp4", fileRef: "coursevideo:private-folder", chunkCount: 2 },
        { id: "pdf-1", mdkId: "07.01", topicId: "topic-video", lectureId: "lecture-video", fileName: "guide.pdf", mimeType: "application/pdf", fileRef: "coursefile:pdf-ref" },
        { id: "zip-1", mdkId: "07.01", topicId: "topic-video", lectureId: "lecture-video", fileName: "practice.zip", mimeType: "application/zip", fileRef: "coursefile:zip-ref" },
        { id: "other-lecture-video", mdkId: "07.01", topicId: "topic-video", lectureId: "another-lecture", fileName: "other.mp4", mimeType: "video/mp4", fileRef: "coursevideo:other-folder", chunkCount: 1 }
      ]
    };
    window.unlockAchievement = function() {};
    window.__videoCalls = [];
    window.__revokedUrls = [];
    window.__objectUrls = [];
    window.__failVideo = false;
    window.__allowVideoError = false;
    const nativeMediaAddEventListener = HTMLMediaElement.prototype.addEventListener;
    HTMLMediaElement.prototype.addEventListener = function(type, listener, options) {
      if (type === "error" && this.tagName === "VIDEO") {
        const guardedListener = function(event) { if (window.__allowVideoError) listener.call(this, event); };
        return nativeMediaAddEventListener.call(this, type, guardedListener, options);
      }
      return nativeMediaAddEventListener.call(this, type, listener, options);
    };
    window.API = {
      getCourseVideoChunk: async (id, ref, index) => {
        window.__videoCalls.push({ id, ref, index });
        if (window.__failVideo && index === 1) return { success: false, error: "Тестовая ошибка выдачи части" };
        return { success: true, data: ${JSON.stringify(encoded)}[index], mimeType: "video/mp4" };
      },
      getCourseFile: async (id, ref) => ({ success: true, data: btoa(id + "|" + ref), mimeType: id === "zip-1" ? "application/zip" : "application/pdf", fileName: id === "zip-1" ? "practice.zip" : "guide.pdf" })
    };
    const nativeCreateObjectURL = URL.createObjectURL.bind(URL);
    const nativeRevokeObjectURL = URL.revokeObjectURL.bind(URL);
    URL.createObjectURL = blob => {
      if (!String(blob.type || "").startsWith("video/")) return nativeCreateObjectURL(blob);
      const url = "blob:lecture-video-audit-" + (window.__objectUrls.length + 1);
      window.__objectUrls.push({ url, type: blob.type, size: blob.size });
      return url;
    };
    URL.revokeObjectURL = url => {
      if (String(url).startsWith("blob:lecture-video-audit-")) window.__revokedUrls.push(url);
      else nativeRevokeObjectURL(url);
    };
    HTMLMediaElement.prototype.load = function() { this.dataset.loadCalled = "true"; };
  `;
  const appSource = await readFile(new URL("../app.js", import.meta.url), "utf8");
  await page.addScriptTag({ content: appSource });
  await page.addScriptTag({ content: setupSource });
  await page.evaluate(() => window.renderTopicPage("07.01", "topic-video", "lectures"));

  assert.equal(await page.locator("video[aria-label='Видеоурок: lesson.mp4']").count(), 1, "student should see the lecture video player");
  assert.equal(await page.locator("video").count(), 1, "files belonging to another lecture must not leak into this lecture");
  assert.equal(await page.getByRole("button", { name: "⬇ Скачать guide.pdf" }).count(), 1, "PDF attachment should appear beside the video");
  assert.equal(await page.getByRole("button", { name: "⬇ Скачать practice.zip" }).count(), 1, "ZIP attachment should appear beside the video");
  const player = page.locator("video");
  assert.equal(await player.getAttribute("preload"), "none");
  assert.equal(await player.getAttribute("controls"), "");

  const loadButton = page.getByRole("button", { name: "▶ Загрузить видео в плеер" });
  await loadButton.click();
  await page.waitForFunction(() => window.__objectUrls.length === 1);
  assert.equal(await player.getAttribute("src"), "blob:lecture-video-audit-1");
  assert.equal(await player.getAttribute("data-load-called"), "true");
  assert.deepEqual(await page.evaluate(() => window.__videoCalls), [
    { id: "video-1", ref: "coursevideo:private-folder", index: 0 },
    { id: "video-1", ref: "coursevideo:private-folder", index: 1 }
  ]);
  assert.equal(await page.locator("p").filter({ hasText: "Видео загружено" }).count(), 1);
  assert.deepEqual(await page.evaluate(() => window.__objectUrls[0]), { url: "blob:lecture-video-audit-1", type: "video/mp4", size: bytesA.length + bytesB.length });

  await page.getByRole("button", { name: "↻ Загрузить видео повторно" }).click();
  await page.waitForFunction(() => window.__objectUrls.length === 2);
  assert.deepEqual(await page.evaluate(() => window.__revokedUrls), ["blob:lecture-video-audit-1"], "reloading must revoke the previous object URL");

  await page.evaluate(() => { window.__failVideo = true; });
  await page.getByRole("button", { name: "↻ Загрузить видео повторно" }).click();
  await page.getByText(/Не удалось загрузить видео: Тестовая ошибка выдачи части/).waitFor();
  assert.equal(await page.getByRole("button", { name: "Повторить загрузку видео" }).isEnabled(), true, "failed playback must leave a usable retry button");
  assert.equal(await player.getAttribute("src"), "blob:lecture-video-audit-2", "a failed replacement must not point the player at a partial video");
  await page.evaluate(() => { window.__allowVideoError = true; document.querySelector("video").dispatchEvent(new Event("error")); });
  await page.getByText(/Браузер не смог воспроизвести этот файл/).waitFor();

  const pdfDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "⬇ Скачать guide.pdf" }).click();
  assert.equal((await pdfDownloadPromise).suggestedFilename(), "guide.pdf");
  const zipDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "⬇ Скачать practice.zip" }).click();
  assert.equal((await zipDownloadPromise).suggestedFilename(), "practice.zip");

  await page.evaluate(() => { document.getElementById("app").innerHTML = "<p>Другая страница</p>"; });
  await page.waitForFunction(() => window.__revokedUrls.includes("blob:lecture-video-audit-2"));
  assert.equal(await page.locator("video").count(), 0, "leaving the lecture must remove its player");
  assert.deepEqual(await page.evaluate(() => window.__revokedUrls), ["blob:lecture-video-audit-1", "blob:lecture-video-audit-2"], "leaving the lecture must release the last video Blob URL");

  console.log("Lecture video player browser audit passed: lecture-scoped rendering, multiple PDF/ZIP attachments, protected chunk retrieval, Blob playback setup, URL cleanup on reload and navigation, and retry handling.");
} finally {
  await browser.close();
}
