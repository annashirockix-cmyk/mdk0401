"use strict";
(function(){
  function esc(value){return String(value==null?"":value).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function staff(){var s=window.state||{},u=s.staff||null,role=String(u&&u.role||"").toLowerCase();return !!u&&(role==="teacher"||role==="admin"||role.indexOf("админ")>=0||role.indexOf("преподав")>=0||!!s.admin);}
  function formatTime(seconds){var s=Math.max(0,Math.floor(seconds||0));return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");}
  window.renderScreenStudioPage=async function(){
    if(window._screenStudioCleanup)window._screenStudioCleanup();
    if(!staff()){location.hash="#/";return;}
    var app=document.getElementById("app");if(!app)return;
    app.innerHTML='<section class="card" style="padding:clamp(14px,2vw,24px)"><h1>🖥️ Видеостудия: запись экрана и приложений</h1><p style="color:var(--muted)">Записывайте весь экран, отдельное окно или вкладку браузера для учебных объяснений. Готовую запись можно скачать или прикрепить к сохранённой лекции как защищённый учебный видеофайл.</p><div class="card" style="background:var(--card-soft)"><h2>1. Параметры записи</h2><label style="display:flex;gap:8px;align-items:center;margin:10px 0"><input type="checkbox" id="screenMic" checked> Записывать микрофон</label><p class="sc-muted">После нажатия «Начать запись» браузер покажет окно выбора: весь экран, окно приложения или вкладка. Чтобы записать звук вкладки/системы, включите передачу звука в самом окне браузера — доступность зависит от браузера и операционной системы.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" id="screenStart" type="button">● Начать запись</button><button class="btn ghost" id="screenPause" type="button" disabled>Ⅱ Пауза</button><button class="btn ghost" id="screenResume" type="button" disabled>▶ Продолжить</button><button class="btn ghost" id="screenStop" type="button" disabled>■ Завершить</button><span id="screenTimer" style="align-self:center;font-weight:700">00:00</span></div><p id="screenStatus" role="status" aria-live="polite" style="min-height:1.5em;color:var(--muted)"></p></div><div class="card" style="margin-top:12px"><h2>2. Предпросмотр и сохранение</h2><video id="screenPreview" controls playsinline style="width:100%;max-height:420px;background:#111;border-radius:12px" hidden></video><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn ghost" id="screenDownload" type="button" disabled>Скачать видео</button><span id="screenFileInfo" class="sc-muted"></span></div></div><div class="card" id="screenAttachCard" style="margin-top:12px"><h2>3. Прикрепить к лекции</h2><p class="sc-muted">Можно выбрать только уже сохранённую дополнительную лекцию. Видео будет загружено в закрытое хранилище портала и станет доступно учащимся по правилам доступа к этой дисциплине.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px"><label>Дисциплина<select id="screenCourse" class="self-input"><option value="">Загрузка…</option></select></label><label>Тема<select id="screenTopic" class="self-input"><option value="">Выберите тему</option></select></label><label>Лекция<select id="screenLecture" class="self-input"><option value="">Выберите лекцию</option></select></label></div><button class="btn primary" id="screenUpload" type="button" disabled style="margin-top:12px">Загрузить и прикрепить к лекции</button><progress id="screenProgress" value="0" max="100" style="width:100%;margin-top:12px" hidden></progress><p id="screenUploadStatus" role="status" aria-live="polite" style="color:var(--muted)"></p></div><div class="card" style="margin-top:12px"><h3>Ограничения</h3><ul><li>Запись работает в браузерах, поддерживающих захват экрана и MediaRecorder; обычно это актуальные версии Chrome и Edge.</li><li>Максимальный размер файла для прикрепления к лекции — 150 МБ. Если файл больше, скачайте его и уменьшите размер перед загрузкой.</li><li>Перед записью закройте личные сообщения, пароли и другие конфиденциальные окна. Записывайте только материалы, которые разрешено показывать учащимся.</li><li>Видеозаписи хранятся отдельно от социальной ленты; в текстовые публикации они не попадают.</li></ul></div></section>';
    var $=function(id){return app.querySelector("#"+id);};
    var displayStream=null,micStream=null,combinedStream=null,recorder=null,chunks=[],recordedBlob=null,previewUrl="",elapsed=0,timer=null,lectures=[];
    function status(message){var node=$("screenStatus");if(node)node.textContent=message||"";}
    function uploadStatus(message){var node=$("screenUploadStatus");if(node)node.textContent=message||"";}
    function selectedLecture(){var select=$("screenLecture");return select?lectures.find(function(x){return String(x.id)===select.value;})||null:null;}
    function updateUploadButton(){var button=$("screenUpload");if(!button)return;var item=selectedLecture();button.disabled=!recordedBlob||!item||recordedBlob.size>150*1024*1024;}
    function stopStreams(){[displayStream,micStream,combinedStream].forEach(function(stream){if(stream)stream.getTracks().forEach(function(track){try{track.stop();}catch(e){}});});displayStream=micStream=combinedStream=null;}
    function resetControls(){var values=[["screenStart",false],["screenPause",true],["screenResume",true],["screenStop",true]];values.forEach(function(pair){var node=$(pair[0]);if(node)node.disabled=pair[1];});}
    function finishRecording(){
      if(recorder&&recorder.state!=="inactive"){try{recorder.stop();}catch(e){}}
    }
    function recordingStopped(){
      if(timer){clearInterval(timer);timer=null;}
      stopStreams();resetControls();
      var preview=$( "screenPreview" );if(!preview||!app.contains(preview))return;
      if(!chunks.length){status("Запись не содержит данных. Попробуйте ещё раз.");return;}
      var mime=(recorder&&recorder.mimeType||"video/webm").split(";")[0].toLowerCase();
      recordedBlob=new Blob(chunks,{type:mime});
      if(previewUrl)URL.revokeObjectURL(previewUrl);
      previewUrl=URL.createObjectURL(recordedBlob);
      $("screenPreview").src=previewUrl;$("screenPreview").hidden=false;
      $("screenDownload").disabled=false;
      $("screenFileInfo").textContent=(recordedBlob.size/1024/1024).toFixed(1)+" МБ · "+mime;
      if(recordedBlob.size>150*1024*1024)status("Запись готова, но превышает лимит загрузки 150 МБ. Скачайте и сожмите файл.");
      else status("Запись готова. Просмотрите видео, скачайте его или прикрепите к лекции.");
      updateUploadButton();
    }
    async function startRecording(){
      if(!navigator.mediaDevices||!navigator.mediaDevices.getDisplayMedia||!window.MediaRecorder){status("Этот браузер не поддерживает запись экрана. Откройте портал в актуальном Chrome или Edge.");return;}
      $("screenStart").disabled=true;status("Откройте окно выбора экрана или приложения…");
      try{
        displayStream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:30,max:60}},audio:true});
        if($("screenMic").checked&&navigator.mediaDevices.getUserMedia){
          try{micStream=await navigator.mediaDevices.getUserMedia({audio:true});}catch(micError){status("Микрофон не подключён; запись экрана продолжится без него.");}
        }
        var tracks=displayStream.getVideoTracks().concat(displayStream.getAudioTracks(),micStream?micStream.getAudioTracks():[]);
        combinedStream=new MediaStream(tracks);
        var candidates=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm","video/mp4"],chosen="";
        for(var i=0;i<candidates.length;i++)if(MediaRecorder.isTypeSupported(candidates[i])){chosen=candidates[i];break;}
        recorder=chosen?new MediaRecorder(combinedStream,{mimeType:chosen,videoBitsPerSecond:2200000,audioBitsPerSecond:128000}):new MediaRecorder(combinedStream);
        chunks=[];recordedBlob=null;$("screenPreview").hidden=true;$("screenDownload").disabled=true;$("screenFileInfo").textContent="";$("screenUpload").disabled=true;uploadStatus("");
        recorder.ondataavailable=function(event){if(event.data&&event.data.size)chunks.push(event.data);};
        recorder.onstop=recordingStopped;
        recorder.onerror=function(event){status("Ошибка записи: "+(event.error&&event.error.message||"неизвестная ошибка"));};
        recorder.start(1000);elapsed=0;$("screenTimer").textContent="00:00";
        startTimer();
        $("screenStart").disabled=true;$("screenPause").disabled=false;$("screenResume").disabled=true;$("screenStop").disabled=false;
        var videoTrack=displayStream.getVideoTracks()[0];if(videoTrack)videoTrack.addEventListener("ended",finishRecording,{once:true});
        var audioCount=displayStream.getAudioTracks().length+(micStream?micStream.getAudioTracks().length:0);
        status("Идёт запись экрана"+(audioCount?" со звуком.":" без аудиодорожки.")+" Не закрывайте эту вкладку.");
      }catch(error){stopStreams();resetControls();status(error&&error.name==="NotAllowedError"?"Вы отменили выбор экрана или не разрешили захват.":("Не удалось начать запись: "+(error.message||error)));}
    }
    function startTimer(){if(timer)clearInterval(timer);timer=setInterval(function(){elapsed++;var node=$("screenTimer");if(node)node.textContent=formatTime(elapsed);},1000);}
    function pause(){if(recorder&&recorder.state==="recording"){recorder.pause();if(timer){clearInterval(timer);timer=null;}var pauseButton=$("screenPause"),resumeButton=$("screenResume");if(pauseButton)pauseButton.disabled=true;if(resumeButton)resumeButton.disabled=false;status("Запись приостановлена.");}}
    function resume(){if(recorder&&recorder.state==="paused"){recorder.resume();var pauseButton=$("screenPause"),resumeButton=$("screenResume");if(pauseButton)pauseButton.disabled=false;if(resumeButton)resumeButton.disabled=true;startTimer();status("Запись продолжается.");}}
    function cleanupStudio(){if(timer){clearInterval(timer);timer=null;}var activeRecorder=recorder;recorder=null;if(activeRecorder){activeRecorder.onstop=null;activeRecorder.onerror=null;if(activeRecorder.state!=="inactive"){try{activeRecorder.stop();}catch(e){}}}stopStreams();resetControls();if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl="";}}
    function fileName(){var stamp=new Date().toISOString().replace(/[:.]/g,"-");return "screen-lesson-"+stamp+(recordedBlob&&recordedBlob.type==="video/mp4"?".mp4":".webm");}
    function download(){if(!recordedBlob)return;var url=URL.createObjectURL(recordedBlob),a=document.createElement("a");a.href=url;a.download=fileName();document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);}
    async function base64(blob){var bytes=new Uint8Array(await blob.arrayBuffer()),binary="",step=0x8000;for(var i=0;i<bytes.length;i+=step)binary+=String.fromCharCode.apply(null,bytes.subarray(i,Math.min(i+step,bytes.length)));return btoa(binary);}
    async function upload(){
      if(!recordedBlob){uploadStatus("Сначала запишите видео.");return;}
      var item=selectedLecture();if(!item){uploadStatus("Выберите сохранённую лекцию.");return;}
      if(recordedBlob.size>150*1024*1024){uploadStatus("Размер видео превышает лимит 150 МБ.");return;}
      var mime=recordedBlob.type.split(";")[0].toLowerCase(),extension=mime==="video/mp4"?"mp4":"webm",name=fileName();
      $("screenUpload").disabled=true;$("screenProgress").hidden=false;$("screenProgress").value=0;uploadStatus("Создаём защищённую загрузку…");
      try{
        var started=await window.API.startCourseVideoUpload({courseId:item.mdkId,topicId:item.topicId,lectureId:item.id,fileName:name,mimeType:mime,size:recordedBlob.size});
        if(!started||!started.success)throw new Error(started&&started.error||"Не удалось начать загрузку.");
        var chunkSize=Number(started.chunkSize)||1024*1024,count=Math.ceil(recordedBlob.size/chunkSize);
        for(var index=0;index<count;index++){
          var part=recordedBlob.slice(index*chunkSize,Math.min(recordedBlob.size,(index+1)*chunkSize)),encoded=await base64(part);
          var sent=await window.API.uploadCourseVideoChunk(started.uploadId,index,encoded);
          if(!sent||!sent.success)throw new Error(sent&&sent.error||("Не загружена часть "+(index+1)));
          var progress=$("screenProgress");if(progress)progress.value=Math.round((index+1)/count*100);uploadStatus("Загрузка: "+(index+1)+" из "+count+" частей.");
        }
        var finished=await window.API.finishCourseVideoUpload(started.uploadId);
        if(!finished||!finished.success)throw new Error(finished&&finished.error||"Не удалось завершить загрузку.");
        uploadStatus("Видео прикреплено к лекции «"+item.title+"». Оно хранится отдельно от социальной ленты.");
        if(window.loadGlobalCustomContent)await window.loadGlobalCustomContent();
        if(window.showToast)window.showToast("Видео прикреплено к лекции","ok");
      }catch(error){uploadStatus("Ошибка загрузки: "+(error.message||error));}
      finally{var uploadButton=$("screenUpload");if(uploadButton)uploadButton.disabled=!selectedLecture()||!recordedBlob||recordedBlob.size>150*1024*1024;}
    }
    function courseTitle(id){var item=window.MDK_DATA&&window.MDK_DATA[id];return item&&item.title?item.title:id;}
    function populateCourses(){
      lectures=(window.customContent&&Array.isArray(window.customContent.lectures)?window.customContent.lectures:[]).filter(function(x){return String(x.type||"lecture")==="lecture"&&x.id&&x.topicId&&x.mdkId;});
      var courses=Array.from(new Set(lectures.map(function(x){return String(x.mdkId);}))).sort();
      $("screenCourse").innerHTML='<option value="">Выберите дисциплину</option>'+courses.map(function(id){return '<option value="'+esc(id)+'">'+esc(courseTitle(id))+'</option>';}).join("");
      if(!courses.length){$("screenTopic").innerHTML='<option value="">Нет сохранённых тем</option>';$("screenLecture").innerHTML='<option value="">Нет сохранённых лекций</option>';uploadStatus("Для прикрепления сначала создайте и сохраните дополнительную лекцию в редакторе курса.");}
    }
    function populateTopics(){
      var course=$("screenCourse").value,items=lectures.filter(function(x){return String(x.mdkId)===course;}),topics=Array.from(new Set(items.map(function(x){return String(x.topicId);})));
      $("screenTopic").innerHTML='<option value="">Выберите тему</option>'+topics.map(function(id){var item=items.find(function(x){return String(x.topicId)===id;});return '<option value="'+esc(id)+'">'+esc(item&&item.topicTitle||id)+'</option>';}).join("");
      populateLectures();
    }
    function populateLectures(){
      var course=$("screenCourse").value,topic=$("screenTopic").value,items=lectures.filter(function(x){return String(x.mdkId)===course&&String(x.topicId)===topic;});
      $("screenLecture").innerHTML='<option value="">Выберите лекцию</option>'+items.map(function(x){return '<option value="'+esc(x.id)+'">'+esc(x.title||x.id)+'</option>';}).join("");updateUploadButton();
    }
    $("screenStart").onclick=startRecording;$("screenPause").onclick=pause;$("screenResume").onclick=resume;$("screenStop").onclick=finishRecording;$("screenDownload").onclick=download;$("screenUpload").onclick=upload;
    $("screenCourse").onchange=populateTopics;$("screenTopic").onchange=populateLectures;$("screenLecture").onchange=updateUploadButton;
    window._screenStudioCleanup=cleanupStudio;
    var studioRouteCleanup=function(){var current=String(location.hash||"").replace("#","").split("/").filter(Boolean)[0]||"";if(current!=="screen-studio"){cleanupStudio();window.removeEventListener("hashchange",studioRouteCleanup);if(window._screenStudioCleanup===cleanupStudio)window._screenStudioCleanup=null;}};
    window.addEventListener("hashchange",studioRouteCleanup);
    window.addEventListener("pagehide",cleanupStudio,{once:true});
    if(window.loadGlobalCustomContent){try{await window.loadGlobalCustomContent();}catch(e){}}
    if(!$("screenCourse")||!app.contains($("screenCourse")))return;
    populateCourses();
  };
})();