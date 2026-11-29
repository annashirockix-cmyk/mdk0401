import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const backend = readFileSync(new URL("../Code.gs", import.meta.url), "utf8");

function createRuntime() {
  const contentRows = [], files = new Map(), properties = new Map();
  let fileNo = 0, contentNo = 0, privateFolder = false, published = false;
  const folder = {
    getId: () => "course-folder",
    getSharingAccess: () => privateFolder ? "PRIVATE" : "ANYONE",
    setSharing(access, permission) { privateFolder = access === "PRIVATE" && permission === "NONE"; },
    createFile(blob) {
      const id = "course-drive-" + (++fileNo);
      const file = {
        getId: () => id, getName: () => blob.name, getBlob: () => blob,
        getSharingAccess: () => "PRIVATE", isTrashed: () => !!file.trashed,
        getParents: () => { let used = false; return {hasNext: () => !used, next: () => { used = true; return folder; }}; },
        getDescription: () => file.description || "", setDescription(value) { file.description = value; }, setTrashed(value) { if (value) file.trashed = true; },
        trashed: false
      };
      files.set(id, file);
      return file;
    }
  };
  const sandbox = {
    console,
    Utilities: {
      base64Decode: value => Array.from(Buffer.from(value, "base64")),
      base64Encode: value => Buffer.from(value).toString("base64"),
      newBlob: (bytes, mime, name) => ({
        name, bytes: Array.from(bytes),
        getBytes() { return this.bytes; },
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
      getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} })
    },
    DriveApp: {
      Access: { PRIVATE: "PRIVATE" }, Permission: { NONE: "NONE" },
      createFolder: () => folder, getFolderById: () => folder,
      getFileById: id => {
        const file = files.get(id);
        if (!file || file.trashed) throw new Error("Файл не найден");
        return file;
      }
    }
  };
  vm.createContext(sandbox);
  new vm.Script(backend, { filename: "Code.gs" }).runInContext(sandbox);
  const users = {
    teacher: { email: "teacher@example.test", role: "teacher", courses: "07.01" },
    student: { email: "student@example.test", role: "student", courses: "07.01" },
    outsider: { email: "outsider@example.test", role: "student", courses: "MAT" }
  };
  sandbox.auth_ = data => {
    const user = users[data?.token];
    if (!user) throw new Error("Требуется авторизация.");
    return user;
  };
  sandbox.editor_ = (data, courseId) => {
    const user = sandbox.auth_(data);
    if (user.role !== "teacher" || !user.courses.split(",").includes(courseId)) {
      throw new Error("У вас нет прав редактировать эту дисциплину.");
    }
    return user;
  };
  sandbox.hasCourseAccess_ = (user, courseId) => user.courses.split(",").includes(courseId);
  sandbox.customContentIsOpen_ = () => published;
  sandbox.content_ = () => ({
    getDataRange: () => ({
      getValues: () => [[], ...contentRows.map(row => row.slice())]
    }),
    deleteRow: rowNumber => { contentRows.splice(rowNumber - 2, 1); }
  });
  sandbox.saveCustomContent_ = data => {
    const id = "course-content-" + (++contentNo);
    const payload = { ...data };
    ["token", "action", "id", "mdkId", "courseId", "topicId", "type", "title"].forEach(key => delete payload[key]);
    contentRows.push([id, data.mdkId || data.courseId, data.topicId, data.type, data.title, JSON.stringify(payload), "teacher@example.test", ""]);
    return { success: true, id };
  };
  return { sandbox, files, get privateFolder() { return privateFolder; }, set published(value) { published = value; } };
}

test("course attachments require an editor, private storage and a published course-content reference for students", () => {
  const r = createRuntime(), api = r.sandbox;
  const bytes = Buffer.from("%PDF-1.4\\nLecture handout\\n%%EOF");
  const pdf = bytes.toString("base64");
  const payload = {
    courseId: "07.01", topicId: "topic-1", title: "Памятка",
    fileName: "lecture", dataUrl: "data:application/pdf;base64," + pdf
  };

  assert.throws(() => api.uploadCourseFile_({ ...payload, token: "student" }), /прав|редактировать/);
  assert.throws(() => api.uploadCourseFile_({
    ...payload, token: "teacher", dataUrl: "data:application/pdf;base64," + Buffer.from("not PDF").toString("base64")
  }), /не похоже на PDF/);
  assert.throws(() => api.uploadCourseFile_({ ...payload, token: "teacher", fileName: "wrong.docx" }), /расширение/i);

  const uploaded = api.uploadCourseFile_({ ...payload, token: "teacher" });
  assert.equal(uploaded.success, true);
  assert.equal(uploaded.fileName, "lecture.pdf");
  assert.equal(r.privateFolder, true, "the Drive folder must be private");

  const request = { token: "student", itemId: uploaded.id, fileRef: "coursefile:" + [...r.files.keys()][0] };
  assert.throws(() => api.getCourseFile_(request), /закрыт преподавателем/);
  r.published = true;
  const downloaded = api.getCourseFile_(request);
  assert.equal(downloaded.fileName, "lecture.pdf");
  assert.equal(downloaded.mimeType, "application/pdf");
  assert.equal(Buffer.from(downloaded.data, "base64").toString(), bytes.toString());
  assert.throws(() => api.getCourseFile_({ ...request, token: "outsider" }), /доступа/);
  assert.throws(() => api.getCourseFile_({ ...request, fileRef: "coursefile:someone-elses-id" }), /не совпадает/);
  const zipBytes = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00, 0x00, 0x00]);
  const zipPayload = {
    courseId: "07.01", topicId: "topic-1", title: "Практика в архиве",
    fileName: "practice.zip",
    dataUrl: "data:application/zip;base64," + zipBytes.toString("base64")
  };
  const zipUploaded = api.uploadCourseFile_({ ...zipPayload, token: "teacher" });
  assert.equal(zipUploaded.success, true);
  assert.equal(zipUploaded.fileName, "practice.zip");
  assert.equal(zipUploaded.mimeType, "application/zip");
  const zipFileRef = "coursefile:" + [...r.files.keys()][1];
  const zipDownloaded = api.getCourseFile_({ token: "student", itemId: zipUploaded.id, fileRef: zipFileRef });
  assert.equal(zipDownloaded.mimeType, "application/zip");
  assert.deepEqual(Buffer.from(zipDownloaded.data, "base64"), zipBytes);
  assert.throws(() => api.uploadCourseFile_({
    ...zipPayload, token: "teacher", dataUrl: "data:application/zip;base64," + Buffer.from("not zip").toString("base64")
  }), /не похоже на ZIP/);

  const foreign = { getId: () => "foreign-file", isTrashed: () => false, getSharingAccess: () => "PRIVATE",
    getParents: () => { let used = false; return {hasNext: () => !used, next: () => { used = true; return {getId: () => "another-folder"}; }}; },
    getDescription: () => "Учебный материал. Дисциплина: 07.01. Тема: topic-1." };
  assert.throws(() => api.assertPortalPrivateFile_(foreign, api.courseFileFolder_(), "Учебный материал. Дисциплина: 07.01. Тема: topic-1."), /вне закрытой папки/);
});


test("multiple protected attachments stay linked to one lecture and are deleted with it", () => {
  const r = createRuntime(), api = r.sandbox;
  const lecture = api.saveCustomContent_({
    token: "teacher", mdkId: "07.01", topicId: "topic-1",
    type: "lecture", title: "Урок с файлами"
  });
  const pdfBytes = Buffer.from("%PDF-1.4\\nLecture handout\\n%%EOF");
  const zipBytes = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]);
  const pdf = api.uploadCourseFile_({
    token: "teacher", courseId: "07.01", topicId: "topic-1",
    lectureId: lecture.id, title: "Конспект", fileName: "notes.pdf",
    dataUrl: "data:application/pdf;base64," + pdfBytes.toString("base64")
  });
  const zip = api.uploadCourseFile_({
    token: "teacher", courseId: "07.01", topicId: "topic-1",
    lectureId: lecture.id, title: "Практика", fileName: "practice.zip",
    dataUrl: "data:application/zip;base64," + zipBytes.toString("base64")
  });
  assert.equal(pdf.success, true);
  assert.equal(zip.success, true);

  const rows = api.content_().getDataRange().getValues();
  const linked = rows.slice(1).filter(row => row[3] === "file");
  assert.equal(linked.length, 2);
  assert.deepEqual(linked.map(row => JSON.parse(row[5]).lectureId), [lecture.id, lecture.id]);

  r.published = true;
  const pdfDownload = api.getCourseFile_({ token: "student", itemId: pdf.id, fileRef: pdf.fileRef });
  const zipDownload = api.getCourseFile_({ token: "student", itemId: zip.id, fileRef: zip.fileRef });
  assert.deepEqual(Buffer.from(pdfDownload.data, "base64"), pdfBytes);
  assert.deepEqual(Buffer.from(zipDownload.data, "base64"), zipBytes);

  const deleted = api.deleteCustomContent_({ token: "teacher", courseId: "07.01", id: lecture.id });
  assert.equal(deleted.success, true);
  assert.equal(deleted.deletedCount, 3);
  assert.equal(deleted.deletedAttachments, 2);
  assert.equal(api.content_().getDataRange().getValues().length, 1);
  assert.equal([...r.files.values()].every(file => file.trashed), true);
  assert.throws(() => api.getCourseFile_({ token: "student", itemId: pdf.id, fileRef: pdf.fileRef }), /не найден/);
});
