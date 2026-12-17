"use strict";
(function(){
  const COURSE_LABELS={"07.01":"МДК 07.01 (ЧПУ)","04.01":"МДК 04.01 (Диагностика)","02.01":"МДК 02.01 (Сборка)","02.02":"МДК 02.02 (Программирование)","MCAM":"Mastercam","SPRUT_TP":"СПРУТ-ТП","SAPR":"САПР","OTP":"Оформление ТП","NALADKA":"Наладка","MAT":"Материаловедение","MET":"Метрология","OT":"Охрана труда","PFI":"ПФИ","ENB":"Английский — базовый","ENT":"Английский — технический"};
  const PLUGINS=["SPRUT_TP","MAT","MET","OT","PFI","ENB","ENT"];
  const allIds=Object.keys(COURSE_LABELS);
  const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const me=()=>window.state.staff||window.state.student||{};
  const role=()=>String(me().role||(window.state.staff&&window.state.staff.role)||"student").toLowerCase();
  const isAdmin=()=>role()==="admin";
  const isTeacher=()=>role()==="teacher"||isAdmin();
  const canCourse=id=>!isTeacher()||isAdmin()||(me().courses||[]).indexOf(id)>=0||((id==="ENB"||id==="ENT")&&(me().courses||[]).indexOf("EN")>=0);
  const accessible=()=>isAdmin()?allIds:(isTeacher()?Array.from(new Set((me().courses||[]).reduce((out,id)=>{if(id==="EN"){out.push("ENB","ENT");}else out.push(id);return out;},[]))):allIds);
  const isPlugin=id=>PLUGINS.indexOf(id)>=0;
  window.isStandaloneCourse=isPlugin;

  function updateCourseChrome(){
    const id=window.state.activeCourseId||"07.01", plugin=isPlugin(id);
    document.querySelectorAll('.drawer-item[href="#/admin"]').forEach(x=>x.style.display=isAdmin()?"flex":"none");
    document.querySelectorAll('.drawer-item[href="#/journal"]').forEach(x=>x.style.display=isTeacher()?"flex":"none");
    const xp=document.getElementById("xpCount"); if(xp) xp.style.display=plugin?"none":"";
    document.querySelectorAll('.drawer-item[href="#/shop"],.drawer-item[href="#/achievements"],.drawer-item[href="#/rating"],.drawer-item[href="#/training"]').forEach(x=>x.style.display=plugin?"none":"");
    document.querySelectorAll('.drawer-item[href="#/games"]').forEach(x=>x.style.display=(window.canRoleAccessGames&&window.canRoleAccessGames())?"flex":"none");
    document.querySelectorAll(".plugin-course-label").forEach(x=>x.remove());
    document.body.classList.toggle("standalone-course",plugin);
  }
  function filterCoursePicker(){
    const sel=document.getElementById("mdkSelector"); if(!sel)return;
    Array.from(sel.options).forEach(o=>{if(o.value) o.hidden=!!o.value&&!canCourse(o.value);});
    if(isTeacher()&&!canCourse(window.state.activeCourseId)){
      const first=accessible()[0];
      if(first){window.state.activeCourseId=first;sel.value=first;}
    }
  }
  const originalHome=window.renderHomePage;
  if(originalHome) window.renderHomePage=function(){
    filterCoursePicker();
    if(isTeacher()&&!accessible().length){
      const app=document.getElementById("app"); if(app)app.innerHTML='<div class="module"><h2>Доступ пока не назначен</h2><p>Администратор должен открыть вам одну или несколько дисциплин.</p></div>';
      return;
    }
    originalHome.apply(this,arguments);
    filterCoursePicker();
    const app=document.getElementById("app"),hero=app&&app.querySelector(".hero");
    if(!app||!hero)return;
    const buttons=Array.from(hero.querySelectorAll("button"));
    const hiddenButtons=buttons.filter(b=>allIds.some(id=>!canCourse(id)&&b.textContent.trim()===(window.MDK_DATA[id]&&window.MDK_DATA[id].shortName)));
    hiddenButtons.forEach(b=>b.remove());
    const pluginButtons=buttons.filter(b=>PLUGINS.some(id=>b.textContent.trim()===(window.MDK_DATA[id]&&window.MDK_DATA[id].shortName)));
    pluginButtons.forEach(b=>b.remove());
    const availablePlugins=PLUGINS.filter(id=>canCourse(id));
    if(availablePlugins.length){
      const panel=document.createElement("section");panel.className="module";
      panel.innerHTML='<h3>Подключаемые учебные курсы</h3><p style="color:var(--muted)">Самостоятельные дисциплины без игровых механик.</p><div style="display:flex;gap:10px;flex-wrap:wrap"></div>';
      const wrap=panel.querySelector("div");
      availablePlugins.forEach(id=>{
        const b=document.createElement("button");b.className="btn ghost";b.textContent=id==="MET"?"📏 ":((id==="MAT"||id==="PFI")?"📐 ":id.indexOf("EN")===0?"🇬🇧 ":"🦺 ")+COURSE_LABELS[id];
        b.onclick=function(){window.state.activeCourseId=id;window.saveStudentData();window.renderHomePage();};wrap.appendChild(b);
      });
      hero.insertAdjacentElement("afterend",panel);
    }
    if(isTeacher()){
      const b=document.createElement("a");b.href="#/course-editor";b.className="btn";b.style.margin="0 0 16px";b.textContent="✍️ Редактор курса и объявлений";
      const first=app.querySelector(".module");if(first)first.insertAdjacentElement("beforebegin",b);else app.appendChild(b);
    }
    updateCourseChrome();
  };

  
  function renderTeacherJournal(){
    const app=document.getElementById("app");if(!app)return;
    if(!isTeacher()){app.innerHTML='<div class="module">Раздел доступен преподавателям.</div>';return;}
    app.innerHTML='<a href="#/" class="backlink">← На главную</a><section class="hero"><h1>Журнал преподавателя</h1><p>Только результаты дисциплин, назначенных администратором</p></section><div class="module" id="courseResults">Загрузка результатов…</div>';
    const box=document.getElementById("courseResults");
    window.API.getResults({}).then(r=>{
      if(!r.success)throw new Error(r.error||"Ошибка загрузки");
      const rows=r.results||[];
      if(!rows.length){box.innerHTML="<p>По назначенным дисциплинам пока нет результатов.</p>";return;}
      box.innerHTML='<div style="overflow-x:auto"><table class="journal-table"><thead><tr><th>Студент</th><th>Дисциплина</th><th>Работа</th><th>Оценка</th><th>Результат</th><th>Дата</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+esc(COURSE_LABELS[x.courseId]||x.courseId||"—")+'</td><td>'+esc(x.testTitle)+'</td><td><b>'+esc(x.grade)+'</b></td><td>'+esc(x.score)+' / '+esc(x.maxScore)+' ('+esc(x.percent)+'%)</td><td>'+esc(x.finishedAt)+'</td></tr>').join("")+'</tbody></table></div>';
    }).catch(e=>{box.textContent="Ошибка: "+e.message;});
  }
  window.renderTeacherJournalPage=window.renderJournalPage || renderTeacherJournal;

  const originalRouter=window.router;
  if(originalRouter)window.router=function(){
    const p=(location.hash||"").replace(/^#/,"").split("/").filter(Boolean);
    const id=p[0]==="topic"?p[1]:(window.state.activeCourseId||"07.01");
    if(isTeacher()&&!["account","login-help","links","games","course-editor","flashcard-editor"].includes(p[0])&&!canCourse(id)){
      window.showToast("Доступ к этой дисциплине закрыт администратором.","err");
      location.hash="#/";return;
    }
    if(isPlugin(window.state.activeCourseId)&&["shop","achievements","rating","training"].indexOf(p[0])>=0){
      location.hash="#/";updateCourseChrome();return;
    }
    if(isTeacher()&&!isAdmin()&&p[0]==="journal"){(window.renderJournalPage||renderTeacherJournal)();return;}
    if(p[0]==="course-editor"){window.renderCourseEditorPage();return;}
    if(p[0]==="flashcard-editor"&&window.renderFlashcardEditorPage){window.renderFlashcardEditorPage();return;}
    if(p[0]==="admin"&&!isAdmin()){
      const app=document.getElementById("app");if(app)app.innerHTML='<div class="module">Панель администратора доступна только администратору.</div>';return;
    }
    originalRouter.apply(this,arguments);updateCourseChrome();
  };

  // Re-render the standalone flashcard editor after the core hash router runs.
  window.addEventListener("hashchange",function(){
    const route=(location.hash||"").replace(/^#/,"").split("/").filter(Boolean);
    if(route[0]==="flashcard-editor"&&typeof window.renderFlashcardEditorPage==="function")window.renderFlashcardEditorPage();
  });
  window.addEventListener("DOMContentLoaded",function(){
    const route=(location.hash||"").replace(/^#/,"").split("/").filter(Boolean);
    if(route[0]==="flashcard-editor"&&typeof window.renderFlashcardEditorPage==="function")window.renderFlashcardEditorPage();
  });

  window.renderAdminPanel=function(){
    const app=document.getElementById("app");if(!app)return;
    if(!isAdmin()){app.innerHTML='<div class="module">Доступ только администратору.</div>';return;}
    app.innerHTML='<a href="#/" class="backlink">← На главную</a><section class="hero"><h1>Администрирование портала</h1><p>Создание, изменение ролей, назначение дисциплин и удаление учётных записей</p></section>'+
      '<div class="module"><h3>➕ Добавить пользователя</h3><p style="color:var(--muted)">Создайте учётную запись вручную и передайте временный пароль пользователю безопасным способом.</p>'+
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">'+
      '<input id="newUserName" class="self-input" placeholder="ФИО пользователя"><input id="newUserEmail" class="self-input" type="email" placeholder="Email для входа">'+
      '<input id="newUserGroup" class="self-input" placeholder="Группа (для студента)"><input id="newUserPassword" class="self-input" type="password" minlength="8" placeholder="Временный пароль (от 8 символов)">'+
      '<select id="newUserRole" class="self-input"><option value="student">Студент</option><option value="teacher">Преподаватель</option><option value="admin">Администратор</option></select></div>'+
      '<button class="btn" id="createPortalUser" style="margin-top:12px">Создать пользователя</button> <span id="createUserStatus" aria-live="polite"></span></div>'+
      '<div class="module" id="adminUsers">Загрузка списка пользователей…</div>'+
      '<div class="module"><h3>Редактор материалов</h3><p>Создание лекций, тестов и тем для дисциплин.</p><a class="btn" href="#/course-editor">Открыть редактор</a></div>';
    const box=document.getElementById("adminUsers"),status=document.getElementById("createUserStatus");
    function loadUsers(){
      box.textContent="Загрузка списка пользователей…";
      return window.API.getStudents().then(res=>{
        if(!res.success)throw new Error(res.error||"Не удалось получить пользователей.");
        const users=res.students||[];
        if(!users.length){box.innerHTML="<h3>Пользователи портала</h3><p>Пока нет пользователей.</p>";return;}
        box.innerHTML='<h3>Пользователи портала ('+users.length+')</h3><p style="color:var(--muted)">Изменение роли применяется после повторного входа. Удаление закрывает доступ, но сохраняет историю результатов тестов.</p>'+
          users.map(u=>{
            const email=String(u.email||""),ur=String(u.role||"student").toLowerCase(),active=String(u.courses||"").split(",").filter(Boolean);
            const self=email.toLowerCase()===String(me().email||"").toLowerCase();
            return '<div class="module" style="margin:12px 0;padding:14px"><div style="display:flex;gap:12px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap"><div><b>'+esc(u.name||email)+'</b><div style="font-size:12px;color:var(--muted)">'+esc(email)+'</div><div style="font-size:12px;color:var(--muted)">Группа: '+esc(u.group||"—")+'</div></div>'+
              '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label>Роль <select class="self-input user-role-select" data-user="'+esc(email)+'" style="min-width:145px"><option value="student" '+(ur==="student"?"selected":"")+'>Студент</option><option value="teacher" '+(ur==="teacher"?"selected":"")+'>Преподаватель</option><option value="admin" '+(ur==="admin"?"selected":"")+'>Администратор</option></select></label><button class="btn ghost save-user-role" data-user="'+esc(email)+'">Сохранить роль</button><button class="btn ghost delete-portal-user" data-user="'+esc(email)+'" '+(self?"disabled title='Нельзя удалить собственную учётную запись'":"")+' style="border-color:#b44;color:#e77">Удалить</button></div></div>'+
              (ur==="teacher"?'<div style="margin-top:14px"><b>Доступные дисциплины</b><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin:10px 0">'+allIds.map(id=>'<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" class="teacher-course" data-user="'+esc(email)+'" value="'+id+'" '+(active.includes(id)?"checked":"")+'>'+esc(COURSE_LABELS[id])+'</label>').join("")+'</div><button class="btn save-teacher-courses" data-user="'+esc(email)+'">Сохранить доступ к дисциплинам</button><span class="save-status" style="margin-left:10px"></span></div>':'')+
              '</div>';
          }).join("");
        box.querySelectorAll(".save-user-role").forEach(btn=>btn.onclick=function(){
          const email=btn.dataset.user,sel=box.querySelector('.user-role-select[data-user="'+CSS.escape(email)+'"]');btn.disabled=true;
          window.API.setUserRole(email,sel.value).then(r=>{if(!r.success)throw new Error(r.error||"Ошибка");window.showToast("Роль обновлена.","ok");return loadUsers();})
          .catch(e=>window.showToast(e.message,"err")).finally(()=>btn.disabled=false);
        });
        box.querySelectorAll(".save-teacher-courses").forEach(btn=>btn.onclick=function(){
          const email=btn.dataset.user,selected=Array.from(box.querySelectorAll('.teacher-course[data-user="'+CSS.escape(email)+'"]:checked')).map(x=>x.value),s=btn.parentElement.querySelector(".save-status");
          btn.disabled=true;s.textContent="Сохранение…";window.API.setTeacherCourses(email,selected).then(r=>{if(!r.success)throw new Error(r.error||"Ошибка");s.textContent="Сохранено ✓";}).catch(e=>s.textContent=e.message).finally(()=>btn.disabled=false);
        });
        box.querySelectorAll(".delete-portal-user").forEach(btn=>btn.onclick=function(){
          const email=btn.dataset.user;if(!confirm("Удалить учётную запись "+email+"? История результатов тестов останется. Действие нельзя отменить."))return;
          btn.disabled=true;window.API.adminDeleteUser(email).then(r=>{if(!r.success)throw new Error(r.error||"Ошибка");window.showToast("Пользователь удалён.","ok");return loadUsers();}).catch(e=>{window.showToast(e.message,"err");btn.disabled=false;});
        });
      });
    }
    if(!window.API||!window.API.adminCreateUser||!window.API.adminDeleteUser){box.textContent="API не подключён: обновите api.js и Code.gs.";return;}
    document.getElementById("createPortalUser").onclick=function(){
      const data={name:document.getElementById("newUserName").value.trim(),email:document.getElementById("newUserEmail").value.trim(),group:document.getElementById("newUserGroup").value.trim(),password:document.getElementById("newUserPassword").value,role:document.getElementById("newUserRole").value};
      const btn=this;if(!data.name||!data.email||data.password.length<8){status.textContent="Заполните ФИО, корректный email и пароль от 8 символов.";return;}if(data.role==="student"&&!data.group){status.textContent="Для создания учётной записи студента укажите учебную группу.";document.getElementById("newUserGroup").focus();return;}
      btn.disabled=true;status.textContent="Создание…";window.API.adminCreateUser(data).then(r=>{if(!r.success)throw new Error(r.error||"Не удалось создать пользователя.");status.textContent="Создан пользователь: "+r.email;["newUserName","newUserEmail","newUserGroup","newUserPassword"].forEach(id=>document.getElementById(id).value="");return loadUsers();}).catch(e=>status.textContent=e.message).finally(()=>btn.disabled=false);
    };
    loadUsers().catch(e=>{box.textContent="Ошибка: "+e.message;});
  };

  function isPlanClearedCourse(courseId){return ["ENB","ENT","MCAM"].indexOf(String(courseId))===-1;}
  // Approved KTP topics remain editable destinations for teacher-added lessons
  // even when legacy built-in lesson content has been cleared from the course.
  function getApprovedKtpTopics(courseId){
    const course=window.MDK_DATA&&window.MDK_DATA[courseId],sections=course&&Array.isArray(course.ktpStructure)?course.ktpStructure:[];
    return sections.flatMap(section=>(section.topics||[]).map(item=>({
      id:String(item.sourceTopicId||item.id||""),
      code:String(item.code||""),
      title:String(item.title||""),
      parentTopicId:"",
      kind:"approved-ktp",
      ktpSectionCode:String(section.code||""),
      ktpSectionTitle:String(section.title||"")
    })).filter(topic=>topic.id));
  }
  function getTopics(courseId){
    const result=[],cleared=isPlanClearedCourse(courseId);
    const course=window.MDK_DATA[courseId],builtins=cleared?getApprovedKtpTopics(courseId):getBuiltInTopics(courseId);
    const custom=(window.customContent.topics||[]).filter(t=>String(t.mdkId)===String(courseId)&&!t.sourceTopicId&&!t.ktpSectionCode&&(!cleared||t.planResetVersion===1));
    if(course&&!cleared)(course.sections||[]).forEach(section=>(section.topics||[]).forEach(topic=>result.push({id:topic.id,title:(topic.code||"")+" "+(topic.title||""),parentTopicId:"",kind:"builtin"})));
    if(cleared)builtins.forEach(topic=>result.push({id:topic.id,code:topic.code,title:(topic.code||"")+" "+(topic.title||""),parentTopicId:"",kind:"approved-ktp",ktpSectionCode:topic.ktpSectionCode,ktpSectionTitle:topic.ktpSectionTitle}));
    const byId=Object.create(null);custom.forEach(topic=>byId[String(topic.id)]=topic);builtins.forEach(topic=>byId[String(topic.id)]={id:topic.id,parentTopicId:""});
    function depth(topic){let n=0,p=topic.parentTopicId,seen={};while(p&&byId[String(p)]&&!seen[String(p)]&&n<8){seen[String(p)]=true;n++;p=byId[String(p)].parentTopicId;}return n;}
    custom.forEach(topic=>{const level=depth(topic),parent=topic.parentTopicId&&byId[String(topic.parentTopicId)];result.push({id:topic.id,code:topic.code,title:(level?"　".repeat(Math.min(level,4))+"↳ ":"")+(topic.code?topic.code+" ":"")+String(topic.title||""),parentTopicId:topic.parentTopicId||"",kind:topic.parentTopicId?"subtopic":"section",parentTitle:parent&&parent.title||""});});
    return result;
  }
  function getBuiltInTopics(courseId){
    const result=[];if(isPlanClearedCourse(courseId))return result;
    const course=window.MDK_DATA[courseId];
    if(course)(course.sections||[]).forEach(section=>(section.topics||[]).forEach(topic=>result.push(topic)));
    return result;
  }
  window.renderCourseEditorPage=function(){
    const app=document.getElementById("app");if(!app)return;
    if(!isTeacher()){app.innerHTML='<div class="module">Редактор доступен только преподавателю.</div>';return;}
    const ids=accessible();if(!ids.length){app.innerHTML='<div class="module">Администратор пока не назначил вам дисциплины.</div>';return;}
    const selected=canCourse(window.state.activeCourseId)?window.state.activeCourseId:ids[0];
    app.innerHTML='<a href="#/" class="backlink">← На главную</a>'+
      '<section class="hero"><h1>Редактор учебного курса</h1><p>Создание, просмотр, изменение и удаление учебных материалов. Изменения доступны только в назначенных дисциплинах.</p></section>'+
      '<div class="module"><label>Дисциплина</label><select id="editorCourse" class="self-input">'+ids.map(id=>'<option value="'+id+'" '+(id===selected?"selected":"")+'>'+esc(COURSE_LABELS[id])+'</option>').join("")+'</select></div>'+
      ''+
      '<div class="module"><h3>Добавить раздел или подраздел</h3><p style="color:var(--muted)">Раздел — самостоятельная тема верхнего уровня. Подраздел — вложенная тема внутри выбранного раздела. Уже созданные лекции при изменении структуры не удаляются.</p><label for="newTopicKind">Что добавить?</label><select id="newTopicKind" class="self-input" style="margin:6px 0"><option value="section">Новый раздел</option><option value="subtopic">Подраздел внутри раздела</option></select><input id="newTopicCode" class="self-input" placeholder="Код, например Раздел 2 / Тема 2.1" style="margin:8px 0"><input id="newTopicTitle" class="self-input" placeholder="Название раздела или подраздела" style="margin:8px 0"><label for="newTopicParent" style="display:block;margin:8px 0 4px">Родительский раздел</label><select id="newTopicParent" class="self-input" style="margin:4px 0 8px" disabled><option value="">Выберите раздел для подраздела</option></select><button class="btn" id="createTopicBtn">Добавить в структуру</button> <span id="topicStatus" aria-live="polite"></span></div>'+
      '<div class="module" id="topicHierarchyPanel"><h3>Структура дисциплины</h3><p style="font-size:12px;color:var(--muted)">Разделы и вложенные темы отображаются сразу. Подтема создаётся через поле «Родительская тема» выше.</p><div id="topicHierarchyTree"></div></div>'+
      '<div class="module"><h3>1а. Изменить основную тему</h3><p style="color:var(--muted)">Изменение кода и названия существующей темы без удаления исходных учебных материалов.</p><select id="mainTopicExisting" class="self-input"></select><input id="mainTopicCode" class="self-input" placeholder="Код темы" style="margin:8px 0"><input id="mainTopicTitle" class="self-input" placeholder="Название темы" style="margin:8px 0"><button class="btn" id="saveMainTopicBtn" type="button">Сохранить название основной темы</button> <span id="mainTopicStatus" aria-live="polite"></span></div>'+
      '<div class="module"><h3>2. Лекции</h3><p style="color:var(--muted)">Выберите существующую лекцию для изменения или создайте новую. Текст поддерживает простую HTML-разметку.</p>'+
      '<label>Тема</label><select id="lectureTopic" class="self-input"></select><label style="display:block;margin-top:8px">Существующая лекция</label><select id="lectureExisting" class="self-input"><option value="">— Новая лекция —</option></select>'+
      '<input id="lectureTitle" class="self-input" placeholder="Название лекции" style="margin:8px 0"><label for="lectureTargetGroups" style="display:block;margin-top:8px">Учебные группы, которым доступна лекция (необязательно)</label><input id="lectureTargetGroups" class="self-input" placeholder="Например: МДК-01; МДК-02 — пусто означает все группы" style="margin:6px 0"><p style="font-size:12px;color:var(--muted)">Укажите точные названия групп через точку с запятой. Ограничение проверяется сервером. Пустое поле оставляет лекцию доступной всем группам дисциплины.</p><div class="module" style="padding:10px;margin:8px 0"><b>Содержание лекции</b><p style="font-size:12px;color:var(--muted)">Сначала заполните текст и при необходимости добавьте домашнее задание. Презентации, фотографии и видео можно прикрепить напрямую с компьютера — без ссылок.</p><details id="lecturePhraseTemplates" style="margin:8px 0"><summary style="cursor:pointer;font-weight:600">Шаблоны заполнения по образцу КТП</summary><p style="font-size:12px;color:var(--muted);margin:6px 0">Формулировки взяты из структуры КТП и типовых разделов рабочей программы. Нажмите на заготовку — текст вставится в выбранное поле; его можно свободно изменить.</p><div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0"><button class="btn ghost phrase-insert" type="button" data-target="lectureBody" data-phrase="Содержание учебного материала:\n">Содержание материала</button><button class="btn ghost phrase-insert" type="button" data-target="lectureBody" data-phrase="Тема занятия: [название темы]\nОсновные вопросы:\n1. [первый вопрос]\n2. [второй вопрос]\n3. [третий вопрос]\n">Теоретическое занятие</button><button class="btn ghost phrase-insert" type="button" data-target="lectureBody" data-phrase="Практическое занятие № [номер]\nТема: [название работы]\nЦель работы: [что необходимо освоить или проверить].\nОборудование и материалы: [перечень].\nПорядок выполнения:\n1. Изучить задание и исходные данные.\n2. Выполнить работу в соответствии с инструкцией и требованиями безопасности.\n3. Зафиксировать результаты.\n4. Оформить отчёт и сформулировать вывод.\n">Практическое занятие</button><button class="btn ghost phrase-insert" type="button" data-target="lectureBody" data-phrase="Лабораторная работа № [номер]\nТема: [название].\nЦель: [цель исследования].\nОборудование: [перечень].\nХод работы:\n1. Подготовить оборудование и проверить исходные условия.\n2. Выполнить измерения или наблюдения.\n3. Занести результаты в таблицу.\n4. Проанализировать результаты и сделать вывод.\n">Лабораторная работа</button><button class="btn ghost phrase-insert" type="button" data-target="lectureBody" data-phrase="Самостоятельная работа:\nИзучить [раздел / параграф / материал], составить краткий конспект, ответить на контрольные вопросы и подготовить примеры по теме.\n">Самостоятельная работа</button><button class="btn ghost phrase-insert" type="button" data-target="lectureHomework" data-phrase="1. Повторить основные понятия и определения темы.\n2. Ответить на контрольные вопросы.\n3. Подготовить краткий вывод по изученному материалу.">Базовое ДЗ</button><button class="btn ghost phrase-insert" type="button" data-target="lectureHomework" data-phrase="Выполнить практическое задание по теме. Оформить ход работы, необходимые расчёты, результаты и вывод. Прикрепить отчёт или фотографии выполненной работы.">ДЗ к практике</button><button class="btn ghost phrase-insert" type="button" data-target="lectureHomework" data-phrase="Подготовить технологическую карту / схему / чертёж по теме занятия. Указать исходные данные, последовательность выполнения и контрольные параметры.">ДЗ: технологическая документация</button></div></details><label for="lectureBody">Текст лекции</label><textarea id="lectureBody" class="self-input" rows="12" placeholder="Текст лекции: заголовки, абзацы, таблицы, списки." style="margin:8px 0"></textarea><label for="lectureHomework">Домашнее задание к лекции</label><textarea id="lectureHomework" class="self-input" rows="3" placeholder="Что студенту выполнить после занятия…" style="margin:8px 0"></textarea></div><details class="module" style="padding:10px;margin:8px 0"><summary style="cursor:pointer;font-weight:600">Дополнительные настройки и файлы лекции</summary><div style="padding-top:10px"><div class="module" style="padding:10px;margin:8px 0"><b>📎 Файл непосредственно к этой лекции</b><p style="color:var(--muted);font-size:13px">Сначала сохраните лекцию. PDF, DOC и DOCX — до 3,5 МБ; выберите, куда сохранить документ. Видео MP4, WEBM и MOV — до 150 МБ; загружаются частями только в закрытое хранилище портала. Для совместимости рекомендуется MP4 (H.264 + AAC); воспроизведение зависит от кодеков браузера. ZIP, PDF, DOC, DOCX, PPT, PPTX, ODP, ZIP и фото JPG/PNG/WEBP — до 3,5 МБ каждый. Видео MP4/WEBM/MOV — до 150 МБ. Выбирайте файлы прямо с компьютера; ссылки не нужны.</p><label for="lectureFileStorage">Сохранить документ в</label><select id="lectureFileStorage" class="self-input"><option value="portal">Google Drive портала — защищённая папка</option></select><input id="lectureFileInput" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.odp,.zip,.jpg,.jpeg,.png,.webp,.mp4,.webm,.mov,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.oasis.opendocument.presentation,application/zip,image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" multiple class="self-input"><button class="btn ghost" id="uploadLectureFileBtn" type="button" style="margin-top:8px">Прикрепить файл к лекции</button> <span id="lectureFileStatus" aria-live="polite"></span></div></div></details>'+
      '<button class="btn" id="saveLectureBtn">Создать лекцию</button> <button class="btn ghost" id="resetLectureBtn" type="button">Очистить форму</button> <button class="btn ghost" id="deleteLectureBtn" type="button" disabled>Удалить полностью</button> <span id="lectureStatus" aria-live="polite"></span></div>'+
      '<div class="module" id="coursePlanPanel"><h3>Календарно-тематический план дисциплины</h3><p style="color:var(--muted)">Даты, часы теории и практики по всем лекциям дисциплины; общий итог и сводная таблица ниже.</p><button class="btn" id="exportKtpBtn" type="button">📄 Выгрузить полный КТП (CSV)</button><div id="coursePlanContent">Загрузка плана…</div></div><div class="module"><h3>2а. Файлы к теме</h3><p style="color:var(--muted)">PDF, DOC и DOCX до 3,5 МБ. Файлы выдаются только после проверки доступа студента к дисциплине и теме.</p><label>Хранилище для документов к темам и лекциям</label><select id="courseFileStorage" class="self-input"><option value="portal">Google Drive портала — защищённая папка</option></select><label>Тема</label><select id="courseFileTopic" class="self-input"></select><input id="courseFileTitle" class="self-input" placeholder="Название материала" style="margin:8px 0"><input id="courseFileInput" type="file" accept=".pdf,.doc,.docx" class="self-input"><button class="btn" id="uploadCourseFileBtn" type="button" style="margin-top:10px">Загрузить файл к теме</button> <span id="courseFileStatus" aria-live="polite"></span><div id="courseFileList" style="margin-top:12px"></div></div>'+
      '<div class="module"><h3>3. Дополнительные тесты</h3><p style="color:var(--muted)">Можно создавать тесты, загружать ранее сохранённые тесты для изменения, просматривать формулировки всех заданий и правильные ответы.</p>'+
      '<label>Тема</label><select id="testTopic" class="self-input"></select><label style="display:block;margin-top:8px">Существующий тест</label><select id="testExisting" class="self-input"><option value="">— Новый тест —</option></select>'+
      '<input id="testTitle" class="self-input" placeholder="Название теста" style="margin:8px 0"><div id="questionDrafts"></div>'+
      '<div class="module" style="padding:12px;margin:12px 0"><h4>Добавить / изменить вопрос</h4><textarea id="qText" class="self-input" rows="2" placeholder="Текст вопроса"></textarea><div id="ceQuestionImagePanel"></div>'+
      '<input id="qA" class="self-input" placeholder="Вариант А" style="margin-top:6px"><input id="qB" class="self-input" placeholder="Вариант Б" style="margin-top:6px"><input id="qC" class="self-input" placeholder="Вариант В" style="margin-top:6px"><input id="qD" class="self-input" placeholder="Вариант Г" style="margin-top:6px">'+
      '<label>Правильный ответ</label><select id="qCorrect" class="self-input"><option value="0">А</option><option value="1">Б</option><option value="2">В</option><option value="3">Г</option></select>'+
      '<button class="btn ghost" id="addQuestionBtn" style="margin-top:10px">Добавить вопрос в тест</button> <button class="btn ghost" id="cancelQuestionEditBtn" type="button">Отмена изменения вопроса</button></div>'+
      '<button class="btn" id="saveTestBtn">Создать тест</button> <button class="btn ghost" id="resetTestBtn" type="button">Новый тест</button> <button class="btn ghost" id="deleteTestBtn" type="button" disabled>Удалить выбранный тест</button> <button class="btn ghost" id="previewTestBtn" type="button">Просмотреть задания и ответы</button> <span id="testStatus" aria-live="polite"></span><div id="testPreview" style="margin-top:12px"></div></div>'+
      '<div class="module" id="selectiveCleanupPanel"><h3>Выборочная очистка материалов</h3><p style="color:var(--muted)">Отметьте лишние дополнительные лекции, добавленные разделы/подтемы или изменения названий встроенных тем. Встроенные темы курса, тесты, экзамены, карточки и результаты студентов здесь не удаляются.</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><button class="btn ghost" id="cleanupRefreshBtn" type="button">Обновить список</button><button class="btn ghost" id="removeMastercamLecturesBtn" type="button" style="border-color:#b44;color:#e77">Очистить темы и лекции Mastercam</button><button class="btn ghost" id="cleanupSelectAllBtn" type="button">Выбрать всё в списке</button><button class="btn ghost" id="cleanupClearBtn" type="button">Снять выбор</button><button class="btn" id="cleanupDeleteBtn" type="button">Удалить отмеченное</button></div><div id="cleanupStatus" aria-live="polite"></div><div id="cleanupItems">Загрузка списка…</div></div>'+
      '<div class="module" id="visualExamBankEditor"><h3>4. Редактор основных экзаменов</h3><p style="color:var(--muted)">Редактируйте вопросы через форму, без ручного JSON. При сохранении сервер проверяет структуру и создаёт резервную копию предыдущего банка.</p><label>Банк вопросов</label><select id="examBankId" class="self-input"><option value="exam_primary">Основной экзамен · exam_primary</option><option value="exam_extra">Дополнительный экзамен · exam_extra</option><option value="mdk_extra">Дополнительный банк · mdk_extra</option></select><div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><button class="btn ghost" id="loadExamBankBtn" type="button">Загрузить текущий банк</button><button class="btn" id="saveExamBankBtn" type="button">Сохранить банк с резервной копией</button><button class="btn ghost" id="addExamQuestionBtn" type="button">+ Новое задание</button></div><div id="examBankStatus" aria-live="polite"></div><section class="module" style="padding:12px;margin:10px 0" id="examFilesPanel"><h4>Файлы к экзамену</h4><p style="font-size:12px;color:var(--muted)">Прикрепите методические материалы и документы к выбранному экзаменационному банку. PDF, DOC, DOCX — до 3,5 МБ каждый.</p><label>Выбрать документ<input id="examFileInput" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></label> <button class="btn ghost" id="uploadExamFileBtn" type="button">Загрузить файл</button><span id="examFileStatus" aria-live="polite"></span><div id="examFilesList" style="display:grid;gap:6px;margin-top:10px"></div></section><div id="examBankQuestionList" style="display:grid;gap:8px;margin:12px 0"></div><div class="module" id="examQuestionForm" style="padding:14px;margin-top:12px"><h4 id="examQuestionFormTitle">Новое задание</h4><label>Формулировка вопроса</label><textarea id="examQuestionText" class="self-input" rows="3" maxlength="5000" placeholder="Введите формулировку задания"></textarea><label style="display:block;margin-top:10px">Тип задания</label><select id="examQuestionType" class="self-input"><option value="mc">Один правильный ответ</option><option value="multi">Несколько правильных ответов</option><option value="true_false">Верно / неверно</option><option value="numeric">Числовой ответ</option><option value="short_text">Краткий текстовый ответ</option><option value="order">Последовательность</option><option value="matching">Соответствие</option></select><label id="examQuestionOptionsLabel" style="display:block;margin-top:10px">Варианты ответа — каждый с новой строки</label><textarea id="examQuestionOptions" class="self-input" rows="4" placeholder="Вариант А&#10;Вариант Б&#10;Вариант В&#10;Вариант Г"></textarea><label id="examQuestionCorrectLabel" style="display:block;margin-top:10px">Номер правильного варианта (с 1)</label><input id="examQuestionCorrect" class="self-input" type="text" placeholder="Например: 2"><label id="examQuestionExtraLabel" style="display:block;margin-top:10px">Дополнительные данные</label><textarea id="examQuestionExtra" class="self-input" rows="4" placeholder="Для последовательности — по одному элементу на строку; для соответствия — левая часть | правая часть"></textarea><label id="examQuestionToleranceLabel" style="display:block;margin-top:10px">Допустимая погрешность</label><input id="examQuestionTolerance" class="self-input" type="number" min="0" step="any" value="0.01"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" id="saveExamQuestionBtn" type="button">Добавить задание</button><button class="btn ghost" id="cancelExamQuestionBtn" type="button">Очистить форму</button><button class="btn ghost" id="previewExamQuestionBtn" type="button">Предпросмотр для студента</button></div><div id="examQuestionPreview" style="margin-top:12px"></div></div></div>'+
      '<div class="module"><h3>5. Сохранённые материалы темы</h3><p style="color:var(--muted)">Список обновляется после сохранения. Выберите тему выше, чтобы увидеть её лекции и тесты.</p><div id="savedMaterials">Загрузка материалов…</div></div>';
    // Keep the course structure and KTP as separate work panels.
    // The extra curriculum wrapper duplicated the editor's purpose.
    const coursePickerModule=app.querySelector("#editorCourse")&&app.querySelector("#editorCourse").closest(".module");
    const hierarchyPanel=document.getElementById("topicHierarchyPanel"),planPanel=document.getElementById("coursePlanPanel");
    if(coursePickerModule){
      let anchor=coursePickerModule;
      if(hierarchyPanel){anchor.insertAdjacentElement("afterend",hierarchyPanel);anchor=hierarchyPanel;}
      if(planPanel)anchor.insertAdjacentElement("afterend",planPanel);
    }
    const topicCreationInput=document.getElementById("newTopicCode");
    if(topicCreationInput&&topicCreationInput.closest(".module"))topicCreationInput.closest(".module").id="topicCreationPanel";
    const lectureEditorInput=document.getElementById("lectureTitle");
    if(lectureEditorInput&&lectureEditorInput.closest(".module"))lectureEditorInput.closest(".module").id="lectureEditorPanel";
    const courseSel=document.getElementById("editorCourse"),topicSel=document.getElementById("lectureTopic"),fileTopicSel=document.getElementById("courseFileTopic"),testSel=document.getElementById("testTopic"),mainTopicSel=document.getElementById("mainTopicExisting"),examBankSel=document.getElementById("examBankId");
    const storageSel=document.getElementById("courseFileStorage"),lectureStorageSel=document.getElementById("lectureFileStorage");
    if((storageSel||lectureStorageSel)&&window.API.getTeacherCloudStorage){
      window.API.getTeacherCloudStorage().then(function(result){
        if(!result||!result.success||!result.providers)return;
        [["google","Google Drive"],["yandex","Яндекс Диск"],["onedrive","OneDrive"],["dropbox","Dropbox"]].forEach(function(pair){
          const provider=result.providers[pair[0]];
          if(provider&&provider.connected){[storageSel,lectureStorageSel].filter(Boolean).forEach(function(select){if(select.querySelector('option[value="'+pair[0]+'"]'))return;const option=document.createElement("option");option.value=pair[0];option.textContent=pair[1]+" — личное облако";select.appendChild(option);});}
        });
      }).catch(function(){});
    }
    let lectureId="",testId="",draft=[],editingQuestion=-1,builtInLectureIndex=null;
    const $=id=>document.getElementById(id);
    function refreshContent(done){
      const pageToken=$("editorCourse");
      if(window.loadGlobalCustomContent)window.loadGlobalCustomContent(function(loadSucceeded){
        // Ignore a stale callback after route change or a newer editor instance.
        if(!pageToken||document.getElementById("editorCourse")!==pageToken)return;
        // Reload the topic selectors from the fresh server snapshot as well as the material lists.
        // Previously only the lecture/test lists were redrawn, so newly created custom topics
        // stayed absent from the selectors until a full page reload.
        const selectedTopic=topicSel.value,selectedFileTopic=fileTopicSel.value,selectedTestTopic=testSel.value;
        fillTopics();
        if(Array.from(topicSel.options).some(option=>option.value===selectedTopic))topicSel.value=selectedTopic;
        if(Array.from(fileTopicSel.options).some(option=>option.value===selectedFileTopic))fileTopicSel.value=selectedFileTopic;
        if(Array.from(testSel.options).some(option=>option.value===selectedTestTopic))testSel.value=selectedTestTopic;
        renderSaved();renderCleanupItems();if(done)done(loadSucceeded===true);
      });else{renderSaved();renderCleanupItems();if(done)done(true);}
    }
    // A successful save response is authoritative. Keep the newly saved lecture
    // visible in this editor even when the subsequent getCustomContent refresh
    // fails or temporarily returns an older snapshot.
    function upsertLectureInEditor(payload){
      window.customContent=window.customContent||{};
      const list=Array.isArray(window.customContent.lectures)?window.customContent.lectures:[];
      const saved=Object.assign({},payload,{
        id:String(payload.id),mdkId:String(payload.mdkId),courseId:String(payload.mdkId),
        topicId:String(payload.topicId),type:"lecture",title:String(payload.title||"")
      });
      const index=list.findIndex(function(item){return String(item.id)===saved.id;});
      if(index>=0)list[index]=Object.assign({},list[index],saved);else list.push(saved);
      window.customContent.lectures=list;
    }
    function renderCleanupItems(){
       const host=$("cleanupItems");if(!host)return;
       const courseId=courseSel.value,items=[];
       (window.customContent.lectures||[]).filter(x=>String(x.mdkId)===String(courseId)).forEach(x=>{
         if(x.isBuiltInOverride===true)items.push({id:x.id,kind:"lectureOverride",title:"Сбросить изменения встроенной лекции: "+(x.title||x.sourceLectureCode||"Без названия"),detail:"Встроенная лекция восстановится из исходной версии."});
         else items.push({id:x.id,kind:"lecture",title:"Дополнительная лекция: "+(x.title||"Без названия"),detail:"Лекция и связанные с ней вложения будут удалены."});
       });
       (window.customContent.topics||[]).filter(x=>String(x.mdkId)===String(courseId)&&(!isPlanClearedCourse(courseId)||x.planResetVersion===1)).forEach(x=>{
         if(x.sourceTopicId)items.push({id:x.id,kind:"topicOverride",title:"Сбросить переименование встроенной темы: "+(x.code?x.code+" ":"")+(x.title||x.sourceTopicId),detail:"Вернётся исходное название темы."});
         else items.push({id:x.id,kind:"topic",title:"Удалить добавленный раздел/подтему: "+(x.code?x.code+" ":"")+(x.title||"Без названия"),detail:"Удалится только добавленная запись структуры, не встроенные темы курса."});
       });
       if(!items.length){host.innerHTML='<p>Дополнительных лекций, разделов и переименований для этой дисциплины не найдено.</p>';return;}
       host.innerHTML=items.map(x=>'<label style="display:flex;gap:9px;align-items:flex-start;padding:9px;border-top:1px solid var(--border);cursor:pointer"><input type="checkbox" class="cleanup-item-check" data-id="'+esc(x.id)+'" data-kind="'+esc(x.kind)+'" style="margin-top:4px"><span><b>'+esc(x.title)+'</b><br><small style="color:var(--muted)">'+esc(x.detail)+'</small></span></label>').join("");
       host.dataset.count=String(items.length);
     }
     function topics(){return getTopics(courseSel.value);}
    function records(type,topicId){const key=type==="lecture"?"lectures":type==="file"?"files":"tests";return (window.customContent[key]||[]).filter(x=>String(x.mdkId)===String(courseSel.value)&&String(x.topicId)===String(topicId));}
    function loadMainTopic(){
      const mainTopics=isPlanClearedCourse(courseSel.value)?getApprovedKtpTopics(courseSel.value):getBuiltInTopics(courseSel.value);
      const topic=mainTopics.find(x=>String(x.id)===String(mainTopicSel.value));
      const override=(window.customContent.topics||[]).find(x=>x.mdkId===courseSel.value&&String(x.sourceTopicId||"")===String(mainTopicSel.value));
      $("mainTopicCode").value=override&&override.code||topic&&topic.code||"";
      $("mainTopicTitle").value=override&&override.title||topic&&topic.title||"";
    }
    function getBuiltInTopic(topicId){return getBuiltInTopics(courseSel.value).find(x=>String(x.id)===String(topicId));}
    function getBuiltInLectures(topic){return topic?(Array.isArray(topic.__originalLectures)?topic.__originalLectures:(topic.lectures||[])):[];}
    function getKtpMainLectureId(topicId){return "lec-ktp-main-"+courseSel.value+"-"+String(topicId||"").replace(/[^A-Za-z0-9._-]/g,"-");}
    if(isAdmin()&&$("bulkHideBuiltInLectures")){
      $("bulkHideBuiltInLectures").onclick=async function(){
        const button=this,status=$("bulkLectureCleanupStatus"),details=$("bulkLectureCleanupDetails");
        if(button.disabled)return;
        button.disabled=true;
        status.textContent="Обновляем список уже скрытых лекций…";
        try{
          // Refresh server state first: a previous timed-out save may already have committed.
          if(window.loadGlobalCustomContent)await new Promise(function(resolve){window.loadGlobalCustomContent(resolve);});
          const targets=[];
          const included=allIds.filter(id=>id!=="ENB"&&id!=="ENT"&&id!=="MCAM");
          included.forEach(function(courseId){
            const course=window.MDK_DATA&&window.MDK_DATA[courseId];if(!course)return;
            (course.sections||[]).forEach(function(section){
              (section.topics||[]).forEach(function(topic){
                const rows=(window.customContent&&window.customContent.lectures||[]).filter(function(x){return String(x.mdkId)===String(courseId)&&String(x.topicId)===String(topic.id)&&x.isBuiltInOverride===true;});
                getBuiltInLectures(topic).forEach(function(base){
                  const existing=rows.find(function(x){return String(x.sourceLectureCode||"")===String(base.code||"");});
                  if(!existing||existing.hidden!==true)targets.push({courseId:courseId,topicId:topic.id,base:base,existing:existing||null});
                });
              });
            });
          });
          const counts={};targets.forEach(function(x){counts[x.courseId]=(counts[x.courseId]||0)+1;});
          details.textContent=targets.length?("К обработке: "+targets.length+" встроенных лекций. "+Object.keys(counts).map(function(id){return (COURSE_LABELS[id]||id)+": "+counts[id];}).join(" · ")):"Новых действий нет: все найденные встроенные лекции уже скрыты.";
          if(!targets.length){status.textContent="Все встроенные лекции уже скрыты.";return;}
          if(!confirm("Скрыть "+targets.length+" оставшихся встроенных лекций во всех дисциплинах, кроме английского и Mastercam? Тесты, экзамены и практические задания сохранятся. Дополнительные лекции преподавателей не затрагиваются. Операцию можно отменить.")){status.textContent="Операция отменена.";return;}
          let done=0,failed=[];
          for(let i=0;i<targets.length;i++){
            const item=targets[i],base=item.base,old=item.existing;
            const id=old&&old.id||("lec-override-"+item.courseId+"-"+item.topicId+"-"+String(base.code||"lecture").replace(/[^A-Za-z0-9._-]/g,"-"));
            const payload={id:id,mdkId:item.courseId,topicId:item.topicId,type:"lecture",title:old&&old.title||base.title||"Лекция",code:base.code,content:old&&old.content||base.content||"",homework:old&&old.homework||"",targetGroups:old&&old.targetGroups||[],isBuiltInOverride:true,sourceLectureCode:base.code,hidden:true};
            let saved=false,lastError=null;
            // One write at a time; retry only lock contention, using the same stable ID.
            for(let attempt=0;attempt<4&&!saved;attempt++){
              try{
                const result=await window.API.saveCustomContent(payload);
                if(!result||!result.success)throw new Error(result&&result.error||"Ошибка сохранения");
                saved=true;
              }catch(error){
                lastError=error;
                const message=String(error&&error.message||error);
                if(!/блокировк|lock.{0,30}(timeout|timed out)|timeout.{0,30}lock/i.test(message)||attempt===3)break;
                const wait=1200*Math.pow(2,attempt);
                status.textContent="Ожидаем освобождения блокировки: "+(i+1)+"/"+targets.length+"…";
                await new Promise(function(resolve){setTimeout(resolve,wait);});
              }
            }
            if(saved)done++;
            else failed.push({courseId:item.courseId,topicId:item.topicId,code:base.code,error:lastError&&lastError.message||String(lastError||"Ошибка")});
            status.textContent="Обработано "+(i+1)+" из "+targets.length+" · скрыто "+done+" · ошибок "+failed.length;
            details.textContent="Последовательно, без параллельных записей. Успешно: "+done+" · ошибок: "+failed.length;
          }
          if(window.loadGlobalCustomContent)await new Promise(function(resolve){window.loadGlobalCustomContent(resolve);});
          status.textContent="Завершено: скрыто "+done+" из "+targets.length+" оставшихся встроенных лекций.";
          if(failed.length){
            const shown=failed.slice(0,12).map(function(x){return (COURSE_LABELS[x.courseId]||x.courseId)+" / "+x.code+": "+x.error;}).join(" · ");
            details.textContent="Не удалось скрыть "+failed.length+" лекций: "+shown+(failed.length>12?" · … и ещё "+(failed.length-12):"")+". Можно запустить операцию повторно: уже скрытые элементы будут пропущены.";
          }else details.textContent="Все найденные встроенные лекции скрыты. Английский, Mastercam и дополнительные материалы преподавателей не затронуты.";
        }catch(error){
          status.textContent="Не удалось обновить список: "+(error&&error.message||String(error));
        }finally{button.disabled=false;}
      };
    }
    if(isAdmin()&&$("bulkHideMastercamLectures")){
      $("bulkHideMastercamLectures").onclick=async function(){
        const button=this,status=$("mastercamCleanupStatus"),details=$("mastercamCleanupDetails");
        const course=window.MDK_DATA&&window.MDK_DATA.MCAM;
        if(!course){status.textContent="Данные Mastercam не загружены.";return;}
        // Keep only the separate practical-video section. The overview section
        // also contains legacy built-in lessons (for example 1.3), so it must
        // not be exempted as a whole. Teacher-added lessons are preserved below.
        const keepSection=function(section){
          const id=String(section.id||"").toLowerCase(),title=String(section.title||"").trim().toLowerCase();
          return id==="mc-practicals"||title==="практические уроки 1–5"||title==="практические уроки 1-5";
        };
        const keepTitles=["урок 1 интерфейс и макет mastercam","урок 2 настройка вашей части"];
        const targets=[];
        (course.sections||[]).forEach(function(section){
          if(keepSection(section))return;
          (section.topics||[]).forEach(function(topic){
            const topicTitle=String(topic.title||"").trim().toLowerCase();
            if(keepTitles.indexOf(topicTitle)>=0)return;
            const rows=(window.customContent&&window.customContent.lectures||[]).filter(function(x){
              return String(x.mdkId)==="MCAM"&&String(x.topicId)===String(topic.id)&&x.isBuiltInOverride===true;
            });
            getBuiltInLectures(topic).forEach(function(base){
              const lectureTitle=String(base.title||"").trim().toLowerCase();
              if(keepTitles.indexOf(lectureTitle)>=0)return;
              const existing=rows.find(function(x){return String(x.sourceLectureCode||"")===String(base.code||"");});
              if(!existing||existing.hidden!==true)targets.push({topicId:topic.id,topicTitle:topic.title,sectionTitle:section.title,base:base,existing:existing||null});
            });
          });
        });
        const bySection={};targets.forEach(function(x){const key=x.sectionTitle||"Без раздела";bySection[key]=(bySection[key]||0)+1;});
        details.textContent=targets.length?("Будет скрыто встроенных лекций: "+targets.length+". "+Object.keys(bySection).map(function(k){return k+": "+bySection[k];}).join(" · ")):"Нечего скрывать: все лишние встроенные лекции уже скрыты.";
        if(!targets.length)return;
        if(!confirm("Скрыть "+targets.length+" встроенных лекций Mastercam вне раздела «Обзор интерфейса и Настройка»? Раздел «Практические уроки 1–5» и уроки «Урок 1 Интерфейс и макет Mastercam» / «Урок 2 Настройка вашей части» сохраняются. Тесты, экзамены, практические задания и дополнительные лекции преподавателей не удаляются. Скрытие обратимо."))return;
        button.disabled=true;let done=0,failed=[];
        for(let i=0;i<targets.length;i+=3){
          const batch=targets.slice(i,i+3);
          const results=await Promise.all(batch.map(async function(item){
            const base=item.base,old=item.existing;
            const id=old&&old.id||("lec-override-MCAM-"+item.topicId+"-"+String(base.code||"lecture").replace(/[^A-Za-z0-9._-]/g,"-"));
            try{
              const result=await window.API.saveCustomContent({id:id,mdkId:"MCAM",topicId:item.topicId,type:"lecture",title:old&&old.title||base.title||"Лекция",code:base.code,content:old&&old.content||base.content||"",homework:old&&old.homework||"",targetGroups:old&&old.targetGroups||[],isBuiltInOverride:true,sourceLectureCode:base.code,hidden:true});
              if(!result||!result.success)throw new Error(result&&result.error||"Ошибка сохранения");
              return {ok:true};
            }catch(error){return {ok:false,topicTitle:item.topicTitle,code:base.code,error:error.message||String(error)};}
          }));
          results.forEach(function(result){if(result.ok)done++;else failed.push(result);});
          status.textContent="Обработано "+done+" из "+targets.length+"…";
          details.textContent="Успешно: "+done+" · Ошибок: "+failed.length;
        }
        button.disabled=false;
        status.textContent="Завершено: скрыто "+done+" из "+targets.length+" встроенных лекций Mastercam.";
        if(failed.length)details.textContent="Ошибки: "+failed.slice(0,8).map(function(x){return x.topicTitle+" / "+x.code+": "+x.error;}).join(" · ");
        if(window.loadGlobalCustomContent)await new Promise(function(resolve){window.loadGlobalCustomContent(resolve);});
      };
    }
    if(isAdmin()&&$("bulkDeleteTeacherLectures")){
      $("bulkDeleteTeacherLectures").onclick=async function(){
        const button=this,status=$("bulkDeleteTeacherLecturesStatus"),details=$("bulkDeleteTeacherLecturesDetails");
        if(button.disabled)return;
        button.disabled=true;status.textContent="Обновляем список лекций…";
        try{
          if(window.loadGlobalCustomContent)await new Promise(function(resolve){window.loadGlobalCustomContent(resolve);});
          const excluded=["MCAM","ENB","ENT"];
          const targets=(window.customContent&&window.customContent.lectures||[]).filter(function(item){
            const courseId=String(item.mdkId||"");
            return allIds.indexOf(courseId)>=0&&excluded.indexOf(courseId)<0;
          });
          const counts={};targets.forEach(function(item){const id=String(item.mdkId);counts[id]=(counts[id]||0)+1;});
          details.textContent=targets.length
            ?"Найдено "+targets.length+" записей лекций. "+Object.keys(counts).map(function(id){return (COURSE_LABELS[id]||id)+": "+counts[id];}).join(" · ")
            :"Дополнительных лекций в остальных дисциплинах не найдено.";
          if(!targets.length){status.textContent="Удалять нечего.";return;}
          if(!confirm("Полностью удалить "+targets.length+" дополнительных лекций во всех дисциплинах, кроме Mastercam и английского? Вместе с ними будут удалены прикреплённые к лекциям файлы/видео и связанные записи КТП. Тесты, экзамены, банки вопросов, практические задания, самостоятельные работы, оценки и результаты студентов останутся. Операция необратима.")){
            status.textContent="Операция отменена.";return;
          }
          let done=0,plansDeleted=0,failed=[];
          for(let i=0;i<targets.length;i++){
            const item=targets[i],courseId=String(item.mdkId),id=String(item.id);
            try{
              let result=null,lastError=null;
              for(let attempt=0;attempt<3;attempt++){
                try{
                  result=await window.API.deleteCustomContent(id,courseId);
                  if(!result||!result.success)throw new Error(result&&result.error||"Сервер не подтвердил удаление.");
                  lastError=null;break;
                }catch(error){
                  lastError=error;
                  if(!/блокировк|lock.{0,30}(timeout|timed out)|timeout.{0,30}lock/i.test(String(error&&error.message||error))||attempt===2)break;
                  await new Promise(function(resolve){setTimeout(resolve,1000*Math.pow(2,attempt));});
                }
              }
              if(lastError)throw lastError;
              const linked=(window.customContent.lessonPlans||[]).filter(function(plan){
                return String(plan.mdkId)===courseId&&String(plan.lectureId||"")===id;
              });
              for(const plan of linked){
                const planResult=await window.API.deleteCustomContent(plan.id,courseId);
                if(!planResult||!planResult.success)throw new Error("Лекция удалена, но не удалена связанная запись КТП "+plan.id);
                plansDeleted++;
              }
              done++;
            }catch(error){failed.push({courseId:courseId,id:id,title:item.title||"",error:String(error&&error.message||error)});}
            status.textContent="Обработано "+(i+1)+" из "+targets.length+" · удалено "+done+" · ошибок "+failed.length;
            details.textContent="Последовательное удаление с очисткой файлов и связанных записей КТП. Удалено записей КТП: "+plansDeleted;
          }
          if(window.loadGlobalCustomContent)await new Promise(function(resolve){window.loadGlobalCustomContent(resolve);});
          status.textContent="Завершено: удалено "+done+" из "+targets.length+" лекций.";
          details.textContent="Удалено связанных записей КТП: "+plansDeleted+". "+(failed.length?"Не удалось обработать "+failed.length+" лекций: "+failed.slice(0,10).map(function(x){return (COURSE_LABELS[x.courseId]||x.courseId)+" / "+x.title+" ("+x.id+"): "+x.error;}).join(" · ")+(failed.length>10?" · … и ещё "+(failed.length-10):""):"Ошибок нет.");
        }catch(error){
          status.textContent="Не удалось обновить список: "+String(error&&error.message||error);
        }finally{button.disabled=false;}
      };
    }
    let editingTopicId="";
    let examBankRows=[],editingExamQuestion=-1;
    function examTypeFields(){
      const type=$("examQuestionType").value,isChoice=type==="mc"||type==="multi",isTF=type==="true_false",isNumeric=type==="numeric",isText=type==="short_text",isOrder=type==="order",isMatch=type==="matching";
      $("examQuestionOptionsLabel").hidden=!isChoice;$("examQuestionOptions").hidden=!isChoice;
      $("examQuestionCorrectLabel").hidden=!(isChoice||isTF||isNumeric||isText);$("examQuestionCorrect").hidden=!(isChoice||isTF||isNumeric||isText);
      $("examQuestionExtraLabel").hidden=!(isOrder||isMatch);$("examQuestionExtra").hidden=!(isOrder||isMatch);
      $("examQuestionToleranceLabel").hidden=!isNumeric;$("examQuestionTolerance").hidden=!isNumeric;
      $("examQuestionCorrectLabel").textContent=isTF?"Правильный ответ (1 — верно, 2 — неверно)":isNumeric?"Эталонное число":isText?"Эталонный текстовый ответ":"Номер правильного варианта (с 1; для нескольких — через запятую)";
      $("examQuestionExtraLabel").textContent=isMatch?"Пары соответствия — каждая строка: левая часть | правая часть":"Элементы правильной последовательности — каждый с новой строки";
      $("examQuestionExtra").placeholder=isMatch?"Понятие 1 | Определение 1\nПонятие 2 | Определение 2":"Первый этап\nВторой этап\nТретий этап";
    }
    function drawExamBankRows(){
      const list=$("examBankQuestionList");
      if(!examBankRows.length){list.innerHTML='<p style="color:var(--muted)">Банк пуст. Добавьте первое задание.</p>';return;}
      const labels={mc:"Один ответ",single:"Один ответ",multi:"Несколько ответов",true_false:"Верно / неверно",tf:"Верно / неверно",numeric:"Числовой ответ",num:"Числовой ответ",order:"Последовательность",ordering:"Последовательность",matching:"Соответствие",match:"Соответствие"};
      list.innerHTML=examBankRows.map(function(row,index){const q=row.question||{},type=String(q.type||"mc").toLowerCase();return '<article class="module" style="padding:12px;margin:0;display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:180px"><b>'+(index+1)+'. '+esc(q.q||q.question||"Без формулировки")+'</b><div style="font-size:12px;color:var(--muted);margin-top:4px">'+esc(labels[type]||type)+' · ID: '+esc(row.questionId)+'</div></div><button class="btn ghost" type="button" data-exam-edit="'+index+'">Изменить</button><button class="btn ghost" type="button" data-exam-remove="'+index+'">Удалить</button></article>';}).join("");
      list.querySelectorAll("[data-exam-edit]").forEach(function(button){button.onclick=function(){editExamQuestion(Number(button.getAttribute("data-exam-edit")));};});
      list.querySelectorAll("[data-exam-remove]").forEach(function(button){button.onclick=function(){const index=Number(button.getAttribute("data-exam-remove"));if(!confirm("Удалить задание №"+(index+1)+" из текущего черновика?"))return;examBankRows.splice(index,1);if(editingExamQuestion===index)resetExamQuestionForm();else if(editingExamQuestion>index)editingExamQuestion--;drawExamBankRows();};});
    }
    function resetExamQuestionForm(){editingExamQuestion=-1;$("examQuestionFormTitle").textContent="Новое задание";$("examQuestionText").value="";$("examQuestionType").value="mc";$("examQuestionOptions").value="";$("examQuestionCorrect").value="1";$("examQuestionExtra").value="";$("examQuestionTolerance").value="0.01";$("saveExamQuestionBtn").textContent="Добавить задание";examTypeFields();}
    function editExamQuestion(index){
      const row=examBankRows[index];if(!row)return;const q=row.question||{},type=String(q.type||"mc").toLowerCase();
      editingExamQuestion=index;$("examQuestionFormTitle").textContent="Изменение задания №"+(index+1);$("examQuestionText").value=q.q||q.question||"";
      $("examQuestionType").value=["single","single_select","choice"].includes(type)?"mc":type==="tf"?"true_false":type==="num"||type==="number"?"numeric":type==="ordering"?"order":type==="match"?"matching":type==="text"?"short_text":type;
      $("examQuestionOptions").value=(q.options||[]).join("\n");
      const expected=q.correctAnswers!==undefined?q.correctAnswers:(q.correct!==undefined?q.correct:(q.correctAnswer!==undefined?q.correctAnswer:q.answer));
      const optionIndex=function(value){if(typeof value==="number"&&Number.isFinite(value))return value;const found=(q.options||[]).indexOf(value);return found>=0?found:Number(value);};
      $("examQuestionCorrect").value=Array.isArray(expected)?expected.map(x=>optionIndex(x)+1).join(", "):type==="true_false"||type==="tf"?String(typeof expected==="boolean"?(expected?1:2):Number(expected)+1):type==="numeric"||type==="num"||type==="number"||type==="short_text"||type==="text"?String(expected===undefined?"":expected):String(expected===undefined?"":optionIndex(expected)+1);
      $("examQuestionExtra").value=type==="order"||type==="ordering"?(q.correctOrder||q.items||[]).join("\n"):type==="matching"||type==="match"?(q.pairs||[]).map(p=>String(p.left||"")+" | "+String(p.right||"")).join("\n"):"";
      $("examQuestionTolerance").value=String(q.tolerance===undefined?0.01:q.tolerance);$("saveExamQuestionBtn").textContent="Сохранить задание";examTypeFields();
    }
    function collectExamQuestion(){
      const text=$("examQuestionText").value.trim(),type=$("examQuestionType").value,raw=$("examQuestionCorrect").value.trim(),options=$("examQuestionOptions").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),extra=$("examQuestionExtra").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
      if(!text)throw new Error("Введите формулировку задания.");
      const q={q:text,type:type};
      if(type==="mc"||type==="multi"){
        if(options.length<2)throw new Error("Добавьте не менее двух вариантов ответа.");
        const indexes=raw.split(/[,;\s]+/).filter(Boolean).map(x=>Number(x)-1);
        if(!indexes.length||indexes.some(x=>!Number.isInteger(x)||x<0||x>=options.length))throw new Error("Укажите правильный номер варианта из списка.");
        q.options=options;if(type==="multi"){q.correct=indexes;q.correctAnswers=indexes;}else{if(indexes.length!==1)throw new Error("Для вопроса с одним ответом укажите только один номер.");q.correct=indexes[0];}
      }else if(type==="true_false"){const index=Number(raw)-1;if(index!==0&&index!==1)throw new Error("Для «Верно / неверно» введите 1 или 2.");q.options=["Верно","Неверно"];q.correct=index;
      }else if(type==="numeric"){const target=Number(raw.replace(",",".")),tolerance=Number($("examQuestionTolerance").value);if(!raw||!Number.isFinite(target)||!Number.isFinite(tolerance)||tolerance<0)throw new Error("Проверьте эталонное число и допустимую погрешность.");q.correctAnswer=raw.replace(",",".");q.tolerance=tolerance;
      }else if(type==="short_text"){if(!raw)throw new Error("Введите эталонный текстовый ответ.");q.correctAnswer=raw;
      }else if(type==="order"){if(extra.length<2)throw new Error("Для последовательности добавьте не менее двух этапов.");q.items=extra.slice();q.correctOrder=extra.slice();
      }else if(type==="matching"){const pairs=extra.map(line=>line.split("|").map(part=>part.trim())).filter(parts=>parts.length===2&&parts[0]&&parts[1]).map(parts=>({left:parts[0],right:parts[1]}));if(pairs.length<2||pairs.length!==extra.length)throw new Error("Добавьте не менее двух корректных пар в формате «левая часть | правая часть».");q.pairs=pairs;}
      return q;
    }
    function previewExamQuestion(){
      try{
        const q=collectExamQuestion(),type=q.type;
        let html='<section class="module" style="padding:14px;margin:0"><div style="font-size:12px;color:var(--muted)">Предпросмотр студенческого задания</div><h4 style="margin:8px 0">'+esc(q.q)+'</h4>';
        if(type==="mc"||type==="multi"||type==="true_false"){
          html+=(q.options||[]).map(function(option){return '<label style="display:flex;gap:9px;align-items:center;padding:8px;border:1px solid var(--border);border-radius:8px;margin:6px 0"><input type="'+(type==="multi"?"checkbox":"radio")+'" disabled><span>'+esc(option)+'</span></label>';}).join("");
        }else if(type==="numeric"){
          html+='<input class="self-input" disabled placeholder="Введите числовой ответ">';
        }else if(type==="short_text"){
          html+='<textarea class="self-input" rows="3" disabled placeholder="Введите краткий ответ"></textarea>';
        }else if(type==="order"){
          html+='<p>Расположите элементы в правильной последовательности</p><ol>'+q.items.slice().sort(function(){return Math.random()-.5;}).map(function(item){return '<li>'+esc(item)+'</li>';}).join("")+'</ol>';
        }else if(type==="matching"){
          const right=q.pairs.map(function(pair){return pair.right;}).sort(function(){return Math.random()-.5;});
          html+='<p>Сопоставьте элементы</p>'+q.pairs.map(function(pair){return '<div style="display:flex;gap:10px;align-items:center;margin:7px 0"><span style="flex:1">'+esc(pair.left)+'</span><select class="self-input" disabled style="flex:1"><option>Выберите соответствие</option>'+right.map(function(option){return '<option>'+esc(option)+'</option>';}).join("")+'</select></div>';}).join("");
        }
        html+='<p style="font-size:12px;color:var(--muted);margin:10px 0 0">Предпросмотр не показывает правильные ответы и не отправляет данные на сервер.</p></section>';
        $("examQuestionPreview").innerHTML=html;
      }catch(error){$("examQuestionPreview").innerHTML='<p style="color:var(--err)">'+esc(error.message||"Проверьте поля задания.")+'</p>';}
    }
    function addOrUpdateExamQuestion(){try{const question=collectExamQuestion(),old=editingExamQuestion>=0?examBankRows[editingExamQuestion]:null;const questionId=old?old.questionId:"manual-"+Date.now()+"-"+Math.random().toString(36).slice(2,8);const row={questionId:questionId,question:question};if(editingExamQuestion>=0)examBankRows[editingExamQuestion]=row;else examBankRows.push(row);resetExamQuestionForm();drawExamBankRows();$("examBankStatus").textContent="Черновик обновлён. Не забудьте сохранить банк на сервер.";}catch(error){$("examBankStatus").textContent=error.message||"Проверьте поля задания.";}}
    function drawExamFiles(files){
      const list=$("examFilesList");if(!list)return;
      files=Array.isArray(files)?files:[];
      if(!files.length){list.innerHTML='<p style="color:var(--muted);font-size:12px">К этому банку пока не прикреплены файлы.</p>';return;}
      list.innerHTML=files.map(function(file){return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:7px;border:1px solid var(--border);border-radius:8px"><span style="flex:1;min-width:160px">📎 '+esc(file.fileName)+' · '+Math.max(1,Math.round((Number(file.size)||0)/1024))+' КБ</span><button class="btn ghost" type="button" data-exam-file-download="'+esc(file.id)+'">Скачать</button><button class="btn ghost" type="button" data-exam-file-delete="'+esc(file.id)+'">Удалить</button></div>';}).join("");
      list.querySelectorAll("[data-exam-file-download]").forEach(function(button){button.onclick=async function(){button.disabled=true;try{const r=await window.API.getExamFile(button.getAttribute("data-exam-file-download"));if(!r||!r.success||!r.data)throw new Error(r&&r.error||"Не удалось получить файл.");const binary=atob(r.data),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);const url=URL.createObjectURL(new Blob([bytes],{type:r.mimeType||"application/octet-stream"})),a=document.createElement("a");a.href=url;a.download=r.fileName||"exam-file";document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);}catch(error){$("examFileStatus").textContent=error.message;}finally{button.disabled=false;}};});
      list.querySelectorAll("[data-exam-file-delete]").forEach(function(button){button.onclick=async function(){if(!confirm("Удалить прикреплённый файл?"))return;button.disabled=true;try{const r=await window.API.deleteExamFile(courseSel.value,button.getAttribute("data-exam-file-delete"));if(!r||!r.success)throw new Error(r&&r.error||"Не удалось удалить файл.");await loadExamBank();}catch(error){$("examFileStatus").textContent=error.message;button.disabled=false;}};});
    }
    async function uploadExamFile(){
      const input=$("examFileInput"),file=input&&input.files&&input.files[0],status=$("examFileStatus"),button=$("uploadExamFileBtn");
      if(!file){status.textContent="Сначала выберите PDF, DOC или DOCX.";return;}
      if(file.size>3500000){status.textContent="Размер файла не должен превышать 3,5 МБ.";return;}
      button.disabled=true;status.textContent="Читаем файл…";
      try{const dataUrl=await new Promise(function(resolve,reject){const reader=new FileReader();reader.onload=function(){resolve(String(reader.result||""));};reader.onerror=function(){reject(new Error("Не удалось прочитать файл."));};reader.readAsDataURL(file);});
        const result=await window.API.uploadExamFile(courseSel.value,examBankSel.value,file.name,dataUrl);
        if(!result||!result.success)throw new Error(result&&result.error||"Не удалось загрузить файл.");
        input.value="";status.textContent="Файл прикреплён.";await loadExamBank();
      }catch(error){status.textContent=error.message||"Ошибка загрузки.";}finally{button.disabled=false;}
    }
    async function loadExamBank(){const status=$("examBankStatus"),btn=$("loadExamBankBtn");btn.disabled=true;status.textContent="Загрузка защищённого банка…";try{const result=await window.API.getQuestionBank(courseSel.value,examBankSel.value);if(!result||!result.success)throw new Error(result&&result.error||"Не удалось загрузить банк.");examBankRows=(result.questions||[]).map(x=>({questionId:x.questionId,question:x.question||{}}));drawExamFiles(result.attachments||[]);resetExamQuestionForm();drawExamBankRows();status.textContent="Загружено заданий: "+examBankRows.length+". Ключи остаются в редакторе преподавателя.";}catch(error){status.textContent=error.message||"Ошибка загрузки.";}finally{btn.disabled=false;}}
    async function saveExamBank(){const status=$("examBankStatus"),btn=$("saveExamBankBtn");if(!examBankRows.length){status.textContent="Добавьте хотя бы одно задание.";return;}if(!confirm("Сохранить "+examBankRows.length+" заданий в банке «"+examBankSel.value+"»? Предыдущая версия будет сохранена в резервной копии."))return;btn.disabled=true;status.textContent="Сохранение и резервное копирование…";try{const result=await window.API.saveQuestionBank(courseSel.value,examBankSel.value,examBankRows);if(!result||!result.success)throw new Error(result&&result.error||"Не удалось сохранить банк.");await loadExamBank();status.textContent="Сохранено: "+result.questionsSaved+". Резервная копия: "+result.backupId;}catch(error){status.textContent=error.message||"Ошибка сохранения.";}finally{btn.disabled=false;}}
    function renderTopicHierarchy(){
      const host=$("topicHierarchyTree");if(!host)return;
      const all=topics(),children=Object.create(null),courseId=courseSel.value;
      all.forEach(t=>{const p=String(t.parentTopicId||"");(children[p]||(children[p]=[])).push(t);});
      const builtins=isPlanClearedCourse(courseId)?getApprovedKtpTopics(courseId):getBuiltInTopics(courseId),officialIds=new Set(builtins.map(t=>String(t.id)));
      const officialSections=(window.MDK_DATA[courseId]&&window.MDK_DATA[courseId].ktpStructure)||[];
      const officialTopicIds=officialSections.flatMap(section=>(section.topics||[]).map(item=>String(item.sourceTopicId||item.id||"")));
      const roots=(children[""]||[]).filter(t=>!officialIds.has(String(t.id))&&!officialTopicIds.includes(String(t.id)));
      const officialHtml=officialSections.map(section=>{
        const sectionTopics=builtins.filter(t=>String(t.ktpSectionCode)===String(section.code));
        return '<div class="module" style="margin:8px 0;padding:10px;border-left:4px solid var(--accent)"><h4 style="margin:0 0 8px">'+esc(section.code||"Раздел")+' · '+esc(section.title||"")+'</h4>'+sectionTopics.map(t=>node({id:t.id,title:(t.code||"")+" "+(t.title||""),parentTopicId:"",isOfficialKtpTopic:true},0,[])).join("")+'</div>';
      }).join("");
      function lectureCount(topic){
        const id=String(topic.id),builtin=getBuiltInTopic(id),rows=(window.customContent.lectures||[]).filter(x=>x.mdkId===courseId&&String(x.topicId)===id);
        const base=getBuiltInLectures(builtin).filter(function(lecture){return !rows.some(function(item){return item.isBuiltInOverride===true&&String(item.sourceLectureCode||"")===String(lecture.code||"")&&item.hidden===true;});}).length;
        return base+rows.filter(x=>x.isBuiltInOverride!==true).length;
      }
      function node(topic,level,path){
        if(path.indexOf(String(topic.id))>=0)return "";
        const nested=children[String(topic.id)]||[],count=lectureCount(topic);
        const customRecord=(window.customContent.topics||[]).find(x=>String(x.mdkId)===String(courseId)&&String(x.id)===String(topic.id)&&!x.sourceTopicId);
        return '<div style="margin-left:'+Math.min(level,6)*18+'px;padding:8px 10px;border-left:2px solid var(--border);margin-top:5px;border-radius:8px;background:var(--surface,rgba(127,127,127,.05))"><div style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap"><div><b>'+(level?"↳ ":"📁 ")+esc(topic.title)+'</b> <span style="font-size:11px;color:var(--muted)">'+(level?"подраздел":"тема")+' · '+count+' лекц.</span></div><div style="display:flex;gap:6px;flex-wrap:wrap">'+(customRecord?'<button class="btn ghost edit-custom-topic" type="button" data-topic="'+esc(topic.id)+'">Изменить</button>':'')+(topic.isOfficialKtpTopic?'<button class="btn ghost official-topic-edit" type="button" data-topic="'+esc(topic.id)+'">Изменить название</button>':'')+'<button class="btn ghost open-topic-lectures" type="button" data-topic="'+esc(topic.id)+'">Лекции этой темы</button></div></div>'+nested.map(child=>node(child,level+1,path.concat(String(topic.id)))).join("")+'</div>';
      }
      host.innerHTML=officialHtml+roots.map(t=>node(t,0,[])).join("")||'<p style="color:var(--muted)">Тем пока нет.</p>';
      builtins.forEach(t=>{});
      host.querySelectorAll(".edit-custom-topic").forEach(function(button){
        button.onclick=function(){
          const record=(window.customContent.topics||[]).find(x=>String(x.mdkId)===String(courseId)&&String(x.id)===String(button.dataset.topic)&&!x.sourceTopicId);
          if(!record)return;
          editingTopicId=String(record.id);
          $("newTopicKind").value=record.parentTopicId?"subtopic":"section";
          $("newTopicParent").disabled=!record.parentTopicId;
          $("newTopicParent").value=record.parentTopicId||"";
          $("newTopicCode").value=record.code||"";
          $("newTopicTitle").value=record.title||"";
          $("createTopicBtn").textContent="Сохранить изменения";
          $("topicStatus").textContent="Редактируется: "+(record.code||"")+" "+(record.title||"");
          const panel=$("topicHierarchyPanel");if(panel&&panel.scrollIntoView)panel.scrollIntoView({behavior:"smooth",block:"start"});
        };
      });
      host.querySelectorAll(".official-topic-edit").forEach(function(button){
        button.onclick=function(){
          mainTopicSel.value=button.dataset.topic;
          loadMainTopic();
          const panel=$("mainTopicExisting")&&$("mainTopicExisting").closest(".module");
          if(panel&&panel.scrollIntoView)panel.scrollIntoView({behavior:"smooth",block:"start"});
        };
      });
      host.querySelectorAll(".open-topic-lectures").forEach(function(button){
        button.onclick=function(){
          topicSel.value=button.dataset.topic;
          resetLecture();
          renderSaved();
          const target=document.getElementById("lectureEditorPanel");
          if(target&&target.scrollIntoView)target.scrollIntoView({behavior:"smooth",block:"start"});
        };
      });
    }
    function fillTopics(){
      const opts=topics().map(t=>'<option value="'+esc(t.id)+'">'+esc(t.title)+'</option>').join("");
      topicSel.innerHTML=opts;fileTopicSel.innerHTML=opts;testSel.innerHTML=opts;
      const editableMainTopics=isPlanClearedCourse(courseSel.value)?getApprovedKtpTopics(courseSel.value):getBuiltInTopics(courseSel.value);
      mainTopicSel.innerHTML=editableMainTopics.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.code+" "+t.title)+'</option>').join("");
      const parentSelect=$("newTopicParent"),oldParent=parentSelect.value;
      parentSelect.innerHTML='<option value="">Выберите раздел для подраздела</option>'+topics().map(t=>'<option value="'+esc(t.id)+'">'+esc(t.title)+'</option>').join("");
      if(Array.from(parentSelect.options).some(o=>o.value===oldParent))parentSelect.value=oldParent;
      const kindSelect=$("newTopicKind");
      if(kindSelect){
        parentSelect.disabled=kindSelect.value!=="subtopic";
        if(kindSelect.value!=="subtopic")parentSelect.value="";
      }
      loadMainTopic();
      renderTopicHierarchy();
      renderSaved();
    }
    function renderCoursePlanSection(){
      const host=$("coursePlanContent");if(!host)return;
      if(!document.getElementById("ktpResponsiveStyle")){const style=document.createElement("style");style.id="ktpResponsiveStyle";style.textContent="@media(max-width:850px){.ktp-session-row{grid-template-columns:repeat(2,minmax(0,1fr))!important}.ktp-session-row label:last-of-type,.ktp-session-row .save-ktp-session{grid-column:1/-1}}";document.head.appendChild(style);}
      const courseId=courseSel.value,sourceTopics=topics(),courseData=window.MDK_DATA&&window.MDK_DATA[courseId],officialSections=courseData&&Array.isArray(courseData.ktpStructure)?courseData.ktpStructure:[],sourceById=new Map(sourceTopics.map(function(t){return [String(t.id),t];}));
      const officialRows=officialSections.flatMap(function(section){return (section.topics||[]).map(function(item){const sourceId=String(item.sourceTopicId||item.id||"");if(!sourceId)return null;const source=sourceById.get(sourceId)||{id:sourceId,code:item.code||"",title:item.title||""};return Object.assign({},source,{ktpCode:item.code,ktpTitle:item.title,ktpSection:section.code+" — "+section.title,ktpTheoryHours:Number(item.theoryHours)||0,ktpPracticeHours:Number(item.practiceHours)||0,ktpTheoryItems:Array.isArray(item.theoryItems)?item.theoryItems:[],ktpPracticals:Array.isArray(item.practicals)?item.practicals:[]});}).filter(Boolean);});
      const officialIds=new Set(officialRows.map(function(t){return String(t.id);}));
      const supplementaryRows=officialRows.length?sourceTopics.filter(function(t){return !officialIds.has(String(t.id));}).map(function(t){return Object.assign({},t,{ktpSection:"Дополнительные темы курса — вне утверждённой структуры"});}):[];
      const allTopics=officialRows.length?officialRows.concat(supplementaryRows):sourceTopics,visiblePlanTopicIds=new Set(allTopics.map(function(t){return String(t.id);})),allCoursePlans=(window.customContent.lessonPlans||[]).filter(x=>String(x.mdkId)===String(courseId)),orphanPlans=["EN","ENB","ENT"].indexOf(String(courseId))>=0?[]:allCoursePlans.filter(x=>!visiblePlanTopicIds.has(String(x.topicId))),visibleAllCoursePlans=allCoursePlans.filter(x=>visiblePlanTopicIds.has(String(x.topicId))),activeGroupFilter=String(host.querySelector("#ktpGroupFilter")&&host.querySelector("#ktpGroupFilter").value||"all"),activeSemesterFilter=String(host.querySelector("#ktpSemesterFilter")&&host.querySelector("#ktpSemesterFilter").value||"all"),groupNames=Array.from(new Set(visibleAllCoursePlans.map(function(x){return String(x.group||"").trim();}).filter(Boolean))).sort(),semesterValues=Array.from(new Set(visibleAllCoursePlans.map(function(x){return String(x.semester||"").trim();}).filter(Boolean))).sort(),plans=visibleAllCoursePlans.filter(function(x){const group=String(x.group||"").trim(),semester=String(x.semester||"").trim();return (activeGroupFilter==="all"||(activeGroupFilter==="unassigned"?!group:group===activeGroupFilter))&&(activeSemesterFilter==="all"||(activeSemesterFilter==="unassigned"?!semester:semester===activeSemesterFilter));});
      const groups=allTopics.map(function(topicRow){
        const topicId=String(topicRow.id),built=getBuiltInTopic(topicId),custom=(window.customContent.topics||[]).find(x=>x.mdkId===courseId&&String(x.id)===topicId&&!x.sourceTopicId);
        const lectureRows=(window.customContent.lectures||[]).filter(x=>x.mdkId===courseId&&String(x.topicId)===topicId);
        const activities=[];
        getBuiltInLectures(built).forEach(function(base){const ov=lectureRows.find(x=>x.isBuiltInOverride===true&&String(x.sourceLectureCode||"")===String(base.code||""));if(ov&&ov.hidden)return;activities.push({key:"lecture:"+String(base.code||""),type:"lecture",code:String(base.code||""),title:String(ov&&ov.title||base.title||""),lectureId:String(ov&&ov.id||"")});});
        (topicRow.ktpPracticals||[]).forEach(function(item){activities.push({key:"officialPractical:"+String(item.code||""),type:"practical",code:String(item.code||""),title:String(item.title||""),hours:Number(item.hours)||0,source:"approved-work-program"});});
        (built&&Array.isArray(built.practicals)?built.practicals:[]).forEach(function(item){activities.push({key:"practical:"+String(item.code||""),type:"practical",code:String(item.code||""),title:String(item.title||""),source:"supplementary-course-material"});});
        (built&&Array.isArray(built.selfWork)?built.selfWork:[]).forEach(function(item){activities.push({key:"selfWork:"+String(item.code||""),type:"selfWork",code:String(item.code||""),title:String(item.title||"")});});
        lectureRows.filter(x=>x.isBuiltInOverride!==true).forEach(function(item){activities.push({key:"customLecture:"+String(item.id||""),type:"lecture",code:String(item.code||"Доп. лекция"),title:String(item.title||""),lectureId:String(item.id||"")});});
        const names=activities.filter(x=>x.type==="lecture").map(x=>x.title),sessions=plans.filter(x=>String(x.topicId)===topicId);
        return {id:topicId,code:String(topicRow.ktpCode||built&&built.code||custom&&custom.code||""),title:String(topicRow.ktpTitle||built&&built.title||custom&&custom.title||topicRow.title||""),sectionTitle:String(topicRow.ktpSection||""),isOfficialKtpTopic:!!topicRow.ktpCode,theoryHours:topicRow.ktpTheoryHours||0,practiceHours:topicRow.ktpPracticeHours||0,theoryItems:topicRow.ktpTheoryItems||[],lectureNames:names,activities:activities,practicalCount:activities.filter(x=>x.type==="practical").length,officialPracticalCount:activities.filter(x=>x.type==="practical"&&x.source==="approved-work-program").length,supplementaryPracticalCount:activities.filter(x=>x.type==="practical"&&x.source!=="approved-work-program").length,selfWorkCount:activities.filter(x=>x.type==="selfWork").length,sessions:sessions};
      });
      const scheduled=groups.reduce((n,g)=>n+g.sessions.filter(function(p){return (Number(p.theoryHours)||0)+(Number(p.practiceHours)||0)>0;}).length,0);
      const missingDate=groups.reduce((n,g)=>n+g.sessions.filter(x=>(Number(x.theoryHours)||0)+(Number(x.practiceHours)||0)>0&&!String(x.date||"").trim()).length,0);
      const auditGroups=officialRows.length?groups.filter(g=>g.isOfficialKtpTopic):groups;
      const emptyTopics=auditGroups.filter(g=>!g.sessions.some(function(p){return (Number(p.theoryHours)||0)+(Number(p.practiceHours)||0)>0;}));
      const topicsWithoutPracticals=auditGroups.filter(g=>!g.practicalCount),topicsWithoutSelfWork=auditGroups.filter(g=>!g.selfWorkCount);
      const officialTheoryHours=officialRows.reduce((n,g)=>n+(Number(g.ktpTheoryHours)||0),0),officialPracticeHours=officialRows.reduce((n,g)=>n+(Number(g.ktpPracticeHours)||0),0),officialPracticalHours=groups.reduce((n,g)=>n+g.activities.filter(x=>x.type==="practical"&&x.source==="approved-work-program").reduce((m,x)=>m+(Number(x.hours)||0),0),0);
      const officialHourAudit=officialSections.map(function(section){const rows=groups.filter(g=>g.sectionTitle.indexOf(section.code+" — ")===0),topicTheory=rows.reduce((n,g)=>n+g.theoryHours,0),topicPractice=rows.reduce((n,g)=>n+g.practiceHours,0),summaryPractice=Number(section.practiceHours)||0,summaryTheory=(Number(section.totalHours)||0)-summaryPractice;return {code:section.code,title:section.title,summaryTheory:summaryTheory,summaryPractice:summaryPractice,topicTheory:topicTheory,topicPractice:topicPractice,theoryDifference:topicTheory-summaryTheory,practiceDifference:topicPractice-summaryPractice};});
      const totalTheory=plans.reduce((n,p)=>n+(Number(p.theoryHours)||0),0),totalPractice=plans.reduce((n,p)=>n+(Number(p.practiceHours)||0),0);
      const escAttr=esc;
      const groupFilterMarkup='<div class="module ktp-scope-filters" style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin:12px 0"><label>Учебная группа<select class="self-input" id="ktpGroupFilter"><option value="all" '+(activeGroupFilter==="all"?"selected":"")+' >Все группы</option><option value="unassigned" '+(activeGroupFilter==="unassigned"?"selected":"")+' >Без группы</option>'+groupNames.map(function(name){return '<option value="'+escAttr(name)+'" '+(activeGroupFilter===name?"selected":"")+' >'+escAttr(name)+'</option>';}).join("")+'</select></label><label>Семестр<select class="self-input" id="ktpSemesterFilter"><option value="all" '+(activeSemesterFilter==="all"?"selected":"")+' >Все семестры</option><option value="unassigned" '+(activeSemesterFilter==="unassigned"?"selected":"")+' >Без семестра</option>'+semesterValues.map(function(value){return '<option value="'+escAttr(value)+'" '+(activeSemesterFilter===value?"selected":"")+' >'+escAttr(value)+" семестр"+'</option>';}).join("")+'</select></label><datalist id="ktpGroupSuggestions">'+groupNames.map(function(name){return '<option value="'+escAttr(name)+'"></option>';}).join("")+'</datalist><small>Начните вводить группу или выберите ранее использованную. Старые занятия без группы и семестра остаются в разделе «Без…» и не меняются автоматически.</small></div>';
      function sessionRow(topic,plan,index){
        const p=plan||{},sid=String(p.sessionId||p.id||("new-"+index)),hours=(Number(p.theoryHours)||0)+(Number(p.practiceHours)||0),pairs=Number(p.pairCount)||hours/2||1,isNew=!plan,kind=p.lessonType||(Number(p.theoryHours)>0&&Number(p.practiceHours)>0?"mixed":Number(p.practiceHours)>0?"practice":"theory");
        const selectedActivity=topic.activities.find(function(x){return x.key===String(p.activityKey||"");});
        const activityOptions=topic.activities.map(function(x){return '<option value="'+escAttr(x.key)+'" data-title="'+escAttr(x.title)+'" data-code="'+escAttr(x.code)+'" data-type="'+escAttr(x.type)+'" data-lecture-id="'+escAttr(x.lectureId||"")+'" '+(selectedActivity&&selectedActivity.key===x.key?"selected":"")+'>'+escAttr(x.code+" — "+x.title)+'</option>';}).join("");
        const unknownActivity=p.activityKey&&!selectedActivity?'<option value="'+escAttr(p.activityKey)+'" data-code="'+escAttr(p.activityCode||"")+'" data-type="'+escAttr(p.activityType||"")+'" data-lecture-id="'+escAttr(p.lectureId||"")+'" selected>'+escAttr(p.activityCode||p.activityKey)+' — сохранённая запись</option>':"";
        const initialTitle=selectedActivity?selectedActivity.title:(p.title||topic.title),initialGroup=String(p.group||((activeGroupFilter!=="all"&&activeGroupFilter!=="unassigned")?activeGroupFilter:"")),initialSemester=String(p.semester||((activeSemesterFilter!=="all"&&activeSemesterFilter!=="unassigned")?activeSemesterFilter:""));
        const legacy=p.lectureId&&!p.activityKey?"<div class='ktp-legacy-note'>Старая запись лекции — сохранена как отдельное занятие</div>":"";
        return '<div class="ktp-session-row" data-plan-topic="'+escAttr(topic.id)+'" data-session-id="'+escAttr(sid)+'" data-plan-id="'+escAttr(p.id||"")+'" style="display:grid;grid-template-columns:repeat(4,minmax(110px,1fr));gap:7px;align-items:end;padding:10px;margin:8px 0;border:1px solid var(--border);border-radius:10px;background:var(--card)">'+
          '<label>Дата<input class="self-input ktp-date" type="date" value="'+escAttr(p.date||"")+'"></label>'+
          '<label>Учебная группа<input class="self-input ktp-group" list="ktpGroupSuggestions" value="'+escAttr(initialGroup)+'" placeholder="Например: МДК-01"></label>'+
          '<label>Семестр<select class="self-input ktp-semester"><option value="" '+(!initialSemester?"selected":"")+' >Не указан</option>'+(initialSemester&&["1","2"].indexOf(initialSemester)===-1?'<option value="'+escAttr(initialSemester)+'" selected>'+escAttr(initialSemester)+' семестр</option>':"")+'<option value="1" '+(initialSemester==="1"?"selected":"")+' >1 семестр</option><option value="2" '+(initialSemester==="2"?"selected":"")+' >2 семестр</option></select></label>'+
          '<label>Вид занятия<select class="self-input ktp-kind"><option value="theory" '+(kind==="theory"?"selected":"")+'>Теория</option><option value="practice" '+(kind==="practice"?"selected":"")+'>Практика</option><option value="mixed" '+(kind==="mixed"?"selected":"")+'>Смешанное</option></select></label>'+
          '<label>Материал / работа<select class="self-input ktp-activity"><option value="">Свободная запись</option>'+unknownActivity+activityOptions+'</select></label>'+
          '<label>Название занятия<input class="self-input ktp-title" value="'+escAttr(initialTitle)+'" placeholder="Например: ПЗ 1 — изучение устройства станка"></label>'+
          '<label>Пар (по 2 ч)<input class="self-input ktp-pairs" type="number" min="0.5" max="10" step="0.5" value="'+escAttr(pairs)+'"></label>'+
          '<label>Теория, ч<input class="self-input ktp-theory" type="number" min="0" max="200" step="0.5" value="'+escAttr(p.theoryHours==null?(kind==="practice"?0:(isNew?2:hours)):p.theoryHours)+'"></label>'+
          '<label>Практика, ч<input class="self-input ktp-practice" type="number" min="0" max="200" step="0.5" value="'+escAttr(p.practiceHours==null?(kind==="practice"?hours:0):p.practiceHours)+'"></label>'+
          '<button class="btn ghost save-ktp-session" type="button">Сохранить</button>'+legacy+'</div>';
      }
      host.innerHTML=groupFilterMarkup+(orphanPlans.length?'<div class="module" id="ktpOrphanCleanup" role="status"><b>Найдены устаревшие записи КТП: '+orphanPlans.length+'</b><p>Эти записи ссылаются на темы, которых больше нет в структуре дисциплины. Перед очисткой проверьте список ниже. Будут удалены только строки КТП; лекции, файлы, тесты и остальные материалы не затрагиваются.</p><details class="ktp-orphan-preview"><summary>Показать список записей ('+orphanPlans.length+')</summary><ul>'+orphanPlans.map(function(plan){const hours=(Number(plan.theoryHours)||0)+(Number(plan.practiceHours)||0);return '<li><b>'+escAttr(plan.topicId||"Без темы")+'</b> — '+escAttr([plan.date||"Без даты",plan.title||plan.activityCode||"Без названия",hours?hours+" ч":"без часов"].join(" · "))+'</li>';}).join("")+'</ul></details><button class="btn ghost" id="cleanupOrphanKtpBtn" type="button">Очистить записи КТП для отсутствующих тем</button> <span id="ktpOrphanCleanupStatus" aria-live="polite"></span></div>':"")+'<div class="ktp-totals" style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0"><div class="module"><b>Теория: '+totalTheory+' ч</b></div><div class="module"><b>Практика: '+totalPractice+' ч</b></div><div class="module"><b>Всего: '+(totalTheory+totalPractice)+' ч</b></div><div class="module"><b>Занятий: '+scheduled+'</b></div></div>'+
        '<div class="module" id="ktpCompletionAudit"><b>Проверка плана и состава материалов</b><p>Занятий без даты: <b>'+missingDate+'</b>. Тем без расписанных занятий: <b>'+emptyTopics.length+'</b>.</p><p>Тем без заведённых практических работ: <b>'+topicsWithoutPracticals.length+'</b>. Тем без самостоятельных работ: <b>'+topicsWithoutSelfWork.length+'</b>.</p>'+(officialSections.length?'<p>Утверждённая структура: '+groups.length+' тем · '+officialTheoryHours+' ч теории · '+officialPracticeHours+' ч практики · '+officialPracticalHours+' ч по 26 ПЗ.</p><details><summary>Проверить расхождения часов в исходной рабочей программе</summary>'+officialHourAudit.map(function(x){return '<p><b>'+escAttr(x.code+" "+x.title)+'</b>: сводка РП — теория '+x.summaryTheory+' ч, практика '+x.summaryPractice+' ч; сумма часов по темам — теория '+x.topicTheory+' ч, практика '+x.topicPractice+' ч. Разница: теория '+(x.theoryDifference>0?"+":"")+x.theoryDifference+' ч, практика '+(x.practiceDifference>0?"+":"")+x.practiceDifference+' ч.</p>';}).join("")+'<small>Часы перенесены как в документе. Расхождения не исправлялись автоматически.</small></details>':"")+'<details><summary>Показать темы для сверки с рабочей программой</summary><p><b>Без ПЗ:</b> '+escAttr(topicsWithoutPracticals.map(g=>g.code+" "+g.title).join("; ")||"нет")+'</p><p><b>Без СР:</b> '+escAttr(topicsWithoutSelfWork.map(g=>g.code+" "+g.title).join("; ")||"нет")+'</p><small>Это проверка заполненности базы, а не автоматическое заключение об ошибке: сопоставьте список с утверждённой рабочей программой.</small></details></div>'+
        groups.map(function(g){const rows=g.sessions.length?g.sessions:[null],theoryList=g.theoryItems.length?'<details class="ktp-theory-items"><summary>Содержание теории по рабочей программе ('+g.theoryItems.length+' пунктов, '+g.theoryHours+' ч)</summary><ol>'+g.theoryItems.map(function(item){return '<li>'+escAttr(item)+'</li>';}).join("")+'</ol></details>':"";return '<section class="ktp-topic" data-ktp-topic="'+escAttr(g.id)+'" style="margin:14px 0;padding:12px;border:1px solid var(--border);border-radius:12px"><div style="display:flex;gap:8px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap"><div>'+(g.sectionTitle?'<div style="font-size:12px;color:var(--muted)">'+escAttr(g.sectionTitle)+'</div>':"")+'<b>'+escAttr(g.code+" "+g.title)+'</b><div style="font-size:12px;color:var(--muted)">Теория по РП: '+g.theoryHours+' ч · Практика по РП: '+g.practiceHours+' ч · ПЗ из РП: '+g.officialPracticalCount+' · Дополнительные ПЗ курса: '+g.supplementaryPracticalCount+' · Лекции: '+g.lectureNames.length+' · СР: '+g.selfWorkCount+'</div>'+theoryList+'</div><button class="btn ghost add-ktp-session" type="button">＋ Добавить занятие / пару</button></div><div class="ktp-sessions">'+rows.map((p,i)=>sessionRow(g,p,i)).join("")+'</div><div class="ktp-topic-total" style="font-size:12px;color:var(--muted);margin-top:8px">Часы темы в расписании: '+g.sessions.reduce((n,p)=>n+(Number(p.theoryHours)||0)+(Number(p.practiceHours)||0),0)+' ч</div></section>';}).join("")+
        '<h4>Итоговый КТП</h4><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><thead><tr><th>№</th><th>Дата</th><th>Группа</th><th>Семестр</th><th>Раздел / тема</th><th>Занятие</th><th>Пары</th><th>Теория</th><th>Практика</th><th>Всего</th></tr></thead><tbody>'+
        groups.flatMap(function(g){return g.sessions.filter(function(p){return (Number(p.theoryHours)||0)+(Number(p.practiceHours)||0)>0;}).map(function(p){return {g:g,p:p};});}).sort(function(a,b){return String(a.p.date||"").localeCompare(String(b.p.date||""));}).map(function(x,i){const p=x.p,th=Number(p.theoryHours)||0,ph=Number(p.practiceHours)||0;return '<tr><td>'+ (i+1)+'</td><td>'+escAttr(p.date||"—")+'</td><td>'+escAttr(p.group||"—")+'</td><td>'+escAttr(p.semester?(p.semester+" семестр"):"—")+'</td><td>'+escAttr(x.g.title)+'</td><td>'+escAttr(p.title||x.g.title)+'</td><td>'+((th+ph)/2)+'</td><td>'+th+'</td><td>'+ph+'</td><td>'+(th+ph)+'</td></tr>';}).join("")+
        '</tbody><tfoot><tr><th colspan="7" style="text-align:right">ИТОГО</th><th>'+totalTheory+'</th><th>'+totalPractice+'</th><th>'+(totalTheory+totalPractice)+'</th></tr></tfoot></table></div>';
      const groupFilter=host.querySelector("#ktpGroupFilter"),semesterFilter=host.querySelector("#ktpSemesterFilter");
      if(groupFilter)groupFilter.onchange=renderCoursePlanSection;
      if(semesterFilter)semesterFilter.onchange=renderCoursePlanSection;
      const cleanupOrphansButton=host.querySelector("#cleanupOrphanKtpBtn");
      if(cleanupOrphansButton)cleanupOrphansButton.onclick=async function(){
        if(!window.confirm("Удалить "+orphanPlans.length+" устаревших записей КТП? Лекции и другие материалы останутся без изменений."))return;
        cleanupOrphansButton.disabled=true;const status=host.querySelector("#ktpOrphanCleanupStatus");let removed=0;
        try{
          for(const plan of orphanPlans){const result=await window.API.deleteCustomContent(plan.id,courseId);if(!result||!result.success)throw new Error(result&&result.error||"Не удалось удалить запись КТП "+plan.id);removed++;}
          if(status)status.textContent="Удалено записей КТП: "+removed+". Обновляем план…";
          await new Promise(resolve=>refreshContent(resolve));renderCoursePlanSection();
        }catch(error){if(status)status.textContent="Удалено "+removed+" из "+orphanPlans.length+". "+(error.message||"Ошибка очистки.");cleanupOrphansButton.disabled=false;}
      };
      host.querySelectorAll(".ktp-activity").forEach(function(input){input.addEventListener("change",function(){const row=input.closest(".ktp-session-row"),option=input.selectedOptions&&input.selectedOptions[0],title=option&&option.dataset.title;if(title)row.querySelector(".ktp-title").value=title;});});
      host.querySelectorAll(".ktp-pairs").forEach(function(input){input.addEventListener("change",function(){const row=input.closest(".ktp-session-row"),hours=(Number(input.value)||0)*2,kind=row.querySelector(".ktp-kind").value;if(kind==="theory"){row.querySelector(".ktp-theory").value=hours;row.querySelector(".ktp-practice").value=0;}else if(kind==="practice"){row.querySelector(".ktp-theory").value=0;row.querySelector(".ktp-practice").value=hours;}else{row.querySelector(".ktp-theory").value=hours/2;row.querySelector(".ktp-practice").value=hours/2;}});});
      host.querySelectorAll(".ktp-kind").forEach(function(input){input.addEventListener("change",function(){const row=input.closest(".ktp-session-row"),hours=(Number(row.querySelector(".ktp-pairs").value)||0)*2;if(input.value==="theory"){row.querySelector(".ktp-theory").value=hours;row.querySelector(".ktp-practice").value=0;}else if(input.value==="practice"){row.querySelector(".ktp-theory").value=0;row.querySelector(".ktp-practice").value=hours;}else{row.querySelector(".ktp-theory").value=hours/2;row.querySelector(".ktp-practice").value=hours/2;}});});
      host.querySelectorAll(".add-ktp-session").forEach(function(button){button.onclick=function(){const section=button.closest(".ktp-topic"),topic=groups.find(g=>g.id===section.dataset.ktpTopic),holder=section.querySelector(".ktp-sessions"),temp=document.createElement("div");temp.innerHTML=sessionRow(topic,{sessionId:"new-"+Date.now(),lessonType:"theory",pairCount:1,theoryHours:2,practiceHours:0,group:activeGroupFilter!=="all"&&activeGroupFilter!=="unassigned"?activeGroupFilter:"",semester:activeSemesterFilter!=="all"&&activeSemesterFilter!=="unassigned"?activeSemesterFilter:"",title:topic.title},Date.now());const row=temp.firstElementChild;holder.appendChild(row);row.querySelector(".ktp-pairs").dispatchEvent(new Event("change"));bindKtpSave(row);};});
      host.querySelectorAll(".save-ktp-session").forEach(bindKtpSave);
    }
    function bindKtpSave(button){
      button.onclick=async function(){
        const row=button.closest(".ktp-session-row");if(!row)return;
        const topicId=String(row.dataset.planTopic||""),sessionId=String(row.dataset.sessionId||""),oldId=String(row.dataset.planId||"");
        const theory=Number(row.querySelector(".ktp-theory").value||0),practice=Number(row.querySelector(".ktp-practice").value||0),pairs=(theory+practice)/2;
        if(!topicId||!Number.isFinite(theory)||!Number.isFinite(practice)||theory<0||practice<0||theory+practice>200){window.showToast("Проверьте часы: значения должны быть от 0 до 200.","err");return;}
        const old=(window.customContent.lessonPlans||[]).find(x=>x.mdkId===courseSel.value&&String(x.id)===oldId);
        const id=old&&old.id||("ktp-"+courseSel.value+"-"+topicId+"-"+sessionId.replace(/[^A-Za-z0-9_-]/g,"-"));
        button.disabled=true;button.textContent="Сохраняем…";
        try{
          const activitySelect=row.querySelector(".ktp-activity"),activityKey=activitySelect?activitySelect.value:"",activity=activitySelect&&activitySelect.selectedOptions?activitySelect.selectedOptions[0]:null;
          const activityCode=activity&&activity.value?String(activity.dataset.code||""):"",activityType=activity&&activity.value?String(activity.dataset.type||""):"",lectureId=activity&&activity.value?String(activity.dataset.lectureId||""):"",sourceLectureCode=activityType==="lecture"&&activityKey.indexOf("lecture:")===0?activityCode:"";
          const savePayload={id:id,mdkId:courseSel.value,topicId:topicId,type:"lessonplan",title:row.querySelector(".ktp-title").value.trim()||"Занятие",content:"",date:row.querySelector(".ktp-date").value,lessonType:row.querySelector(".ktp-kind").value,pairCount:pairs,theoryHours:theory,practiceHours:practice,sessionId:sessionId,activityKey:activityKey,activityCode:activityCode,activityType:activityType,lectureId:lectureId,sourceLectureCode:sourceLectureCode,group:row.querySelector(".ktp-group").value.trim(),semester:row.querySelector(".ktp-semester").value};
          const result=await window.API.saveCustomContent(savePayload);
          if(!result||!result.success)throw new Error(result&&result.error||"Не удалось сохранить занятие КТП.");
          const refreshed=await new Promise(resolve=>refreshContent(resolve));
          const savedPlan=(window.customContent.lessonPlans||[]).find(function(item){return String(item.id)===id&&String(item.mdkId)===String(courseSel.value);});
          const verifiedFields=["topicId","title","date","lessonType","pairCount","theoryHours","practiceHours","sessionId","activityKey","activityCode","activityType","lectureId","sourceLectureCode","group","semester"];
          const verified=refreshed&&savedPlan&&verifiedFields.every(function(field){return String(savedPlan[field]==null?"":savedPlan[field])===String(savePayload[field]==null?"":savePayload[field]);});
          if(!verified)throw new Error("Сервер принял запрос, но повторная проверка записи КТП не подтвердила все поля. Не повторяйте сохранение сразу: обновите список и проверьте занятие.");
          $("lectureStatus").textContent="Занятие КТП сохранено и проверено на сервере ✓";
        }catch(error){window.showToast(error.message||"Ошибка сохранения КТП.","err");}
        finally{button.disabled=false;button.textContent="Сохранить";}
      };
    }
    function renderSaved(){
      // The content request may finish after the teacher has navigated away.
      // Never update elements belonging to a page that is no longer mounted.
      const required=["lectureExisting","testExisting","savedMaterials","lectureTopic","testTopic","courseFileTopic"];
      if(document.getElementById("editorCourse")!==courseSel||required.some(id=>!$(id)))return;
      const lectureTopicId=topicSel.value,testTopicId=testSel.value;
      const ls=records("lecture",lectureTopicId),ts=records("test",testTopicId),docs=records("file",fileTopicSel.value||lectureTopicId);
      const fs=(window.customContent.flashcards||[]).filter(x=>x.mdkId===courseSel.value&&x.topicId===lectureTopicId);
      const builtInTopic=getBuiltInTopic(lectureTopicId),builtInLectures=getBuiltInLectures(builtInTopic);
      const ktpMainTopics=isPlanClearedCourse(courseSel.value)?getApprovedKtpTopics(courseSel.value):[];
      const additionalLectures=(window.customContent.lectures||[]).filter(x=>String(x.mdkId)===String(courseSel.value)&&x.isBuiltInOverride!==true&&String(x.id||"").indexOf("lec-ktp-main-")!==0);
      $("lectureExisting").innerHTML='<option value="">— Новая дополнительная лекция —</option>'+ktpMainTopics.map(t=>'<option value="ktpmain:'+esc(t.id)+'">Основная лекция темы: '+esc(t.code||"")+' '+esc(t.title||"")+(ls.some(x=>String(x.id)===getKtpMainLectureId(t.id))?' ✓':' — не создана')+'</option>').join("")+builtInLectures.map((x,i)=>{const hidden=ls.some(v=>v.isBuiltInOverride===true&&String(v.sourceLectureCode||"")===String(x.code||"")&&v.hidden===true);return '<option value="builtin:'+i+'">'+(hidden?'[ИСКЛЮЧЕНА] ':'Основная: ')+esc(x.code||"")+' '+esc(x.title||"")+'</option>';}).join("")+additionalLectures.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title)+'</option>').join("");
      $("testExisting").innerHTML='<option value="">— Новый тест —</option>'+ts.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title)+' ('+((x.questions||[]).length)+' вопр.)</option>').join("");
      $("savedMaterials").innerHTML='<h4>Дополнительные лекции по дисциплине ('+additionalLectures.length+')</h4><p style="font-size:12px;color:var(--muted)">Показаны все дополнительные лекции выбранной дисциплины, независимо от выбранной темы. При открытии редактор переключится на тему лекции.</p>'+(additionalLectures.length?additionalLectures.map(x=>{const topic=topics().find(t=>String(t.id)===String(x.topicId));return '<div style="padding:8px;border-bottom:1px solid var(--border)"><b>'+esc(x.title)+'</b><div style="font-size:12px;color:var(--muted)">Тема: '+esc(topic&&topic.title||x.topicId||"Не указана")+'</div> <button class="btn ghost pick-lecture" data-id="'+esc(x.id)+'" data-topic="'+esc(x.topicId)+'">Открыть для изменения</button> <button class="btn ghost delete-lecture-full" data-id="'+esc(x.id)+'" data-title="'+esc(x.title)+'">Удалить полностью</button></div>';}).join(""):'<p>Дополнительных лекций пока нет.</p>')+
        '<h4 style="margin-top:16px">Тесты ('+ts.length+')</h4>'+(ts.length?ts.map(x=>'<div style="padding:8px;border-bottom:1px solid var(--border)"><b>'+esc(x.title)+'</b> · '+((x.questions||[]).length)+' заданий <button class="btn ghost pick-test" data-id="'+esc(x.id)+'">Открыть / просмотреть</button></div>').join(""):'<p>Тестов пока нет.</p>')+
        '<h4 style="margin-top:16px">Файлы темы ('+docs.length+')</h4>'+(docs.length?docs.map(x=>'<div style="padding:8px;border-bottom:1px solid var(--border)"><b>'+esc(x.title)+'</b> · '+esc(x.fileName||"файл")+' <button class="btn ghost delete-course-file" data-id="'+esc(x.id)+'">Удалить</button></div>').join(""):'<p>Файлов пока нет.</p>')+
        '<h4 style="margin-top:16px">Карточки ('+fs.length+')</h4>'+(fs.length?fs.map(x=>'<div style="padding:8px;border-bottom:1px solid var(--border)"><b>'+esc(x.title)+'</b> · '+((x.cards||[]).length)+' карточек · '+esc(x.track||"all")+' <button class="btn ghost pick-flashcards" data-id="'+esc(x.id)+'">Открыть конструктор</button></div>').join(""):'<p>Наборов карточек пока нет.</p>');
      renderCoursePlanSection();
      $("savedMaterials").querySelectorAll(".pick-lecture").forEach(b=>b.onclick=()=>{const targetTopic=String(b.dataset.topic||"");if(targetTopic&&Array.from(topicSel.options).some(option=>option.value===targetTopic))topicSel.value=targetTopic;renderSaved();$("lectureExisting").value=b.dataset.id;loadLecture();});
      $("coursePlanContent").querySelectorAll(".save-lesson-plan").forEach(function(button){
        button.onclick=async function(){
          const row=button.closest(".lesson-plan-row"),lectureId=row&&row.getAttribute("data-plan-lecture");if(!lectureId)return;
          const theory=Number(row.querySelector(".plan-theory").value||0),practice=Number(row.querySelector(".plan-practice").value||0);const planTopicId=String(row.getAttribute("data-plan-topic")||"");
          if(!Number.isFinite(theory)||!Number.isFinite(practice)||theory<0||practice<0||theory>200||practice>200){window.showToast("Часы должны быть от 0 до 200.","err");return;}
          const old=(window.customContent.lessonPlans||[]).find(x=>x.mdkId===courseSel.value&&String(x.topicId)===planTopicId&&String(x.lectureId||"")===String(lectureId));
          button.disabled=true;button.textContent="Сохраняем…";
          try{
            const result=await window.API.saveCustomContent({id:old&&old.id||("lessonplan-"+courseSel.value+"-"+lectureId),mdkId:courseSel.value,topicId:planTopicId,type:"lessonplan",title:(row.querySelector("b")||{}).textContent||"План занятия",content:"",lectureId:lectureId,date:row.querySelector(".plan-date").value,theoryHours:theory,practiceHours:practice});
            if(!result||!result.success)throw new Error(result&&result.error||"Не удалось сохранить план занятия.");
            await new Promise(resolve=>refreshContent(resolve));$("lectureStatus").textContent="План занятия сохранён ✓";
          }catch(error){window.showToast(error.message||"Ошибка сохранения плана.","err");}
          finally{button.disabled=false;button.textContent="Сохранить";}
        };
      });
       $("savedMaterials").querySelectorAll(".delete-lecture-full").forEach(b=>b.onclick=async()=>{
         const title=b.dataset.title||"эту лекцию";
         if(!confirm("Полностью удалить лекцию «"+title+"»? Лекция и связанные файлы будут удалены из портала; файлы Google Drive попадут в корзину, а не будут безвозвратно стёрты. Ранее скачанные копии на устройствах студентов автоматически не удаляются."))return;
         b.disabled=true;
         try{
           const result=await window.API.deleteCustomContent(b.dataset.id,courseSel.value);
           if(!result||!result.success)throw new Error(result&&result.error||"Не удалось полностью удалить лекцию.");
           let planCleanupMessage="";
           const linkedPlan=(window.customContent.lessonPlans||[]).find(function(item){return item.mdkId===courseSel.value&&String(item.lectureId||"")===String(b.dataset.id);});
           if(linkedPlan){
             try{const planResult=await window.API.deleteCustomContent(linkedPlan.id,courseSel.value);if(!planResult||!planResult.success)throw new Error(planResult&&planResult.error||"");}
             catch(planError){planCleanupMessage=" Запись расписания не удалось удалить автоматически: "+(planError.message||"ошибка")+". Проверьте КТП.";}
           }
           if(lectureId===b.dataset.id)resetLecture();
           await new Promise(resolve=>refreshContent(resolve));
           $("lectureStatus").textContent="Лекция и связанные файлы удалены. Удалено вложений: "+Number(result.deletedAttachments||0)+"."+planCleanupMessage;
         }catch(error){$("lectureStatus").textContent=error.message||"Ошибка удаления.";b.disabled=false;}
       });
      $("savedMaterials").querySelectorAll(".pick-test").forEach(b=>b.onclick=()=>{ $("testExisting").value=b.dataset.id;loadTest();$("previewTestBtn").click();});
      $("savedMaterials").querySelectorAll(".pick-flashcards").forEach(b=>b.onclick=()=>{window.state.activeCourseId=courseSel.value;if(window.saveStudentData)window.saveStudentData();location.hash="#/flashcard-editor";});
      $("courseFileList").innerHTML=docs.map(x=>'<div style="padding:6px 0">'+esc(x.title)+' · '+esc(x.fileName||"")+'</div>').join("");
      $("savedMaterials").querySelectorAll(".delete-course-file").forEach(b=>b.onclick=async()=>{if(!confirm("Удалить прикреплённый файл?"))return;b.disabled=true;try{const result=await window.API.deleteCustomContent(b.dataset.id,courseSel.value);if(!result||!result.success)throw new Error(result&&result.error||"Не удалось удалить файл.");await new Promise(resolve=>refreshContent(resolve));$("courseFileStatus").textContent="Файл удалён.";}catch(error){$("courseFileStatus").textContent=error.message||"Ошибка удаления.";b.disabled=false;}});
    }
    function resetLecture(){
      lectureId="";builtInLectureIndex=null;$("lectureExisting").value="";$("lectureTitle").value="";$("lectureTargetGroups").value="";$("lectureBody").value="";if($("lectureHomework"))$("lectureHomework").value="";
      $("saveLectureBtn").textContent="Создать дополнительную лекцию";$("deleteLectureBtn").textContent="Удалить полностью";$("deleteLectureBtn").disabled=true;$("lectureStatus").textContent="";
    }
    function loadLecture(){
      const id=$("lectureExisting").value;if(!id){resetLecture();return;}
      if(id.indexOf("ktpmain:")===0){
        const mainTopicId=id.slice(8),mainTopic=getApprovedKtpTopics(courseSel.value).find(t=>String(t.id)===String(mainTopicId));
        if(!mainTopic){resetLecture();return;}
        const stableId=getKtpMainLectureId(mainTopicId),item=records("lecture",mainTopicId).find(x=>String(x.id)===stableId);
        builtInLectureIndex=null;lectureId=stableId;
        $("lectureTitle").value=item&&item.title||((mainTopic.code?mainTopic.code+" ":"")+mainTopic.title);
        $("lectureTargetGroups").value=item&&Array.isArray(item.targetGroups)?item.targetGroups.join("; "):"";
        $("lectureBody").value=item&&item.content||"";if($("lectureHomework"))$("lectureHomework").value=item&&item.homework||"";
        $("saveLectureBtn").textContent=item?"Сохранить основную лекцию темы":"Создать основную лекцию темы";
        $("deleteLectureBtn").textContent="Удалить основную лекцию";$("deleteLectureBtn").disabled=!item;
        $("lectureStatus").textContent=item?"Загружена основная лекция этой темы.":"Для этой темы основная лекция ещё не создана.";
        return;
      }
      if(id.indexOf("builtin:")===0){
        const index=Number(id.slice(8)),topic=getBuiltInTopic(topicSel.value),base=getBuiltInLectures(topic)[index];
        if(!base||!Number.isInteger(index)){resetLecture();return;}
        const override=records("lecture",topicSel.value).find(x=>x.isBuiltInOverride===true&&String(x.sourceLectureCode||"")===String(base.code||""));
        builtInLectureIndex=index;lectureId=override?override.id:"";
        $("lectureTitle").value=override&&override.title||base.title||"";
        
        $("lectureTargetGroups").value=override&&Array.isArray(override.targetGroups)?override.targetGroups.join("; "):"";
        $("lectureBody").value=override&&override.content||base.content||"";if($("lectureHomework"))$("lectureHomework").value=override&&override.homework||"";
        $("saveLectureBtn").textContent="Сохранить основную лекцию";
        $("deleteLectureBtn").disabled=false;$("deleteLectureBtn").textContent=override&&override.hidden===true?"Вернуть основную лекцию":"Исключить из курса";
        $("lectureStatus").textContent=override&&override.hidden===true?"Основная лекция исключена из курса. Её можно вернуть.":(override?"Загружена изменённая основная лекция.":"Открыта исходная лекция.");
        return;
      }
      builtInLectureIndex=null;
      const item=records("lecture",topicSel.value).find(x=>String(x.id)===id);if(!item)return;
      lectureId=item.id;$("lectureTitle").value=item.title||"";$("lectureTargetGroups").value=Array.isArray(item.targetGroups)?item.targetGroups.join("; "):String(item.targetGroups||"");$("lectureBody").value=item.content||"";if($("lectureHomework"))$("lectureHomework").value=item.homework||"";
      $("saveLectureBtn").textContent="Сохранить изменения лекции";$("deleteLectureBtn").textContent="Удалить полностью";$("deleteLectureBtn").disabled=false;$("lectureStatus").textContent="Загружена дополнительная лекция для изменения.";
    }
    function clearQuestionForm(){$("qText").value="";["qA","qB","qC","qD"].forEach(id=>$(id).value="");$("qCorrect").value="0";if($("ceQuestionType"))$("ceQuestionType").value="single";if($("ceCorrectSet"))$("ceCorrectSet").value="";if($("ceExtra"))$("ceExtra").value="";if($("ceTolerance"))$("ceTolerance").value="0.01";if($("ceFeedback"))$("ceFeedback").value="";editingQuestion=-1;window.__ceEditingQuestionIndex=null;window.__ceCurrentQuestionImage=null;if(window.__ceRenderQuestionImage)window.__ceRenderQuestionImage();$("addQuestionBtn").textContent="Добавить вопрос в тест";}
    function drawDraft(){
      $("questionDrafts").innerHTML='<h4>Задания теста ('+draft.length+')</h4>'+(draft.length?draft.map((q,i)=>{const matching=q.kind==="matching"||q.kind==="match",ordering=q.kind==="order"||q.kind==="ordering",numeric=q.kind==="numeric"||q.kind==="num"||q.kind==="number",shortText=q.kind==="short_text"||q.kind==="text";const detail=matching?'<ul>'+(q.pairs||[]).map(pair=>'<li>'+esc(pair.left)+' → '+esc(pair.right)+'</li>').join("")+'</ul>':ordering?'<ol>'+(q.items||[]).map(item=>'<li>'+esc(item)+'</li>').join("")+'</ol>':numeric?'<p>Числовой ответ: '+esc(q.correctAnswer)+'; допуск: '+esc(q.tolerance)+'</p>':shortText?'<p>Эталонный текст: '+esc(q.correctAnswer)+'</p>':'<ol type="A">'+(q.options||[]).map((o,j)=>'<li>'+esc(o)+(j===+q.correct?' <b>— правильный ответ</b>':'')+'</li>').join("")+'</ol>';return '<div class="module" style="padding:10px;margin:8px 0"><b>'+(i+1)+'. '+esc(q.q)+'</b>'+(q.imageData?'<img src="'+esc(q.imageData)+'" alt="Иллюстрация к вопросу" style="display:block;max-width:100%;max-height:220px;object-fit:contain;margin:8px 0;border-radius:8px">':'')+detail+'<button class="btn ghost edit-q" data-i="'+i+'">Изменить</button> <button class="btn ghost remove-q" data-i="'+i+'">Удалить</button></div>';}).join(""):'<p>Добавьте первый вопрос.</p>');
      $("questionDrafts").querySelectorAll(".edit-q").forEach(b=>b.onclick=()=>{const i=+b.dataset.i,q=draft[i];window.__ceEditingQuestionIndex=i;$("qText").value=q.q;["qA","qB","qC","qD"].forEach((id,j)=>$(id).value=q.options[j]||"");$("qCorrect").value=String(q.correct);if($("ceQuestionType")){$("ceQuestionType").value=q.kind||q.type||"single";$("ceQuestionType").dispatchEvent(new Event("change"));}if($("ceCorrectSet"))$("ceCorrectSet").value=(q.correctAnswers||[]).map(n=>["A","B","C","D"][Number(n)]||"").filter(Boolean).join(", ");if($("ceExtra"))$("ceExtra").value=q.extra||q.correctAnswer||"";if($("ceTolerance"))$("ceTolerance").value=String(q.tolerance===undefined?0.01:q.tolerance);if($("ceFeedback"))$("ceFeedback").value=q.feedback||"";window.__ceCurrentQuestionImage=q.imageRef?{imageRef:q.imageRef,imageData:q.imageData||""}:null;if(window.__ceRenderQuestionImage)window.__ceRenderQuestionImage();editingQuestion=i;$("addQuestionBtn").textContent="Сохранить вопрос";});
      $("questionDrafts").querySelectorAll(".remove-q").forEach(b=>b.onclick=()=>{draft.splice(+b.dataset.i,1);if(editingQuestion===+b.dataset.i)clearQuestionForm();drawDraft();});
    }
    function resetTest(){
      testId="";draft=[];editingQuestion=-1;$("testExisting").value="";$("testTitle").value="";$("testPreview").innerHTML="";
      $("saveTestBtn").textContent="Создать тест";$("deleteTestBtn").disabled=true;$("testStatus").textContent="";clearQuestionForm();drawDraft();
    }
    function loadTest(){
      const id=$("testExisting").value;if(!id){resetTest();return;}
      const item=records("test",testSel.value).find(x=>String(x.id)===id);if(!item)return;
      testId=item.id;draft=(item.questions||[]).map(q=>({q:q.q,options:(q.options||[]).slice(),items:Array.isArray(q.items)?q.items.map(String):[],correctOrder:Array.isArray(q.correctOrder)?q.correctOrder.map(String):[],correctAnswer:q.correctAnswer===undefined?"":q.correctAnswer,tolerance:q.tolerance===undefined?0.01:Number(q.tolerance),pairs:Array.isArray(q.pairs)?q.pairs.map(pair=>({left:pair.left||"",right:pair.right||""})):[],correct:Number(q.correct)||0,imageRef:q.imageRef||"",imageData:q.imageData||"",kind:q.kind||q.type||"single",correctAnswers:Array.isArray(q.correctAnswers)?q.correctAnswers.slice():[],extra:q.extra||"",feedback:q.feedback||""}));window.__ceQuestionMeta=draft.map(q=>({kind:q.kind,correctAnswers:q.correctAnswers,pairs:q.pairs,items:q.items,numericAnswer:q.correctAnswer,tolerance:q.tolerance,extra:q.extra,feedback:q.feedback}));if($("ceVariantCount"))$("ceVariantCount").value=String(item.variantCount||1);if($("ceShuffleQuestions"))$("ceShuffleQuestions").value=item.questionOrder||"fixed";if($("ceShuffleOptions"))$("ceShuffleOptions").value=item.optionOrder||"fixed";
      $("testTitle").value=item.title||"";$("saveTestBtn").textContent="Сохранить изменения теста";$("deleteTestBtn").disabled=false;
      $("testStatus").textContent="Загружен тест. Можно изменять вопросы и варианты ответов.";drawDraft();
    }
    function previewTest(){
      const title=$("testTitle").value.trim()||"Предварительный просмотр теста";
      $("testPreview").innerHTML='<h3>'+esc(title)+' — просмотр заданий</h3>'+(draft.length?draft.map((q,i)=>{const matching=q.kind==="matching"||q.kind==="match",ordering=q.kind==="order"||q.kind==="ordering",numeric=q.kind==="numeric"||q.kind==="num"||q.kind==="number",shortText=q.kind==="short_text"||q.kind==="text";const detail=matching?'<ul>'+(q.pairs||[]).map(pair=>'<li>'+esc(pair.left)+' → '+esc(pair.right)+'</li>').join("")+'</ul>':ordering?'<ol>'+(q.items||[]).map(item=>'<li>'+esc(item)+'</li>').join("")+'</ol>':numeric?'<p>Числовой ответ: '+esc(q.correctAnswer)+'; допуск: '+esc(q.tolerance)+'</p>':shortText?'<p>Эталонный текст: '+esc(q.correctAnswer)+'</p>':'<ol type="A">'+(q.options||[]).map((o,j)=>'<li>'+esc(o)+(j===+q.correct?' <b style="color:var(--accent)">✓ Правильный ответ</b>':'')+'</li>').join("")+'</ol>';return '<div class="module" style="padding:12px;margin:8px 0"><b>Задание '+(i+1)+'. '+esc(q.q)+'</b>'+(q.imageData?'<img src="'+esc(q.imageData)+'" alt="Иллюстрация к вопросу" style="display:block;max-width:100%;max-height:280px;object-fit:contain;margin:10px 0;border-radius:8px">':'')+detail+'</div>';}).join(""):'<p>В тесте пока нет заданий.</p>');
    }
        fillTopics();
    const removeMastercamButton=$("removeMastercamLecturesBtn");
    if(removeMastercamButton){
      removeMastercamButton.hidden=!isAdmin()||courseSel.value!=="MCAM";
      removeMastercamButton.onclick=async function(){
        if(!isAdmin()||courseSel.value!=="MCAM")return;
        this.disabled=true;
        const status=$("cleanupStatus");
        try{
          if(window.loadGlobalCustomContent)await new Promise(resolve=>window.loadGlobalCustomContent(resolve));
          const lectures=(window.customContent.lectures||[]).filter(x=>String(x.mdkId)==="MCAM");
          const customTopics=(window.customContent.topics||[]).filter(x=>String(x.mdkId)==="MCAM");
          const total=lectures.length+customTopics.length;
          if(!total){
            status.textContent="Дополнительных лекций и пользовательских тем Mastercam не найдено. Встроенные лекции уже отключены, разделы скрыты из учебного содержания.";
            return;
          }
          if(!confirm("Удалить все "+lectures.length+" дополнительных/изменённых лекций Mastercam и "+customTopics.length+" пользовательских тем/подтем? Связанные файлы и записи КТП также будут удалены. Тесты, экзамены, банк вопросов, оценки и результаты студентов останутся. МДК 07.01 и другие дисциплины не затрагиваются. Операция необратима.")){
            status.textContent="Удаление отменено.";
            return;
          }
          let done=0,plansDeleted=0,errors=[];
          const targets=lectures.map(x=>({id:String(x.id),kind:"lecture",title:x.title||x.id}))
            .concat(customTopics.map(x=>({id:String(x.id),kind:"topic",title:x.title||x.id})));
          for(let i=0;i<targets.length;i++){
            const item=targets[i];
            try{
              let result=null,lastError=null;
              for(let attempt=0;attempt<3;attempt++){
                try{
                  result=await window.API.deleteCustomContent(item.id,"MCAM");
                  if(!result||!result.success)throw new Error(result&&result.error||"Сервер не подтвердил удаление.");
                  lastError=null;break;
                }catch(error){
                  lastError=error;
                  if(!/блокировк|lock.{0,30}(timeout|timed out)|timeout.{0,30}lock/i.test(String(error&&error.message||error))||attempt===2)break;
                  await new Promise(resolve=>setTimeout(resolve,1000*Math.pow(2,attempt)));
                }
              }
              if(lastError)throw lastError;
              const linked=(window.customContent.lessonPlans||[]).filter(p=>String(p.mdkId)==="MCAM"&&(String(p.lectureId||"")===item.id||String(p.topicId||"")===item.id||String(p.sourceTopicId||"")===item.id));
              for(const plan of linked){
                const pr=await window.API.deleteCustomContent(plan.id,"MCAM");
                if(!pr||!pr.success)throw new Error("Не удалена связанная запись КТП "+plan.id);
                plansDeleted++;
              }
              done++;
            }catch(error){errors.push(item.title+": "+String(error&&error.message||error));}
            status.textContent="Обработано "+(i+1)+" из "+targets.length+" · удалено "+done+" · ошибок "+errors.length;
          }
          if(window.loadGlobalCustomContent)await new Promise(resolve=>window.loadGlobalCustomContent(resolve));
          renderCleanupItems();
          status.textContent="Mastercam: удалено "+done+" из "+targets.length+" записей; связанных записей КТП — "+plansDeleted+"."+(errors.length?" Ошибки: "+errors.slice(0,8).join(" · "):" Ошибок нет.");
        }catch(error){
          status.textContent="Не удалось выполнить очистку: "+String(error&&error.message||error);
        }finally{
          this.disabled=false;
        }
      };
    }
    $("cleanupRefreshBtn").onclick=()=>{refreshContent(renderCleanupItems);};
     $("cleanupSelectAllBtn").onclick=()=>{$("cleanupItems").querySelectorAll(".cleanup-item-check").forEach(x=>x.checked=true);};
     $("cleanupClearBtn").onclick=()=>{$("cleanupItems").querySelectorAll(".cleanup-item-check").forEach(x=>x.checked=false);};
     $("cleanupDeleteBtn").onclick=async function(){
       const selected=Array.from($("cleanupItems").querySelectorAll(".cleanup-item-check:checked")).map(x=>({id:x.dataset.id,kind:x.dataset.kind}));
       const status=$("cleanupStatus");if(!selected.length){status.textContent="Сначала отметьте записи для удаления.";return;}
       const ordinary=selected.filter(x=>x.kind==="lecture"||x.kind==="topic").length,resets=selected.length-ordinary;
       if(!confirm("Выбрано записей: "+selected.length+". Будут удалены дополнительные лекции/разделы: "+ordinary+"; сброшены изменения встроенных тем и лекций: "+resets+". Тесты, экзамены и результаты студентов не затрагиваются. Продолжить?"))return;
       this.disabled=true;status.textContent="Выполняется очистка…";let done=0,errors=[];
       for(const item of selected){try{
         const result=await window.API.deleteCustomContent(item.id,courseSel.value);
         if(!result||!result.success)throw new Error(result&&result.error||"Сервер не подтвердил удаление.");
         if(item.kind==="lecture"||item.kind==="lectureOverride"){
           const linked=(window.customContent.lessonPlans||[]).filter(p=>String(p.mdkId)===String(courseSel.value)&&String(p.lectureId||"")===String(item.id));
           for(const plan of linked){const pr=await window.API.deleteCustomContent(plan.id,courseSel.value);if(!pr||!pr.success)errors.push("Не удалена запись КТП "+plan.id);}
         }done++;
       }catch(error){errors.push(item.id+": "+(error.message||"ошибка"));}}
       await new Promise(resolve=>refreshContent(resolve));renderCleanupItems();
       status.textContent="Обработано "+done+" из "+selected.length+" записей."+(errors.length?" Ошибки: "+errors.join("; "):" Ошибок нет.");this.disabled=false;
     };
     courseSel.onchange=()=>{resetLecture();resetTest();fillTopics();loadExamBank();renderCleanupItems();if(removeMastercamButton)removeMastercamButton.hidden=!isAdmin()||courseSel.value!=="MCAM";};
    mainTopicSel.onchange=loadMainTopic;
    $("saveMainTopicBtn").onclick=async function(){
      const mainTopics=isPlanClearedCourse(courseSel.value)?getApprovedKtpTopics(courseSel.value):getBuiltInTopics(courseSel.value);
      const topic=mainTopics.find(x=>String(x.id)===String(mainTopicSel.value)),status=$("mainTopicStatus");
      const code=$("mainTopicCode").value.trim(),title=$("mainTopicTitle").value.trim();
      if(!topic||!code||!title){status.textContent="Выберите основную тему и заполните код и название.";return;}
      this.disabled=true;status.textContent="Сохранение…";
      try{
        const id="topic-override-"+courseSel.value+"-"+topic.id;
        const result=await window.API.saveCustomContent({id:id,mdkId:courseSel.value,type:"topic",sourceTopicId:topic.id,code:code,title:title,content:""});
        if(!result||!result.success)throw new Error(result&&result.error||"Не удалось сохранить тему.");
        await new Promise(resolve=>refreshContent(resolve));fillTopics();mainTopicSel.value=topic.id;loadMainTopic();status.textContent="Основная тема обновлена ✓";
      }catch(error){status.textContent=error.message||"Ошибка сохранения.";}
      finally{this.disabled=false;}
    };
    $("loadExamBankBtn").onclick=loadExamBank;
    $("uploadExamFileBtn").onclick=uploadExamFile;
    $("saveExamBankBtn").onclick=saveExamBank;
    $("examQuestionType").onchange=examTypeFields;$("addExamQuestionBtn").onclick=resetExamQuestionForm;$("saveExamQuestionBtn").onclick=addOrUpdateExamQuestion;$("cancelExamQuestionBtn").onclick=resetExamQuestionForm;$("previewExamQuestionBtn").onclick=previewExamQuestion;examTypeFields();
    examBankSel.onchange=loadExamBank;
    topicSel.onchange=()=>{resetLecture();renderSaved();};
    fileTopicSel.onchange=renderSaved;
    testSel.onchange=()=>{resetTest();renderSaved();};
    function exportKtp(){
      const courseId=courseSel.value,sourceTopics=topics(),courseData=window.MDK_DATA&&window.MDK_DATA[courseId],officialSections=courseData&&Array.isArray(courseData.ktpStructure)?courseData.ktpStructure:[],sourceById=new Map(sourceTopics.map(function(t){return [String(t.id),t];}));
      const officialRows=officialSections.flatMap(function(section){return (section.topics||[]).map(function(item){const sourceId=String(item.sourceTopicId||item.id||"");if(!sourceId)return null;const source=sourceById.get(sourceId)||{id:sourceId,code:item.code||"",title:item.title||""};return Object.assign({},source,{ktpCode:item.code,ktpTitle:item.title,ktpSection:section.code+" — "+section.title});}).filter(Boolean);});
      const officialIds=new Set(officialRows.map(function(t){return String(t.id);}));
      const supplementaryRows=officialRows.length?sourceTopics.filter(function(t){return !officialIds.has(String(t.id));}).map(function(t){return Object.assign({},t,{ktpSection:"Дополнительные темы курса — вне утверждённой структуры"});}):[];
      const allTopics=officialRows.length?officialRows.concat(supplementaryRows):sourceTopics,plans=(window.customContent.lessonPlans||[]).filter(x=>String(x.mdkId)===String(courseId)),rows=[];
      const csvCell=value=>'"'+String(value==null?"":value).replace(/"/g,'""')+'"';
      allTopics.forEach(function(topicRow){
        const topicId=String(topicRow.id),built=getBuiltInTopic(topicId),custom=(window.customContent.topics||[]).find(x=>x.mdkId===courseId&&String(x.id)===topicId&&!x.sourceTopicId);
        const title=String(topicRow.ktpTitle||built&&built.title||custom&&custom.title||topicRow.title||""),code=String(topicRow.ktpCode||built&&built.code||custom&&custom.code||""),section=String(topicRow.ktpSection||"Дополнительная тема курса");
        plans.filter(x=>String(x.topicId)===topicId&&(Number(x.theoryHours)||0)+(Number(x.practiceHours)||0)>0).forEach(function(p){
          const th=Number(p.theoryHours)||0,ph=Number(p.practiceHours)||0;
          rows.push({date:String(p.date||""),group:String(p.group||""),semester:String(p.semester||""),section:section,code:code,topic:title,activityCode:String(p.activityCode||""),activityType:String(p.activityType||""),title:String(p.title||title),pairs:(th+ph)/2,theory:th,practice:ph,kind:String(p.lessonType||"")});
        });
      });
      rows.sort(function(a,b){return (a.date||"9999").localeCompare(b.date||"9999");});
      const theoryTotal=rows.reduce((n,r)=>n+r.theory,0),practiceTotal=rows.reduce((n,r)=>n+r.practice,0);
      const lines=[["№","Дата","Учебная группа","Семестр","Раздел","Код темы","Тема","Вид занятия","Код материала / работы","Тип материала","Наименование занятия","Пары (2 ч)","Теория, ч","Практика, ч","Всего, ч"]];
      rows.forEach(function(r,i){lines.push([i+1,r.date,r.group,r.semester,r.section,r.code,r.topic,r.kind==="theory"?"Теория":r.kind==="practice"?"Практика":r.kind==="mixed"?"Смешанное":"",r.activityCode,r.activityType==="lecture"?"Лекция":r.activityType==="practical"?"Практическая работа":r.activityType==="selfWork"?"Самостоятельная работа":"",r.title,r.pairs,r.theory,r.practice,r.theory+r.practice]);});
      lines.push(["","","","","","","","","","","ИТОГО ПО ДИСЦИПЛИНЕ","",theoryTotal,practiceTotal,theoryTotal+practiceTotal]);
      const csv="\uFEFF"+lines.map(row=>row.map(csvCell).join(";")).join("\r\n"),blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),link=document.createElement("a");
      link.href=url;link.download="KTP_"+courseId+"_"+new Date().toISOString().slice(0,10)+".csv";document.body.appendChild(link);link.click();link.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);
      window.showToast&&window.showToast("КТП выгружен. Занятий: "+rows.length+"; всего часов: "+(theoryTotal+practiceTotal)+".");
    }
    $("lectureExisting").onchange=loadLecture;
    document.querySelectorAll(".phrase-insert").forEach(function(button){button.onclick=function(){const area=$(button.dataset.target);if(!area)return;const phrase=button.dataset.phrase||"",start=area.selectionStart==null?area.value.length:area.selectionStart,end=area.selectionEnd==null?start:area.selectionEnd;area.setRangeText(phrase,start,end,"end");area.focus();area.dispatchEvent(new Event("input",{bubbles:true}));};});
    $("exportKtpBtn").onclick=exportKtp;
    $("uploadLectureFileBtn").onclick=async function(){
      const button=this,input=$("lectureFileInput"),files=Array.from(input.files||[]),status=$("lectureFileStatus"),topicId=topicSel.value;
      if(!topicId||!lectureId){status.textContent="Сначала выберите и сохраните лекцию.";return;}
      if(!files.length){status.textContent="Выберите один или несколько файлов.";return;}
      button.disabled=true;let completed=0;
      try{
        for(const file of files){
          const ext=(file.name.match(/\.([^.]+)$/)||[])[1]||"",isVideo=/^(mp4|webm|mov)$/i.test(ext);
          status.textContent="Файл "+(completed+1)+" из "+files.length+": "+file.name;
          if(isVideo){
            if(file.size>150*1024*1024)throw new Error(file.name+": видео больше 150 МБ.");
            const mime=file.type||({mp4:"video/mp4",webm:"video/webm",mov:"video/quicktime"}[ext.toLowerCase()]||"");
            if(["video/mp4","video/webm","video/quicktime"].indexOf(mime)<0)throw new Error(file.name+": поддерживаются MP4, WEBM и MOV.");
            status.textContent="Подготовка видео "+(completed+1)+" из "+files.length+"…";
            const resumeKey="portal-video-upload:"+courseSel.value+":"+topicId+":"+lectureId;
            const fileMeta={fileName:file.name,size:file.size,lastModified:file.lastModified,mimeType:mime};
            let session=null,uploadedSet=new Set(),saved=null;
            try{saved=JSON.parse(sessionStorage.getItem(resumeKey)||"null");}catch(error){saved=null;}
            if(saved&&saved.uploadId&&saved.fileName===fileMeta.fileName&&saved.size===fileMeta.size&&saved.lastModified===fileMeta.lastModified&&saved.mimeType===fileMeta.mimeType){
              status.textContent="Проверяем ранее загруженные части: "+file.name;
              const state=await window.API.getCourseVideoUploadStatus(saved.uploadId);
              if(!state||!state.success){
                const resumeError=String(state&&state.error||"");
                if(/время загрузки истекло|срок действия сеанса истек|сеанс загрузки истек/i.test(resumeError)){
                  try{sessionStorage.removeItem(resumeKey);}catch(ignore){}
                  saved=null;
                }else{
                  throw new Error(resumeError||"Не удалось проверить сохранённую загрузку видео.");
                }
              }
              if(state&&state.success&&(state.fileName!==file.name||Number(state.size)!==file.size||state.mimeType!==mime))throw new Error("Параметры файла не совпадают с сохранённой загрузкой. Выберите исходный файл.");
              if(state&&state.success){
                session={uploadId:state.uploadId,chunkCount:state.chunkCount,chunkSize:state.chunkSize};
                uploadedSet=new Set((state.uploadedChunks||[]).map(Number));
              }
            }else if(saved){try{sessionStorage.removeItem(resumeKey);}catch(ignore){}}
            if(!session){
              session=await window.API.startCourseVideoUpload({courseId:courseSel.value,topicId:topicId,lectureId:lectureId,fileName:file.name,mimeType:mime,size:file.size});
              if(!session||!session.success)throw new Error(session&&session.error||"Не удалось начать загрузку видео.");
              try{sessionStorage.setItem(resumeKey,JSON.stringify(Object.assign({},fileMeta,{uploadId:session.uploadId})));}catch(ignore){}
            }
            const total=session.chunkCount,chunkSize=session.chunkSize;
            for(let index=0;index<total;index++){
              if(uploadedSet.has(index))continue;
              const buffer=await file.slice(index*chunkSize,Math.min(file.size,(index+1)*chunkSize)).arrayBuffer(),bytes=new Uint8Array(buffer);
              let binary="";for(let i=0;i<bytes.length;i++)binary+=String.fromCharCode(bytes[i]);
              const encoded=btoa(binary);let uploaded=false,lastError=null;
              for(let attempt=0;attempt<3&&!uploaded;attempt++){
                try{await window.API.uploadCourseVideoChunk(session.uploadId,index,encoded);uploaded=true;}
                catch(error){lastError=error;if(attempt<2)await new Promise(resolve=>setTimeout(resolve,900*Math.pow(2,attempt)));}
              }
              if(!uploaded)throw new Error("Не удалось загрузить часть "+(index+1)+" из "+total+": "+(lastError&&lastError.message||"ошибка соединения")+". Выберите тот же файл повторно, чтобы продолжить.");
              status.textContent="Видео "+(completed+1)+"/"+files.length+": "+Math.round((index+1)/total*100)+"%";
            }
            const result=await window.API.finishCourseVideoUpload(session.uploadId);
            if(!result||!result.success)throw new Error(result&&result.error||"Не удалось завершить загрузку видео.");
            try{sessionStorage.removeItem(resumeKey);}catch(ignore){}
          }else{
            if(!/^(pdf|doc|docx|ppt|pptx|odp|zip|jpe?g|png|webp)$/i.test(ext))throw new Error(file.name+": формат не поддерживается. Выберите PDF, DOC, DOCX, PPT, PPTX, ODP, ZIP, JPG, PNG, WEBP или видео.");
            if(file.size>3500000)throw new Error(file.name+": размер больше 3,5 МБ. Видео загружается отдельно — до 150 МБ.");
            const mime=({pdf:"application/pdf",doc:"application/msword",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",ppt:"application/vnd.ms-powerpoint",pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation",odp:"application/vnd.oasis.opendocument.presentation",zip:"application/zip",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp"}[ext.toLowerCase()]||file.type||"");
            const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||""));reader.onerror=()=>reject(new Error("Не удалось прочитать файл "+file.name));reader.readAsDataURL(file);});
            const result=await window.API.uploadCourseFile(courseSel.value,topicId,file.name,file.name,dataUrl,lectureId,lectureStorageSel&&lectureStorageSel.value||"portal");
            if(!result||!result.success)throw new Error(result&&result.error||"Не удалось прикрепить "+file.name+".");
          }
          completed++;
        }
        await new Promise(resolve=>refreshContent(resolve));input.value="";
        status.textContent="К лекции прикреплено файлов: "+completed+" ✓";
      }catch(error){
        await new Promise(resolve=>refreshContent(resolve));
        status.textContent="Успешно прикреплено "+completed+" из "+files.length+". "+(error.message||"Ошибка загрузки.");
      }finally{button.disabled=false;}
    };
    $("uploadCourseFileBtn").onclick=async function(){
      const button=this,input=$("courseFileInput"),file=input.files&&input.files[0],title=$("courseFileTitle").value.trim(),topicId=fileTopicSel.value,status=$("courseFileStatus");
      if(!topicId||!file||!title){status.textContent="Выберите тему, укажите название и выберите PDF/DOC/DOCX.";return;}
      if(file.size>3500000){status.textContent="Файл больше 3,5 МБ. Уменьшите размер и повторите загрузку.";return;}
      const ext=(file.name.match(/\.([^.]+)$/)||[])[1]||"";
      if(!/^(pdf|doc|docx)$/i.test(ext)){status.textContent="Разрешены только PDF, DOC и DOCX.";return;}
      button.disabled=true;status.textContent="Загрузка файла…";
      try{
        const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||""));reader.onerror=()=>reject(new Error("Не удалось прочитать файл."));reader.readAsDataURL(file);});
        const result=await window.API.uploadCourseFile(courseSel.value,topicId,title,file.name,dataUrl,"",storageSel&&storageSel.value||"portal");
        if(!result||!result.success)throw new Error(result&&result.error||"Не удалось загрузить файл.");
        await new Promise(resolve=>refreshContent(resolve));input.value="";$("courseFileTitle").value="";fileTopicSel.value=topicSel.value;
        status.textContent="Файл прикреплён к теме ✓ ("+Math.round(result.size/1024)+" КБ)";
      }catch(error){status.textContent=error.message||"Ошибка загрузки.";}
      finally{button.disabled=false;}
    };
    $("testExisting").onchange=loadTest;
    $("resetLectureBtn").onclick=resetLecture;
    $("resetTestBtn").onclick=resetTest;
    $("cancelQuestionEditBtn").onclick=clearQuestionForm;
    $("newTopicKind").onchange=function(){
      const parent=$("newTopicParent"),subtopic=this.value==="subtopic";
      parent.disabled=!subtopic;
      if(!subtopic)parent.value="";
      if(subtopic)parent.focus();
    };
    $("createTopicBtn").onclick=function(){
      const code=$("newTopicCode").value.trim(),title=$("newTopicTitle").value.trim(),status=$("topicStatus"),kind=$("newTopicKind").value;
      if(!code||!title){status.textContent="Заполните код и название.";return;}
      const parentTopicId=kind==="subtopic"?$("newTopicParent").value:"";
      if(kind==="subtopic"&&!parentTopicId){status.textContent="Для подраздела выберите родительский раздел.";return;}
      if(editingTopicId&&parentTopicId===editingTopicId){status.textContent="Нельзя сделать раздел родителем самого себя.";return;}
      const id=editingTopicId||("custom-"+Date.now());status.textContent="Сохранение…";
      window.API.saveCustomContent({id:id,mdkId:courseSel.value,type:"topic",title:title,content:"",code:code,parentTopicId:parentTopicId,planResetVersion:1}).then(r=>{
        if(!r.success)throw new Error(r.error||"Ошибка");return window.loadGlobalCustomContent?new Promise(resolve=>window.loadGlobalCustomContent(resolve)):null;
      }).then(()=>{
        const wasEditing=!!editingTopicId;editingTopicId="";
        fillTopics();topicSel.value=id;testSel.value=id;renderSaved();renderTopicHierarchy();
        status.textContent=wasEditing?"Изменения структуры сохранены ✓":(kind==="subtopic"?"Подраздел добавлен ✓":"Раздел добавлен ✓");
        $("newTopicCode").value="";$("newTopicTitle").value="";$("newTopicParent").value="";$("newTopicKind").value="section";$("newTopicParent").disabled=true;$("createTopicBtn").textContent="Добавить в структуру";
      }).catch(e=>status.textContent=e.message);
    };
    $("saveLectureBtn").onclick=function(){
      const topicId=topicSel.value,title=$("lectureTitle").value.trim(),content=$("lectureBody").value.trim(),status=$("lectureStatus");
      if(!topicId||!title||!content){status.textContent="Выберите тему и заполните название и текст.";return;}
      const selectedLectureId=$("lectureExisting").value,ktpMainTopicId=selectedLectureId.indexOf("ktpmain:")===0?selectedLectureId.slice(8):"";
      const isKtpMainLecture=!!ktpMainTopicId;
      const sourceIndex=builtInLectureIndex,base=sourceIndex!==null?getBuiltInLectures(getBuiltInTopic(topicId))[sourceIndex]:null;
      const slug=base?String(base.code||sourceIndex).replace(/[^A-Za-z0-9._-]/g,"-"):"";
      // Keep one stable ID across retries. If the browser times out while Apps Script
      // is still committing the first request, the next click updates the same row
      // instead of creating a second copy of the lecture.
      const id=lectureId||(base?("lec-override-"+courseSel.value+"-"+topicId+"-"+slug):(isKtpMainLecture?getKtpMainLectureId(ktpMainTopicId):("lec-"+Date.now())));
      lectureId=id;
      const targetGroups=$("lectureTargetGroups").value.split(/[;\n]/).map(function(group){return group.trim();}).filter(Boolean);
      const previousLecture=records("lecture",topicId).find(function(item){return String(item.id)===String(id);});
      const payload={id:id,mdkId:courseSel.value,topicId:topicId,type:"lecture",title:title,code:base?base.code:(isKtpMainLecture?"Основная лекция":"Доп. лекция"),content:content,homework:$("lectureHomework")?$("lectureHomework").value.trim():"",targetGroups:targetGroups,planDate:previousLecture&&previousLecture.planDate||"",planHours:previousLecture&&previousLecture.planHours!=null?previousLecture.planHours:"",planKind:previousLecture&&previousLecture.planKind||""};
      if(isKtpMainLecture)payload.isKtpMainLecture=true;
      if(base){payload.isBuiltInOverride=true;payload.sourceLectureCode=base.code;payload.hidden=previousLecture&&previousLecture.hidden===true;}
      const saveButton=$("saveLectureBtn");
      if(saveButton.disabled)return;
      saveButton.disabled=true;
      status.textContent="Сохранение…";
      window.API.saveCustomContent(payload).then(r=>{
        if(!r||!r.success)throw new Error(r&&r.error||"Ошибка сохранения");
        // Apps Script success is the authoritative write confirmation. Update
        // the editor's local snapshot immediately, then refresh it from the server.
        // If that read fails or returns an older snapshot, keep the saved row visible.
        upsertLectureInEditor(payload);
        renderSaved();
        return new Promise(resolve=>refreshContent(function(loadSucceeded){
          // Check the fresh server snapshot before restoring the local optimistic row.
          // Otherwise the local upsert above can make a missing server record look confirmed.
          const persisted=records("lecture",topicId).find(function(item){return String(item.id)===String(id);});
          const matches=!!persisted&&String(persisted.mdkId||"")===String(courseSel.value)&&String(persisted.topicId||"")===String(topicId)&&String(persisted.type||"lecture")==="lecture"&&String(persisted.title||"")===title&&String(persisted.content||"")===content&&String(persisted.homework||"")===String(payload.homework||"");
          upsertLectureInEditor(payload);
          renderSaved();
          resolve(loadSucceeded===true&&matches);
        }));
      }).then(listConfirmed=>{
        $("lectureExisting").value=sourceIndex!==null?("builtin:"+sourceIndex):(isKtpMainLecture?("ktpmain:"+ktpMainTopicId):id);
        $("saveLectureBtn").textContent=sourceIndex!==null?"Сохранить основную лекцию":(isKtpMainLecture?"Сохранить основную лекцию темы":"Сохранить изменения лекции");
        $("deleteLectureBtn").disabled=false;
        status.textContent=(sourceIndex!==null?"Основная лекция":(isKtpMainLecture?"Основная лекция темы":"Дополнительная лекция"))+
          (listConfirmed?" сохранена ✓":" сохранена на сервере ✓. Добавлена в список редактора; серверный список пока не подтвердил обновление.");
      }).catch(e=>{
        status.textContent=(e&&e.message?e.message:"Ошибка сохранения")+". ID материала сохранён: повторное нажатие обновит эту же запись.";
      }).finally(()=>{saveButton.disabled=false;});
    };
    $("deleteLectureBtn").onclick=async function(){
      if(builtInLectureIndex!==null){
        const base=getBuiltInLectures(getBuiltInTopic(topicSel.value))[builtInLectureIndex];if(!base)return;
        const existing=records("lecture",topicSel.value).find(x=>x.isBuiltInOverride===true&&String(x.sourceLectureCode||"")===String(base.code||""));
        const restoring=!!(existing&&existing.hidden===true);
        if(!confirm(restoring?"Вернуть основную лекцию в курс?":"Исключить основную лекцию из курса? Текст не удаляется безвозвратно — лекцию можно будет вернуть."))return;
        this.disabled=true;$("lectureStatus").textContent=restoring?"Восстановление лекции…":"Исключение лекции…";
        try{
          const id=existing&&existing.id||("lec-override-"+courseSel.value+"-"+topicSel.value+"-"+String(base.code||builtInLectureIndex).replace(/[^A-Za-z0-9._-]/g,"-"));
          const result=await window.API.saveCustomContent({id:id,mdkId:courseSel.value,topicId:topicSel.value,type:"lecture",title:existing&&existing.title||base.title,code:base.code,content:existing&&existing.content||base.content||"",homework:existing&&existing.homework||"",targetGroups:existing&&existing.targetGroups||[],isBuiltInOverride:true,sourceLectureCode:base.code,hidden:!restoring});
          if(!result||!result.success)throw new Error(result&&result.error||"Не удалось изменить видимость лекции.");
          await new Promise(resolve=>refreshContent(resolve));loadLecture();
          $("lectureStatus").textContent=restoring?"Основная лекция возвращена в курс ✓":"Лекция исключена из курса. Её можно вернуть выбором этой лекции.";
        }catch(error){$("lectureStatus").textContent=error.message||"Ошибка изменения лекции.";}
        finally{this.disabled=false;}
        return;
      }
      if(!lectureId||!confirm("Полностью удалить выбранную дополнительную лекцию? Связанные файлы будут удалены из портала; файлы Google Drive попадут в корзину. Ранее скачанные копии автоматически не удаляются."))return;
      const id=lectureId;this.disabled=true;$("lectureStatus").textContent="Полное удаление лекции и вложений…";
      try{const r=await window.API.deleteCustomContent(id,courseSel.value);if(!r||!r.success)throw new Error(r&&r.error||"Ошибка удаления");resetLecture();await new Promise(resolve=>refreshContent(resolve));$("lectureStatus").textContent="Лекция и связанные файлы удалены.";}
      catch(error){$("lectureStatus").textContent=error.message||"Ошибка удаления.";}
      finally{this.disabled=false;}
    };
    $("addQuestionBtn").onclick=function(){
      const q=$("qText").value.trim(),enteredOptions=["qA","qB","qC","qD"].map(id=>$(id).value.trim()),correct=Number($("qCorrect").value);
      const image=window.__ceCurrentQuestionImage;const meta=window.__ceQuestionMeta&&window.__ceQuestionMeta[editingQuestion>=0?editingQuestion:draft.length]||{};const kind=meta.kind||"single",matching=kind==="matching"||kind==="match",ordering=kind==="order"||kind==="ordering",numeric=kind==="numeric"||kind==="num"||kind==="number",shortText=kind==="short_text"||kind==="text",trueFalse=kind==="true_false"||kind==="tf";const pairs=Array.isArray(meta.pairs)?meta.pairs:[],items=Array.isArray(meta.items)?meta.items:[],numericAnswer=meta.numericAnswer,tolerance=Number(meta.tolerance);
      const options=trueFalse?["Верно","Неверно"]:matching?pairs.map(pair=>pair.right):ordering||numeric||shortText?[]:enteredOptions;
      if(!q||(!matching&&!ordering&&!numeric&&!trueFalse&&options.some(x=>!x))||(matching&&(pairs.length<2||pairs.some(pair=>!pair.left||!pair.right)))||(ordering&&(items.length<2||items.some(x=>!x)||new Set(items).size!==items.length))||(numeric&&(!meta.extra.trim()||!Number.isFinite(numericAnswer)||!Number.isFinite(tolerance)||tolerance<0||tolerance>1000000000))||(shortText&&!String(meta.textAnswer||"").trim())){window.showToast(matching?"Для соответствия добавьте минимум две пары.":ordering?"Введите минимум два непустых разных элемента последовательности — каждый с новой строки.":numeric?"Укажите правильное число и допустимую погрешность от 0 до 1 000 000 000.":shortText?"Введите эталонный текстовый ответ.":"Заполните вопрос и все четыре варианта ответа.","err");return;}
      if((kind==="multi"||kind==="multiple"||kind==="multiple_choice")&&(!Array.isArray(meta.correctAnswers)||meta.correctAnswers.length<2)){window.showToast("Для множественного выбора отметьте минимум два правильных варианта (например, А, В).","err");return;}const item={q:q,options:options,items:ordering?items:[],correctOrder:ordering?items.slice():[],correct:correct,correctAnswer:numeric?String(numericAnswer):shortText?String(meta.textAnswer||""):"",tolerance:numeric?tolerance:undefined,pairs:matching?pairs:[],imageRef:image&&image.imageRef||"",imageData:image&&image.imageData||"",kind:kind,correctAnswers:meta.correctAnswers||[],extra:meta.extra||"",feedback:meta.feedback||""};
      if(editingQuestion>=0)draft[editingQuestion]=item;else draft.push(item);
      clearQuestionForm();drawDraft();
    };
    $("previewTestBtn").onclick=previewTest;
    $("saveTestBtn").onclick=function(){
      const topicId=testSel.value,title=$("testTitle").value.trim(),status=$("testStatus");
      if(!topicId||!title||!draft.length){status.textContent="Укажите тему, название и добавьте хотя бы один вопрос.";return;}
      const id=testId||("test-"+Date.now());status.textContent="Сохранение…";
      window.API.saveCustomContent({id:id,mdkId:courseSel.value,topicId:topicId,type:"test",title:title,questions:draft.map(q=>({q:q.q,options:(q.options||[]).slice(),items:Array.isArray(q.items)?q.items.slice():[],correctOrder:Array.isArray(q.correctOrder)?q.correctOrder.slice():[],correctAnswer:q.correctAnswer,tolerance:q.tolerance,pairs:Array.isArray(q.pairs)?q.pairs.map(pair=>({left:pair.left,right:pair.right})):[],correct:q.correct,imageRef:q.imageRef||"",kind:q.kind||"single",type:q.kind||"single",correctAnswers:q.correctAnswers||[],extra:q.extra||"",feedback:q.feedback||""})),variantCount:$("ceVariantCount")?Number($("ceVariantCount").value)||1:1,questionOrder:$("ceShuffleQuestions")?$("ceShuffleQuestions").value:"fixed",optionOrder:$("ceShuffleOptions")?$("ceShuffleOptions").value:"fixed"}).then(r=>{
        if(!r.success)throw new Error(r.error||"Ошибка сохранения");
        testId=id;return new Promise(resolve=>refreshContent(resolve));
      }).then(()=>{$("testExisting").value=id;$("saveTestBtn").textContent="Сохранить изменения теста";$("deleteTestBtn").disabled=false;status.textContent="Тест сохранён ✓ ("+draft.length+" заданий)";previewTest();}).catch(e=>status.textContent=e.message);
    };
    $("deleteTestBtn").onclick=function(){
      if(!testId||!confirm("Удалить выбранный тест? Результаты студентов в журнале сохранятся."))return;
      const id=testId;$("testStatus").textContent="Удаление…";
      window.API.deleteCustomContent(id,courseSel.value).then(r=>{if(!r.success)throw new Error(r.error||"Ошибка удаления");resetTest();return new Promise(resolve=>refreshContent(resolve));}).then(()=>$("testStatus").textContent="Тест удалён.").catch(e=>$("testStatus").textContent=e.message);
    };
    drawDraft();
    refreshContent();
    loadExamBank();
  };

  document.addEventListener("DOMContentLoaded",function(){filterCoursePicker();updateCourseChrome();});
  console.log("[course-admin] modular courses, permissions and content editor loaded");
})();