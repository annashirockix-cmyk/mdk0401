import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const backend = readFileSync(new URL("../Code.gs", import.meta.url), "utf8");
const api = readFileSync(new URL("../api.js", import.meta.url), "utf8");
const editor = readFileSync(new URL("../course-admin.js", import.meta.url), "utf8");
const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");

test("course documents are uploaded only by an editor and stored in a private Drive folder", () => {
  const start = backend.indexOf("function courseFileFolder_()");
  const end = backend.indexOf("function saveCustomContent_(data)", start);
  assert.ok(start >= 0 && end > start);
  const source = backend.slice(start, end);
  assert.match(source, /editor_\(data, courseId\)/);
  assert.match(source, /COURSE_DOCUMENT_FOLDER_ID/);
  assert.match(source, /DriveApp\.createFolder/);
  assert.match(source, /createFile\(Utilities\.newBlob\(bytes, mime, safeName\)\)/);
  assert.match(source, /setDescription/);
  assert.match(source, /folder\.setSharing\(DriveApp\.Access\.PRIVATE, DriveApp\.Permission\.NONE\)/, "the Drive folder must be explicitly private");
  assert.match(source, /assertPortalPrivateFile_\(file, folder/);
  assert.match(source, /3500000/);
  assert.match(source, /application\/pdf/);
  assert.match(source, /application\/msword/);
  assert.match(source, /openxmlformats-officedocument\.wordprocessingml\.document/);
  assert.ok(source.includes("application/zip"));
  assert.match(source, /%PDF-/);
  assert.match(source, /PK/);
  assert.match(source, /allowedExtensions\.indexOf\(namedExtension\.toLowerCase\(\)\) < 0/);\n  assert.match(source, /application\\/vnd\\.openxmlformats-officedocument\\.presentationml\\.presentation/);\n  assert.match(source, /application\\/vnd\\.ms-powerpoint/);\n  assert.match(source, /image\\/jpeg/);\n  assert.match(source, /image\\/png/);\n  assert.match(source, /image\\/webp/);
});

test("document retrieval is bound to the exact course-content record, access switch and cloud provider", () => {
  const start = backend.indexOf("function getCourseFile_(data)");
  const end = backend.indexOf("function saveCustomContent_(data)", start);
  assert.ok(start >= 0 && end > start);
  const source = backend.slice(start, end);
  assert.match(source, /const user = auth_\(data\)/);
  assert.match(source, /String\(rows\[i\]\[0\] \|\| ""\) === itemId/);
  assert.match(source, /hasCourseAccess_\(user, courseId\)/);
  assert.match(source, /customContentIsOpen_\(courseId, itemId/);
  assert.match(source, /String\(payload\.fileRef \|\| ""\) !== fileRef/);
  assert.match(source, /assertPortalPrivateFile_\(DriveApp\.getFileById\(portalMatch\[1\]\), courseFileFolder_\(\)/);
  assert.match(source, /teacherCloudDownloadFile_\(cloudMatch\[1\], ownerEmail, cloudMatch\[2\]\)/);
  assert.match(source, /DriveApp\.getFileById/);
  assert.match(source, /Utilities\.base64Encode/);
});

test("deleting a file material removes its Drive file before deleting the content record", () => {
  const start = backend.indexOf("function deleteCustomContent_(data)");
  const end = backend.indexOf("/* ---------- Administrator:", start);
  const source = backend.slice(start, end);
  const trash = source.indexOf("setTrashed(true)");
  const remove = source.indexOf("sheet.deleteRow");
  assert.ok(trash >= 0 && remove > trash);
  assert.match(source, /Запись материала сохранена/);
});

test("client exposes the upload and authenticated download endpoints", () => {
  assert.match(backend, /case "uploadcoursefile": result = uploadCourseFile_\(data\)/);
  assert.match(backend, /case "getcoursefile": result = getCourseFile_\(data\)/);
  assert.match(api, /uploadCourseFile:function/);
  assert.match(api, /getCourseFile:function/);
});

test("teacher editor accepts only small PDF and Word documents and lists topic files", () => {
  assert.match(editor, /accept=".pdf,.doc,.docx"/);
  assert.match(editor, /file\.size>3500000/);
  assert.match(editor, /uploadCourseFile\(courseSel\.value,topicId,title,file\.name,dataUrl,"",storageSel/);
  assert.match(editor, /delete-course-file/);
});

test("student topic view downloads protected documents through the API, not a public Drive URL", () => {
  assert.match(app, /window\.API\.getCourseFile\(fileItem\.id, fileItem\.fileRef\)/);
  assert.match(app, /URL\.createObjectURL/);
  assert.match(app, /noopener noreferrer/);
  assert.doesNotMatch(app, /href="\$\{f\.fileUrl\}"/);
});


test("lecture attachments are linked to a saved lecture in the same course and topic", () => {
  assert.match(api, /uploadCourseFile:function\(courseId,topicId,title,fileName,dataUrl,lectureId,storageProvider\)/);
  assert.match(backend, /const lectureId = String\(data\.lectureId \|\| ""\)\.trim\(\)/);
  assert.match(backend, /String\(row\[3\] \|\| ""\) === "lecture"/);
  assert.match(backend, /size: bytes\.length, lectureId: lectureId/);
  assert.match(editor, /id="lectureFileInput"/);
  assert.match(editor, /id="lectureFileStorage"/);
  assert.match(editor, /uploadCourseFile\(courseSel\.value,topicId,file\.name,file\.name,dataUrl,lectureId,lectureStorageSel/);
  assert.match(app, /String\(item\.lectureId \|\| ""\) === String\(lec\.id \|\| ""\)/);
  assert.match(app, /API\.getCourseFile\(fileItem\.id, fileItem\.fileRef\)/);
});

test("legacy admin uploader uses the current protected course-file API", () => {
  const legacy = readFileSync(new URL("../admin.js", import.meta.url), "utf8");
  assert.match(legacy, /API\.uploadCourseFile/);
  assert.doesNotMatch(legacy, /API\.uploadFile/);
  assert.doesNotMatch(legacy, /fileUrl/);
});


test("deleting a lecture cascades to every linked attachment and unfinished video upload", () => {
  const start = backend.indexOf("function deleteCustomContent_(data)");
  const end = backend.indexOf("/* ---------- Administrator:", start);
  assert.ok(start >= 0 && end > start);
  const source = backend.slice(start, end);
  assert.match(source, /targetType === "lecture"/);
  assert.match(source, /String\(attachment\.lectureId \|\| ""\) === id/);
  assert.match(source, /String\(row\[3\] \|\| ""\) !== "file"/);
  assert.match(source, /coursefile:/);
  assert.match(source, /coursevideo:/);
  assert.match(source, /cloudfile:/);
  assert.match(source, /COURSE_VIDEO_UPLOAD_/);
  assert.match(source, /session\.lectureId \|\| ""\) !== id/);
  assert.match(source, /trashCourseVideoFolder_\(folder\)/);
  assert.ok(source.indexOf("trashCourseVideoFolder_(folder)") < source.indexOf("sheet.deleteRow"),
    "stored video data must be removed before its sheet record");
  assert.match(source, /deletedAttachments: rowsToDelete\.length - 1/);
});

test("student lecture video uses authenticated chunk retrieval and a local object URL", () => {
  assert.match(app, /window\.API\.getCourseVideoChunk\(fileItem\.id, fileItem\.fileRef, partIndex\)/);
  assert.match(app, /new Blob\(parts, \{ type: fileItem\.mimeType \|\| "video\/mp4" \}\)/);
  assert.match(app, /URL\.createObjectURL\(videoBlob\)/);
  assert.match(app, /URL\.revokeObjectURL\(player\.dataset\.objectUrl\)/);
  assert.match(app, /player\.controls = true/);
  assert.match(app, /loadButton\.disabled = false/);
  assert.match(backend, /customContentIsOpen_\(courseId, itemId, String\(record\[2\] \|\| ""\), "file"\)/);
  assert.match(backend, /assertPortalPrivateFolder_\(DriveApp\.getFolderById\(fileRef\.slice\("coursevideo:"\.length\)\)/);
});


test("lecture editor offers only connected personal clouds and passes the selected provider", () => {
  const start = editor.indexOf('const storageSel=document.getElementById("courseFileStorage")');
  const end = editor.indexOf('let lectureId=', start);
  assert.ok(start >= 0 && end > start);
  const source = editor.slice(start, end);
  assert.match(source, /getTeacherCloudStorage\(\)/);
  assert.match(source, /provider&&provider\.connected/);
  assert.match(source, /option\.value=pair\[0\]/);
  assert.match(source, /\[storageSel,lectureStorageSel\]\.filter\(Boolean\)/);
  assert.match(editor, /uploadCourseFile\(courseSel\.value,topicId,file\.name,file\.name,dataUrl,lectureId,lectureStorageSel&&lectureStorageSel\.value\|\|"portal"\)/);
});

test("lecture uploader processes every selected attachment and reports partial success", () => {
  const start = editor.indexOf('$("uploadLectureFileBtn").onclick=async function()');
  const end = editor.indexOf('$("uploadCourseFileBtn").onclick=', start);
  assert.ok(start >= 0 && end > start);
  const source = editor.slice(start, end);
  assert.match(source, /Array\.from\(input\.files\|\|\[\]\)/);
  assert.match(source, /for\(const file of files\)/);
  assert.match(source, /completed\+1/);
  assert.match(source, /Успешно прикреплено \"\+completed\+\" из \"\+files\.length/);
  assert.match(source, /input\.value=\"\"/);
});


test("video upload enforces saved lecture, allowed formats and 150 MB limit", () => {
  const start = backend.indexOf("function startCourseVideoUpload_(data)");
  const end = backend.indexOf("function uploadCourseVideoChunk_(data)", start);
  assert.ok(start >= 0 && end > start);
  const source = backend.slice(start, end);
  assert.match(source, /if \(!topicId \|\| !lectureId\)/);
  assert.match(source, /size > 150 \* 1024 \* 1024/);
  assert.match(source, /\["video\/mp4", "video\/webm", "video\/quicktime"\]/);
  assert.ok(source.includes("if (!/") && source.includes("(mp4|webm|mov)$/i.test(name)"), "video extension allowlist must be anchored to the filename");
  assert.match(source, /chunkSize = 1024 \* 1024/);
  assert.match(source, /folder\.setSharing\(DriveApp\.Access\.PRIVATE, DriveApp\.Permission\.NONE\)/);
  assert.match(source, /expiresAt: Date\.now\(\) \+ 6 \* 60 \* 60 \* 1000/);
});

test("video chunk upload validates encoded size, chunk boundaries and stored byte length", () => {
  const start = backend.indexOf("function uploadCourseVideoChunk_(data)");
  const end = backend.indexOf("function finishCourseVideoUpload_(data)", start);
  assert.ok(start >= 0 && end > start);
  const source = backend.slice(start, end);
  assert.match(source, /index >= session\.chunkCount/);
  assert.match(source, /chunkSize \* 4 \/ 3/);
  assert.match(source, /bytes\.length !== expected/);
  assert.match(source, /assertPortalPrivateFolder_/);
  assert.match(source, /folder\.createFile\(Utilities\.newBlob\(bytes, "application\/octet-stream", fileName\)\)/);
});

test("video finalization checks all chunks, total size and media signature before saving", () => {
  const start = backend.indexOf("function finishCourseVideoUpload_(data)");
  const end = backend.indexOf("function getCourseVideoChunk_(data)", start);
  assert.ok(start >= 0 && end > start);
  const source = backend.slice(start, end);
  assert.match(source, /if \(!part\)/);
  assert.match(source, /bytes\.length !== expected/);
  assert.match(source, /String\.fromCharCode\.apply\(null, sig\.slice\(4, 8\)\) === "ftyp"/);
  assert.match(source, /sig\[0\] === 26 && sig\[1\] === 69 && sig\[2\] === 223 && sig\[3\] === 163/);
  assert.match(source, /total !== session\.size/);
  assert.match(source, /saveCustomContent_\(/);
  assert.match(source, /trashCourseVideoFolder_\(folder\)/);
});

test("student video chunk endpoint checks course access, publication, exact file reference and chunk integrity", () => {
  const start = backend.indexOf("function getCourseVideoChunk_(data)");
  const end = backend.indexOf("function uploadCourseFile_(data)", start);
  assert.ok(start >= 0 && end > start);
  const source = backend.slice(start, end);
  assert.match(source, /hasCourseAccess_\(user, courseId\)/);
  assert.match(source, /customContentIsOpen_\(courseId, itemId/);
  assert.match(source, /payload\.fileRef \|\| ""\) !== fileRef/);
  assert.match(source, /index >= Number\(payload\.chunkCount \|\| 0\)/);
  assert.match(source, /assertPortalPrivateFolder_/);
  assert.match(source, /bytes\.length !== expected/);
  assert.match(source, /Utilities\.base64Encode\(bytes\)/);
});
