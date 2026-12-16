import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
test("successful lecture saves stay visible when the follow-up list refresh fails", () => {
 const editor = read("course-admin.js");
 assert.ok(editor.includes("function upsertLectureInEditor(payload)"));
 assert.ok(editor.includes("upsertLectureInEditor(payload);"));
 assert.ok(editor.includes("Добавлена в список редактора; серверный список пока не подтвердил обновление."));
});

test("lecture save confirmation checks the refreshed server snapshot before restoring the optimistic local row", () => {
 const editor = read("course-admin.js");
 const saveStart = editor.indexOf('return new Promise(resolve=>refreshContent(function(loadSucceeded){', editor.indexOf('$("saveLectureBtn").onclick'));
 const saveEnd = editor.indexOf('}));', saveStart);
 assert.ok(saveStart >= 0 && saveEnd > saveStart);
 const confirmation = editor.slice(saveStart, saveEnd);
 const serverLookup = confirmation.indexOf('const persisted=records("lecture",topicId)');
 const localRestore = confirmation.indexOf("upsertLectureInEditor(payload)");
 assert.ok(serverLookup >= 0 && localRestore > serverLookup,
  "the refreshed server row must be inspected before the optimistic local copy is restored");
 assert.ok(confirmation.includes('String(persisted.content||"")===content'));
 assert.ok(confirmation.includes('String(persisted.homework||"")===String(payload.homework||"")'));
 assert.ok(confirmation.includes("resolve(loadSucceeded===true&&matches)"));
});

test("admin editor lists additional lectures across the selected course and opens their own topic", () => {
 const editor = read("course-admin.js");
 assert.ok(editor.includes("String(x.mdkId)===String(courseSel.value)&&String(x.topicId)===String(topicId)"));
 assert.ok(editor.includes("Дополнительные лекции по дисциплине"));
 assert.ok(editor.includes(`data-topic="'+esc(x.topicId)+'"`));
 assert.ok(editor.includes("if(targetTopic&&Array.from(topicSel.options).some(option=>option.value===targetTopic))topicSel.value=targetTopic"));
});

test("custom lecture and test content has one student rendering path", () => {
 const app = read("app.js");
 const editor = read("course-admin.js");
 const html = read("index.html");
 const sw = read("service-worker.js"); const css = read("style.css"); const enrichment = read("lecture-enrichment.js");
 assert.ok(/course-admin\.js\?v=\d+/.test(html));
 assert.ok(app.includes("customTopicLectures"));
 assert.ok(app.includes("customTopicTests"));
 assert.ok(app.includes("window.startCustomInlineTest"));
 assert.ok(!editor.includes("window.renderTopicPage=function"));
 assert.ok(!editor.includes("function customRecords("));
 assert.ok(editor.includes("type:\"lecture\""));
 assert.ok(editor.includes("type:\"test\""));
 assert.match(sw, /portal-cache-v[0-9]+/); assert.ok(css.includes(".lec-content img"));
 assert.ok(enrichment.includes('["07.01","SPRUT_TP","basic","technical","EN","ENB","ENT"].indexOf(id)>=0'));
});
test("custom lecture sanitizer preserves safe images and figure captions", () => {
 const app = read("app.js");
 assert.ok(app.includes("\"FIGURE\",\"FIGCAPTION\",\"IMG\""));
 assert.ok(app.includes("node.tagName === \"IMG\" && name === \"src\""));
 assert.ok(app.includes("png|jpeg|gif|webp"));
 assert.ok(app.includes("\"alt\", \"width\", \"height\", \"loading\""));
});
test("real-browser constructor audit exercises student numeric, true-false and short-text questions", () => {
 const audit = read("scripts/course-constructor-browser-audit.mjs");
 assert.ok(audit.includes('type: "numeric"'));
 assert.ok(audit.includes('type: "true_false"'));
 assert.ok(audit.includes('type: "short_text"'));
 assert.ok(audit.includes("#customShortTextAnswer"));
 assert.ok(audit.includes("#customShortTextSubmit"));
 assert.ok(audit.includes("#customNumericAnswer"));
 assert.ok(audit.includes("#customNumericSubmit"));
 assert.ok(audit.includes('button[data-custom-answer="0"]'));
 assert.ok(audit.includes('button[data-custom-answer="1"]'));
 assert.ok(audit.includes('["12.5", 0, "Ньютон"]'));
});

test("lecture editor includes in-text find and replace controls", () => {
 const ux = read("course-editor-ux.js");
 assert.ok(ux.includes("ceFindText"));
 assert.ok(ux.includes("ceReplaceText"));
 assert.ok(ux.includes("ceFindNext"));
 assert.ok(ux.includes("ceReplaceAll"));
 assert.ok(ux.includes("Найти далее"));
 assert.ok(ux.includes("Заменить все"));
});

test("short text questions are rendered and scored on the server", () => {
 const app = read("app.js");
 const server = read("Code.gs");
 const ux = read("course-editor-ux.js");
 const editor = read("course-admin.js");
 assert.ok(ux.includes('<option value="short_text">Краткий текстовый ответ</option>'));
 assert.ok(editor.includes('shortText?String(meta.textAnswer||""):'));
 assert.ok(app.includes('questionType === "short_text"'));
 assert.ok(server.includes('type === "text" || type === "short_text"'));
 assert.ok(server.includes('toLocaleLowerCase("ru")'));
 assert.ok(server.includes("const textExpected=q.correctAnswer!==undefined?q.correctAnswer"));
 assert.ok(server.includes("normalize(answer)===normalize(textExpected)"));
});

test("protected exam banks use a visual question editor instead of a JSON textarea", () => {
 const editor=read("course-admin.js");
 assert.ok(editor.includes('id="visualExamBankEditor"'));
 assert.ok(editor.includes('id="examBankQuestionList"'));
 assert.ok(editor.includes('id="examQuestionText"'));
 assert.ok(editor.includes('id="examQuestionType"'));
 assert.ok(editor.includes('id="addExamQuestionBtn"'));
 assert.ok(editor.includes('id="saveExamQuestionBtn"'));
 assert.ok(editor.includes('id="previewExamQuestionBtn"'));
 assert.ok(editor.includes("function previewExamQuestion()"));
 assert.ok(editor.includes("Предпросмотр не показывает правильные ответы"));
 assert.ok(editor.includes("function collectExamQuestion()"));
 assert.ok(editor.includes("q.correctAnswers=indexes"));
 assert.ok(editor.includes("q.correctOrder=extra.slice()"));
 assert.ok(editor.includes("q.pairs=pairs"));
 assert.ok(editor.includes("window.API.saveQuestionBank(courseSel.value,examBankSel.value,examBankRows)"));
 assert.ok(editor.includes("q.correctAnswers=indexes"));
 assert.ok(editor.includes("q.correctOrder=extra.slice()"));
 assert.ok(editor.includes("q.pairs=pairs"));
 assert.ok(editor.includes('<option value="short_text">Краткий текстовый ответ</option>'));
 assert.ok(editor.includes('q.correctAnswer=raw;'));
 const server=read("Code.gs"),app=read("app.js");
 assert.ok(server.includes('"text","short_text"'));
 assert.ok(server.includes('В текстовом задании №'));
 assert.ok(app.includes('id="secureTextAnswer"'));
 assert.ok(app.includes('type==="text"||type==="short_text"'));
 assert.ok(server.includes('["type","correct","correctAnswers","correctAnswer","answers","answer","options","tolerance","tol","correctOrder","items","pairs"]'));
 assert.ok(!editor.includes('id="examBankJson"'));
});

test("short text scoring uses the explicit answer key and normalizes case and whitespace", () => {
 const server = read("Code.gs");
 const start = server.indexOf("function scoreBuiltInQuestion_(q,answer) {");
 const end = server.indexOf("\nfunction ", start + 10);
 assert.ok(start >= 0 && end > start, "Server scoring function must be present");
 const source = server.slice(start, end);
 const score = vm.runInNewContext(source + "\nscoreBuiltInQuestion_", {
  sameAnswer_: (left, right) => JSON.stringify(left) === JSON.stringify(right)
 });
 const question = { type: "short_text", correct: 0, correctAnswers: [], correctAnswer: "Ньютон" };
 assert.equal(score(question, "  НЬЮТОН  "), true);
 assert.equal(score(question, "Джоуль"), false);
});

test("flashcard constructor saves and reopens saved sets", () => {
 const workflow = read(".github/workflows/portal-syntax.yml");
 const audit = read("scripts/course-constructor-browser-audit.mjs");
 assert.ok(workflow.includes("Run real-browser course constructor round-trip audit"));
 assert.ok(audit.includes("Содержимое тестовой лекции"));
 assert.ok(audit.includes("Карточки конструктора"));
 const cards = read("flashcard-editor.js");
 assert.ok(cards.includes("type:\"flashcards\""));
 assert.ok(cards.includes("function renderSaved("));
 assert.ok(cards.includes("function loadSet("));
});

test("global custom-content loads ignore stale responses after account changes", () => {
 const app = read("app.js");
 assert.ok(app.includes("window.invalidateGlobalCustomContentLoad = function(clearContent)"));
 assert.ok(app.includes("requestId === window._customContentLoadRequestId"));
 assert.ok(app.includes("currentToken === token"));
 assert.ok(app.includes("currentIdentity.email"));
 assert.ok(app.includes("window.invalidateGlobalCustomContentLoad(true)"));
});

test("custom content upserts serialize duplicate-ID checks and writes", () => {
 const server = read("Code.gs");
 const start = server.indexOf("function saveCustomContent_(data)");
 const end = server.indexOf("\nfunction deleteCustomContent_(data)", start);
 assert.ok(start >= 0 && end > start);
 const save = server.slice(start, end);
 const lock = save.indexOf("LockService.getScriptLock()");
 const wait = save.indexOf("lock.waitLock(10000)");
 const authorization = save.indexOf("editor_(data, courseId)");
 const readIndex = save.indexOf("sheet.getRange(2, 1, lastRow - 1, 2).getValues()");
 const write = Math.max(save.indexOf("sheet.getRange(targetRow"), save.indexOf("sheet.appendRow(row)"));
 const release = save.indexOf("lock.releaseLock()");
 assert.ok(lock >= 0 && wait > lock, "acquire a script-wide lock before reading");
 assert.ok(authorization > wait && readIndex > authorization, "re-check current editor permissions inside the lock before reading or writing");
 assert.ok(write > readIndex, "keep duplicate lookup and write inside the lock");
 assert.ok(release > write && save.includes("finally {"), "release the lock even when a save fails");
});

test("custom content deletion shares the upsert lock", () => {
 const server = read("Code.gs");
 const start = server.indexOf("function deleteCustomContent_(data)");
 const end = server.indexOf("\n/* ---------- Administrator", start);
 assert.ok(start >= 0 && end > start);
 const remove = server.slice(start, end);
 const lock = remove.indexOf("LockService.getScriptLock()");
 const wait = remove.indexOf("lock.waitLock(10000)");
 const readIndex = remove.indexOf("sheet.getDataRange().getValues()");
 const deletion = remove.indexOf("sheet.deleteRow(");
 const release = remove.indexOf("lock.releaseLock()");
 assert.ok(lock >= 0 && wait > lock && readIndex > wait && deletion > readIndex);
 assert.ok(release > deletion && remove.includes("finally {"), "delete must release the shared lock");
});

test("custom test attempts are counted within the selected course", () => {
 const server = read("Code.gs");
 const start = server.indexOf("function submitCustomTest_(data)");
 const end = server.indexOf("\nfunction getGameAnswer_", start);
 assert.ok(start >= 0 && end > start);
 const submit = server.slice(start, end);
 const getStart = server.indexOf("function getCustomTest_(data)");
 const getEnd = server.indexOf("\nfunction submitCustomTest_", getStart);
 const get = server.slice(getStart, getEnd);
 assert.match(get, /email_\(row\[0\]\) === user\.email && String\(row\[3\]\) === attemptKey && sameCourseId_\(row\[12\] \|\| courseId, courseId\)/,
  "test launch attempt history must be scoped by student, test ID, and course ID");
 assert.match(submit, /email_\(row\[0\]\) === user\.email && String\(row\[3\]\) === attemptKey && sameCourseId_\(row\[12\] \|\| courseId, courseId\)/,
  "submission attempt history must be scoped by student, test ID, and course ID");
 const statusStart = server.indexOf("function getTestAttemptStatus_(data)");
 const statusEnd = server.indexOf("\nfunction requestTestAttempts_", statusStart);
 const status = server.slice(statusStart, statusEnd);
 assert.match(status, /sameCourseId_\(r\[12\]\|\|courseId,courseId\)/,
  "the displayed attempt status and submission check must use the same course scope");
});


test("custom test submissions resolve the test within the active course", () => {
 const server = read("Code.gs");
 const api = read("api.js");
 const app = read("app.js");
 const start = server.indexOf("function submitCustomTest_(data)");
 const end = server.indexOf("\nfunction getGameAnswer_", start);
 const getStart = server.indexOf("function getCustomTest_(data)");
 const getEnd = server.indexOf("\nfunction submitCustomTest_", getStart);
 const get = server.slice(getStart, getEnd);
 assert.match(get, /normalizeCourseId_\(data\.courseId \|\| data\.mdkId \|\| ""\)/);
 assert.match(get, /String\(row\[0\]\) === id && String\(row\[3\]\) === "test" && sameCourseId_\(row\[1\], courseId\)/);
 assert.match(api, /getCustomTest:function\(testId,courseId\)/);
 assert.match(api, /submitCustomTest:function\(data\)/);
 assert.match(app, /getCustomTest\(testId, courseId\)/);
 assert.match(app, /submitCustomTest\(\{[\s\S]*?attemptId: attempt\.attemptId/);
 assert.match(app, /submitCustomTest\(\{[\s\S]*?attemptId: attempt\.attemptId/);
});

test("custom content deletion is scoped to the requested course", () => {
 const server = read("Code.gs");
 const api = read("api.js");
 const editor = read("course-admin.js");
 const start = server.indexOf("function deleteCustomContent_(data)");
 const end = server.indexOf("\n/* ---------- Administrator", start);
 assert.ok(start >= 0 && end > start);
 const remove = server.slice(start, end);
 assert.match(remove, /courseId = String\(data\.courseId \|\| data\.mdkId \|\| ""\)/);
 assert.match(remove, /editor_\(data, courseId\)/);
 assert.match(remove, /String\(values\[i\]\[0\] \|\| ""\) === id && sameCourseId_\(values\[i\]\[1\] \|\| "", courseId\)/);
 assert.match(api, /deleteCustomContent:function\(id,courseId\)/);
 assert.equal((editor.match(/deleteCustomContent\(id,courseSel\.value\)/g) || []).length, 2);
});

test("settings upserts serialize lookup and writes", () => {
 const server = read("Code.gs");
 const start = server.indexOf("function writeSetting_(key,value,actorEmail,lockAlreadyHeld)");
 const end = server.indexOf("\nfunction getTopicAccess_", start);
 assert.ok(start >= 0 && end > start);
 const write = server.slice(start, end);
 const lock = write.indexOf("LockService.getScriptLock()");
 const wait = write.indexOf("lock.waitLock(10000)");
 const lookup = write.indexOf("sh.getDataRange().getValues()");
 const update = Math.max(write.indexOf("sh.getRange(row"), write.indexOf("sh.appendRow(record)"));
 const release = write.indexOf("lock.releaseLock()");
 assert.ok(lock >= 0 && wait > lock && lookup > wait && update > lookup);
 assert.ok(release > update && write.includes("finally {"));
 const grantStart = server.indexOf("function grantTestAttempts_(data)");
 const grantEnd = server.indexOf("\n/* ---------- Teacher-created", grantStart);
 const grant = server.slice(grantStart, grantEnd);
 assert.match(grant, /lock\.waitLock\(10000\)/);
 assert.match(grant, /writeSetting_\("testAttempts:"\+studentEmail\+":"\+courseId\+":"\+testId,String\(extra\),teacher\.email,true\)/,
  "attempt grants must reuse the existing lock instead of acquiring it recursively");
 assert.ok(grant.indexOf("lock.waitLock(10000)") < grant.indexOf("teacher=editor_(data,courseId)"));
 assert.ok(grant.indexOf("lock.waitLock(10000)") < grant.indexOf("student=userByEmail_(studentEmail)"),
  "teacher permission and student enrollment must be rechecked inside the lock");
});


test("student custom-content delivery enforces publication switches and strips answer keys", () => {
 const server = read("Code.gs");
 const start = server.indexOf("function getCustomContent_(data)");
 const end = server.indexOf("/* ---------- Private built-in question bank", start);
 assert.ok(start >= 0 && end > start);
 const delivery = server.slice(start, end);
 assert.match(delivery, /const user = auth_\(data\)/);
 assert.match(delivery, /user\.role !== "admin" && !hasCourseAccess_\(user, courseId\)/);
 assert.match(delivery, /user\.role === "student" && !customContentIsOpen_\(/);
 assert.match(delivery, /correct\|answer\|expected\|accepted\|solution\|explanation\|rationale\|grading\|rubric\|key\|iscorrect\|feedback/);
 assert.match(delivery, /imageRef/);
 assert.match(delivery, /return \{ success: true, data: list \}/);
});

test("custom test grading reads the protected answer key from Sheets, not the browser payload", () => {
 const server = read("Code.gs");
 const start = server.indexOf("function submitCustomTest_(data)");
 const end = server.indexOf("\nfunction getGameAnswer_", start);
 assert.ok(start >= 0 && end > start);
 const submit = server.slice(start, end);
 const launchStart = server.indexOf("function getCustomTest_(data)");
 const launchEnd = server.indexOf("\nfunction submitCustomTest_", launchStart);
 const launch = server.slice(launchStart, launchEnd);
 assert.match(launch, /content_\(\)\.getDataRange\(\)\.getValues\(\)/);
 assert.match(launch, /payload:readCourseContentPayload_\(row\[0\], row\[5\]\)/);
 assert.match(launch, /const questions = Array\.isArray\(record\.payload\.questions\)/);
 assert.match(launch, /questions:questions,optionMaps:optionMaps/);
 assert.match(launch, /customContentIsOpen_\(record\.courseId, record\.id, record\.topicId, "test"\)/);
 assert.match(submit, /raw = cache\.get\("customTestAttempt:" \+ attemptId\)/);
 assert.match(submit, /scoreBuiltInQuestion_\(question \|\| \{\}, canonicalAnswers\[index\]\)/);
 assert.doesNotMatch(submit, /data\.questions/);
 assert.match(submit, /LockService\.getScriptLock\(\)/);

});

test("teacher publication controls call server-backed topic and material access APIs", () => {
 const controls = read("teacher-controls.js");
 const api = read("api.js");
 const server = read("Code.gs");
 assert.match(controls, /API\.setTopicAccess\(cid,btn\.dataset\.topic,open\)/);
 assert.ok(controls.includes("t.mdkId===cid&&!t.sourceTopicId"));
 assert.match(controls, /API\.setCustomContentAccess\(cid,id,open\)/);
 assert.match(api, /setCustomContentAccess:function\(courseId,id,open\)/);
 assert.match(api, /setTopicAccess:function\(courseId,topicId,open\)/);
 assert.match(server, /function setCustomContentAccess_\(data\)/);
 assert.match(server, /function setTopicAccess_\(data\)/);
 assert.match(server, /function customContentIsOpen_\(courseId, contentId, topicId, contentType\)/);
});


test("teachers can revise built-in topics, lectures and protected exam banks with backups", () => {
 const server = read("Code.gs");
 const api = read("api.js");
 const editor = read("course-admin.js");
 const app = read("app.js");
 assert.match(server, /case "savequestionbank": result = saveQuestionBank_\(data\)/);
 assert.match(server, /function saveQuestionBank_\(data\)/);
 assert.match(server, /editor_\(data,courseId\)/);
 assert.match(server, /\["exam_primary","exam_extra","mdk_extra"\]/);
 assert.match(server, /QuestionBankBackup/);
 assert.match(server, /previousQuestionsBackedUp/);
 assert.match(server, /Неподдерживаемый тип задания/);
 assert.match(server, /В числовом задании/);
 assert.match(server, /правильный ответ/);
 assert.match(server, /protectedQuestionBankMap:v1/);
 assert.match(api, /saveQuestionBank:function\(courseId,bankId,questions\)/);
 assert.match(editor, /sourceTopicId:topic\.id/);
 assert.match(editor, /isBuiltInOverride=true/);
 assert.match(editor, /sourceLectureCode=base\.code/);
 assert.match(editor, /saveQuestionBank\(courseSel\.value,examBankSel\.value,examBankRows\)/);
 assert.match(app, /sourceTopicId/);
 assert.match(app, /isBuiltInOverride===true/);
});

test("teacher-created test questions support private image uploads and student display", () => {
 const server = read("Code.gs");
 const api = read("api.js");
 const editor = read("course-admin.js");
 const ux = read("course-editor-ux.js");
 const app = read("app.js");
 assert.match(server, /case "uploadtestimage": result = uploadTestImage_\(data\)/);
 assert.match(server, /function uploadTestImage_\(data\)/);
 assert.match(server, /editor_\(data, courseId\)/);
 assert.match(server, /TEST_QUESTION_IMAGE_FOLDER_ID/);
 assert.match(server, /folder\.createFile\(blob\)/);
 assert.match(server, /function hydrateTestQuestionImages_\(questions\)/);
 assert.match(server, /const displayQuestions = hydrateTestQuestionImages_\(questions\)/);
 assert.match(server, /questions:questions,optionMaps:optionMaps/,
  "only compact image references, not base64 image bytes, are stored in the attempt cache");
 assert.match(api, /uploadTestImage:function\(courseId,dataUrl,name\)/);
 assert.match(editor, /id="ceQuestionImagePanel"/);
 assert.match(editor, /imageRef:q\.imageRef\|\|""/);
 assert.match(ux, /id="ceQuestionImageFile"/);
 assert.match(ux, /window\.API\.uploadTestImage\(course,dataUrl/);
 assert.match(app, /q\.imageData && \/\^data:image/);
});


test("custom test editor preserves per-question metadata and test settings while editing", () => {
 const editor = read("course-admin.js");
 const ux = read("course-editor-ux.js");
 assert.match(editor, /window\.__ceEditingQuestionIndex=i/);
 assert.match(editor, /kind:q\.kind\|\|"single"/);
 assert.match(editor, /variantCount:\$\("ceVariantCount"\)/);
 assert.match(editor, /questionOrder:\$\("ceShuffleQuestions"\)/);
 assert.match(editor, /optionOrder:\$\("ceShuffleOptions"\)/);
 assert.match(ux, /const editing=Number\.isInteger\(window\.__ceEditingQuestionIndex\)/);
 assert.match(ux, /editing>=0\?editing:drafts\.querySelectorAll\('\.edit-q'\)\.length/);
});


test("custom multi-select questions render safely and are scored server-side", () => {
 const app = read("app.js");
 const server = read("Code.gs");
 const editorUx = read("course-editor-ux.js");
 assert.ok(app.includes('questionType === "multi"'));
 assert.ok(app.includes("customMultiSubmit"));
 assert.ok(app.includes('querySelectorAll("[data-custom-answer]:checked")'));
 assert.ok(server.includes("if (Array.isArray(value))"));
 assert.ok(server.includes("mapped.sort(function(a,b)"));
 assert.ok(server.includes("Array.isArray(q.correctAnswers)"));
 assert.ok(server.includes('const privateKey = /^(?:correct|answer|expected|accepted|solution|explanation|rationale|grading|rubric|key|iscorrect|feedback)/i'));
 assert.ok(server.includes('const type=String(q.type||q.kind||"mc").toLowerCase()'));
 assert.ok(editorUx.includes("Студент отметит все подходящие варианты"));
 assert.ok(editorUx.includes("проверка выполняется на сервере"));
});

test("custom matching questions hide right-side keys and score shuffled selections", () => {
 const app = read("app.js");
 const server = read("Code.gs");
 const editor = read("course-admin.js");
 const ux = read("course-editor-ux.js");
 assert.ok(app.includes('questionType === "matching"'));
 assert.ok(app.includes("customMatchSubmit"));
 assert.ok(app.includes("Каждую правую часть можно использовать только один раз"));
 assert.ok(editor.includes("pairs:matching?pairs:[]"));
 assert.ok(editor.includes("pair.left)+' → '+esc(pair.right)"));
 assert.ok(ux.includes("Введите пары построчно"));
 assert.ok(server.includes('type === "matching" || type === "match"'));
 assert.ok(server.includes("safe.pairs = pairs.map(function(pair){return {left:String(pair.left || \"\")};})"));
 assert.ok(server.includes("originalOptions[originalIndex]"));
 assert.ok(server.includes('String(answer[index])===String(pair.right)'));
});
test("custom ordering questions shuffle items and preserve student drag order for server scoring", () => {
 const app = read("app.js");
 const server = read("Code.gs");
 const editor = read("course-admin.js");
 const ux = read("course-editor-ux.js");
 assert.ok(app.includes('questionType === "order" || questionType === "ordering"'));
 assert.ok(app.includes("customOrderList"));
 assert.ok(app.includes("data-order-up"));
 assert.ok(editor.includes("correctOrder:ordering?items.slice():[]"));
 assert.ok(editor.includes("items:Array.isArray(q.items)?q.items.map(String):[]"));
 assert.ok(editor.includes("items:Array.isArray(q.items)?q.items.slice():[]"));
 assert.ok(editor.includes("ordering?'<ol>'"));
 assert.ok(ux.includes("Введите элементы в правильном порядке"));
 assert.ok(server.includes("safe.items = order.map(function(i) { return items[i]; })"));
 assert.ok(server.includes('type === "order" || type === "ordering"'));
 assert.ok(server.includes("return mapped.map(function(originalIndex){return originalItems[originalIndex] || \"\";});"));
});
test("custom numeric questions accept decimal input, validate tolerance and score on the server", () => {
 const app=read("app.js"),server=read("Code.gs"),editor=read("course-admin.js"),ux=read("course-editor-ux.js");
 assert.ok(app.includes('questionType === "numeric" || questionType === "num" || questionType === "number"'));
 assert.ok(app.includes('type="text" inputmode="decimal"'));
 assert.ok(editor.includes("numericAnswer=meta.numericAnswer"));
 assert.ok(editor.includes('correctAnswer:numeric?String(numericAnswer):shortText?String(meta.textAnswer||""):""'));
 assert.ok(editor.includes("tolerance:q.tolerance"));
 assert.ok(ux.includes('id="ceTolerance"'));
 assert.ok(ux.includes("Введите правильное число"));
 assert.ok(server.includes('type === "numeric" || type === "num" || type === "number"'));
 assert.ok(server.includes("return String(value == null ? \"\" : value).trim();"));
 assert.ok(server.includes("Math.abs(actual-target)<=tolerance"));
 assert.ok(server.includes("!Number.isFinite(tolerance)||tolerance<0"));
 assert.ok(server.includes("expected=q.correctAnswer!==undefined?q.correctAnswer"));
 assert.ok(server.includes("delete safe.extra; delete safe.tolerance;"));
 assert.ok(server.includes("actualText=String(answer==null?\"\":answer).trim().replace(\",\", \".\")"));
});

test("custom true/false questions use fixed labels and retain server-side answer isolation", () => {
 const app=read("app.js"),server=read("Code.gs"),editor=read("course-admin.js"),ux=read("course-editor-ux.js");
 assert.ok(ux.includes("trueFalse=kind==='true_false'||kind==='tf'"));
 assert.ok(ux.includes('<option value="0">Верно</option><option value="1">Неверно</option>'));
 assert.ok(ux.includes("correct:Number($('qCorrect').value)"));
 assert.ok(editor.includes('trueFalse?["Верно","Неверно"]'));
 assert.ok(editor.includes('kind==="true_false"||kind==="tf"'));
 assert.ok(app.includes("var questionType = String(q.type || q.kind || \"single\").toLowerCase()"));
 assert.ok(server.includes('if(type==="tf"||type==="true_false")'));
 assert.ok(server.includes("return Number(answer)===target;"));
 assert.ok(server.includes("optionMaps[String(entry.questionIndex)]=order;"));
});


test("permanent lecture deletion cascades to linked files and unfinished video uploads", () => {
 const server = read("Code.gs");
 const editor = read("course-admin.js");
 const start = server.indexOf("function deleteCustomContent_(data)");
 const end = server.indexOf("\n/* ---------- Administrator", start);
 const remove = server.slice(start, end);
 assert.match(remove, /targetType === "lecture"/);
 assert.match(remove, /String\(attachment\.lectureId \|\| ""\) === id/);
 assert.match(remove, /trashCourseVideoFolder_\(folder\)/);
 assert.match(remove, /teacherCloudDeleteFile_/);
 assert.match(remove, /COURSE_VIDEO_UPLOAD_/);
 assert.match(remove, /props\.deleteProperty\(key\)/);
 assert.match(remove, /rowsToDelete\.sort\(function\(a, b\) \{ return b - a; \}\)/);
 assert.match(editor, /delete-lecture-full/);
 assert.match(editor, /Удалить полностью/);
 assert.match(editor, /Ранее скачанные копии на устройствах студентов автоматически не удаляются/);
});

test("lecture editor supports optional group targeting and server enforces it", () => {
 const server = read("Code.gs");
 const editor = read("course-admin.js");
 assert.match(editor, /lectureTargetGroups/);
 assert.match(editor, /targetGroups:targetGroups/);
 assert.match(server, /function customContentVisibleToStudentGroup_\(payload, user\)/);
 assert.match(server, /normalizeGroupName_\(user\.group \|\| ""\)/);
 assert.match(server, /customContentVisibleToStudentGroup_\(payload, user\)/);
 assert.match(server, /delete payload\.targetGroups/);
 assert.match(server, /Legacy materials without targetGroups/);
 assert.match(server, /lectureGroupTargets\[courseId \+ "::" \+ String\(payload\.lectureId\)\]/);
 assert.match(server, /inherit the visibility of their parent lecture/);
});

test("07.01 curriculum is presented as outline and practical cards without built-in lectures", () => {
 const app = read("app.js");
 const dataSource = read("data-0701.js");
 const context = { window: { MDK_DATA: {} } };
 vm.runInNewContext(dataSource, context);
 const course = context.window.MDK_DATA["07.01"];
 assert.ok(course, "07.01 course data must be present");
 assert.equal(course.ktpStructure.length, 2, "The supplied curriculum must retain its two sections");
 const topics = course.ktpStructure.flatMap(section => section.topics || []);
 assert.deepEqual(Array.from(topics, topic => topic.code), ["Тема 1.1", "Тема 1.2", "Тема 1.3", "Тема 1.4", "Тема 1.5", "Тема 3.1", "Тема 3.2", "Тема 3.3"]);
 assert.ok(topics.every(topic => Array.isArray(topic.theoryItems) && Array.isArray(topic.practicals)),
   "Each curriculum topic must provide outline and practical cards");
 assert.equal(topics.reduce((count, topic) => count + topic.practicals.length, 0), 26,
   "All 26 practical cards must be retained");
 assert.ok(app.includes('String(courseId) === "07.01"') && app.includes("outlineCards:"),
   "The student topic page must create an empty-lecture card view from the 07.01 curriculum");
 assert.ok(app.includes('id="tab-cards"') && app.includes("Практические и лабораторные занятия"),
   "Students must see the outline and practical cards in the Cards tab");
 assert.ok(app.includes('lectures: String(courseId) === "07.01" ? [] : (original && original.lectures || [])'),
   "Only the 07.01 generated cards must suppress built-in lectures while other courses retain their authored lectures");
});


test("explicit KTP curricula remain schedulable and exportable after legacy plan reset", () => {
 const editor=read("course-admin.js");
 const renderStart=editor.indexOf("function renderCoursePlanSection()");
 const renderEnd=editor.indexOf("function bindKtpSave",renderStart);
 const render=editor.slice(renderStart,renderEnd);
 const exportStart=editor.indexOf("function exportKtp()");
 const exportEnd=editor.indexOf('$("lectureExisting").onchange=loadLecture',exportStart);
 const exportFn=editor.slice(exportStart,exportEnd);
 assert.ok(renderStart>=0&&renderEnd>renderStart);
 assert.ok(render.includes("officialSections=courseData&&Array.isArray(courseData.ktpStructure)?courseData.ktpStructure:[]"),
   "A legacy reset must not hide a newly supplied approved KTP structure");
 assert.ok(render.includes('sourceById.get(sourceId)||{id:sourceId,code:item.code||"",title:item.title||""}'),
   "Official KTP topics must be schedulable even when legacy built-in topics are hidden");
 assert.ok(render.includes("visiblePlanTopicIds.has(String(x.topicId))"),
   "Saved sessions linked to explicit KTP topics must remain visible after reset");
 assert.ok(exportFn.includes('sourceById.get(sourceId)||{id:sourceId,code:item.code||"",title:item.title||""}'),
   "CSV export must include explicit KTP topics without restoring the legacy topic list");
 assert.ok(exportFn.includes('(Number(x.theoryHours)||0)+(Number(x.practiceHours)||0)>0'),
   "Only scheduled entries with hours should appear in the exported KTP");
});

test("nested course topics open and custom sections and subtopics can be edited", () => {
 const app=read("app.js"),editor=read("course-admin.js");
 assert.ok(app.includes("function findTopicInTree(items)"));
 assert.ok(app.includes("findTopicInTree(item.subtopics)"));
 assert.ok(editor.includes('class="btn ghost edit-custom-topic"'));
 assert.ok(editor.includes('host.querySelectorAll(".edit-custom-topic")'));
 assert.ok(editor.includes('let editingTopicId=""'));
 assert.ok(editor.includes('const id=editingTopicId||("custom-"+Date.now())'));
 assert.ok(editor.includes("Изменения структуры сохранены"));
});


test("MDK 04.01 curriculum cards preserve the supplied source wording and authored lectures", () => {
 const data=read("data-0401-ktp.js"),app=read("app.js"),html=read("index.html");
 const context = { window: { MDK_DATA: { "04.01": {} } } };
 vm.runInNewContext(data, context);
 const sections = context.window.MDK_DATA["04.01"].ktpStructure;
 assert.ok(html.includes('data-0401-ktp.js?v=1'));
 assert.equal(sections.length,1);
 assert.equal(sections[0].title,"Диагностика металлообрабатывающего оборудования");
 const topics=sections[0].topics;
 assert.equal(topics.length,6);
 assert.deepEqual(Array.from(topics,t=>t.code),["Тема 1.1","Тема 1.2","Тема 1.3","Тема 1.4","Тема 1.5","Тема 1.6"]);
 assert.equal(topics[0].title,"Принципы, виды и методы диагностирования оборудования");
 assert.ok(topics[0].theoryItems.includes("Прямое и косвенное диагностирование."));
 assert.ok(topics[1].practicals[0].title.includes("приборов защитной автоматики"));
 assert.ok(topics[2].practicals[1].title.includes("маршрутной технологии диагностирования"));
 assert.equal(topics[3].title,"Общие сведения о порядке наладки металлорежущих станков оборудования");
 assert.ok(topics[4].theoryItems.some(item=>item.includes("SCADA-систем")));
 assert.ok(topics[5].theoryItems.some(item=>item.includes("ГОСТ 2.602-2013")));
 assert.equal(topics[5].practicals.length,0,"Do not invent practical tasks absent from the supplied source fragment");
 assert.ok(app.includes("if (Array.isArray(course.ktpStructure))"));
 assert.ok(app.includes('lectures: String(courseId) === "07.01" ? [] : (original && original.lectures || [])'));
});


test("admin bulk lecture cleanup panels are absent from the course editor", () => {
 const editor=read("course-admin.js");
 assert.equal(editor.includes('id="bulkDeleteTeacherLecturesPanel"'),false);
 assert.equal(editor.includes('id="bulkDeleteTeacherLectures"'),false);
 assert.equal(editor.includes('id="bulkDeleteMastercamPanel"'),false);
 assert.equal(editor.includes('id="bulkDeleteOtherDisciplinesPanel"'),false);
});

test("large course content chunks are verified before a manifest is returned", () => {
 const server = read("Code.gs");
 const start = server.indexOf("function writeCourseContentPayload_");
 const end = server.indexOf("function readCourseContentMarker_", start);
 const writer = server.slice(start, end);
 assert.ok(writer.includes("JSON.parse(text)"), "malformed JSON must be rejected before writing");
 assert.ok(writer.includes("const firstRow = chunks.getLastRow() + 1"));
 assert.ok(writer.includes("chunks.getRange(firstRow, 1, rows.length, 5).getValues()"));
 assert.ok(writer.includes("String(actual[1]) !== version"));
 assert.ok(writer.includes("Number(actual[2]) !== i"));
 assert.ok(writer.includes("reconstructed !== text"));
 assert.ok(writer.includes("deleteCourseContentChunks_(contentId, version)"));
 assert.ok(writer.includes("Запись не опубликована"));
});

test("obsolete Mastercam topics mc-t11 and mc-t12 are removed without disturbing adjacent course topics", () => {
 const data = read("data-mastercam.js");
 assert.ok(!data.includes('"mc-t11"'));
 assert.ok(!data.includes('"mc-t12"'));
 assert.ok(data.includes('"mc-t13"'));
 assert.ok(data.includes('"mc-t21"'));
 const html = read("index.html");
 const sw = read("service-worker.js");
 assert.ok(html.includes("data-mastercam.js?v=3"));
 assert.ok(sw.includes("portal-cache-v537"));
});


test("protected course video deletion reports the real failure without exposing Drive IDs", () => {
 const server = read("Code.gs");
 const start = server.indexOf("function trashCourseVideoFolder_(folder)");
 const end = server.indexOf("\nfunction ", start);
 assert.ok(start >= 0 && end > start);
 const helper = server.slice(start, end);
 assert.match(helper, /catch \(e\)/);
 assert.match(helper, /Не удалось переместить видеофайл в корзину/);
 assert.ok(helper.includes(".replace(/[A-Za-z0-9_-]{20,}/g, \"[скрыто]\")"));
 assert.doesNotMatch(helper, /catch \(e\) \{\s*\}/);
 const deleteStart = server.indexOf("function deleteCustomContent_(data)");
 const deleteEnd = server.indexOf("\nfunction ", deleteStart + 10);
 const remove = server.slice(deleteStart, deleteEnd);
 assert.match(remove, /Причина: " \+ reason/);
 assert.match(remove, /Запись материала сохранена; удаление лекции остановлено/);
});


test("lecture editor accepts direct photo and presentation uploads alongside chunked video", () => {
  const editor = read("course-admin.js");
  const server = read("Code.gs");
  assert.match(editor, /\.pptx/);
  assert.match(editor, /\.jpg/);
  assert.match(editor, /image\/webp/);
  assert.match(editor, /startCourseVideoUpload/);
  assert.match(editor, /до 150 МБ/);
  assert.match(server, /application\/vnd\.openxmlformats-officedocument\.presentationml\.presentation/);
  assert.match(server, /image\/jpeg/);
  assert.match(server, /image\/png/);
  assert.match(server, /image\/webp/);
  assert.match(server, /Содержимое файла не похоже на PPTX/);
});


test("KTP orphan cleanup previews exact rows before deleting only orphan plan records", () => {
 const editor=read("course-admin.js");
 const start=editor.indexOf("function renderCoursePlanSection()");
 const end=editor.indexOf("function bindKtpSave",start);
 const render=editor.slice(start,end);
 assert.ok(render.includes("orphanPlans.map(function(plan)"));
 assert.ok(render.includes("Показать список записей"));
 assert.ok(render.includes('id="cleanupOrphanKtpBtn"'));
 assert.ok(render.includes("window.API.deleteCustomContent(plan.id,courseId)"));
 assert.ok(render.includes("лекции, файлы, тесты и остальные материалы не затрагиваются"));
});

test("damaged course content diagnostics read only matching payload rows and retain previews", () => {
 const server = read("Code.gs");
 const start = server.indexOf("function diagnoseCourseContent_(data)");
 const end = server.indexOf("\nfunction readCourseContentPayload_", start);
 assert.ok(start >= 0 && end > start, "diagnostic function must be present");
 const diagnostic = server.slice(start, end);
 assert.ok(diagnostic.includes("createTextFinder(contentId).matchEntireCell(true).findAll()"));
 assert.ok(diagnostic.includes("getRange(found[0].getRow(), 1, 1, 8).getValues()[0]"));
 assert.ok(diagnostic.includes("getRange(blockStart, 1, blockEnd - blockStart + 1, 5).getValues()"));
 assert.ok(diagnostic.includes("headPreview:"));
 assert.ok(diagnostic.includes("tailPreview:"));
 assert.ok(diagnostic.includes("finalChunkPreview:"));
 assert.ok(!diagnostic.includes("getRange(2, 1, lastRow - 1, 8).getValues()"));
 assert.ok(!diagnostic.includes("getRange(2, 1, chunkLastRow - 1, 5).getValues()"));
});


test("final KTP includes only scheduled sessions with positive theory or practice hours", () => {
 const editor=read("course-admin.js");
 const start=editor.indexOf("function renderCoursePlanSection()");
 const end=editor.indexOf("function bindKtpSave",start);
 const render=editor.slice(start,end);
 assert.ok(render.includes("g.sessions.filter(function(p){return (Number(p.theoryHours)||0)+(Number(p.practiceHours)||0)>0;})"),"zero-hour placeholders stay editable but are omitted from the final KTP");
 assert.ok(render.includes("g.sessions.some(function(p){return (Number(p.theoryHours)||0)+(Number(p.practiceHours)||0)>0;})"),"topics with only zero-hour placeholders remain marked as unscheduled");
 assert.ok(render.includes("const scheduled=groups.reduce((n,g)=>n+g.sessions.filter(function(p){return (Number(p.theoryHours)||0)+(Number(p.practiceHours)||0)>0;}).length,0)"),"scheduled count excludes zero-hour placeholders");
});
