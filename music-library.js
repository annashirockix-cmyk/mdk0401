"use strict";
(function(){
  function esc(value){return String(value==null?"":value).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function currentUser(){var s=window.state||{};return s.staff||s.student||null;}
  function addStyle(){
    if(document.getElementById("musicLibraryStyle"))return;
    var style=document.createElement("style");style.id="musicLibraryStyle";
    style.textContent=".music-toolbar{display:grid;grid-template-columns:minmax(180px,1fr) minmax(180px,260px);gap:10px;margin:12px 0}.music-toolbar input,.music-toolbar select,.music-playlist-form input{width:100%;min-width:0}.music-player{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center}.music-player audio{grid-column:1/-1;width:100%}.music-player-title{min-width:0}.music-track-actions{display:flex;gap:6px;flex-wrap:wrap}.music-track-actions button{min-height:36px}.music-playlist-form{display:flex;gap:8px;flex-wrap:wrap}.music-playlist-form input{flex:1 1 220px}.music-status{min-height:1.4em;color:var(--muted)}@media(max-width:560px){.music-toolbar{grid-template-columns:1fr}.music-player{grid-template-columns:1fr}.music-player audio{grid-column:1}.music-player-controls{display:flex;gap:8px}}";
    document.head.appendChild(style);
  }
  window.renderMusicLibraryPage=async function(){
    if(!currentUser()){location.hash="#/";return;}
    addStyle();
    var app=document.getElementById("app");if(!app)return;
    var isStaff=!!(window.state&&(window.state.staff||window.state.admin));
    app.innerHTML='<div class="sc-wrap"><section class="hero"><h1>🎵 Музыкальная библиотека</h1><p>Поиск по каталогу, личное избранное, плейлисты и встроенное воспроизведение доступных аудиофайлов.</p></section>'+(window.renderSocialHubNav?window.renderSocialHubNav():'')+
      (isStaff?'<section class="sc-card"><h2>Добавить композицию</h2><form id="musicTrackForm" class="sc-form-grid"><label>Название<input class="self-input" name="title" maxlength="120" required></label><label>Исполнитель<input class="self-input" name="artist" maxlength="100" required></label><label>Жанр<input class="self-input" name="genre" maxlength="50"></label><label>Сервис / источник<input class="self-input" name="sourceName" maxlength="60" placeholder="Официальный музыкальный сервис"></label><label style="grid-column:1/-1">Страница композиции (HTTPS)<input class="self-input" name="sourceUrl" type="url" placeholder="https://" required></label><label style="grid-column:1/-1">Прямая аудиоссылка (необязательно)<input class="self-input" name="audioUrl" type="url" placeholder="https://.../track.mp3"></label><div><button class="btn primary" type="submit">Добавить в библиотеку</button></div></form><p class="sc-muted">Добавляйте только материалы, на которые есть право размещать ссылку. Прямая аудиоссылка должна вести на разрешённый к воспроизведению MP3, OGG, WAV, M4A, AAC или FLAC. Портал не копирует и не распространяет защищённые аудиофайлы.</p></section>':'')+
      '<section class="sc-card"><h2>Поиск и подборки</h2><div class="music-toolbar"><input class="self-input" id="musicSearch" type="search" placeholder="Название, исполнитель, жанр или сервис…" aria-label="Поиск музыки"><select class="self-input" id="musicFilter" aria-label="Фильтр библиотеки"><option value="all">Вся библиотека</option><option value="favorites">⭐ Избранное</option></select><select class="self-input" id="musicTargetPlaylist" aria-label="Добавить композицию в плейлист"><option value="">Добавить в плейлист…</option></select></div><form class="music-playlist-form" id="musicPlaylistForm"><input class="self-input" id="musicPlaylistName" maxlength="80" placeholder="Название нового плейлиста" required><button class="btn ghost" type="submit">＋ Создать плейлист</button><button class="btn ghost" id="musicDeletePlaylist" type="button" disabled>Удалить плейлист</button></form><p class="sc-muted">Плейлисты и избранное сохраняются в вашей учётной записи.</p></section>'+
      '<section class="sc-card music-player"><div class="music-player-title"><b id="musicNowPlaying">Ничего не воспроизводится</b><div class="sc-muted" id="musicPlayerArtist">Выберите композицию с доступной прямой аудиоссылкой.</div></div><div class="music-player-controls"><button class="btn ghost" id="musicPrevious" type="button" disabled>⏮</button> <button class="btn ghost" id="musicNext" type="button" disabled>⏭</button></div><audio id="musicAudio" controls preload="none" aria-label="Музыкальный плеер"></audio><p class="music-status" id="musicStatus" role="status" aria-live="polite"></p></section>'+
      '<div id="musicTracks" aria-live="polite">Загружаем библиотеку…</div></div>';
    var $=function(id){return document.getElementById(id);};
    var tracks=[],playlists=[],queue=[],queueIndex=-1,loading=false;
    var audio=$("musicAudio"),list=$("musicTracks"),filter=$("musicFilter"),search=$("musicSearch"),status=$("musicStatus");
    function selectedPlaylistId(){return String(filter.value||"").indexOf("playlist:")===0?String(filter.value).slice(9):"";}
    function playlistById(id){return playlists.find(function(p){return String(p.id)===String(id);})||null;}
    function visibleTracks(){
      var query=String(search.value||"").trim().toLocaleLowerCase("ru-RU"),mode=String(filter.value||"all"),selected=playlistById(selectedPlaylistId());
      return tracks.filter(function(t){
        if(mode==="favorites"&&!t.isFavorite)return false;
        if(mode.indexOf("playlist:")===0&&(!selected||selected.trackIds.indexOf(String(t.id))<0))return false;
        return !query||[t.title,t.artist,t.genre,t.sourceName].join(" ").toLocaleLowerCase("ru-RU").indexOf(query)>=0;
      });
    }
    function renderFilter(){
      var value=filter.value||"all",targetValue=$("musicTargetPlaylist").value||"";
      filter.innerHTML='<option value="all">Вся библиотека</option><option value="favorites">⭐ Избранное</option>'+playlists.map(function(p){return '<option value="playlist:'+esc(p.id)+'">▤ '+esc(p.title)+'</option>';}).join("");
      if(value==="favorites"||value==="all"||playlists.some(function(p){return "playlist:"+p.id===value;}))filter.value=value;else filter.value="all";
      $("musicTargetPlaylist").innerHTML='<option value="">Добавить в плейлист…</option>'+playlists.map(function(p){return '<option value="'+esc(p.id)+'">'+esc(p.title)+'</option>';}).join("");
      $("musicTargetPlaylist").value=playlists.some(function(p){return String(p.id)===targetValue;})?targetValue:"";
      $("musicDeletePlaylist").disabled=!selectedPlaylistId();
    }
    function renderTracks(){
      var items=visibleTracks(),playlistId=selectedPlaylistId();
      list.innerHTML=items.length?items.map(function(t){
        return '<article class="sc-card sc-track"><div class="sc-track-main"><b>'+esc(t.title)+'</b><div>'+esc(t.artist)+'</div><small class="sc-muted">'+esc(t.genre||"Без жанра")+' · '+esc(t.sourceName||"Музыкальный сервис")+'</small></div><div class="music-track-actions">'+
          (t.audioUrl?'<button class="btn primary" type="button" data-play="'+esc(t.id)+'">▶ Слушать</button>':'<span class="sc-muted">Встроенное воспроизведение недоступно</span>')+
          '<button class="btn ghost" type="button" data-fav="'+esc(t.id)+'" aria-pressed="'+(t.isFavorite?'true':'false')+'">'+(t.isFavorite?'⭐ В избранном':'☆ В избранное')+'</button>'+
          (playlistId?'<button class="btn ghost" type="button" data-remove="'+esc(t.id)+'">Убрать из плейлиста</button>':'<button class="btn ghost" type="button" data-add="'+esc(t.id)+'" '+($("musicTargetPlaylist").value?'':'disabled')+'>＋ В плейлист</button>')+
          '<a class="btn ghost" href="'+esc(t.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Источник ↗</a></div></article>';
      }).join(""):'<div class="sc-card sc-empty">'+(filter.value==="favorites"?"В избранном пока нет композиций.":selectedPlaylistId()?"В этом плейлисте пока нет композиций.":"По вашему запросу ничего не найдено.")+'</div>';
      list.querySelectorAll("[data-play]").forEach(function(btn){btn.onclick=function(){playTrack(btn.dataset.play,items.filter(function(t){return !!t.audioUrl;}));};});
      list.querySelectorAll("[data-fav]").forEach(function(btn){btn.onclick=async function(){btn.disabled=true;try{var r=await window.API.toggleMusicFavorite(btn.dataset.fav);if(!r||!r.success)throw new Error(r&&r.error||"Не удалось обновить избранное.");await load();}catch(e){status.textContent=e.message;btn.disabled=false;}};});
      list.querySelectorAll("[data-add]").forEach(function(btn){btn.onclick=async function(){var id=String($("musicTargetPlaylist").value||"");if(!id){status.textContent="Выберите плейлист в списке рядом с поиском.";return;}await changePlaylist(id,btn.dataset.add,true);};});
      list.querySelectorAll("[data-remove]").forEach(function(btn){btn.onclick=function(){changePlaylist(selectedPlaylistId(),btn.dataset.remove,false);};});
    }
    async function changePlaylist(id,trackId,add){
      var playlist=playlistById(id);if(!playlist)return;
      var ids=playlist.trackIds.slice(),index=ids.indexOf(String(trackId));
      if(add&&index<0)ids.push(String(trackId));if(!add&&index>=0)ids.splice(index,1);
      try{var r=await window.API.updateMusicPlaylist(id,playlist.title,ids);if(!r||!r.success)throw new Error(r&&r.error||"Не удалось сохранить плейлист.");await load();filter.value="playlist:"+id;renderFilter();renderTracks();status.textContent="Плейлист обновлён.";}
      catch(e){status.textContent=e.message;}
    }
    function playTrack(id,nextQueue){
      queue=nextQueue||visibleTracks().filter(function(t){return !!t.audioUrl;});
      queueIndex=queue.findIndex(function(t){return String(t.id)===String(id);});
      if(queueIndex<0)return;
      var track=queue[queueIndex];audio.src=track.audioUrl;$("musicNowPlaying").textContent=track.title;$("musicPlayerArtist").textContent=track.artist;
      $("musicPrevious").disabled=queueIndex<=0;$("musicNext").disabled=queueIndex>=queue.length-1;
      status.textContent="Загружаем композицию…";
      var promise=audio.play();if(promise&&promise.then)promise.then(function(){status.textContent="Воспроизведение";}).catch(function(){status.textContent="Браузер не разрешил автоматическое воспроизведение. Нажмите Play в плеере.";});
    }
    function moveQueue(delta){var next=queueIndex+delta;if(next>=0&&next<queue.length)playTrack(queue[next].id,queue);}
    audio.onended=function(){moveQueue(1);};
    audio.onerror=function(){status.textContent="Не удалось воспроизвести аудиоссылку. Проверьте доступность файла и разрешение на воспроизведение."};
    $("musicPrevious").onclick=function(){moveQueue(-1);};$("musicNext").onclick=function(){moveQueue(1);};
    async function load(){
      if(loading)return;loading=true;list.textContent="Загружаем библиотеку…";
      try{var r=await window.API.getMusicLibrary();if(!r||!r.success)throw new Error(r&&r.error||"Не удалось загрузить музыку.");tracks=Array.isArray(r.tracks)?r.tracks:[];playlists=Array.isArray(r.playlists)?r.playlists:[];renderFilter();renderTracks();}
      catch(e){list.textContent=esc(e.message);}finally{loading=false;}
    }
    search.oninput=renderTracks;filter.onchange=function(){renderTracks();$("musicDeletePlaylist").disabled=!selectedPlaylistId();};$("musicTargetPlaylist").onchange=renderTracks;
    $("musicPlaylistForm").onsubmit=async function(e){e.preventDefault();var input=$("musicPlaylistName"),title=input.value.trim();if(!title)return;var btn=e.submitter||e.currentTarget.querySelector("button[type=submit]");btn.disabled=true;try{var r=await window.API.createMusicPlaylist(title);if(!r||!r.success)throw new Error(r&&r.error||"Не удалось создать плейлист.");input.value="";await load();filter.value="playlist:"+r.playlist.id;renderFilter();$("musicTargetPlaylist").value=r.playlist.id;renderTracks();status.textContent="Плейлист создан.";}catch(err){status.textContent=err.message;}finally{btn.disabled=false;}};
    $("musicDeletePlaylist").onclick=async function(){var id=selectedPlaylistId();if(!id||!confirm("Удалить выбранный плейлист? Композиции останутся в библиотеке."))return;this.disabled=true;try{var r=await window.API.deleteMusicPlaylist(id);if(!r||!r.success)throw new Error(r&&r.error||"Не удалось удалить плейлист.");filter.value="all";await load();status.textContent="Плейлист удалён.";}catch(e){status.textContent=e.message;this.disabled=false;}};
    var form=$("musicTrackForm");if(form)form.onsubmit=async function(e){e.preventDefault();var fd=new FormData(form),data={};["title","artist","genre","sourceName","sourceUrl","audioUrl"].forEach(function(k){data[k]=String(fd.get(k)||"").trim();});var btn=form.querySelector("button[type=submit]");btn.disabled=true;try{var r=await window.API.addMusicTrack(data);if(!r||!r.success)throw new Error(r&&r.error||"Не удалось добавить композицию.");form.reset();await load();status.textContent="Композиция добавлена.";}catch(err){status.textContent=err.message;}finally{btn.disabled=false;}};
    await load();
  };
})();