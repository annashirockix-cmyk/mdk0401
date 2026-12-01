import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const editor = readFileSync(new URL("../course-admin.js", import.meta.url), "utf8");
const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");

test("course editor exposes one discipline-wide KTP with date and theory/practice hours", () => {
  assert.match(editor, /id="coursePlanPanel"/);
  assert.match(editor, /function renderCoursePlanSection\(\)/);
  assert.match(editor, /data-plan-topic=/);
  assert.match(editor, /class="self-input plan-date" type="date"/);
  assert.match(editor, /class="self-input plan-theory" type="number"/);
  assert.match(editor, /class="self-input plan-practice" type="number"/);
  assert.match(editor, /Всего по дисциплине:/);
  assert.match(editor, /ИТОГО ПО ДИСЦИПЛИНЕ/);
  assert.match(editor, /Проверка заполнения КТП/);
  assert.match(editor, /withoutDate/);
  assert.match(editor, /topicsWithoutLectures/);
  assert.match(editor, /renderCoursePlanSection\(\);/);
  assert.match(editor, /\$\("coursePlanContent"\)\.querySelectorAll\("\.save-lesson-plan"\)/);
});

test("KTP save uses the topic belonging to each row, not the currently selected lecture topic", () => {
  assert.match(editor, /data-plan-topic/);
  assert.match(editor, /planTopicId=String\(row\.getAttribute\("data-plan-topic"\)\|\|""\)/);
  assert.match(editor, /topicId:planTopicId,type:"lessonplan"/);
});

test("KTP export traverses built-in course topics and includes discipline totals", () => {
  assert.match(editor, /const topicId=String\(topicRow\.id\),builtInTopic=getBuiltInTopic\(topicId\)/);
  assert.match(editor, /getBuiltInLectures\(builtInTopic\)/);
  assert.match(editor, /ИТОГО ПО ДИСЦИПЛИНЕ/);
  assert.match(editor, /theoryTotal\+practiceTotal/);
  assert.match(editor, /Выгрузить полный КТП/);
});

test("built-in lectures can be reversibly excluded and restored without deleting source content", () => {
  assert.match(editor, /Исключить из курса/);
  assert.match(editor, /Вернуть основную лекцию/);
  assert.match(editor, /hidden:!restoring/);
  assert.match(app, /hidden:override\.hidden===true/);
  assert.match(app, /filter\(function\(lecture\)\{return lecture\.hidden!==true;\}\)/);
});


test("curriculum workspace is placed above lesson editing and combines structure with KTP", () => {
  assert.match(editor, /id="curriculumHome"/);
  assert.match(editor, /Главная учебного плана/);
  assert.match(editor, /curriculumHome\.appendChild\(hierarchyPanel\)/);
  assert.match(editor, /curriculumHome\.appendChild\(planPanel\)/);
  assert.match(editor, /id="lectureEditorPanel"/);
  assert.match(editor, /data-scroll-to="coursePlanPanel"/);
  assert.match(editor, /curriculumHome\.querySelectorAll\("\[data-scroll-to\]"\)/);
  assert.match(editor, /Лекции этой темы/);
});

test("teacher can explicitly add top-level sections and nested subsections", () => {
  assert.match(editor, /id="newTopicKind"/);
  assert.match(editor, /value="section">Новый раздел/);
  assert.match(editor, /value="subtopic">Подраздел внутри раздела/);
  assert.match(editor, /kind==="subtopic"\?\$\("newTopicParent"\)\.value:""/);
  assert.match(editor, /Для подраздела выберите родительский раздел/);
});
