"use strict";
(function(){
var providers=[
 {id:"google",name:"Google Drive",icon:"🟦",description:"Личная папка приложения в Google Drive."},
 {id:"yandex",name:"Яндекс Диск",icon:"🔴",description:"Отдельная папка приложения в Яндекс Диске."},
 {id:"onedrive",name:"OneDrive",icon:"☁️",description:"Папка приложения в личном OneDrive."},
 {id:"dropbox",name:"Dropbox",icon:"📦",description:"Папка приложения Dropbox с ограниченными правами."}
];
window.renderTeacherStoragePage=function(){
 var app=document.getElementById("app"),crumb=document.getElementById("crumbs"),state=window.state||{},staff=state.staff,student=state.student;
 var isTeacher=!!(staff&&["teacher","admin"].includes(String(staff.role||"").toLowerCase())),isStudent=!!student;
 if(crumb)crumb.textContent="Мои хранилища";
 if(!app)return;
 if(!isTeacher&&!isStudent){app.innerHTML='<section class="module">⛔ Войдите в портал, чтобы подключить личное хранилище.</section>';return;}
 var backHref=isTeacher?"#/teacher-dashboard":"#/",backLabel=isTeacher?"Панель преподавателя":"В учебный портал";
 app.innerHTML='<section class="teacher-storage-page"><header class="teacher-storage-head"><div><a href="'+backHref+'">← '+backLabel+'</a><h1>☁️ Мои хранилища</h1><p>Личные облака вашей учётной записи. Доступ к ним есть только у вас.</p></div><button class="btn ghost" id="teacherStorageRefresh">↻ Обновить</button></header>'+
 '<div class="teacher-storage-notice"><b>Как это будет работать</b><p>'+(isTeacher?'Подключённый диск можно выбрать при загрузке документов к теме или лекции. Здесь также доступны резервные копии ваших авторских материалов. В копию входят авторские материалы и вложенные PDF, DOC, DOCX и ZIP (до 3,5 МБ каждый).':'Подключите своё облако для личного хранения. Преподаватель не получает доступ к вашим личным файлам. Работы к заданиям по-прежнему отправляются через форму соответствующего задания.')+'</p></div>'+
 '<div id="teacherStorageCards" class="teacher-storage-grid"><p>Загружаем подключённые хранилища…</p></div><section id="teacherStorageFiles" class="teacher-storage-files" hidden aria-live="polite"></section><p id="teacherStorageStatus" role="status" aria-live="polite"></p>'+
 '<section class="teacher-storage-ios"><h2>🍎 iCloud Drive и приложение «Файлы» на iPhone/iPad</h2><p>На iPhone или iPad при прикреплении документа нажмите выбор файла → «Обзор» → «iCloud Drive». Чтобы сохранить скачанный из портала файл в iCloud, откройте меню iOS «Поделиться» → «Сохранить в Файлы».</p><p><b>Важно:</b> Apple не предоставляет сторонним сайтам обычное OAuth-подключение ко всему iCloud Drive. Поэтому портал использует системный файловый доступ iOS, а не запрашивает пароль Apple ID. Это выбор и сохранение файлов через приложение «Файлы», не постоянная фоновая синхронизация.</p></section>'+
 '<details class="teacher-storage-security"><summary>О безопасности и доступах</summary><p>Портал запрашивает доступ только к папке приложения там, где это поддерживает провайдер. Токены хранятся на сервере Apps Script отдельно для каждого пользователя и провайдера; они не передаются другим ученикам или преподавателям. Отключение удаляет связь портала с облаком, но не удаляет файлы из него.</p></details></section>';
 var status=document.getElementById("teacherStorageStatus"),cards=document.getElementById("teacherStorageCards");
 function message(s,isError){if(status){status.textContent=s||"";status.className=isError?"is-error":"is-ok";}}
 function esc(value){return String(value==null?"":value).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/\x27/g,"&#39;");}
 function render(data){
  cards.innerHTML=providers.map(function(p){
   var v=(data.providers||{})[p.id]||{},connected=!!v.connected,configured=!!v.configured;
   var providerBackups=(data.backups||[]).filter(function(b){return b.provider===p.id;});
   var backupInfo="";
   if(isTeacher)backupInfo=providerBackups.length?'<div class="teacher-storage-backup-info"><p>Резервные копии:</p>'+providerBackups.map(function(b){return '<div class="teacher-storage-backup-row"><span>'+esc(b.fileName)+' · '+esc(b.itemCount)+' материалов</span> <button class="btn ghost" data-restore="'+esc(b.id)+'">Проверить и восстановить</button></div>';}).join('')+'</div>':'<p class="teacher-storage-backup-info">Резервная копия ещё не создавалась</p>';
   var action=connected?'<button class="btn ghost" data-list="'+p.id+'">Мои файлы</button>'+(isTeacher?'<button class="btn" data-backup="'+p.id+'">Создать резервную копию</button>':'')+'<button class="btn ghost" data-disconnect="'+p.id+'">Отключить</button>':configured?'<button class="btn" data-connect="'+p.id+'">Подключить</button>':'<button class="btn ghost" disabled>Ожидает настройки администратором</button>';
   var statusLabel=connected?"Подключено":configured?"Не подключено":"Не настроено";
   if(v.configurationMessage)backupInfo+='<p class="teacher-storage-config-error">'+esc(v.configurationMessage)+'</p>';
   return '<article class="teacher-storage-card"><div class="teacher-storage-card-top"><span class="teacher-storage-icon">'+p.icon+'</span><span class="teacher-storage-state '+(connected?'is-connected':'')+'">'+statusLabel+'</span></div><h2>'+p.name+'</h2><p>'+p.description+'</p>'+backupInfo+'<div class="teacher-storage-card-actions">'+action+'</div></article>';
  }).join("");
  cards.querySelectorAll("[data-connect]").forEach(function(btn){btn.addEventListener("click",function(){
   var provider=btn.getAttribute("data-connect"),popup=window.open("about:blank","portalCloudOAuth","width=620,height=760");
   btn.disabled=true;message("Подготавливаем безопасное подключение…");
   window.API.beginTeacherCloudOAuth(provider).then(function(r){if(!r||!r.success||!r.url)throw Error(r&&r.error||"Не удалось начать подключение");if(popup&&!popup.closed)popup.location.href=r.url;else window.location.href=r.url;message("Завершите вход в открывшемся окне. Затем обновите список хранилищ.");}).catch(function(e){if(popup&&!popup.closed)popup.close();message(e.message,true);btn.disabled=false;});
  });});
  cards.querySelectorAll("[data-list]").forEach(function(btn){btn.addEventListener("click",function(){
   var provider=btn.getAttribute("data-list"),panel=document.getElementById("teacherStorageFiles");
   btn.disabled=true;message("Загружаем список файлов из личного облака…");
   window.API.getPersonalCloudFiles(provider).then(function(r){
    if(!r||!r.success)throw Error(r&&r.error||"Не удалось получить список файлов");
    var files=Array.isArray(r.files)?r.files:[];
    panel.hidden=false;
    panel.innerHTML='<h2>Файлы в '+esc((providers.find(function(p){return p.id===provider;})||{}).name||provider)+'</h2>'+
      (files.length?'<ul class="teacher-storage-file-list">'+files.map(function(file,i){
       var size=Number(file.size||0),sizeLabel=size?(size<1024?size+" Б":(size/1024).toFixed(1)+" КБ"):"Размер не указан";
       var date=file.modifiedAt?new Date(file.modifiedAt).toLocaleString("ru-RU"):"";
       return '<li><span class="teacher-storage-file-name">'+esc(file.name)+'</span><small>'+esc(sizeLabel)+(date?' · '+esc(date):'')+'</small><button class="btn ghost" type="button" data-download-file="'+i+'"'+(size>2*1024*1024?' disabled title="Файл больше 2 МБ — скачайте его напрямую из облака"':'')+'>Скачать</button></li>';
      }).join("")+'</ul>':'<p>В папке портала пока нет файлов.</p>')+
      (r.truncated?'<p class="teacher-storage-files-note">Показаны первые 100 файлов. Остальные пока не отображаются.</p>':'')+
      '<p class="teacher-storage-files-note">Скачивание доступно для файлов до 2 МБ. Загрузка и удаление пока не добавлены.</p>';
    panel.querySelectorAll("[data-download-file]").forEach(function(downloadBtn){
      downloadBtn.addEventListener("click",function(){
       var file=files[Number(downloadBtn.getAttribute("data-download-file"))];
       if(!file)return;
       downloadBtn.disabled=true;message("Подготавливаем файл для скачивания…");
       window.API.downloadPersonalCloudFile(provider,file.id).then(function(result){
        if(!result||!result.success||!result.contentBase64)throw Error(result&&result.error||"Не удалось скачать файл");
        var link=document.createElement("a");
        link.href="data:"+(result.mimeType||"application/octet-stream")+";base64,"+result.contentBase64;
        link.download=String(result.fileName||file.name||"download");
        document.body.appendChild(link);link.click();link.remove();message("Файл подготовлен к скачиванию.");
       }).catch(function(error){message(error.message,true);}).finally(function(){downloadBtn.disabled=false;});
      });
     });
     message("Список файлов загружен.");
   }).catch(function(e){message(e.message,true);}).finally(function(){btn.disabled=false;});
  });});
  cards.querySelectorAll("[data-backup]").forEach(function(btn){btn.addEventListener("click",function(){
   var provider=btn.getAttribute("data-backup");btn.disabled=true;message("Создаём резервную копию авторских материалов… Не закрывайте страницу.");
   window.API.backupTeacherMaterials(provider).then(function(r){if(!r||!r.success)throw Error(r&&r.error||"Не удалось создать резервную копию");message("Копия сохранена: "+r.fileName+" · "+r.itemCount+" материалов · "+(r.attachmentCount||0)+" вложений · "+r.courseCount+" дисциплин.");load();}).catch(function(e){message(e.message,true);btn.disabled=false;});
  });});
  cards.querySelectorAll("[data-restore]").forEach(function(btn){btn.addEventListener("click",function(){
   var backupId=btn.getAttribute("data-restore");btn.disabled=true;message("Проверяем архив и права доступа…");
   window.API.previewTeacherRestore(backupId).then(function(p){if(!p||!p.success)throw Error(p&&p.error||"Не удалось проверить архив");var detail="Архив: "+p.fileName+"\nМатериалов: "+p.itemCount+"\nДисциплин: "+p.courseIds.join(", ")+"\nВложений: "+p.attachmentCount+" ("+Math.round(p.attachmentBytes/1024)+" КБ)\n\nМатериалы будут добавлены с новыми идентификаторами. Существующие записи не перезаписываются. Продолжить?";if(!window.confirm(detail)){btn.disabled=false;message("Восстановление отменено.");return null;}message("Восстанавливаем материалы и защищённые вложения…");return window.API.restoreTeacherMaterials(backupId);}).then(function(r){if(!r)return;if(!r.success)throw Error(r.error||"Не удалось восстановить архив");message("Восстановлено: "+r.restoredCount+" материалов, вложений: "+r.attachmentCount+".");load();}).catch(function(e){message(e.message,true);btn.disabled=false;});
  });});
  cards.querySelectorAll("[data-disconnect]").forEach(function(btn){btn.addEventListener("click",function(){
   var provider=btn.getAttribute("data-disconnect");if(!window.confirm("Отключить это облачное хранилище от портала? Файлы в облаке останутся на месте."))return;
   btn.disabled=true;window.API.disconnectTeacherCloudStorage(provider).then(function(r){if(!r||!r.success)throw Error(r&&r.error||"Не удалось отключить хранилище");message("Хранилище отключено.");load();}).catch(function(e){message(e.message,true);btn.disabled=false;});
  });});
 }
 function load(){cards.innerHTML="<p>Загружаем…</p>";window.API.getTeacherCloudStorage().then(function(r){if(!r||!r.success)throw Error(r&&r.error||"Не удалось получить список хранилищ");render(r);}).catch(function(e){cards.innerHTML="";message(e.message,true);});}
 document.getElementById("teacherStorageRefresh").addEventListener("click",load);load();
};
})();