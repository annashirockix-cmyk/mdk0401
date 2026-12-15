"use strict";
(function(){
const C={"07.01":"МДК 07.01 — ЧПУ","04.01":"МДК 04.01 — Диагностика","02.01":"МДК 02.01 — Сборка","02.02":"МДК 02.02 — Программирование","MCAM":"Mastercam","MAT":"Материаловедение","MET":"Метрология","OT":"Охрана труда","PFI":"ПФИ","EN":"Английский язык","ENB":"Английский язык — базовый","ENT":"Английский язык — технический"};
const E=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const D=v=>v?new Date(v).toLocaleString("ru-RU"):"—";
const attachmentHtml=files=>{files=Array.isArray(files)?files:[];return files.length?'<div style="margin:8px 0"><b>📎 Вложения:</b> '+files.map(x=>'<button type="button" class="btn ghost taAttachment" data-attachment-id="'+E(x.id)+'">'+E(x.fileName||"Файл")+' · '+Math.max(1,Math.round((Number(x.size)||0)/1024))+' КБ</button>').join(" ")+'</div>':"";};
const historyHtml=h=>{h=Array.isArray(h)?h:[];return h.length?'<details style="margin:8px 0"><summary>История отправок: '+h.length+'</summary>'+h.map(x=>'<article style="padding:8px;margin:6px 0;background:var(--bg);border-radius:7px"><b>Попытка №'+E(x.attempt)+'</b> · '+E(D(x.submittedAt))+'<p style="white-space:pre-wrap;margin:6px 0 0">'+E(x.answer)+'</p>'+attachmentHtml(x.attachments)+(x.grade!==null&&x.grade!==undefined&&x.grade!==''?'<p><b>Оценка: '+E(x.grade)+'</b></p>':'')+(x.feedback?'<p style="white-space:pre-wrap">Комментарий преподавателя: '+E(x.feedback)+'</p>':'')+'</article>').join("")+'</details>':"";};
if(!document.getElementById("teacherTaskTemplateStyles")){const s=document.createElement("style");s.id="teacherTaskTemplateStyles";s.textContent='.ta-template-tools{display:flex;gap:8px;align-items:end;flex-wrap:wrap;margin:12px 0;padding:12px;border:1px solid var(--border);border-radius:10px;background:var(--bg)}.ta-template-tools label{display:grid;gap:5px;flex:1;min-width:220px}.ta-template-tools select{width:100%}.ta-preview{margin:10px 0;padding:10px;border:1px solid var(--border);border-radius:10px}.ta-preview summary{cursor:pointer;font-weight:600}.ta-preview article{padding:10px 2px}.ta-preview p{line-height:1.5;white-space:pre-wrap}@media(max-width:600px){.ta-template-tools>*{width:100%}}';document.head.appendChild(s);}
const isStaff=()=>window.state&&window.state.staff&&["teacher","admin"].includes(String(window.state.staff.role||"").toLowerCase());
const BUILTIN_TEMPLATES=[
{id:"cnc-gcode-linear",courseId:"07.01",title:"Программирование линейного перемещения G01",topic:"Линейная интерполяция",level:"Базовый",workType:"Практическое задание",instructions:"Составьте фрагмент управляющей программы для перемещения инструмента по прямой линии к заданной точке.\n1. Укажите безопасную последовательность подготовки кадра.\n2. Запишите команду линейной интерполяции G01 с координатами X и Z (значения задайте по варианту преподавателя).\n3. Объясните назначение подачи F.\n4. Проверьте последовательность кадров и отсутствие резких/необоснованных перемещений.\nВ ответе приведите программу и пояснение к каждому кадру.",criteria:"Корректность структуры программы — 2 балла\nПравильное применение G01 и координат — 2 балла\nПояснение подачи F и проверка безопасности — 1 балл"},
{id:"cnc-safety",courseId:"07.01",title:"Проверка безопасного запуска УП",topic:"Безопасность работы на станке с ЧПУ",level:"Средний",workType:"Разбор ошибок",instructions:"Проанализируйте подготовку станка к запуску управляющей программы. Составьте чек-лист проверки: закрепление заготовки и инструмента, рабочая зона, корректность нуля детали и системы координат, безопасная высота, режим проверки программы и готовность аварийной остановки. Для каждого пункта кратко объясните, какую опасность он предотвращает.",criteria:"Полнота чек-листа — 2 балла\nТехническая обоснованность пунктов — 2 балла\nПонятность и логика последовательности — 1 балл"},
{id:"material-structure",courseId:"MAT",title:"Сравнение кристаллических решёток металлов",topic:"Строение металлов",level:"Средний",workType:"Закрепление теории",instructions:"Сравните ОЦК, ГЦК и ГПУ типы кристаллических решёток. Для каждой укажите расположение атомов в элементарной ячейке, координационное число и число атомов на ячейку. Приведите по одному примеру металла и объясните, как тип решётки может влиять на пластичность и свойства материала.",criteria:"Верные характеристики решёток — 2 балла\nКорректные примеры металлов — 1 балл\nСвязь структуры со свойствами — 2 балла"},
{id:"material-iron-carbon",courseId:"MAT",title:"Анализ диаграммы Fe–Fe3C",topic:"Железоуглеродистые сплавы",level:"Повышенный",workType:"Практическое задание",instructions:"По диаграмме состояния Fe–Fe3C определите тип сплава и структурные составляющие при заданном преподавателем содержании углерода и температуре. Отметьте положение точки на диаграмме, укажите фазовую область и опишите превращения при охлаждении. Если исходных числовых данных в варианте нет, запросите их у преподавателя до выполнения.",criteria:"Правильное определение области диаграммы — 2 балла\nОпределение фаз/структурных составляющих — 2 балла\nОбоснование хода превращений — 1 балл"},
{id:"assembly-drawing",courseId:"02.01",title:"Чтение сборочного чертежа",topic:"Сборочные единицы",level:"Базовый",workType:"Практическое задание",instructions:"Изучите выданный сборочный чертёж. Определите назначение изделия, найдите три основные детали и элементы крепежа, проследите порядок соединения деталей. Составьте краткую последовательность сборки и перечислите контрольные операции после сборки.",criteria:"Верное чтение обозначений — 2 балла\nЛогичная последовательность сборки — 2 балла\nКонтрольные операции — 1 балл"},
{id:"programming-algorithm",courseId:"02.02",title:"Разработка алгоритма обработки",topic:"Алгоритм технологической операции",level:"Средний",workType:"Практическое задание",instructions:"По выданному чертежу или описанию детали составьте последовательность технологических переходов. Для каждого перехода укажите цель, необходимое оборудование/инструмент и контролируемый размер. Отметьте операции, требующие дополнительной проверки.",criteria:"Логика последовательности — 2 балла\nСоответствие переходов задаче — 2 балла\nУказание контроля размеров — 1 балл"},
{id:"mastercam-toolpath",courseId:"MCAM",title:"Построение траектории инструмента",topic:"Траектории обработки",level:"Средний",workType:"Практическое задание",instructions:"В учебном файле Mastercam создайте траекторию обработки выбранного контура. Укажите тип операции, инструмент и основные параметры, проверьте направление и безопасные перемещения. Выполните симуляцию и приложите скриншоты траектории и результата проверки.",criteria:"Выбор подходящей операции — 1 балл\nКорректность параметров и инструмента — 2 балла\nПроверка симуляции и представление результата — 2 балла"},
{id:"safety-risk",courseId:"OT",title:"Выявление опасностей на рабочем месте",topic:"Охрана труда",level:"Базовый",workType:"Разбор ошибок",instructions:"Рассмотрите рабочее место, описанное преподавателем. Выявите не менее пяти опасных факторов, оцените возможные последствия и предложите меры предупреждения. Отдельно укажите, какие действия необходимо выполнить при возникновении аварийной ситуации.",criteria:"Выявление опасных факторов — 2 балла\nРеалистичные меры предупреждения — 2 балла\nАлгоритм действий при аварии — 1 балл"},
{id:"pfi-plan",courseId:"PFI",title:"Планирование безопасной физической нагрузки",topic:"Самоконтроль и режим нагрузки",level:"Базовый",workType:"Мини-проект",instructions:"Составьте план учебной физкультурной активности на неделю с учётом принципов постепенности, разминки, восстановления и самоконтроля. Не включайте упражнения, противопоказанные вам по медицинским рекомендациям; при сомнениях согласуйте нагрузку с преподавателем.",criteria:"Реалистичность плана — 2 балла\nУчёт разминки и восстановления — 2 балла\nНаличие критериев самоконтроля — 1 балл"}
];
const getCustomTemplates=()=>{try{const x=JSON.parse(localStorage.getItem("mdk.assignmentTemplates.v1")||"[]");return Array.isArray(x)?x:[];}catch(e){return[];}};
window.renderTeacherTasksPage=function(focusAssignmentId){
const app=document.getElementById("app");if(!app)return;
const staff=isStaff(),actor=staff?window.state.staff:window.state.student;
if(!actor){app.innerHTML='<section class="module">Войдите в портал, чтобы открыть задания.</section>';return;}
const allowed=staff?(actor.role==="admin"?Object.keys(C):(actor.courses||[]).filter(x=>C[x])):(actor.courses||[]).filter(x=>C[x]);
if(!allowed.length){app.innerHTML='<section class="module">Нет доступных дисциплин.</section>';return;}
app.innerHTML='<a class="backlink" href="#/">← На главную</a><section class="hero"><h1>🧩 '+(staff?'Задания и проверка работ':'Мои задания')+'</h1><p>'+(staff?'Назначайте работы, принимайте ответы и выставляйте оценки.':'Просматривайте задания, отправляйте ответы и получайте обратную связь.')+'</p></section><div id="taHost"><section class="module">Загрузка…</section></div>';
const host=document.getElementById("taHost");let assignments=[],students=[],studentsLoaded=false,cloudProviders=[];

const options=()=>allowed.map(x=>'<option value="'+E(x)+'">'+E(C[x])+'</option>').join("");
function renderLegacy(){const host=document.getElementById("taLegacy");if(!host)return;let old=[];try{const raw=JSON.parse(localStorage.getItem("mdk.teacherTasks.v1")||"[]");if(Array.isArray(raw))old=raw;}catch(e){}host.innerHTML=old.length?old.map(x=>'<article style="padding:10px 0;border-bottom:1px solid var(--border)"><b>'+E(x.topic||x.title||"Черновик без названия")+'</b><div style="font-size:12px;color:var(--muted)">'+E(C[x.courseId]||x.courseId)+' · Адресат: '+E(x.target||"не указан")+' · '+E(x.level||"")+'</div><details><summary>Показать содержание</summary><p style="white-space:pre-wrap">'+E(x.body||"")+'</p><p style="white-space:pre-wrap"><b>Критерии:</b> '+E(x.criteria||"")+'</p></details></article>').join(""):'<p style="color:var(--muted)">Старых локальных черновиков не найдено.</p>';}
function teacherUI(){
host.innerHTML='<section class="module" style="padding:18px"><h2>Новое задание</h2><form id="taForm"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px"><label>Дисциплина<select id="taCourse" class="self-input" style="width:100%">'+options()+'</select></label><label>Тип адресата<select id="taKind" class="self-input" style="width:100%"><option value="group">Группа</option><option value="individual">Обучающийся</option></select></label><label id="taRecipientLabel">Группа<input id="taRecipient" class="self-input" maxlength="120" required placeholder="Например, ТО-21" style="width:100%"></label><label>Название<input id="taTitle" class="self-input" maxlength="180" required style="width:100%"></label><label>Тема<input id="taTopic" class="self-input" maxlength="180" style="width:100%"></label><label>Сложность<select id="taLevel" class="self-input" style="width:100%"><option>Базовый</option><option selected>Средний</option><option>Повышенный</option></select></label><label>Тип работы<select id="taType" class="self-input" style="width:100%"><option>Практическое задание</option><option>Закрепление теории</option><option>Разбор ошибок</option><option>Мини-проект</option><option>Контрольная работа</option></select></label><label>Срок<input id="taDue" type="date" class="self-input" style="width:100%"></label></div><label style="display:block;margin-top:12px">Условие<textarea id="taInstructions" class="self-input" required maxlength="10000" style="width:100%;min-height:120px"></textarea></label><label style="display:block;margin-top:12px">Критерии оценивания<textarea id="taCriteria" class="self-input" maxlength="4000" style="width:100%;min-height:80px">Понимание темы — 2 балла\nПравильность выполнения — 2 балла\nОбоснование результата — 1 балл</textarea></label><button class="btn" type="submit" style="margin-top:12px">Опубликовать задание</button> <span id="taStatus" aria-live="polite" style="font-size:12px;color:var(--muted)"></span></form></section><section class="module" style="padding:18px"><h2>Назначенные задания <button class="btn ghost" id="taRefresh">Обновить</button></h2><div id="taFilters" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:12px 0"><label>Дисциплина<select id="taFilterCourse" class="self-input" style="width:100%"><option value="">Все дисциплины</option></select></label><label>Группа<select id="taFilterGroup" class="self-input" style="width:100%"><option value="">Все группы</option></select></label><label>Состояние<select id="taFilterStatus" class="self-input" style="width:100%"><option value="all">Все задания</option><option value="pending">Есть ответы на проверку</option><option value="reviewed">Проверено</option><option value="empty">Нет ответов</option><option value="overdue">Просрочено</option></select></label><label>Поиск<input id="taFilterSearch" class="self-input" style="width:100%" placeholder="Название или тема"></label></div><div id="taFilterSummary" style="font-size:12px;color:var(--muted);margin-bottom:8px" aria-live="polite"></div><div id="taList"></div></section><section class="module" style="padding:14px"><details><summary>Архив локальных черновиков прежней версии</summary><div id="taLegacy" style="margin-top:10px"></div></details></section>';
const $=id=>document.getElementById(id),course=$("taCourse"),kind=$("taKind"),rec=$("taRecipient");
const templateBar=document.createElement("div");templateBar.className="ta-template-tools";templateBar.innerHTML='<label>Готовый шаблон <select id="taTemplate" class="self-input"><option value="">Выберите шаблон для заполнения формы…</option></select></label><button type="button" class="btn ghost" id="taApplyTemplate">Заполнить форму</button><button type="button" class="btn ghost" id="taSaveTemplate">Сохранить мой шаблон</button>';
$("taForm").insertAdjacentElement("beforebegin",templateBar);
const preview=document.createElement("details");preview.className="ta-preview";preview.innerHTML='<summary>Предварительный просмотр задания</summary><div id="taPreviewBody"></div>';
$("taForm").insertAdjacentElement("afterend",preview);
function refreshTemplateOptions(){const sel=$("taTemplate"),all=BUILTIN_TEMPLATES.concat(getCustomTemplates());sel.innerHTML='<option value="">Выберите шаблон для заполнения формы…</option>'+all.filter(t=>allowed.includes(t.courseId)).map(t=>'<option value="'+E(t.id)+'">'+E(C[t.courseId]||t.courseId)+' — '+E(t.title)+'</option>').join("");}
function applyTemplate(){const t=BUILTIN_TEMPLATES.concat(getCustomTemplates()).find(x=>x.id===$("taTemplate").value);if(!t)return;course.value=t.courseId;course.dispatchEvent(new Event("change"));$("taTitle").value=t.title;$("taTopic").value=t.topic||"";$("taLevel").value=t.level||"Средний";$("taType").value=t.workType||"Практическое задание";$("taInstructions").value=t.instructions||"";$("taCriteria").value=t.criteria||"";kind.value="group";kind.dispatchEvent(new Event("change"));preview.open=true;updatePreview();}
function updatePreview(){
  const recipient=document.getElementById("taRecipient");
  const recipientText=kind.value==="individual"?(recipient&&recipient.value?recipient.options[recipient.selectedIndex].text:"не выбран"):(recipient&&recipient.value?recipient.value:"не выбрана");
  $("taPreviewBody").innerHTML='<article><h3>'+E($("taTitle").value||"Без названия")+'</h3><p><b>'+E(C[course.value]||course.value)+'</b> · '+E($("taTopic").value||"Тема не указана")+' · '+E($("taLevel").value)+' · '+E($("taType").value)+'</p><p><b>Адресат:</b> '+E(kind.value==="group"?"Группа ":"Обучающийся ")+E(recipientText)+'</p><p><b>Срок:</b> '+E($("taDue").value||"не указан")+'</p><div style="white-space:pre-wrap">'+E($("taInstructions").value)+'</div><hr><b>Критерии оценивания</b><p style="white-space:pre-wrap">'+E($("taCriteria").value||"Не заданы")+'</p></article>';
}
refreshTemplateOptions();
$("taApplyTemplate").onclick=applyTemplate;
$("taSaveTemplate").onclick=function(){const title=$("taTitle").value.trim();if(!title||!$("taInstructions").value.trim()){alert("Сначала заполните название и условие задания.");return;}const list=getCustomTemplates();list.push({id:"custom-"+Date.now(),courseId:course.value,title:title,topic:$("taTopic").value,level:$("taLevel").value,workType:$("taType").value,instructions:$("taInstructions").value,criteria:$("taCriteria").value});localStorage.setItem("mdk.assignmentTemplates.v1",JSON.stringify(list.slice(-50)));refreshTemplateOptions();$("taTemplate").value=list[list.length-1].id;alert("Шаблон сохранён в этом браузере.");};
["taTitle","taTopic","taLevel","taType","taDue","taInstructions","taCriteria"].forEach(id=>$(id).addEventListener("input",updatePreview));
$("taApplyTemplate").addEventListener("click",updatePreview);$("taForm").addEventListener("change",updatePreview);

function fill(){
  const cid=course.value;
  const courseStudents=students.filter(s=>{const courses=s.courses||[];return courses.includes(cid)||((cid==="ENB"||cid==="ENT")&&courses.includes("EN"));});
  if(kind.value==="group"){
    const groups=[...new Set(courseStudents.map(s=>String(s.group||"").trim()).filter(Boolean))];
    const hint=groups.length?"Групповое задание можно назначить и до подключения всех обучающихся.":"Пока нет подключённых обучающихся по этой дисциплине. Можно указать группу вручную: после регистрации и назначения дисциплины обучающиеся увидят задание автоматически.";
    $("taRecipientLabel").innerHTML='Группа<input id="taRecipient" class="self-input" maxlength="120" required list="taGroupList" placeholder="Например, ТО-21" style="width:100%"><datalist id="taGroupList">'+groups.map(x=>'<option value="'+E(x)+'">').join("")+'</datalist><small style="display:block;color:var(--muted);margin-top:4px">'+E(hint)+'</small>';
  }else{
    const choices=courseStudents.length?'<option value="" selected disabled>Выберите обучающегося…</option>'+courseStudents.map(s=>'<option value="'+E(s.email)+'">'+E(s.name)+' — '+E(s.group)+' ('+E(s.email)+')</option>').join(""):'<option value="" selected disabled>Нет подключённых обучающихся по дисциплине</option>';
    const hint=courseStudents.length?"Индивидуальное задание будет доступно только выбранной учётной записи.":"Индивидуальное назначение станет доступно после регистрации обучающегося и предоставления ему доступа к дисциплине.";
    $("taRecipientLabel").innerHTML='Обучающийся<select id="taRecipient" class="self-input" required style="width:100%">'+choices+'</select><small style="display:block;color:var(--muted);margin-top:4px">'+E(hint)+'</small>';
  }
  updatePreview();
}
course.onchange=fill;kind.onchange=fill;fill();
$("taForm").onsubmit=e=>{e.preventDefault();let btn=e.currentTarget.querySelector('button[type="submit"]'),st=$("taStatus");btn.disabled=true;st.textContent="Публикация…";if(kind.value==="individual"&&!document.getElementById("taRecipient").value){st.textContent="Сначала подключите учётную запись обучающегося к этой дисциплине.";btn.disabled=false;return;}window.API.createAssignment({courseId:course.value,targetType:kind.value,targetValue:document.getElementById("taRecipient").value.trim(),title:$("taTitle").value.trim(),topic:$("taTopic").value.trim(),level:$("taLevel").value,workType:$("taType").value,dueAt:$("taDue").value,instructions:$("taInstructions").value.trim(),criteria:$("taCriteria").value.trim()}).then(r=>{if(!r||!r.success)throw Error(r&&r.error||"Ошибка публикации");st.textContent=r.recipients>0?"Опубликовано. Получателей: "+r.recipients+".":"Опубликовано для группы. Сейчас подключённых получателей нет; обучающиеся увидят задание после регистрации с этой группой и дисциплиной.";e.currentTarget.reset();fill();load();}).catch(x=>st.textContent=x.message).finally(()=>btn.disabled=false);};
$("taRefresh").onclick=load;["taFilterCourse","taFilterGroup","taFilterStatus","taFilterSearch"].forEach(id=>{const el=$(id);if(el){el.addEventListener("change",render);el.addEventListener("input",render);}});renderLegacy();
}
function studentUI(){const $=id=>document.getElementById(id);host.innerHTML='<section class="module" style="padding:18px"><h2>Назначенные мне работы <button class="btn ghost" id="taRefresh">Обновить</button></h2><div id="taList"></div></section>';$("taRefresh").onclick=load;if(window.API&&window.API.getTeacherCloudStorage){window.API.getTeacherCloudStorage().then(function(r){if(r&&r.success){cloudProviders=Object.keys(r.providers||{}).filter(function(key){return r.providers[key]&&r.providers[key].connected;}).map(function(key){return {id:key,name:r.providers[key].name||key};});render();}}).catch(function(error){console.warn("[Assignments] Не удалось получить список личных облаков:",error);});}}
function filteredAssignments(){
if(!staff)return assignments;
const course=(document.getElementById("taFilterCourse")||{}).value||"";
const group=(document.getElementById("taFilterGroup")||{}).value||"";
const status=(document.getElementById("taFilterStatus")||{}).value||"all";
const search=String((document.getElementById("taFilterSearch")||{}).value||"").trim().toLocaleLowerCase("ru");
const today=new Date();today.setHours(0,0,0,0);
return assignments.filter(a=>{
const subs=a.submissions||[];
const groups=[String(a.targetType==="group"?a.targetValue:"")].concat(subs.map(x=>String(x.group||"")));
const pending=subs.some(x=>x.status!=="reviewed");
const reviewed=subs.length>0&&!pending;
const noAnswers=subs.length===0;
const due=String(a.dueAt||"").slice(0,10);
const overdue=!!due&&new Date(due+"T00:00:00").getTime()<today.getTime()&&(noAnswers||pending);
if(course&&a.courseId!==course)return false;
if(group&&!groups.some(x=>x.trim().toLocaleLowerCase("ru")===group.toLocaleLowerCase("ru")))return false;
if(status==="pending"&&!pending)return false;
if(status==="reviewed"&&!reviewed)return false;
if(status==="empty"&&!noAnswers)return false;
if(status==="overdue"&&!overdue)return false;
if(search&&!(String(a.title||"")+" "+String(a.topic||"")).toLocaleLowerCase("ru").includes(search))return false;
return true;
});
}
function renderFilterOptions(){
const course=document.getElementById("taFilterCourse"),group=document.getElementById("taFilterGroup");
if(!course||!group)return;
const cv=course.value,gv=group.value;
const courses=[...new Set(assignments.map(a=>a.courseId).filter(Boolean))];
course.innerHTML='<option value="">Все дисциплины</option>'+courses.map(x=>'<option value="'+E(x)+'">'+E(C[x]||x)+'</option>').join("");
course.value=courses.includes(cv)?cv:"";
const groups=[...new Set(assignments.flatMap(a=>[a.targetType==="group"?String(a.targetValue||""):""].concat((a.submissions||[]).map(x=>String(x.group||"")))).map(x=>x.trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ru"));
group.innerHTML='<option value="">Все группы</option>'+groups.map(x=>'<option value="'+E(x)+'">'+E(x)+'</option>').join("");
group.value=groups.includes(gv)?gv:"";
}
function render(){
const list=document.getElementById("taList");if(!list)return;
if(staff)renderFilterOptions();
const visible=filteredAssignments();
const summary=document.getElementById("taFilterSummary");
if(summary)summary.textContent=staff?"Показано: "+visible.length+" из "+assignments.length+" · На проверке: "+assignments.reduce((n,a)=>n+(a.submissions||[]).filter(x=>x.status!=="reviewed").length,0)+" · Без ответов: "+assignments.filter(a=>!(a.submissions||[]).length).length:"";
if(!visible.length){list.innerHTML='<p style="color:var(--muted)">'+(assignments.length?'По выбранным фильтрам ничего не найдено.':'Назначенных заданий пока нет.')+'</p>';return;}
list.innerHTML=visible.map(a=>{
const meta='<div style="font-size:12px;color:var(--muted);margin:6px 0 12px">'+E(C[a.courseId]||a.courseId)+' · '+E(a.workType)+' · '+E(a.level)+' · Срок: '+E(a.dueAt||"не указан")+' · '+E(D(a.createdAt))+'</div>';
if(!staff){
  let s=a.submission,reviewed=s&&s.status==="reviewed",accepted=reviewed&&Number(s.grade)>2;
  let submitForm=accepted
   ?'<p style="color:var(--success)">Работа проверена и зачтена. Повторная отправка не требуется.</p>'
   :'<form class="taSubmit" data-id="'+E(a.id)+'"><label>Ваш ответ<textarea class="self-input" name="answer" maxlength="12000" placeholder="Введите пояснение или прикрепите файл" style="width:100%;min-height:110px">'+E(s?s.answer:"")+'</textarea></label><label style="display:block;margin:10px 0">Прикрепить фото или файл (до 5 файлов, каждый до 3 МБ)<input type="file" name="attachments" multiple accept="image/jpeg,image/png,image/webp,.pdf,.doc,.docx"></label><label style="display:block;margin:10px 0">Дополнительная копия в личное облако (необязательно)<select class="self-input" name="cloudCopyProvider" style="width:100%"><option value="">Не сохранять копию</option>'+cloudProviders.map(p=>'<option value="'+E(p.id)+'">'+E(p.name)+'</option>').join("")+'</select><small style="display:block;color:var(--muted)">Если подключено облако, текст ответа и файлы сохранятся в нём; для этого сначала подключите хранилище в разделе «Мои хранилища».</small></label><button class="btn" type="submit">'+(s?(reviewed?'Отправить исправленную работу':'Обновить ответ'):'Отправить ответ')+'</button> <span class="taMsg" aria-live="polite"></span></form>';
  let reviewPanel=s?'<div class="module" style="padding:10px"><b>'+ (reviewed?'Проверено':'Ожидает проверки')+'</b> · Отправлено: '+E(D(s.submittedAt))+' · Попыток: '+E(s.attempts||1)+attachmentHtml(s.attachments)+historyHtml(s.history)+(reviewed?'<p><b>Оценка: '+E(s.grade)+'</b> '+(Number(s.grade)<=2?'<b style="color:var(--danger)">· Требуется доработка</b>':'')+'</p><p style="white-space:pre-wrap">'+E(s.feedback||"Комментарий не добавлен")+'</p>'+(Number(s.grade)<=2?'<p style="color:var(--warning)">Исправь ошибки с учётом комментария преподавателя и отправь ответ повторно. История попыток сохранится.</p>':''):'')+'</div>':'';
  return '<article id="assignment-'+E(a.id)+'" style="padding:14px 0;border-bottom:1px solid var(--border)"><h3>'+E(a.title)+'</h3>'+meta+(a.topic?'<b>Тема:</b> '+E(a.topic):'')+'<p style="white-space:pre-wrap">'+E(a.instructions)+'</p>'+(a.criteria?'<details><summary>Критерии</summary><p style="white-space:pre-wrap">'+E(a.criteria)+'</p></details>':'')+submitForm+reviewPanel+'</article>';
}
const subs=a.submissions||[];
const submittedEmails=new Set(subs.map(s=>String(s.studentEmail||"").trim().toLowerCase()));
const expected=students.filter(s=>{const courses=s.courses||[],hasCourse=courses.includes(a.courseId)||((a.courseId==="ENB"||a.courseId==="ENT")&&courses.includes("EN"));if(!hasCourse)return false;return a.targetType==="individual"?String(s.email||"").trim().toLowerCase()===String(a.targetValue||"").trim().toLowerCase():String(s.group||"").trim().toLowerCase()===String(a.targetValue||"").trim().toLowerCase();});
const notSubmitted=expected.filter(s=>!submittedEmails.has(String(s.email||"").trim().toLowerCase()));
const rosterSummary=!studentsLoaded?'<p style="font-size:12px;color:var(--muted)">Список обучающихся ещё не загружен.</p>':(expected.length?'<p style="font-size:12px;color:var(--muted)">Получено ответов: '+subs.length+' из '+expected.length+' · Ожидают отправки: '+notSubmitted.length+'</p>':(a.targetType==="group"?'<p style="font-size:12px;color:var(--muted)">Пока нет подключённых обучающихся этой группы по дисциплине. Задание сохранено и станет доступно после регистрации.</p>':'<p style="font-size:12px;color:var(--muted)">Получатель пока не отображается в списке обучающихся.</p>'));
const missingList=studentsLoaded&&notSubmitted.length?'<details style="margin:8px 0"><summary>Ожидают отправки ('+notSubmitted.length+')</summary><ul>'+notSubmitted.map(s=>'<li>'+E(s.name)+' · '+E(s.group)+' · '+E(s.email)+'</li>').join("")+'</ul></details>':"";
const rows=subs.length?subs.map(s=>{
 const reviewed=s.status==="reviewed";
 const gradeForm=reviewed&&actor.role!=="admin"
  ?'<p style="color:var(--muted)">Работа проверена. Повторная оценка доступна только администратору.</p>'
  :'<form class="taGrade" data-id="'+E(s.id)+'" style="display:grid;grid-template-columns:90px minmax(150px,1fr) auto;gap:8px;align-items:end"><label>Оценка<select name="grade" class="self-input" required style="width:100%">'+'<option value="" disabled '+(s.grade===null||s.grade===undefined||s.grade===""?'selected':'')+'>—</option>'+[0,1,2,3,4,5].map(n=>'<option value="'+n+'" '+(String(s.grade)===String(n)?'selected':'')+'>'+n+'</option>').join("")+'</select></label><label>Комментарий<input name="feedback" class="self-input" maxlength="4000" style="width:100%" value="'+E(s.feedback||"")+'"></label>'+(reviewed?'<label style="grid-column:1/-1"><input type="checkbox" name="regrade" required> Подтверждаю повторное выставление оценки</label>':'')+'<button class="btn" type="submit">Сохранить</button></form>';
 return '<article style="border:1px solid var(--border);border-radius:9px;padding:10px;margin:8px 0"><b>'+E(s.studentName)+'</b> <small>'+E(s.studentEmail)+' · '+E(s.group)+' · '+E(D(s.submittedAt))+'</small><p style="white-space:pre-wrap">'+E(s.answer)+'</p>'+attachmentHtml(s.attachments)+'<small>Попыток: '+E(s.attempts||1)+'</small> '+(reviewed&&Number(s.grade)<=2?'<b style="color:var(--danger)">Требуется доработка</b>':reviewed?'<b style="color:var(--success)">Проверено</b>':'<b style="color:var(--warning)">Ожидает проверки</b>')+historyHtml(s.history)+gradeForm+'</article>';
}).join(""):'<p style="color:var(--muted)">Ответов пока нет.</p>';
return '<article id="assignment-'+E(a.id)+'" style="padding:14px 0;border-bottom:1px solid var(--border)"><h3>'+E(a.title)+'</h3>'+meta+'<p style="white-space:pre-wrap">'+E(a.instructions)+'</p><small>Адресат: '+E(a.targetType==="group"?"группа ":"обучающийся ")+E(a.targetValue)+'</small>'+rosterSummary+missingList+'<h4>Ответы: '+subs.length+'</h4>'+rows+'</article>';
}).join("");
list.querySelectorAll(".taAttachment").forEach(button=>button.onclick=async()=>{
 button.disabled=true;const old=button.textContent;button.textContent="Загрузка…";
 try{
  const result=await window.API.getAssignmentAttachment(button.dataset.attachmentId);
  if(!result||!result.success||!result.data)throw Error(result&&result.error||"Не удалось получить файл.");
  const binary=atob(result.data),bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  const mime=result.mimeType||"application/octet-stream",url=URL.createObjectURL(new Blob([bytes],{type:mime}));
  if(mime.indexOf("image/")===0){
   const dialog=document.createElement("dialog");dialog.setAttribute("aria-label","Просмотр вложения: "+(result.fileName||"изображение"));
   dialog.style.cssText="max-width:min(94vw,1100px);max-height:94vh;border:0;border-radius:12px;padding:14px;background:var(--card,var(--surface,#fff));color:var(--text,inherit);";
   const close=document.createElement("button");close.type="button";close.className="btn";close.textContent="Закрыть";close.style.marginBottom="10px";
   const image=document.createElement("img");image.src=url;image.alt=result.fileName||"Прикреплённое изображение";image.style.cssText="display:block;max-width:88vw;max-height:78vh;object-fit:contain;margin:auto";
   dialog.append(close,image);document.body.append(dialog);
   const release=()=>{URL.revokeObjectURL(url);dialog.remove();};
   close.onclick=()=>dialog.close();dialog.addEventListener("close",release,{once:true});
   dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});dialog.showModal();
  }else{
   const link=document.createElement("a");link.href=url;link.download=result.fileName||"вложение";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
 }catch(error){button.textContent="Ошибка: "+error.message;}
 finally{button.disabled=false;if(button.textContent==="Загрузка…")button.textContent=old;}
});
if(!staff)list.querySelectorAll(".taSubmit").forEach(form=>form.onsubmit=async e=>{
 e.preventDefault();let b=form.querySelector("button"),m=form.querySelector(".taMsg");b.disabled=true;const uploaded=[];
 try{
  const files=Array.from(form.elements.attachments.files||[]);
  if(files.length>5)throw Error("Можно прикрепить не более 5 файлов.");
  if(!String(form.elements.answer.value||"").trim()&&!files.length)throw Error("Введите ответ или прикрепите хотя бы один файл.");
  const oversized=files.find(file=>file.size>3000000);
  if(oversized)throw Error("Файл «"+oversized.name+"» больше 3 МБ.");
  for(const file of files){
   const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||""));reader.onerror=()=>reject(Error("Не удалось прочитать файл "+file.name));reader.readAsDataURL(file);});
   m.textContent="Загрузка файла: "+file.name;
   const result=await window.API.uploadAssignmentAttachment(form.dataset.id,file.name,dataUrl);
   if(!result||!result.success)throw Error(result&&result.error||"Не удалось загрузить "+file.name);
   uploaded.push(result.id);
  }
  m.textContent="Отправка ответа…";
  const submittedAttachmentIds=uploaded.slice();
  const result=await window.API.submitAssignment(form.dataset.id,form.elements.answer.value,uploaded.slice());
  if(!result||!result.success)throw Error(result&&result.error||"Ошибка отправки");
  uploaded.length=0;
  const cloudProvider=String(form.elements.cloudCopyProvider&&form.elements.cloudCopyProvider.value||"");
  if(cloudProvider){
   m.textContent="Ответ отправлен. Сохраняем личную копию…";
   try{
    const copy=await window.API.copyAssignmentAttachmentsToPersonalCloud(form.dataset.id,submittedAttachmentIds,cloudProvider);
    if(!copy||!copy.success)throw Error(copy&&copy.error||"Облако не подтвердило сохранение копии.");
    const saved=Array.isArray(copy.saved)?copy.saved.length:0,failed=Array.isArray(copy.failed)?copy.failed.length:0;
    m.textContent=failed?"Ответ отправлен преподавателю. Копии сохранены: "+saved+"; не удалось сохранить: "+failed+". Проверьте подключение облака; работа в портале сохранена.":"Ответ отправлен преподавателю; личных копий сохранено: "+saved+".";
   }catch(copyError){m.textContent="Ответ отправлен преподавателю, но личную копию сохранить не удалось: "+copyError.message;}
  }else m.textContent="Ответ и вложения отправлены.";
  if(window.showToast)window.showToast(m.textContent,/не удалось сохранить|не удалось/.test(m.textContent)?"error":"success");load();
 }catch(error){
  if(uploaded.length&&window.API&&typeof window.API.discardAssignmentAttachments==="function"){
   try{
    const cleanup=await window.API.discardAssignmentAttachments(uploaded.slice());
    if(!cleanup||!cleanup.success)throw Error(cleanup&&cleanup.error||"Не удалось отменить загрузку вложений.");
   }catch(cleanupError){console.warn("[Assignments] Не удалось очистить незавершённые вложения:",cleanupError);}
  }
  m.textContent=error.message;
 }
 finally{b.disabled=false;}
});
else list.querySelectorAll(".taGrade").forEach(form=>form.onsubmit=e=>{e.preventDefault();let b=form.querySelector("button");b.disabled=true;window.API.gradeAssignment(form.dataset.id,form.elements.grade.value,form.elements.feedback.value,!!(form.elements.regrade&&form.elements.regrade.checked)).then(r=>{if(!r||!r.success)throw Error(r&&r.error||"Ошибка сохранения");load();}).catch(x=>{b.disabled=false;b.textContent=x.message;});});
}
function load(){let el=document.getElementById("taList");if(el)el.textContent="Загрузка…";window.API.getAssignments().then(r=>{if(!r||!r.success)throw Error(r&&r.error||"Не удалось загрузить задания");assignments=r.assignments||[];render();if(focusAssignmentId){setTimeout(function(){var target=document.getElementById("assignment-"+focusAssignmentId);if(target){target.scrollIntoView({behavior:"smooth",block:"start"});target.style.outline="2px solid var(--accent)";target.style.borderRadius="10px";}},80);}}).catch(x=>{if(el)el.textContent="Ошибка: "+x.message;});}
if(staff){teacherUI();window.API.getStudents().then(r=>{if(!r||!r.success)throw Error(r&&r.error||"Не удалось загрузить список");students=(r.students||[]).filter(s=>String(s.role||"").toLowerCase()==="student");studentsLoaded=true;let c=document.getElementById("taCourse");if(c)c.dispatchEvent(new Event("change"));render();}).catch(x=>{let s=document.getElementById("taStatus");if(s)s.textContent="Список получателей не загружен: "+x.message;});}else studentUI();
load();
};
})();