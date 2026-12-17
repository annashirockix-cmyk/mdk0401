import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const editor = readFileSync(new URL("../course-admin.js", import.meta.url), "utf8");
const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const mdk0701 = readFileSync(new URL("../data-0701.js", import.meta.url), "utf8");

test("course editor provides topic-level multi-session KTP with pair-based hours", () => {
  assert.match(editor, /id="coursePlanPanel"/);
  assert.match(editor, /function renderCoursePlanSection\(\)/);
  assert.match(editor, /class="ktp-session-row"/);
  assert.match(editor, /class="self-input ktp-date" type="date"/);
  assert.match(editor, /class="self-input ktp-pairs" type="number"/);
  assert.match(editor, /class="self-input ktp-theory" type="number"/);
  assert.match(editor, /class="self-input ktp-practice" type="number"/);
  assert.match(editor, /add-ktp-session/);
  assert.match(editor, /pairCount:pairs/);
  assert.match(editor, /Часы темы в расписании:/);
  assert.match(editor, /ИТОГО/);
  assert.match(editor, /Проверка плана/);
  assert.match(editor, /function bindKtpSave/);
});

test("KTP supports multiple pairs on the same day and topics spanning multiple dates", () => {
  assert.match(editor, /data-session-id=/);
  assert.match(editor, /data-plan-topic=/);
  assert.match(editor, /sessionId:sessionId/);
  assert.match(editor, /type:"lessonplan"/);
  assert.match(editor, /ktp-pairs/);
  assert.match(editor, /rows\.sort\(function\(a,b\)/);
});

test("KTP export includes all topic-level sessions, pair counts and discipline totals", () => {
  assert.match(editor, /plans\.filter\(x=>String\(x\.topicId\)===topicId/);
  assert.match(editor, /"Пары \(2 ч\)"/);
  assert.match(editor, /theoryTotal/);
  assert.match(editor, /ИТОГО ПО ДИСЦИПЛИНЕ/);
  assert.match(editor, /Выгрузить полный КТП/);
});

test("lecture editor saves homework and offers reusable phrase templates", () => {
  assert.match(editor, /id="lectureHomework"/);
  assert.match(editor, /homework:\$\("lectureHomework"\)/);
  assert.match(editor, /phrase-insert/);
  assert.match(editor, /Практическая работа/);
  assert.match(editor, /Базовое ДЗ/);
  assert.match(editor, /Дополнительные настройки и файлы лекции/);
  assert.match(app, /homework:override\.homework\|\|""/);
  assert.match(app, /Домашнее задание/);
  assert.match(app, /courseId !== "ENB" && courseId !== "ENT"/);
});

test("KTP links sessions to built-in lectures, practicals and independent work", () => {
  assert.match(editor, /built\.practicals/);
  assert.match(editor, /built\.selfWork/);
  assert.match(editor, /key:"lecture:/);
  assert.match(editor, /key:"practical:/);
  assert.match(editor, /key:"selfWork:/);
  assert.match(editor, /class="self-input ktp-activity"/);
  assert.match(editor, /activityKey:activityKey/);
  assert.match(editor, /activityCode:activityCode/);
  assert.match(editor, /activityType:activityType/);
  assert.match(editor, /sourceLectureCode:sourceLectureCode/);
  assert.match(editor, /Код материала \/ работы/);
  assert.match(editor, /Самостоятельная работа/);
});

test("KTP audit reports topics without practical and independent-work records without modifying them", () => {
  assert.match(editor, /topicsWithoutPracticals=auditGroups\.filter/);
  assert.match(editor, /topicsWithoutSelfWork=auditGroups\.filter/);
  assert.match(editor, /Тем без заведённых практических работ/);
  assert.match(editor, /Тем без самостоятельных работ/);
  assert.match(editor, /сопоставьте список с утверждённой рабочей программой/);
});

test("MDK 07.01 KTP uses the approved eight-topic structure and all 26 practical works", () => {
  assert.match(mdk0701, /ktpStructure:\s*\[/);
  assert.match(mdk0701, /sourceTopicId:\s*"t-1-1"/);
  assert.match(mdk0701, /sourceTopicId:\s*"t-2-1"/);
  assert.match(mdk0701, /sourceTopicId:\s*"t-2-2"/);
  assert.match(mdk0701, /sourceTopicId:\s*"t-2-3"/);
  assert.match(mdk0701, /sourceTopicId:\s*"t-4-1"/);
  assert.match(mdk0701, /sourceTopicId:\s*"t-4-2"/);
  assert.match(mdk0701, /sourceTopicId:\s*"t-4-3"/);
  assert.match(mdk0701, /sourceTopicId:\s*"t-4-4"/);
  assert.match(mdk0701, /code:"ПЗ 26"/);
  assert.match(editor, /officialSections\.flatMap/);
  assert.match(editor, /supplementaryRows/);
  assert.match(editor, /Дополнительные темы курса — вне утверждённой структуры/);
  assert.match(editor, /function exportKtp\(\)/);
  assert.match(editor, /"Раздел","Код темы","Тема"/);
  assert.match(editor, /approved-work-program/);
  assert.match(editor, /Содержание теории по рабочей программе/);
  assert.match(editor, /ПЗ из РП/);
  assert.match(editor, /Проверить расхождения часов в исходной рабочей программе/);
  assert.match(editor, /theoryDifference/);
  assert.match(editor, /practiceDifference/);
});

test("built-in lectures can be reversibly excluded and restored without deleting source content", () => {
  assert.match(editor, /Исключить из курса/);
  assert.match(editor, /Вернуть основную лекцию/);
  assert.match(editor, /hidden:!restoring/);
  assert.match(app, /hidden:override\.hidden===true/);
  assert.match(app, /filter\(function\(lecture\)\{return lecture\.hidden!==true;\}\)/);
});


test("course editor removes redundant curriculum home and keeps structure and KTP as direct panels", () => {
  assert.doesNotMatch(editor, /id="curriculumHome"/);
  assert.doesNotMatch(editor, /<h2[^>]*>\s*Главная учебного плана\s*<\/h2>/);
  assert.match(editor, /id="topicHierarchyPanel"/);
  assert.match(editor, /id="coursePlanPanel"/);
  assert.match(editor, /anchor\.insertAdjacentElement\("afterend",hierarchyPanel\)/);
  assert.match(editor, /anchor\.insertAdjacentElement\("afterend",planPanel\)/);
  assert.match(editor, /id="lectureEditorPanel"/);
  assert.match(editor, /Лекции этой темы/);
});

test("lecture editor offers editable templates based on KTP sections", () => {
  assert.match(editor, /Шаблоны заполнения по образцу КТП/);
  assert.match(editor, /Теоретическое занятие/);
  assert.match(editor, /Практическое занятие/);
  assert.match(editor, /Лабораторная работа/);
  assert.match(editor, /Самостоятельная работа/);
  assert.match(editor, /ДЗ: технологическая документация/);
  assert.match(editor, /setRangeText\(phrase,start,end,"end"\)/);
});

test("teacher can explicitly add top-level sections and nested subsections", () => {
  assert.match(editor, /id="newTopicKind"/);
  assert.match(editor, /value="section">Новый раздел/);
  assert.match(editor, /value="subtopic">Подраздел внутри раздела/);
  assert.match(editor, /kind==="subtopic"\?\$\("newTopicParent"\)\.value:""/);
  assert.match(editor, /Для подраздела выберите родительский раздел/);
});


test("legacy study plans are hidden for every non-exception discipline in student and teacher views", () => {
  const editorBranch = readFileSync(new URL("../course-admin.js", import.meta.url), "utf8");
  const studentBranch = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(editorBranch, /function isPlanClearedCourse\(courseId\)\{return \["ENB","ENT","MCAM"\]\.indexOf\(String\(courseId\)\)===-1;\}/);
  assert.match(editorBranch, /if\(course&&!cleared\)\(course\.sections\|\|\[\]\)/);
  assert.match(editorBranch, /if\(isPlanClearedCourse\(courseId\)\)return result;/);
  assert.match(editorBranch, /officialSections=courseData&&Array\.isArray\(courseData\.ktpStructure\)\?courseData\.ktpStructure:\[\]/);
  assert.match(editorBranch, /sourceById\.get\(sourceId\)\|\|\{id:sourceId,code:item\.code\|\|"",title:item\.title\|\|""\}/);
  assert.match(editorBranch, /planResetVersion===1/);
  assert.match(editorBranch, /planResetVersion:1/);
  assert.match(studentBranch, /var isClearedPlan = \["ENB", "ENT", "MCAM"\]\.indexOf\(String\(mdkId\)\) === -1/);
  assert.match(studentBranch, /t\.planResetVersion === 1 && !t\.sourceTopicId && !t\.parentTopicId/);
  assert.match(studentBranch, /if \(course && course\.sections && String\(mdkId\) === "MCAM"\) \{/);
  assert.match(studentBranch, /Дополнительные темы и лекции Mastercam/);
  assert.match(studentBranch, /mcamLectureRows/);
  assert.match(studentBranch, /topic\.subtopics/);
  assert.match(studentBranch, /course\.sections = \[\{/);
  assert.match(studentBranch, /allFreshTopics\.filter/);
  assert.match(studentBranch, /subtopics: children\.map/);
  assert.match(editorBranch, /for\(let attempt=0;attempt<4&&!saved;attempt\+\+\)/);
});

test("Mastercam empty-course cleanup does not leak into the global user-chip renderer", () => {
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  const start = app.indexOf("window.renderUserChip = function");
  const end = app.indexOf("/* Global notification center */", start);
  assert.ok(start >= 0 && end > start);
  const userChip = app.slice(start, end);
  assert.doesNotMatch(userChip, /\bcourse\b|\bmdkId\b|app\.innerHTML/);
});

test("Mastercam direct lecture routes are blocked while topic tests remain reachable", () => {
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  const routeStart = app.indexOf('if (page === "topic" && parts.length >= 3)');
  const routeEnd = app.indexOf('if (page === "english-media"', routeStart);
  assert.ok(routeStart >= 0 && routeEnd > routeStart);
  const route = app.slice(routeStart, routeEnd);
  assert.match(route, /String\(parts\[1\]\) === "MCAM" && topicView !== "test"/);
  assert.match(route, /location\.hash = "#\/feed"/);
  assert.match(route, /window\.renderTopicPage\(parts\[1\], parts\[2\], topicView\)/);
});


test("KTP excludes orphan topics and offers cleanup limited to obsolete lesson-plan rows", () => {
  assert.match(editor, /orphanPlans=\["EN","ENB","ENT"\]/);
  assert.match(editor, /\["EN","ENB","ENT"\]\.indexOf\(String\(courseId\)\)>=0\?\[\]:allCoursePlans\.filter/);
  assert.match(editor, /cleanupOrphanKtpBtn/);
  assert.match(editor, /API\.deleteCustomContent\(plan\.id,courseId\)/);
  assert.match(editor, /Лекции и другие материалы останутся без изменений/);
});


test("KTP supports parallel groups and semester filters while preserving legacy unassigned sessions", () => {
  assert.match(editor, /id="ktpGroupFilter"/);
  assert.match(editor, /id="ktpSemesterFilter"/);
  assert.match(editor, /class="self-input ktp-group"/);
  assert.match(editor, /list="ktpGroupSuggestions"/);
  assert.match(editor, /<datalist id="ktpGroupSuggestions">/);
  assert.match(editor, /groupNames\.map\(function\(name\)/);
  assert.match(editor, /class="self-input ktp-semester"/);
  assert.match(editor, /visibleAllCoursePlans/);
  assert.match(editor, /activeGroupFilter==="unassigned"/);
  assert.match(editor, /activeSemesterFilter==="unassigned"/);
  assert.match(editor, /group:row\.querySelector\("\.ktp-group"\)\.value\.trim\(\)/);
  assert.match(editor, /semester:row\.querySelector\("\.ktp-semester"\)\.value/);
  assert.match(editor, /"Учебная группа","Семестр"/);
  assert.match(editor, /<th>Группа<\/th><th>Семестр<\/th>/);
  assert.match(editor, /p\.group\|\|"—"/);
  assert.match(editor, /colspan="7"[^>]*>ИТОГО/);
  assert.match(editor, /r\.group,r\.semester/);
  assert.match(editor, /Старые занятия без группы и семестра остаются/);
});


test("KTP group and semester survive save, server refresh and editor re-render", () => {
  const appSource = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  const apiSource = readFileSync(new URL("../api.js", import.meta.url), "utf8");
  const refreshStart = editor.indexOf("function refreshContent(done)");
  const refreshEnd = editor.indexOf("function upsertLectureInEditor", refreshStart);
  assert.ok(refreshStart >= 0 && refreshEnd > refreshStart);
  const refresh = editor.slice(refreshStart, refreshEnd);
  assert.match(refresh, /window\.loadGlobalCustomContent\(function\(loadSucceeded\)/);
  assert.match(refresh, /renderSaved\(\)/);

  const saveStart = editor.indexOf("function bindKtpSave(button)");
  const saveEnd = editor.indexOf("function renderSaved()", saveStart);
  assert.ok(saveStart >= 0 && saveEnd > saveStart);
  const save = editor.slice(saveStart, saveEnd);
  assert.match(save, /group:row\.querySelector\("\.ktp-group"\)\.value\.trim\(\)/);
  assert.match(save, /semester:row\.querySelector\("\.ktp-semester"\)\.value/);
  assert.match(save, /const refreshed=await new Promise\(resolve=>refreshContent\(resolve\)\)/);
  assert.match(save, /const savedPlan=\(window\.customContent\.lessonPlans\|\|\[\]\)\.find/);
  assert.match(save, /verifiedFields=\["topicId","title","date","lessonType","pairCount","theoryHours","practiceHours","sessionId","activityKey","activityCode","activityType","lectureId","sourceLectureCode","group","semester"\]/);
  assert.match(save, /const verified=refreshed&&savedPlan&&verifiedFields\.every/);
  assert.match(save, /не подтвердила все поля/);
  assert.match(save, /сохранено и проверено на сервере/);
  assert.match(apiSource, /saveCustomContent:function\(data\)\{return fetchAPI\("saveCustomContent",data\|\|\{\},"POST",120000\);\}/);

  const loaderStart = appSource.indexOf("window.loadGlobalCustomContent = function(callback)");
  const loaderEndMarker = appSource.indexOf("\n};\n", loaderStart);
  const loaderEnd = loaderEndMarker >= 0 ? loaderEndMarker + 3 : -1;
  assert.ok(loaderStart >= 0 && loaderEnd > loaderStart);
  const loader = appSource.slice(loaderStart, loaderEnd);
  assert.match(loader, /window\.customContent\.lessonPlans = rows\.filter\(function\(d\) \{ return d\.type === "lessonplan"; \}\)/);

  const renderStart = editor.indexOf("function renderCoursePlanSection()");
  const renderEnd = editor.indexOf("function bindKtpSave(button)", renderStart);
  assert.ok(renderStart >= 0 && renderEnd > renderStart);
  const render = editor.slice(renderStart, renderEnd);
  assert.match(render, /allCoursePlans=\(window\.customContent\.lessonPlans\|\|\[\]\)/);
  assert.match(render, /groupNames=Array\.from\(new Set\(visibleAllCoursePlans\.map\(function\(x\)\{return String\(x\.group\|\|""\)/);
  assert.match(render, /semesterValues=Array\.from\(new Set\(visibleAllCoursePlans\.map\(function\(x\)\{return String\(x\.semester\|\|""\)/);
  assert.match(render, /initialGroup=String\(p\.group\|\|/);
  assert.match(render, /initialSemester=String\(p\.semester\|\|/);
  assert.match(render, /p\.group\|\|"—"/);
  assert.match(render, /p\.semester\?/);
});
