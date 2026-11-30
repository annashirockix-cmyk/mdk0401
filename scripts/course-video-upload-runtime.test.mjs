import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const backend = readFileSync(new URL("../Code.gs", import.meta.url), "utf8");
const courseAdmin = readFileSync(new URL("../course-admin.js", import.meta.url), "utf8");

function makeIterator(items) {
  let index = 0;
  return {
    hasNext: () => index < items.length,
    next: () => items[index++]
  };
}

function createVideoRuntime() {
  const folders = new Map();
  const properties = new Map();
  const rows = [
    ["lecture-1", "07.01", "topic-1", "lecture", "Видеоурок", "{}", "teacher@example.test", ""],
    ["lecture-2", "07.01", "topic-1", "lecture", "Другой урок", "{}", "teacher@example.test", ""]
  ];
  let folderCounter = 0;
  let recordCounter = 0;
  let uploadCounter = 0;
  let lockWaits = 0;
  let lockReleases = 0;
  let published = false;

  function makeFolder(id, parent = null) {
    const files = [];
    const folder = {
      id,
      parent,
      description: "",
      private: id === "course-root",
      trashed: false,
      getId() { return this.id; },
      isTrashed() { return this.trashed; },
      getSharingAccess() { return this.private ? "PRIVATE" : "ANYONE"; },
      setSharing(access, permission) { this.private = access === "PRIVATE" && permission === "NONE"; },
      setDescription(value) { this.description = value; },
      getDescription() { return this.description; },
      getParents() { return makeIterator(this.parent ? [this.parent] : []); },
      createFolder(name) {
        const child = makeFolder("video-folder-" + (++folderCounter), this);
        child.name = name;
        folders.set(child.id, child);
        return child;
      },
      createFile(blob) {
        const file = {
          name: blob.name,
          bytes: Array.from(blob.getBytes()),
          trashed: false,
          getName() { return this.name; },
          getSize() { return this.bytes.length; },
          getBlob() {
            const bytes = this.bytes.slice();
            return { getBytes: () => bytes };
          },
          setTrashed(value) { this.trashed = !!value; },
          isTrashed() { return this.trashed; }
        };
        files.push(file);
        return file;
      },
      getFiles() { return makeIterator(files.filter(file => !file.trashed)); },
      getFilesByName(name) { return makeIterator(files.filter(file => !file.trashed && file.name === name)); },
      setTrashed(value) { this.trashed = !!value; }
    };
    return folder;
  }

  const root = makeFolder("course-root");
  folders.set(root.id, root);

  const sandbox = {
    console,
    Utilities: {
      getUuid: () => "00000000-0000-4000-8000-" + String(++uploadCounter).padStart(12, "0"),
      base64Decode: value => Array.from(Buffer.from(value, "base64")),
      base64Encode: value => Buffer.from(value).toString("base64"),
      newBlob: (bytes, mime, name) => ({
        name,
        mime,
        getBytes() { return Array.from(bytes); },
        getContentType() { return mime; }
      })
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: key => properties.get(key) || null,
        setProperty: (key, value) => properties.set(key, value),
        deleteProperty: key => properties.delete(key),
        getProperties: () => Object.fromEntries(properties.entries())
      })
    },
    LockService: {
      getScriptLock: () => ({
        waitLock: () => { lockWaits++; },
        releaseLock: () => { lockReleases++; }
      })
    },
    DriveApp: {
      Access: { PRIVATE: "PRIVATE" },
      Permission: { NONE: "NONE" },
      getFolderById: id => {
        const folder = folders.get(id);
        if (!folder || folder.trashed) throw new Error("Папка не найдена");
        return folder;
      }
    }
  };

  vm.createContext(sandbox);
  new vm.Script(backend, { filename: "Code.gs" }).runInContext(sandbox);

  const users = {
    teacher: { email: "teacher@example.test", role: "teacher", courses: "07.01" },
    otherTeacher: { email: "other-teacher@example.test", role: "teacher", courses: "07.01" },
    student: { email: "student@example.test", role: "student", courses: "07.01" },
    outsider: { email: "outsider@example.test", role: "student", courses: "MAT" }
  };
  sandbox.auth_ = data => {
    const user = users[data?.token];
    if (!user) throw new Error("Требуется авторизация.");
    return user;
  };
  sandbox.email_ = value => String(value || "").trim().toLowerCase();
  sandbox.normalizeCourseId_ = value => String(value || "").trim();
  sandbox.editor_ = (data, courseId) => {
    const user = sandbox.auth_(data);
    if (user.role !== "teacher" || !user.courses.split(",").includes(courseId)) {
      throw new Error("Нет прав преподавателя.");
    }
    return user;
  };
  sandbox.courseFileFolder_ = () => root;
  sandbox.content_ = () => ({
    getDataRange: () => ({ getValues: () => [[], ...rows.map(row => row.slice())] }),
    deleteRow: rowNumber => { rows.splice(rowNumber - 2, 1); }
  });
  sandbox.hasCourseAccess_ = (user, courseId) => user.courses.split(",").includes(courseId);
  sandbox.customContentIsOpen_ = () => published;
  sandbox.assertPortalPrivateFolder_ = (folder, parent, descriptionPrefix) => {
    if (!folder || folder.isTrashed()) throw new Error("Папка удалена.");
    if (!folder.private || !parent.private) throw new Error("Хранилище не является приватным.");
    if (folder.parent !== parent) throw new Error("Папка находится вне закрытого хранилища.");
    if (descriptionPrefix && !folder.getDescription().startsWith(descriptionPrefix)) {
      throw new Error("Папка не принадлежит этой записи.");
    }
    return folder;
  };
  sandbox.saveCustomContent_ = data => {
    const id = "video-record-" + (++recordCounter);
    const payload = { ...data };
    ["token", "action", "id", "mdkId", "courseId", "topicId", "type", "title"].forEach(key => delete payload[key]);
    rows.push([id, data.mdkId, data.topicId, data.type, data.title, JSON.stringify(payload), "teacher@example.test", ""]);
    return { success: true, id };
  };

  return {
    sandbox,
    folders,
    properties,
    get lockWaits() { return lockWaits; },
    get lockReleases() { return lockReleases; },
    get published() { return published; },
    set published(value) { published = value; }
  };
}

test("unauthorized upload requests cannot trigger expired-session cleanup", () => {
  const runtime = createVideoRuntime();
  const api = runtime.sandbox;
  const root = runtime.folders.get("course-root");
  const staleFolder = root.createFolder("expired-upload");
  staleFolder.setSharing("PRIVATE", "NONE");
  staleFolder.setDescription("PortalVideoUpload|teacher@example.test|07.01|topic-1|lecture-1");
  const staleKey = "COURSE_VIDEO_UPLOAD_00000000-0000-4000-8000-000000000097";
  runtime.properties.set(staleKey, JSON.stringify({
    ownerEmail: "teacher@example.test", courseId: "07.01", topicId: "topic-1",
    lectureId: "lecture-1", folderId: staleFolder.getId(), expiresAt: Date.now() - 1000
  }));

  assert.throws(() => api.startCourseVideoUpload_({
    token: "unknown", courseId: "07.01", topicId: "topic-1",
    lectureId: "lecture-1", fileName: "fresh.mp4", mimeType: "video/mp4", size: 16
  }), /авторизац/i);
  assert.equal(staleFolder.isTrashed(), false, "unauthorized request must not run Drive cleanup");
  assert.ok(runtime.properties.has(staleKey), "expired session must remain untouched");
});

test("starting a new video upload removes expired private upload sessions and folders", () => {
  const runtime = createVideoRuntime();
  const api = runtime.sandbox;
  const root = runtime.folders.get("course-root");
  const staleFolder = root.createFolder("expired-upload");
  staleFolder.setSharing("PRIVATE", "NONE");
  staleFolder.setDescription("PortalVideoUpload|teacher@example.test|07.01|topic-1|lecture-1");
  const staleId = "00000000-0000-4000-8000-000000000099";
  const staleKey = "COURSE_VIDEO_UPLOAD_" + staleId;
  runtime.properties.set(staleKey, JSON.stringify({
    ownerEmail: "teacher@example.test", courseId: "07.01", topicId: "topic-1",
    lectureId: "lecture-1", folderId: staleFolder.getId(), expiresAt: Date.now() - 1000
  }));

  const started = api.startCourseVideoUpload_({
    token: "teacher", courseId: "07.01", topicId: "topic-1",
    lectureId: "lecture-1", fileName: "fresh.mp4", mimeType: "video/mp4", size: 16
  });

  assert.equal(started.success, true);
  assert.equal(staleFolder.isTrashed(), true, "expired temporary Drive folder should be trashed");
  assert.equal(runtime.properties.has(staleKey), false, "expired session property should be removed");
  assert.ok(runtime.properties.get("COURSE_VIDEO_UPLOAD_" + started.uploadId), "new upload session should remain available");
});

test("a teacher cannot trigger cleanup of another teacher's expired upload sessions", () => {
  const runtime = createVideoRuntime();
  const api = runtime.sandbox;
  const root = runtime.folders.get("course-root");
  const otherFolder = root.createFolder("other-teachers-expired-upload");
  otherFolder.setSharing("PRIVATE", "NONE");
  otherFolder.setDescription("PortalVideoUpload|other-teacher@example.test|07.01|topic-1|lecture-1");
  const otherKey = "COURSE_VIDEO_UPLOAD_00000000-0000-4000-8000-000000000096";
  runtime.properties.set(otherKey, JSON.stringify({
    ownerEmail: "other-teacher@example.test", courseId: "07.01", topicId: "topic-1",
    lectureId: "lecture-1", folderId: otherFolder.getId(), expiresAt: Date.now() - 1000
  }));

  const started = api.startCourseVideoUpload_({
    token: "teacher", courseId: "07.01", topicId: "topic-1",
    lectureId: "lecture-1", fileName: "fresh.mp4", mimeType: "video/mp4", size: 16
  });

  assert.equal(started.success, true);
  assert.equal(otherFolder.isTrashed(), false, "another teacher's expired folder must remain untouched");
  assert.ok(runtime.properties.has(otherKey), "another teacher's session metadata must remain untouched");
});

test("expired upload cleanup preserves folders whose ownership metadata does not match", () => {
  const runtime = createVideoRuntime();
  const api = runtime.sandbox;
  const root = runtime.folders.get("course-root");
  const unrelatedFolder = root.createFolder("unrelated-private-folder");
  unrelatedFolder.setSharing("PRIVATE", "NONE");
  unrelatedFolder.setDescription("PortalVideoUpload|someone-else@example.test|07.01|topic-1|lecture-1");
  const staleId = "00000000-0000-4000-8000-000000000098";
  const staleKey = "COURSE_VIDEO_UPLOAD_" + staleId;
  runtime.properties.set(staleKey, JSON.stringify({
    ownerEmail: "teacher@example.test", courseId: "07.01", topicId: "topic-1",
    lectureId: "lecture-1", folderId: unrelatedFolder.getId(), expiresAt: Date.now() - 1000
  }));

  const started = api.startCourseVideoUpload_({
    token: "teacher", courseId: "07.01", topicId: "topic-1",
    lectureId: "lecture-1", fileName: "fresh.mp4", mimeType: "video/mp4", size: 16
  });

  assert.equal(started.success, true);
  assert.equal(unrelatedFolder.isTrashed(), false, "folder with mismatched ownership metadata must not be trashed");
  assert.ok(runtime.properties.has(staleKey), "session must remain for safe retry or inspection");
  assert.ok(runtime.properties.has("COURSE_VIDEO_UPLOAD_" + started.uploadId), "new upload session should remain available");
});

test("expired upload status cannot trash a folder with mismatched ownership metadata", () => {
  const runtime = createVideoRuntime();
  const api = runtime.sandbox;
  const root = runtime.folders.get("course-root");
  const unrelatedFolder = root.createFolder("unrelated-expired-folder");
  unrelatedFolder.setSharing("PRIVATE", "NONE");
  unrelatedFolder.setDescription("PortalVideoUpload|someone-else@example.test|07.01|topic-1|lecture-1");
  const uploadId = "00000000-0000-4000-8000-000000000095";
  const key = "COURSE_VIDEO_UPLOAD_" + uploadId;
  runtime.properties.set(key, JSON.stringify({
    ownerEmail: "teacher@example.test", courseId: "07.01", topicId: "topic-1",
    lectureId: "lecture-1", folderId: unrelatedFolder.getId(), expiresAt: Date.now() - 1000
  }));

  assert.throws(() => api.getCourseVideoUploadStatus_({ token: "teacher", uploadId }), /истекло/i);
  assert.equal(unrelatedFolder.isTrashed(), false, "folder with mismatched ownership metadata must not be trashed");
  assert.ok(runtime.properties.has(key), "session metadata must remain for safe inspection or retry");
});

test("video upload completes a private MP4 round-trip and student playback retrieves intact chunks", () => {
  const runtime = createVideoRuntime();
  const api = runtime.sandbox;
  const bytes = Buffer.from("0000ftypisom0000sample-video-data");
  const started = api.startCourseVideoUpload_({
    token: "teacher",
    courseId: "07.01",
    topicId: "topic-1",
    lectureId: "lecture-1",
    fileName: "lesson.mp4",
    mimeType: "video/mp4",
    size: bytes.length
  });

  assert.equal(started.success, true);
  assert.equal(started.chunkCount, 1);

  const uploaded = api.uploadCourseVideoChunk_({
    token: "teacher",
    uploadId: started.uploadId,
    index: 0,
    chunkBase64: bytes.toString("base64")
  });
  assert.equal(uploaded.success, true);
  assert.equal(uploaded.receivedBytes, bytes.length);

  const finished = api.finishCourseVideoUpload_({
    token: "teacher",
    uploadId: started.uploadId
  });
  assert.equal(finished.success, true);
  assert.equal(finished.fileName, "lesson.mp4");
  assert.equal(finished.chunkCount, 1);

  const record = api.content_().getDataRange().getValues().find(row => row[0] === finished.id);
  const payload = JSON.parse(record[5]);
  assert.equal(payload.chunkSize, 1024 * 1024);
  assert.equal(payload.chunkCount, 1);
  assert.match(payload.fileRef, /^coursevideo:/);

  const fileRef = payload.fileRef;
  const folderId = fileRef.slice("coursevideo:".length);
  assert.equal(runtime.folders.get(folderId).getSharingAccess(), "PRIVATE");

  assert.throws(() => api.getCourseVideoChunk_({
    token: "student",
    itemId: finished.id,
    fileRef,
    index: 0
  }), /закрыто преподавателем/);

  runtime.published = true;
  const chunk = api.getCourseVideoChunk_({
    token: "student",
    itemId: finished.id,
    fileRef,
    index: 0
  });
  assert.equal(chunk.success, true);
  assert.equal(chunk.mimeType, "video/mp4");
  assert.equal(Buffer.from(chunk.data, "base64").toString(), bytes.toString());

  assert.throws(() => api.getCourseVideoChunk_({
    token: "outsider",
    itemId: finished.id,
    fileRef,
    index: 0
  }), /доступа/);
  assert.throws(() => api.getCourseVideoChunk_({
    token: "student",
    itemId: finished.id,
    fileRef: "coursevideo:someone-elses-folder",
    index: 0
  }), /не совпадает/);
  assert.throws(() => api.getCourseVideoChunk_({
    token: "student",
    itemId: finished.id,
    fileRef,
    index: 1
  }), /не существует/);
});


test("deleting a lecture removes its completed video and unfinished upload session", () => {
  const runtime = createVideoRuntime();
  const api = runtime.sandbox;
  const bytes = Buffer.from("0000ftypisom0000sample-video-data");
  const started = api.startCourseVideoUpload_({
    token: "teacher", courseId: "07.01", topicId: "topic-1",
    lectureId: "lecture-1", fileName: "lesson.mp4",
    mimeType: "video/mp4", size: bytes.length
  });
  api.uploadCourseVideoChunk_({
    token: "teacher", uploadId: started.uploadId, index: 0,
    chunkBase64: bytes.toString("base64")
  });
  const finished = api.finishCourseVideoUpload_({ token: "teacher", uploadId: started.uploadId });
  const record = api.content_().getDataRange().getValues().find(row => row[0] === finished.id);
  const completedFolderId = JSON.parse(record[5]).fileRef.slice("coursevideo:".length);
  const completedFolder = runtime.folders.get(completedFolderId);
  const completedFiles = [];
  const iterator = completedFolder.getFiles();
  while (iterator.hasNext()) completedFiles.push(iterator.next());

  const otherBytes = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x00, 0x01]);
  const otherStarted = api.startCourseVideoUpload_({
    token: "teacher", courseId: "07.01", topicId: "topic-1",
    lectureId: "lecture-2", fileName: "other.webm",
    mimeType: "video/webm", size: otherBytes.length
  });
  api.uploadCourseVideoChunk_({
    token: "teacher", uploadId: otherStarted.uploadId, index: 0,
    chunkBase64: otherBytes.toString("base64")
  });
  const otherFinished = api.finishCourseVideoUpload_({ token: "teacher", uploadId: otherStarted.uploadId });
  const otherRecord = api.content_().getDataRange().getValues().find(row => row[0] === otherFinished.id);
  const otherFolderId = JSON.parse(otherRecord[5]).fileRef.slice("coursevideo:".length);
  const otherFolder = runtime.folders.get(otherFolderId);

  const unfinished = api.startCourseVideoUpload_({
    token: "teacher", courseId: "07.01", topicId: "topic-1",
    lectureId: "lecture-1", fileName: "unfinished.webm",
    mimeType: "video/webm", size: 12
  });
  const otherUnfinished = api.startCourseVideoUpload_({
    token: "teacher", courseId: "07.01", topicId: "topic-1",
    lectureId: "lecture-2", fileName: "other-unfinished.webm",
    mimeType: "video/webm", size: 12
  });
  const properties = api.PropertiesService.getScriptProperties();
  const sessionKey = "COURSE_VIDEO_UPLOAD_" + unfinished.uploadId;
  const otherSessionKey = "COURSE_VIDEO_UPLOAD_" + otherUnfinished.uploadId;
  assert.ok(properties.getProperty(sessionKey), "unfinished upload session must be persisted");
  assert.ok(properties.getProperty(otherSessionKey), "other lecture upload session must be persisted");
  const unfinishedFolderId = JSON.parse(properties.getProperty(sessionKey)).folderId;
  const otherUnfinishedFolderId = JSON.parse(properties.getProperty(otherSessionKey)).folderId;
  const unfinishedFolder = runtime.folders.get(unfinishedFolderId);
  const otherUnfinishedFolder = runtime.folders.get(otherUnfinishedFolderId);

  const deleted = api.deleteCustomContent_({
    token: "teacher", courseId: "07.01", id: "lecture-1"
  });
  assert.equal(deleted.success, true);
  assert.equal(deleted.deletedCount, 2);
  assert.equal(deleted.deletedAttachments, 1);
  assert.equal(api.content_().getDataRange().getValues().length, 3);
  assert.equal(completedFolder.isTrashed(), true);
  assert.ok(completedFiles.length > 0);
  assert.ok(completedFiles.every(file => file.isTrashed()));
  assert.equal(unfinishedFolder.isTrashed(), true);
  assert.equal(api.PropertiesService.getScriptProperties().getProperty(sessionKey), null);
});

test("video chunk writes and finalization use the shared script lock", () => {
  const runtime = createVideoRuntime();
  const api = runtime.sandbox;
  const bytes = Buffer.from("0000ftypisom0000sample-video-data");
  const started = api.startCourseVideoUpload_({
    token: "teacher", courseId: "07.01", topicId: "topic-1",
    lectureId: "lecture-1", fileName: "locked.mp4",
    mimeType: "video/mp4", size: bytes.length
  });
  assert.equal(runtime.lockWaits, 1, "expired-session cleanup must hold the shared lock");

  api.uploadCourseVideoChunk_({
    token: "teacher", uploadId: started.uploadId, index: 0,
    chunkBase64: bytes.toString("base64")
  });
  assert.equal(runtime.lockWaits, 2, "chunk replacement must be serialized");

  api.finishCourseVideoUpload_({ token: "teacher", uploadId: started.uploadId });
  assert.equal(runtime.lockWaits, 3, "finalization must not race with chunk writes");
  assert.equal(runtime.lockReleases, runtime.lockWaits, "every acquired lock must be released");
});

test("expired saved video uploads are cleared so a fresh session can start", () => {
  const start = courseAdmin.indexOf('const state=await window.API.getCourseVideoUploadStatus(saved.uploadId);');
  const end = courseAdmin.indexOf('if(!session){', start);
  assert.notEqual(start, -1, "resume status lookup should exist");
  assert.notEqual(end, -1, "new upload session creation should follow resume validation");
  const resume = courseAdmin.slice(start, end);
  assert.match(resume, /время загрузки истекло|срок действия сеанса истек|сеанс загрузки истек/i);
  assert.match(resume, /sessionStorage\.removeItem\(resumeKey\)/);
  assert.match(resume, /saved=null/);
  assert.match(resume, /if\(state&&state\.success\)/);
  assert.match(resume, /throw new Error\(resumeError/);
  assert.equal((resume.match(/session=\{uploadId:state\.uploadId/g)||[]).length, 1, "upload session must only be restored for a confirmed valid status");
  assert.match(resume, /if\(state&&state\.success\)\{\s*session=\{uploadId:state\.uploadId/);
});
