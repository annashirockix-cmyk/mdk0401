"use strict";

window.state = window.state || {
    student: null, staff: null, xp: 0, activeCourseId: "07.01", results: {}, gcodeProgress: null,
    avatar: null, nickname: null, purchasedThemes: [],
    purchasedTextEffects: [], activeTextEffect: "none",
    purchasedBgEffects: [], activeBgEffect: "none", purchasedCardEffects: [], activeCardEffect: "none",
    unlockedAchievements: []
};

window.customContent = { topics: [], files: [], lectures: [], tests: [], flashcards: [], games: [], announcements: [], lessonPlans: [] };

try { 
    var savedState = localStorage.getItem("mdk.state"); 
    if (savedState) Object.assign(window.state, JSON.parse(savedState)); 
} catch (e) {}

var savedTheme = localStorage.getItem("mdk.theme_active") || "default";
document.documentElement.setAttribute("data-theme", savedTheme === "default" ? "dark" : savedTheme);

// ==========================================
// 1. УТИЛИТЫ И ЭФФЕКТЫ
// ==========================================
window.$ = function(id) { return document.getElementById(id); };
window.el = function(html) { var div = document.createElement("div"); div.innerHTML = html.trim(); return div.firstChild; };
window.escapeHtml = function(text) { if (!text) return ""; return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };

window.showToast = function(msg, type) {
    var container = document.querySelector(".toast-container"); 
    if (!container) { 
        container = document.createElement("div"); 
        container.className = "toast-container"; 
        container.style = "position:fixed; bottom:20px; left:50%; transform:translateX(-50%); z-index:99999; display:flex; flex-direction:column; gap:10px;"; 
        document.body.appendChild(container); 
    }
    var t = document.createElement("div"); 
    t.className = "toast " + (type || ""); 
    t.style = "background:var(--card); color:var(--text); padding:10px 20px; border-radius:8px; border:1px solid var(--border); box-shadow:0 4px 12px rgba(0,0,0,0.5);"; 
    t.textContent = msg; 
    container.appendChild(t);
    setTimeout(function() { t.style.opacity = "0"; setTimeout(() => t.remove(), 300); }, 3000);
};

window.saveStudentData = function() {
    try {
        // Не затираем более свежий прогресс G-Code Lab, сохранённый отдельной страницей портала.
        var cachedState = JSON.parse(localStorage.getItem("mdk.state") || "{}");
        var sameAccount = cachedState.student && window.state.student && String(cachedState.student.email || "").toLowerCase() === String(window.state.student.email || "").toLowerCase();
        if (sameAccount && cachedState.gcodeProgress && Number(cachedState.gcodeProgress.updatedAt) > Number((window.state.gcodeProgress || {}).updatedAt || 0)) window.state.gcodeProgress = cachedState.gcodeProgress;
        localStorage.setItem("mdk.state", JSON.stringify(window.state)); 
        if (window.state.student && window.API) { 
            var key = (window.state.student.name || "").trim().toLowerCase() + "|" + (window.state.student.group || "").trim().toLowerCase();
            window.API.saveStudent(key, window.state.student.name, window.state.student.group, JSON.stringify(window.state)).catch(err => console.warn("Sync error")); 
        } 
    } catch (e) { console.error("Save error", e); }
};

window.getLevel = function(xp) { return Math.floor((xp || 0) / 100) + 1; };
window.getLevelTitle = function(lvl) { if (lvl < 3) return "Новичок"; if (lvl < 5) return "Ученик"; if (lvl < 8) return "Практикант"; if (lvl < 12) return "Мастер"; return "Эксперт"; };

window.updateMenuVisibility = function() {
    if (window.resetDrawerNavigationFilter) window.resetDrawerNavigationFilter();
    var currentState = window.state || {};
    var currentRole = String((currentState.staff && currentState.staff.role) || (currentState.user && currentState.user.role) || (currentState.student && currentState.student.role) || currentState.role || "").toLowerCase();
    var isTeacher = !!(currentState.staff || currentState.teacher || currentState.admin || currentRole === "teacher" || currentRole === "admin");
    var displayStyle = isTeacher ? "flex" : "none";
    ['menuJournal', 'menuReports', 'menuSchedule'].forEach(id => {
        var el = document.getElementById(id);
        if (el) el.style.display = displayStyle;
    });
    var messagesLink=document.getElementById("menuMessages"); if(messagesLink)messagesLink.style.display=(currentState.student||currentState.staff)?"flex":"none";
    var adminLink = document.querySelector('.drawer-item[href="#/admin"]');
    if (adminLink) adminLink.style.display = window.state.staff && window.state.staff.role === "admin" ? "flex" : "none";
    var accessLink=document.querySelector('.drawer-item[href="#/access"]'); if(accessLink) accessLink.style.display=isTeacher?"flex":"none";
    var taskLink=document.querySelector('.drawer-item[href="#/teacher-tasks"]'); var dashLink=document.getElementById("menuTeacherDashboard"); if(dashLink)dashLink.style.display=isTeacher?"flex":"none"; if(taskLink) taskLink.style.display=(isTeacher || !!window.state.student)?"flex":"none"; var storageLink=document.getElementById("menuTeacherStorage"); if(storageLink)storageLink.style.display=(isTeacher||!!window.state.student)?"flex":"none";
    var learningPathLink=document.querySelector('.drawer-item[href="#/learning-path"]'); if(learningPathLink) learningPathLink.style.display=window.state.student?"flex":"none";
    var missionsLink=document.querySelector('.drawer-item[href="#/missions"]'); if(missionsLink) missionsLink.style.display=window.state.student?"flex":"none";
    var seasonalLink=document.querySelector('.drawer-item[href="#/seasonal"]'); if(seasonalLink) seasonalLink.style.display=window.state.student?"flex":"none";
    var teamsLink=document.querySelector('.drawer-item[href="#/teams"]'); if(teamsLink) teamsLink.style.display=(window.state.student||isTeacher)?"flex":"none";
    var museumLink=document.querySelector('.drawer-item[href="#/museum"]'); if(museumLink) museumLink.style.display=(window.state.student||isTeacher)?"flex":"none";
    var editorLink=document.getElementById('menuCourseEditor'); if(editorLink)editorLink.style.display=isTeacher?'flex':'none';
    var flashcardEditorLink=document.getElementById('menuFlashcardEditor'); if(flashcardEditorLink)flashcardEditorLink.style.display=isTeacher?'flex':'none';
    var screenStudioLink=document.getElementById("menuScreenStudio"); if(screenStudioLink)screenStudioLink.style.display=isTeacher?"flex":"none";
    var activeEnglish=['EN','ENB','ENT'].indexOf(String(window.state.activeCourseId||""))>=0;
    var hasEnglishAccess=activeEnglish||!!(window.canAccessCourse&&['EN','ENB','ENT'].some(function(id){return window.canAccessCourse(id);}));
    var englishLinks=document.querySelectorAll('.english-drawer-item');
    Array.prototype.forEach.call(englishLinks,function(link){
        var href=link.getAttribute("href")||"";
        var examOrLab=href==="#/english-tests"||href==="#/laboratory/english"||href==="#/english-listening";
        link.style.display=(activeEnglish||(examOrLab&&hasEnglishAccess))?"flex":"none";
    });
    var portfolioLink=document.querySelector('.drawer-item[href="#/portfolio"]'); if(portfolioLink) portfolioLink.style.display=(window.state.student||isTeacher)?"flex":"none";
    if (window.updatePortalNavigation) window.updatePortalNavigation();
};

window.applyGlobalEffects = function() {
    var textFx = window.state.activeTextEffect || "none"; 
    var logo = document.getElementById("mainLogo"); 
    var userName = document.getElementById("userChipName");
    if (logo && userName) {
        logo.className = "brand-badge"; userName.className = "";
        if (textFx !== "none") { 
            logo.classList.add(textFx); userName.classList.add(textFx); 
            if (textFx === 'fx-glitch-text') { logo.setAttribute('data-text', logo.textContent); userName.setAttribute('data-text', userName.textContent); } 
        } else {
            logo.classList.add("rainbow-text");
        }
    }
    var cardFx = window.state.activeCardEffect || "none";
    document.querySelectorAll(".module, .card").forEach(function(el) {
        el.classList.remove("fx-holo-card", "fx-3d-card", "fx-glass-card", "fx-pulse-card", "fx-blueprint-card");
        if (cardFx !== "none") el.classList.add(cardFx);
    });
    var fontSize = { small: "0.92", normal: "1", large: "1.12", xlarge: "1.25" }[window.state.activeFontSize || "normal"] || "1";
    document.documentElement.style.setProperty("--portal-font-scale", fontSize);
    var fontChoice = { "font-default": "'Segoe UI', sans-serif", "font-mono": "'Courier New', monospace", "font-serif": "'Times New Roman', serif", "font-monomakh": "'Monomakh', serif", "font-sacramento": "'Sacramento', cursive" }[window.state.activeFont || "font-default"];
    if (fontChoice) document.body.style.fontFamily = fontChoice;
    
    document.body.className = ""; 
    var bgFx = window.state.activeBgEffect || "none";
    if (bgFx !== "none") document.body.classList.add(bgFx);
};

window.renderUserChip = function() {
    var nameEl = document.getElementById("userChipName"), groupEl = document.getElementById("userChipGroup"), avEl = document.getElementById("userChipAvatar");
    if (window.state.student) {
        var isVIP = window.isVIP ? window.isVIP() : false; 
        var crown = isVIP ? ' <span title="VIP" style="color:var(--gold); font-size:16px;">👑</span>' : '';
        if (nameEl) nameEl.innerHTML = (window.state.nickname || window.state.student.name) + crown;
        if (groupEl) groupEl.textContent = "Гр. " + window.state.student.group;
        if (avEl) avEl.innerHTML = window.state.avatar ? `<img src="${window.state.avatar}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">` : "👨‍🎓";
    } else if (window.state.staff) {
        if (nameEl) nameEl.textContent = window.state.staff.name; 
        if (groupEl) groupEl.textContent = window.state.staff.role; 
        if (avEl) avEl.textContent = "👨‍🏫";
    } else {
        if (nameEl) nameEl.textContent = "Гость"; 
        if (groupEl) groupEl.textContent = "—"; 
        if (avEl) avEl.textContent = "👤";
    }
    var xpEl = document.getElementById("xpCount"); if (xpEl) xpEl.textContent = `🌟 ${window.state.xp} XP`;
    window.applyGlobalEffects();
    window.updateMenuVisibility();
    if (window.refreshNotificationCenter) window.refreshNotificationCenter();
};


/* Global notification center */
window.notificationCache=[];window.notificationPrefs={hiddenCourses:[]};window.notificationStatusFilter="all";window.notificationCourseFilter="all";
window.notificationPrefsKey=function(){var u=window.state&&(window.state.student||window.state.staff),email=u&&u.email?String(u.email).toLowerCase():"guest";return "mdk.notificationPrefs.v1."+email;};
window.loadNotificationPrefs=function(){var key=window.notificationPrefsKey();try{var x=JSON.parse(localStorage.getItem(key)||"{}");window.notificationPrefs={hiddenCourses:Array.isArray(x.hiddenCourses)?x.hiddenCourses.map(String):[]};}catch(e){window.notificationPrefs={hiddenCourses:[]};}window.notificationPrefsOwnerKey=key;};
window.saveNotificationPrefs=function(){try{localStorage.setItem(window.notificationPrefsKey(),JSON.stringify(window.notificationPrefs));}catch(e){}};
window.notificationCourseName=function(id){var names={"07.01":"МДК 07.01 — ЧПУ","04.01":"МДК 04.01 — Диагностика","02.01":"МДК 02.01 — Сборка","02.02":"МДК 02.02 — Программирование","MCAM":"Mastercam","MAT":"Материаловедение","MET":"Метрология","OT":"Охрана труда","PFI":"ПФИ","SPRUT_TP":"СПРУТ-ТП"};return names[id]||(window.MDK_DATA&&window.MDK_DATA[id]&&window.MDK_DATA[id].title)||id||"Без дисциплины";};
window.renderNotificationControls=function(){var c=document.getElementById("notificationCourseFilter"),p=document.getElementById("notificationPrefsList");if(!c||!p)return;var ids=[...new Set((window.notificationCache||[]).map(function(n){return String(n.courseId||"");}))].sort(),selected=window.notificationCourseFilter;c.innerHTML='<option value="all">Все дисциплины</option>'+ids.map(function(id){return '<option value="'+window.escapeHtml(id)+'">'+window.escapeHtml(window.notificationCourseName(id))+'</option>';}).join("");c.value=ids.indexOf(selected)>=0?selected:"all";window.notificationCourseFilter=c.value;p.innerHTML=ids.map(function(id){var checked=window.notificationPrefs.hiddenCourses.indexOf(id)<0;return '<label class="notification-pref-row"><input type="checkbox" data-notification-course="'+window.escapeHtml(id)+'" '+(checked?'checked':'')+'> <span>'+window.escapeHtml(window.notificationCourseName(id))+'</span></label>';}).join("")||'<small>Дисциплины появятся после получения уведомлений.</small>';p.querySelectorAll("[data-notification-course]").forEach(function(input){input.onchange=function(){var id=input.dataset.notificationCourse,h=window.notificationPrefs.hiddenCourses;window.notificationPrefs.hiddenCourses=input.checked?h.filter(function(x){return x!==id;}):(h.indexOf(id)<0?h.concat([id]):h);window.saveNotificationPrefs();window.renderNotificationItems();};});};
window.renderNotificationItems=function(){var list=document.getElementById("notificationItems");if(!list)return;var items=(window.notificationCache||[]).filter(function(n){if(window.notificationStatusFilter==="unread"&&n.readAt)return false;var cid=String(n.courseId||"");if(window.notificationCourseFilter!=="all"&&cid!==window.notificationCourseFilter)return false;if(window.notificationPrefs.hiddenCourses.indexOf(cid)>=0)return false;return true;});if(!items.length){list.innerHTML='<p class="notification-empty">'+((window.notificationCache||[]).length?'По выбранным фильтрам уведомлений нет.':'Пока уведомлений нет.')+'</p>';return;}list.innerHTML=items.map(function(n){var date=n.createdAt?new Date(n.createdAt).toLocaleString("ru-RU"):"";return '<article class="notification-item '+(n.readAt?'is-read':'is-unread')+'"><div class="notification-item-title">'+window.escapeHtml(n.title)+'</div><div class="notification-course-label">'+window.escapeHtml(window.notificationCourseName(n.courseId))+'</div><time>'+window.escapeHtml(date)+'</time><p>'+window.escapeHtml(n.message)+'</p><div class="notification-item-actions">'+(!n.readAt?'<button type="button" class="btn ghost" data-notification-read="'+window.escapeHtml(n.id)+'">Прочитано</button>':'')+'<button type="button" class="btn" data-notification-open="'+window.escapeHtml(n.id)+'" data-assignment="'+window.escapeHtml(n.relatedId||'')+'">Открыть</button></div></article>';}).join("");list.querySelectorAll("[data-notification-read]").forEach(function(b){b.onclick=function(){b.disabled=true;window.API.markNotificationRead(b.dataset.notificationRead).then(window.refreshNotificationCenter).catch(function(e){b.disabled=false;window.showToast(e.message,"error");});};});list.querySelectorAll("[data-notification-open]").forEach(function(b){b.onclick=function(){var id=b.dataset.notificationOpen,assignment=b.dataset.assignment;window.API.markNotificationRead(id).catch(function(){});var notification=(window.notificationCache||[]).find(function(n){return n.id===id;});var target=notification&&notification.type==="message"?"#/messages/"+encodeURIComponent(notification.relatedId||""):"#/teacher-tasks"+(assignment?"/"+encodeURIComponent(assignment):"");document.getElementById("notificationPopover").hidden=true;document.getElementById("notificationBell").setAttribute("aria-expanded","false");if(location.hash===target)window.renderTeacherTasksPage(assignment);else location.hash=target;window.refreshNotificationCenter();};});};
window.refreshNotificationCenter=function(){if(!window.API||!window.API.getNotifications)return Promise.resolve();if(!window.state.student&&!window.state.staff){window.notificationCache=[];var emptyBadge=document.getElementById("notificationBadge");if(emptyBadge)emptyBadge.hidden=true;var signedOutStatus=document.getElementById("notificationSyncStatus");if(signedOutStatus)signedOutStatus.textContent="Войдите, чтобы получать уведомления.";return Promise.resolve();}if(window.notificationPrefsOwnerKey!==window.notificationPrefsKey())window.loadNotificationPrefs();var requestId=window._notificationRequestId=(window._notificationRequestId||0)+1;var status=document.getElementById("notificationSyncStatus");if(status){status.textContent="Обновляем уведомления…";status.dataset.state="loading";}return window.API.getNotifications().then(function(r){if(requestId!==window._notificationRequestId)return;if(!r||!r.success)throw Error(r&&r.error||"Сервер не подтвердил загрузку уведомлений");window.notificationCache=Array.isArray(r.notifications)?r.notifications:[];var badge=document.getElementById("notificationBadge");if(badge){var count=Number(r.unread||0);badge.textContent=count>99?"99+":String(count);badge.hidden=count<1;}window.renderNotificationControls();var pop=document.getElementById("notificationPopover");if(pop&&!pop.hidden)window.renderNotificationItems();if(status){status.textContent="Обновлено: "+new Date().toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"});status.dataset.state="ok";}}).catch(function(e){if(requestId!==window._notificationRequestId)return;if(status){status.textContent=(window.notificationCache||[]).length?"Нет связи с сервером. Показаны последние загруженные уведомления.":"Не удалось загрузить уведомления. Проверьте подключение и нажмите ↻.";status.dataset.state="error";}var pop=document.getElementById("notificationPopover");if(pop&&!pop.hidden)window.renderNotificationItems();console.warn("[Уведомления]",e&&e.message||e);});};
window.setupNotificationCenter=function(){var bell=document.getElementById("notificationBell"),pop=document.getElementById("notificationPopover");if(!bell||!pop||bell.dataset.ready)return;bell.dataset.ready="1";var syncStatus=document.getElementById("notificationSyncStatus");if(!syncStatus){syncStatus=document.createElement("div");syncStatus.id="notificationSyncStatus";syncStatus.setAttribute("role","status");syncStatus.setAttribute("aria-live","polite");syncStatus.style.cssText="padding:6px 12px;font-size:12px;color:var(--muted);border-bottom:1px solid var(--border)";var head=pop.querySelector(".notification-popover-head");if(head&&head.parentNode)head.parentNode.insertBefore(syncStatus,head.nextSibling);else pop.insertBefore(syncStatus,pop.firstChild);}window.loadNotificationPrefs();var close=function(){pop.hidden=true;bell.setAttribute("aria-expanded","false");};bell.onclick=function(){var open=pop.hidden;pop.hidden=!open;bell.setAttribute("aria-expanded",String(open));if(open){window.renderNotificationControls();window.renderNotificationItems();window.refreshNotificationCenter();}};document.getElementById("notificationClose").onclick=close;document.getElementById("notificationRefresh").onclick=function(){window.refreshNotificationCenter();};document.getElementById("notificationStatusFilter").onchange=function(e){window.notificationStatusFilter=e.target.value;window.renderNotificationItems();};document.getElementById("notificationCourseFilter").onchange=function(e){window.notificationCourseFilter=e.target.value;window.renderNotificationItems();};var pb=document.getElementById("notificationPrefsBtn"),pp=document.getElementById("notificationPrefs");pb.onclick=function(){pp.hidden=!pp.hidden;pb.setAttribute("aria-expanded",String(!pp.hidden));};document.getElementById("notificationMarkAll").onclick=function(){var btn=this;btn.disabled=true;window.API.markAllNotificationsRead().then(function(r){if(!r||!r.success)throw Error(r&&r.error||"Не удалось отметить уведомления");return window.refreshNotificationCenter();}).then(function(){window.showToast("Все уведомления отмечены прочитанными","ok");}).catch(function(e){window.showToast(e.message,"error");}).finally(function(){btn.disabled=false;});};document.addEventListener("click",function(e){if(!e.target.closest("#notificationWrap"))close();});window.refreshNotificationCenter();if(!window._notificationPoll)window._notificationPoll=setInterval(function(){if(document.visibilityState!=="hidden")window.refreshNotificationCenter();},60000);if(!window._notificationVisibilityBound){window._notificationVisibilityBound=true;document.addEventListener("visibilitychange",function(){if(document.visibilityState==="visible"&&(window.state.student||window.state.staff))window.refreshNotificationCenter();});}};

window.unlockAchievement = function(id) {
    if (!window.state.unlockedAchievements) window.state.unlockedAchievements = [];
    if (window.isStandaloneCourse && window.isStandaloneCourse(window.state.activeCourseId)) return;
    if (!window.state.unlockedAchievements.includes(id)) { 
        window.state.unlockedAchievements.push(id); 
        window.saveStudentData(); 
        window.showToast("🏆 Получена ачивка!", "ok"); 
    }
};

// ==========================================
// 2. ЗАГРУЗКА КАСТОМНОГО КОНТЕНТА
// ==========================================
window.invalidateGlobalCustomContentLoad = function(clearContent) {
    // A response started under a previous account must never replace the current
    // account's materials after a quick logout/login or role switch.
    window._customContentLoadRequestId = (window._customContentLoadRequestId || 0) + 1;
    if (clearContent) {
        window.customContent = window.customContent || {};
        ["topics", "files", "lectures", "tests", "flashcards", "games", "announcements", "lessonPlans"].forEach(function(key) {
            window.customContent[key] = [];
        });
    }
};

/** One-time admin migration. Run after deploying the matching Apps Script; safe to repeat. */
window.migrateEnglishTeacherMaterialsToServer = async function () {
    var identity = window.state && (window.state.staff || window.state.student);
    if (!identity || String(identity.role || "").toLowerCase() !== "admin") throw new Error("Перенос доступен только администратору.");
    if (!window.API || !window.API.importEnglishTeacherMaterials) throw new Error("Сначала разверните Apps Script с поддержкой миграции и обновите страницу.");
    var records = [];
    ["ENB","ENT"].forEach(function (courseId) {
        var course = window.MDK_DATA && window.MDK_DATA[courseId];
        (course && course.sections || []).forEach(function (section) {
            (section.topics || []).forEach(function (topic) {
                (topic.lectures || []).forEach(function (lecture) {
                    var teacherContent = String(lecture.teacherContent || "").trim();
                    if (!teacherContent) return;
                    var courseNumber = Number(lecture.courseNumber || 0);
                    if (!Number.isInteger(courseNumber) || courseNumber < 0 || courseNumber > 5) return;
                    var code = String(lecture.code || lecture.listeningId || "").trim();
                    var listeningId = String(lecture.listeningId || "").trim();
                    if (!code) return;
                    var stable = (listeningId || String(topic.id || "") + "-" + code).replace(/[^A-Za-z0-9._:-]/g,"-");
                    records.push({id:"eng-teacher-"+courseId+":"+stable,courseId:courseId,topicId:String(topic.id || ""),courseNumber:courseNumber,code:code,title:String(lecture.title || code),listeningId:listeningId,teacherContent:teacherContent});
                });
            });
        });
    });
    if (!records.length) return {success:true,total:0,batches:0};
    var inserted=0,updated=0;
    for (var i=0;i<records.length;i+=50) {
        var batch=records.slice(i,i+50);
        var result=await window.API.importEnglishTeacherMaterials(batch);
        if (!result || !result.success || Number(result.received)!==batch.length) throw new Error("Сервер не подтвердил пакет "+(Math.floor(i/50)+1));
        inserted+=Number(result.inserted||0); updated+=Number(result.updated||0);
    }
    return {success:true,total:records.length,inserted:inserted,updated:updated,batches:Math.ceil(records.length/50)};
};

window.loadGlobalCustomContent = function(callback) {
    var requestId = window._customContentLoadRequestId = (window._customContentLoadRequestId || 0) + 1;
    var hasSession = false, token = "", identity = window.state && (window.state.student || window.state.staff);
    var email = String(identity && identity.email || "").toLowerCase();
    var role = String(identity && identity.role || "").toLowerCase();
    try { token = localStorage.getItem("mdk.session") || sessionStorage.getItem("mdk.session") || ""; hasSession = !!token; } catch (e) {}
    function isCurrentRequest() {
        var currentIdentity = window.state && (window.state.student || window.state.staff);
        var currentToken = "";
        try { currentToken = localStorage.getItem("mdk.session") || sessionStorage.getItem("mdk.session") || ""; } catch (e) {}
        return requestId === window._customContentLoadRequestId &&
            currentToken === token &&
            String(currentIdentity && currentIdentity.email || "").toLowerCase() === email &&
            String(currentIdentity && currentIdentity.role || "").toLowerCase() === role;
    }
    function finish(success) { if (isCurrentRequest() && callback) callback(success === true); }
    if (!window.API || !window.API.getCustomContent || !identity || !hasSession) {
        window.invalidateGlobalCustomContentLoad(true);
        if (callback) callback(false);
        return;
    }
    return window.API.getCustomContent().then(function(res) {
        if (!isCurrentRequest()) return;
        if (res && res.success) {
            // A successful envelope without an array is not a valid snapshot.
            // Treat it as a transport/protocol failure so the last known-good
            // offline materials are preserved instead of being replaced by [].
            if (!Array.isArray(res.data)) {
                throw new Error("Сервер вернул неполный снимок учебных материалов: отсутствует список data.");
            }
            var rows = res.data;
            if (window.OfflineMaterialsCache && identity) {
                window.OfflineMaterialsCache.save(rows, identity).then(function() {
                    if (window.OfflineMaterialsUI) window.OfflineMaterialsUI.refresh();
                }).catch(function(error) {
                    console.warn("Не удалось сохранить офлайн-материалы", error);
                });
            }
            window.customContent = window.customContent || {};
            window.customContent.topics = rows.filter(function(d) { return d.type === "topic"; });
            window.customContent.teacherMaterials = rows.filter(function(d) { return d.teacherOnly === true && d.teacherContent; });
            // Apply saved title/code overrides to built-in topics without duplicating them.
            Object.keys(window.MDK_DATA || {}).forEach(function(courseId){
                var course=window.MDK_DATA[courseId];
                (course.sections||[]).forEach(function(section){
                    (section.topics||[]).forEach(function(topic){
                        if(topic.__originalCode===undefined)topic.__originalCode=topic.code;
                        if(topic.__originalTitle===undefined)topic.__originalTitle=topic.title;
                        topic.code=topic.__originalCode;topic.title=topic.__originalTitle;
                    });
                });
            });
            window.customContent.topics.filter(function(d){return !!d.sourceTopicId;}).forEach(function(override){
                var course=window.MDK_DATA[override.mdkId];if(!course)return;
                (course.sections||[]).forEach(function(section){
                    (section.topics||[]).forEach(function(topic){
                        if(String(topic.id)===String(override.sourceTopicId)){
                            if(override.code)topic.code=String(override.code);
                            if(override.title)topic.title=String(override.title);
                        }
                    });
                });
            });
            window.customContent.files = rows.filter(function(d) { return d.type === "file"; });
            window.customContent.lectures = rows.filter(function(d) { return d.type === "lecture" && d.teacherOnly !== true; });
            window.customContent.tests = rows.filter(function(d) { return d.type === "test"; });
            window.customContent.flashcards = rows.filter(function(d) { return d.type === "flashcards"; });
            window.customContent.games = rows.filter(function(d) { return d.type === "game"; });
            window.customContent.announcements = rows.filter(function(d) { return d.type === "announcement"; });
            window.customContent.lessonPlans = rows.filter(function(d) { return d.type === "lessonplan"; });
        } else if (res && res.error) {
            // Keep the cached identity only while the server still accepts this token.
            var tokenAfterResponse = "";
            try { tokenAfterResponse = localStorage.getItem("mdk.session") || sessionStorage.getItem("mdk.session") || ""; } catch (e) {}
            if (!tokenAfterResponse && window.state && (window.state.student || window.state.staff)) {
                window.invalidateGlobalCustomContentLoad(true);
                window.state.student = null;
                window.state.staff = null;
                try { localStorage.setItem("mdk.state", JSON.stringify(window.state)); } catch (e) {}
                var login = document.getElementById("loginOverlay");
                if (login) login.style.display = "flex";
                if (window.renderUserChip) window.renderUserChip();
                if (window.updateMenuVisibility) window.updateMenuVisibility();
            }
        }
        finish(!!(res && res.success));
    }).catch(function(err) {
        if (!isCurrentRequest()) return;
        console.error("Ошибка загрузки кастомного контента", err);
        // A normal network failure must not sign the user out or erase the last
        // successful materials snapshot. An auth failure clears the token in API.
        var tokenStillPresent = "";
        try { tokenStillPresent = localStorage.getItem("mdk.session") || sessionStorage.getItem("mdk.session") || ""; } catch (e) {}
        if (tokenStillPresent && identity && window.OfflineMaterialsCache) {
            return window.OfflineMaterialsCache.load(identity).then(function(snapshot) {
                if (!snapshot || !isCurrentRequest()) return;
                var cachedRows = snapshot.items || [];
                window.customContent = window.customContent || {};
                window.customContent.topics = cachedRows.filter(function(row) { return row.type === "topic"; });
                window.customContent.teacherMaterials = cachedRows.filter(function(row) { return row.type === "lecture" && row.teacherOnly === true && row.teacherContent; });
                window.customContent.files = cachedRows.filter(function(row) { return row.type === "file"; });
                // Match online visibility rules: teacher-only lectures must never enter a student's lecture list.
                window.customContent.lectures = cachedRows.filter(function(row) { return row.type === "lecture" && row.teacherOnly !== true; });
                // Assessments, flashcard answer data and games are intentionally not persisted offline.
                window.customContent.tests = [];
                window.customContent.flashcards = [];
                window.customContent.games = [];
                // Announcements are already server-filtered for this account and safe to retain in its scoped snapshot.
                window.customContent.announcements = cachedRows.filter(function(row) { return row.type === "announcement"; });
                window.customContent.lessonPlans = cachedRows.filter(function(row) { return row.type === "lessonplan"; });
                var hours = Math.max(1, Math.floor(snapshot.ageMs / 3600000));
                if (window.showToast) window.showToast("Нет связи. Открыты сохранённые лекции, файлы и объявления (" + hours + " ч. назад).", "info");
                if (window.OfflineMaterialsUI) window.OfflineMaterialsUI.refresh();
            }).catch(function(cacheError) {
                console.warn("Офлайн-кэш материалов недоступен", cacheError);
            }).then(function() {
                if (!isCurrentRequest()) return;
                if (!tokenStillPresent && window.state && (window.state.student || window.state.staff)) {
                    window.invalidateGlobalCustomContentLoad(true);
                    window.state.student = null;
                    window.state.staff = null;
                    try { localStorage.setItem("mdk.state", JSON.stringify(window.state)); } catch (e) {}
                    var login = document.getElementById("loginOverlay");
                    if (login) login.style.display = "flex";
                    if (window.renderUserChip) window.renderUserChip();
                    if (window.updateMenuVisibility) window.updateMenuVisibility();
                }
                finish();
            });
        }
        if (!tokenStillPresent && window.state && (window.state.student || window.state.staff)) {
            window.invalidateGlobalCustomContentLoad(true);
            window.state.student = null;
            window.state.staff = null;
            try { localStorage.setItem("mdk.state", JSON.stringify(window.state)); } catch (e) {}
            var login = document.getElementById("loginOverlay");
            if (login) login.style.display = "flex";
            if (window.renderUserChip) window.renderUserChip();
            if (window.updateMenuVisibility) window.updateMenuVisibility();
        }
        finish(false);
    });
};

// Refresh published student materials while the portal remains open.
window.studentMaterialsRevision = function () {
    var content = window.customContent || {};
    return JSON.stringify(["topics", "files", "lectures", "tests", "flashcards", "games", "announcements"].map(function (key) {
        return Array.isArray(content[key]) ? content[key] : [];
    }));
};

window.refreshVisibleStudentMaterials = function (force) {
    if (!window.state || !window.state.student || !window.API || !window.API.getCustomContent) return Promise.resolve(false);
    if (document.visibilityState === "hidden") return Promise.resolve(false);
    var now = Date.now();
    if (window._studentMaterialsRefreshInFlight) return window._studentMaterialsRefreshInFlight;
    if (!force && now - Number(window._studentMaterialsLastRefreshAt || 0) < 10000) return Promise.resolve(false);

    var before = window.studentMaterialsRevision();
    window._studentMaterialsLastRefreshAt = now;
    var request = new Promise(function (resolve) {
        window.loadGlobalCustomContent(function (success) {
            if (!success || !window.state || !window.state.student) { resolve(false); return; }
            var changed = before !== window.studentMaterialsRevision();
            if (changed && document.visibilityState !== "hidden") {
                var route = String(location.hash || "#/").slice(1) || "/";
                var parts = route.split("/").filter(Boolean);
                var isHome = parts.length === 0;
                var isLectureView = parts[0] === "topic" && (!parts[3] || parts[3] === "lectures");
                // Do not interrupt tests, editors, or other active workflows.
                if ((isHome || isLectureView) && !document.querySelector("#app input:focus, #app textarea:focus, #app [contenteditable='true']:focus")) {
                    window.router();
                    window.showToast("Учебные материалы обновлены.", "ok");
                }
            }
            resolve(changed);
        });
    });
    window._studentMaterialsRefreshInFlight = request.finally(function () {
        window._studentMaterialsRefreshInFlight = null;
    });
    return window._studentMaterialsRefreshInFlight;
};

window.setupStudentMaterialsAutoRefresh = function () {
    if (window._studentMaterialsAutoRefreshReady) return;
    window._studentMaterialsAutoRefreshReady = true;
    window._studentMaterialsPoll = setInterval(function () {
        window.refreshVisibleStudentMaterials(false);
    }, 60000);
    var refreshWhenVisible = function () {
        if (document.visibilityState !== "hidden" && window.state && window.state.student) {
            window.refreshVisibleStudentMaterials(true);
        }
    };
    document.addEventListener("visibilitychange", refreshWhenVisible);
    window.addEventListener("focus", refreshWhenVisible);
    window.addEventListener("pageshow", refreshWhenVisible);
};

// ==========================================
// 3. СОХРАНЕНИЕ ОТВЕТОВ
// ==========================================
window.savePracAnswer = function(code) {
    var val = document.getElementById(`prac_input_${code}`).value;
    if (!window.state.results) window.state.results = {};
    window.state.results[`prac_${code}`] = val;
    window.saveStudentData();
    if (val.trim()) window.unlockAchievement('first_practical');
    var mcDone = ['ПР-MC-01','ПР-MC-02','ПР-MC-03','ПР-MC-04','ПР-MC-05'].filter(function(k){return !!(window.state.results['prac_'+k] || '').trim();});
    if (mcDone.length === 5) window.unlockAchievement('mastercam_5');
    
    if (window.state.student && window.API) {
        window.API.saveResult({
            email: window.state.student.email, name: window.state.student.name, group: window.state.student.group,
            testId: `prac_${code}`, testTitle: "Практика: " + code, grade: 0, payload: val
        }).then(() => window.showToast("Ответ отправлен преподавателю!", "ok")).catch(() => window.showToast("Ошибка отправки", "err"));
    }
};

window.saveSelfAnswer = function(code) {
    var val = document.getElementById(`self_input_${code}`).value;
    if (!window.state.results) window.state.results = {};
    window.state.results[`self_${code}`] = val;
    window.saveStudentData();
    
    if (window.state.student && window.API) {
        window.API.saveResult({
            email: window.state.student.email, name: window.state.student.name, group: window.state.student.group,
            testId: `written_self_${code}`, testTitle: "Самостоятельная: " + code, grade: 0, payload: val
        }).then(() => window.showToast("Ответ отправлен преподавателю!", "ok")).catch(() => window.showToast("Ошибка отправки", "err"));
    }
};

// ==========================================
// 4. РЕНДЕР СТРАНИЦ
// ==========================================
window.renderVideosPage = function() {
    var app = document.getElementById("app"); if (!app) return; app.innerHTML = "";
    app.innerHTML = '<a class="backlink" href="#/" style="color:var(--accent);">← На главную</a><section class="hero"><h1>🎬 Видеоуроки</h1></section><div class="module" id="videosList"></div>';
    var list = document.getElementById("videosList");
    var vids = window.GLOBAL_DATA && window.GLOBAL_DATA.videos ? window.GLOBAL_DATA.videos : [];
    if (!vids.length) { list.innerHTML = "<p>Видео пока нет.</p>"; return; }
    vids.forEach(v => {
        list.innerHTML += `<div style="margin-bottom:20px; background:var(--card-soft); padding:15px; border-radius:8px; border:1px solid var(--border);"><b style="color:var(--accent); font-size:16px;">${v.title}</b><p style="font-size:14px; margin:5px 0;">${v.description||''}</p><video src="${v.file}" controls preload="metadata" playsinline style="width:100%; border-radius:8px; max-height:70vh; background:#000;"><source src="${v.file}" type="video/mp4">Ваш браузер не поддерживает видео.</video><p style="margin-top:8px;"><a class="btn ghost" href="${v.file}" target="_blank" rel="noopener">Открыть файл</a></p></div>`;
    });
};

window.renderTrainingListPage = function() {
    var app = document.getElementById("app"); if (!app) return; app.innerHTML = "";
    app.innerHTML = '<a class="backlink" href="#/" style="color:var(--accent);">← На главную</a><section class="hero"><h1>🎯 Тренировка</h1></section>';
    var grid = document.createElement("div"); grid.style.cssText = "display:flex; flex-direction:column; gap:12px;";
    var gcodeCard = document.createElement("a"); gcodeCard.href = "#/gcode-trainer"; gcodeCard.className = "module"; gcodeCard.style = "display:block; padding:20px; text-decoration:none; color:var(--text); background:var(--card-soft); border:1px solid var(--accent); border-radius:12px;";
    gcodeCard.innerHTML = `<h3 style="margin-top:0; color:var(--accent);">📐 Тренажер G-кода</h3><p>Интерактивный симулятор.</p>`;
    grid.appendChild(gcodeCard);
    var mdkList = [{ id: "07.01", title: "МДК 07.01" }, { id: "04.01", title: "МДК 04.01" }, { id: "02.01", title: "МДК 02.01" }, { id: "02.02", title: "МДК 02.02" }];
    mdkList.forEach(mdk => {
        var card = document.createElement("a"); card.href = "#/training/" + mdk.id; card.className = "module"; card.style = "display:block; padding:20px; text-decoration:none; color:var(--text); background:var(--card-soft); border:1px solid var(--border); border-radius:12px;";
        card.innerHTML = `<h3 style="margin-top:0; color:var(--accent);">${mdk.title}</h3>`;
        grid.appendChild(card);
    });
    app.appendChild(grid);
};

window.renderSecureTrainingPage = function(courseId) {
    var app = document.getElementById("app"); if (!app) return;
    var course = window.MDK_DATA && window.MDK_DATA[courseId];
    if (!course || (window.canAccessCourse && !window.canAccessCourse(courseId))) {
        app.innerHTML = '<div class="module">Нет доступа к дисциплине.</div>';
        return;
    }
    app.innerHTML = '<a class="backlink" href="#/training" style="color:var(--accent);">← Назад к тренировкам</a>' +
      '<section class="hero"><h1>🎯 Защищённые тесты</h1><p>' + window.escapeHtml(course.shortName || course.title || courseId) + '</p>' +
      '<p>Вопросы и проверка загружаются из серверного банка. В браузере нет ключей ответов.</p></section>';
    var total = 0;
    (course.sections || []).forEach(function(section) {
        var topics = (section.topics || []).filter(function(topic) { return Array.isArray(topic.test) && topic.test.length; });
        if (!topics.length) return;
        var block = document.createElement("section");
        block.className = "module";
        var heading = document.createElement("h3");
        heading.textContent = section.title || section.code || "Раздел";
        block.appendChild(heading);
        topics.forEach(function(topic) {
            total++;
            var card = document.createElement("div");
            card.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 0;border-top:1px solid var(--border);";
            var label = document.createElement("div");
            var name = document.createElement("b");
            name.textContent = (topic.code ? topic.code + " · " : "") + topic.title;
            var count = document.createElement("div");
            count.style.color = "var(--muted)";
            count.textContent = "Вопросов в теме: " + topic.test.length;
            label.appendChild(name); label.appendChild(count);
            var button = document.createElement("button");
            button.className = "btn";
            button.type = "button";
            button.textContent = "Открыть тест";
            button.onclick = function() { window.renderTopicPage(courseId, topic.id, "test"); };
            card.appendChild(label); card.appendChild(button); block.appendChild(card);
        });
        app.appendChild(block);
    });
    if (!total) {
        var empty = document.createElement("div");
        empty.className = "module";
        empty.textContent = "В этой дисциплине пока нет тематических тестов в защищённом банке.";
        app.appendChild(empty);
    }
};
 
window.renderGcodeTrainerPage = function() {
    var app = document.getElementById("app"); if (!app) return; app.innerHTML = "";
    app.innerHTML = '<a class="backlink" href="#/training" style="color:var(--accent);">← Назад</a><section class="hero"><h1>📐 Тренажер G-кода</h1></section>';
    var iframe = document.createElement("iframe"); iframe.src = "./gcode_trainer_advanced.html"; iframe.style = "width:100%; height:80vh; border:none; border-radius:12px; background:#0d1117;"; iframe.setAttribute("allow", "fullscreen"); app.appendChild(iframe);
};

window.renderSafetyPage = function() {
    var app = document.getElementById("app"); if (!app) return; app.innerHTML = "";
    app.innerHTML = '<a class="backlink" href="#/" style="color:var(--accent);">← На главную</a><section class="hero"><h1>🦺 Охрана труда</h1></section><div class="module" id="safetyList"></div>';
    var list = document.getElementById("safetyList");
    var items = window.GLOBAL_DATA && window.GLOBAL_DATA.safety ? window.GLOBAL_DATA.safety : [];
    if (!items.length) { list.innerHTML = "<p>Материалы пока не добавлены.</p>"; return; }
    items.forEach(item => {
        list.innerHTML += `<div style="margin-bottom:15px; padding:15px; background:var(--card-soft); border-radius:8px; border:1px solid var(--border);"><b style="color:var(--accent);">${item.title}</b><p style="font-size:14px; margin:5px 0;">${item.description||''}</p><a class="btn ghost" href="${item.file}" target="_blank" download>📥 Скачать</a></div>`;
    });
};

window.renderPassportsPage = function() {
    var app = document.getElementById("app"); if (!app) return; app.innerHTML = "";
    app.innerHTML = '<a class="backlink" href="#/" style="color:var(--accent);">← На главную</a><section class="hero"><h1>📄 Паспорта станков</h1></section><div class="module" id="passList"></div>';
    var list = document.getElementById("passList");
    var items = window.GLOBAL_DATA && window.GLOBAL_DATA.passports ? window.GLOBAL_DATA.passports : [];
    if (!items.length) { list.innerHTML = "<p>Материалы пока не добавлены.</p>"; return; }
    items.forEach(item => {
        list.innerHTML += `<div style="margin-bottom:15px; padding:15px; background:var(--card-soft); border-radius:8px; border:1px solid var(--border);"><b style="color:var(--accent);">${item.title}</b><p style="font-size:14px; margin:5px 0;">${item.description||''}</p><a class="btn ghost" href="${item.file}" target="_blank" download>📥 Скачать</a></div>`;
    });
};

window.renderStudentGradesPage = function() {
    var app = document.getElementById("app"); if (!app) return; app.innerHTML = "";
    document.getElementById("crumbs").textContent = "Мои оценки";
    app.appendChild(el('<a class="backlink" href="#/profile" style="color:var(--accent);">← Назад в профиль</a>'));
    
    // Grades are displayed only from server-authoritative result records.
    // localStorage/state.results may contain stale or browser-edited values.
    var autoRows = "";
    var manualRows = "";

    app.innerHTML += `
        <section class="hero"><h1>📊 Мои оценки</h1></section>
        <div class="module"><h3>Оценки от преподавателя</h3><div class="journal-wrap"><table class="journal-table"><thead><tr><th>Дата</th><th>Предмет</th><th>Оценка</th></tr></thead><tbody><tr id="serverManualGrades"><td colspan="3" style="text-align:center;color:var(--muted)">Загрузка серверных оценок…</td></tr></tbody></table></div></div>
        <div class="module"><h3>Автоматические тесты и практики</h3><div class="journal-wrap"><table class="journal-table"><thead><tr><th>Работа</th><th>Результат</th></tr></thead><tbody id="serverAssessmentGrades"><tr id="serverAssessmentPlaceholder"><td colspan="2" style="text-align:center;color:var(--muted)">Загрузка результатов…</td></tr></tbody></table></div></div>
        <div class="module"><h3>Задания преподавателя</h3><div id="serverAssignmentGrades" style="padding:10px;color:var(--muted)">Загрузка…</div></div>
        <div class="module"><h3>Лабораторные работы по метрологии</h3><div id="serverMetrologyGrades" style="padding:10px;color:var(--muted)">Загрузка…</div></div>
    `;
    // The authoritative Results sheet contains every submitted attempt.
    // Refresh this table from the server so retakes are visible even when the
    // legacy local profile payload has not changed.
    var assessmentHost=document.getElementById("serverAssessmentGrades");
    if(assessmentHost&&window.API&&window.API.getMyCourseResults){
      window.API.getMyCourseResults("").then(function(r){
        if(!r||!r.success)throw new Error(r&&r.error||"Не удалось загрузить результаты");
        var manualRecords=(r.results||[]).filter(function(x){return String(x.testId||"").indexOf("manual_")===0;});
        var manualHost=document.getElementById("serverManualGrades");
        if(manualHost)manualHost.outerHTML=manualRecords.length?manualRecords.map(function(x){
          var date=x.finishedAt?new Date(x.finishedAt).toLocaleDateString("ru-RU"):"—";
          return "<tr><td>"+window.escapeHtml(date)+"</td><td>"+window.escapeHtml(x.testTitle||"Оценка преподавателя")+" ("+window.escapeHtml(x.courseId||"—")+")</td><td style='text-align:center;font-weight:bold'>"+window.escapeHtml(x.grade==null?"—":x.grade)+"</td></tr>";
        }).join(""):'<tr id="serverManualGrades"><td colspan="3" style="text-align:center;color:var(--muted)">Серверных оценок преподавателя пока нет</td></tr>';
        var source=(r.results||[]).filter(function(x){
          var id=String(x.testId||"");
          return id.indexOf("assignment_")!==0&&id.indexOf("metrology_")!==0&&id.indexOf("manual_")!==0;
        });
        var grouped=Object.create(null);
        source.forEach(function(x){
          var key=String(x.courseId||"")+"|"+String(x.testId||"");
          if(!grouped[key])grouped[key]=[];
          grouped[key].push(x);
        });
        var records=Object.keys(grouped).map(function(key){
          var attempts=grouped[key].slice().sort(function(a,b){
            return String(a.finishedAt||"").localeCompare(String(b.finishedAt||""));
          });
          return {latest:attempts[attempts.length-1],count:attempts.length};
        }).sort(function(a,b){
          return String(b.latest.finishedAt||"").localeCompare(String(a.latest.finishedAt||""));
        });
        assessmentHost.innerHTML=records.length?records.map(function(item){
          var x=item.latest;
          var course=String(x.courseId||"—");
          var pendingWritten=false;try{pendingWritten=JSON.parse(String(x.payload||"{}")).status==="pending_teacher_review";}catch(e){}
          var grade=pendingWritten?"На проверке":(x.grade!==""&&x.grade!=null?window.escapeHtml(x.grade):"—");
          var percent=Number(x.percent)||0;
          var date=x.finishedAt?new Date(x.finishedAt).toLocaleString("ru-RU"):"—";
          var title=window.escapeHtml(x.testTitle||x.testId||"Работа");
          var reviewInfo=x.reviewedAt?"<div style='font-size:11px;color:var(--muted)'>Проверено преподавателем"+(x.reviewedBy?" · "+window.escapeHtml(x.reviewedBy):"")+"</div>":"";
          var reviewFeedback=x.feedback?"<div style='font-size:12px;white-space:pre-wrap;text-align:left'>Комментарий: "+window.escapeHtml(x.feedback)+"</div>":"";
          return "<tr><td>"+title+"<div style='font-size:12px;color:var(--muted)'>"+window.escapeHtml(course)+"</div></td><td style='text-align:center;font-weight:bold'>"+grade+" <span style='font-size:12px;color:var(--muted)'>("+percent+"%)</span><div style='font-size:12px;color:var(--muted)'>Попыток: "+item.count+"</div><div style='font-size:11px;color:var(--muted)'>"+window.escapeHtml(date)+"</div>"+reviewInfo+reviewFeedback+"</td></tr>";
        }).join(""):'<tr><td colspan="2" style="text-align:center;color:var(--muted)">Пока нет подтверждённых результатов</td></tr>';
      }).catch(function(e){
        console.warn("Не удалось обновить серверные оценки:",e);
      });
    }
    var remoteHost=document.getElementById("serverAssignmentGrades");
    if(remoteHost&&window.API&&window.API.getMyCourseResults){window.API.getMyCourseResults("").then(function(r){if(!r||!r.success)throw new Error(r&&r.error||"Не удалось загрузить оценки");var rows=(r.results||[]).filter(function(x){return String(x.testId||"").indexOf("assignment_")===0;});remoteHost.innerHTML=rows.length?'<div class="journal-wrap"><table class="journal-table"><thead><tr><th>Задание</th><th>Дата отправки</th><th>Оценка</th><th>Комментарий</th></tr></thead><tbody>'+rows.map(function(x){return "<tr><td>"+window.escapeHtml(x.testTitle)+"</td><td>"+window.escapeHtml(x.finishedAt?new Date(x.finishedAt).toLocaleString("ru-RU"):"—")+"</td><td style='text-align:center;font-weight:bold'>"+(x.grade!==""&&x.grade!=null?window.escapeHtml(x.grade):"На проверке")+"</td><td style='white-space:pre-wrap'>"+window.escapeHtml(x.feedback||"—")+"</td></tr>";}).join("")+"</tbody></table></div>":"Пока нет отправленных заданий.";}).catch(function(e){remoteHost.textContent="Не удалось загрузить оценки за задания: "+e.message;});}
    var metrologyHost=document.getElementById("serverMetrologyGrades");
    if(metrologyHost&&window.API&&window.API.getMyCourseResults){
      window.API.getMyCourseResults("MET").then(function(r){
        if(!r||!r.success)throw new Error(r&&r.error||"Не удалось загрузить оценки по метрологии");
        var rows=(r.results||[]).filter(function(x){return String(x.testId||"").indexOf("metrology_")===0;});
        metrologyHost.innerHTML=rows.length?'<div class="journal-wrap"><table class="journal-table"><thead><tr><th>Работа</th><th>Дата</th><th>Оценка</th><th>Комментарий</th></tr></thead><tbody>'+rows.map(function(x){return "<tr><td>"+window.escapeHtml(x.testTitle||x.testId)+"</td><td>"+window.escapeHtml(x.date|| (x.finishedAt?new Date(x.finishedAt).toLocaleDateString("ru-RU"):"—"))+"</td><td style='text-align:center;font-weight:bold'>"+window.escapeHtml(x.grade==null?"—":x.grade)+"</td><td style='white-space:pre-wrap'>"+window.escapeHtml(x.feedback||"—")+"</td></tr>";}).join("")+"</tbody></table></div>":"Оценок по метрологии пока нет.";
      }).catch(function(e){metrologyHost.textContent="Не удалось загрузить оценки по метрологии: "+e.message;});
    }
};

window.renderTeacherJournalPage = function() {
    var app=document.getElementById("app");if(!app)return;app.innerHTML="";
    if(!window.state.staff){app.innerHTML="<h2>Доступ запрещен</h2>";return;}
    document.getElementById("crumbs").textContent="Журнал (Преподаватель)";
    var staff=window.state.staff;
    var availableCourses=staff.role==="admin"?Object.keys(window.MDK_DATA||{}):(staff.courses||[]);
    availableCourses=availableCourses.filter(function(id){return id&&window.canAccessCourse(id);});
    var legacy=[];
    try{legacy=JSON.parse(localStorage.getItem("portal_grades")||"[]");if(!Array.isArray(legacy))legacy=[];}catch(e){legacy=[];}
    app.innerHTML=`
      <a class="backlink" href="#/" style="color:var(--accent);">← На главную</a>
      <section class="hero"><h1>📓 Журнал группы</h1><p>Оценки и история попыток загружаются с сервера</p></section>
      <div class="module">
        <h3>Выставить оценку</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;">
          <label>Дисциплина<select id="journal-course" class="self-input" style="width:100%"></select></label>
          <label>Студент<select id="journal-student" class="self-input" style="width:100%"><option value="">Загрузка списка…</option></select></label>
          <label>Название работы<input id="journal-title" class="self-input" style="width:100%" maxlength="180" placeholder="Например, практическая работа № 3"></label>
          <label>Дата<input id="journal-date" type="date" class="self-input" style="width:100%" value="${new Date().toISOString().slice(0,10)}"></label>
          <label>Оценка<select id="journal-grade" class="self-input" style="width:100%"><option value="">Выберите оценку</option><option value="5">5 — отлично</option><option value="4">4 — хорошо</option><option value="3">3 — удовлетворительно</option><option value="2">2 — неудовлетворительно</option></select></label>
          <label style="grid-column:1/-1">Комментарий<textarea id="journal-feedback" class="self-input" style="width:100%;min-height:70px" maxlength="3000" placeholder="Необязательно"></textarea></label>
        </div>
        <button id="journal-save-grade" class="btn btn-primary" style="margin-top:12px">Сохранить оценку</button>
        <p id="journal-status" role="status" style="margin-top:8px;color:var(--muted)"></p>
      </div>
      <div class="module">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
          <h3>История оценок и попыток</h3>
          <label>Дисциплина для просмотра<select id="journal-filter-course" class="self-input"><option value="">Все доступные дисциплины</option></select></label>
        </div>
        <div id="journal-load-status" style="padding:8px;color:var(--muted)">Загрузка данных с сервера…</div>
        <div class="journal-wrap"><table class="journal-table"><thead><tr><th>Дата</th><th>Группа</th><th>Студент</th><th>Дисциплина</th><th>Работа</th><th>Оценка</th><th>Попытка</th></tr></thead><tbody id="journal-results-body"><tr><td colspan="7">Загрузка…</td></tr></tbody></table></div>
        <div id="english-vpr-pending" style="margin-top:16px"></div>
      </div>
      ${legacy.length?`<details class="module"><summary>Старые локальные записи (${legacy.length})</summary><p style="color:var(--muted)">Эти записи сохранены в браузере преподавателя и не синхронизированы с таблицей. Новые оценки сохраняются на сервере.</p><div class="journal-wrap"><table class="journal-table"><thead><tr><th>Дата</th><th>Группа</th><th>Email</th><th>Предмет</th><th>Оценка</th></tr></thead><tbody>${legacy.map(function(g){return "<tr><td>"+window.escapeHtml(g.date||"—")+"</td><td>"+window.escapeHtml(g.group||"—")+"</td><td>"+window.escapeHtml(g.student||"—")+"</td><td>"+window.escapeHtml(g.subject||"—")+"</td><td>"+window.escapeHtml(g.value||"—")+"</td></tr>";}).join("")}</tbody></table></div></details>`:""}
    `;
    var courseSelect=document.getElementById("journal-course"),studentSelect=document.getElementById("journal-student"),filterSelect=document.getElementById("journal-filter-course");
    function courseTitle(id){var item=window.MDK_DATA&&window.MDK_DATA[id];return item&&item.title?item.title:id;}
    courseSelect.innerHTML=availableCourses.map(function(id){return '<option value="'+window.escapeHtml(id)+'">'+window.escapeHtml(courseTitle(id))+'</option>';}).join("")||'<option value="">Нет доступных дисциплин</option>';
    filterSelect.innerHTML+='<option value="__all__">Все</option>'+availableCourses.map(function(id){return '<option value="'+window.escapeHtml(id)+'">'+window.escapeHtml(courseTitle(id))+'</option>';}).join("");
    var students=[];
    function populateStudents(){
      var cid=courseSelect.value;
      var eligible=students.filter(function(st){var courses=st.courses||[];return courses.indexOf(cid)>=0||((cid==="ENB"||cid==="ENT")&&courses.indexOf("EN")>=0);});
      studentSelect.innerHTML=eligible.map(function(st){return '<option value="'+window.escapeHtml(st.email)+'">'+window.escapeHtml(st.name||st.email)+' — '+window.escapeHtml(st.group||"без группы")+'</option>';}).join("")||'<option value="">Нет студентов на этой дисциплине</option>';
    }
    function renderResults(rows){
      var cid=filterSelect.value;
      var filtered=(rows||[]).filter(function(x){return !cid||cid==="__all__"||String(x.courseId||"")===cid;});
      var host=document.getElementById("journal-results-body");if(!host)return;
      host.innerHTML=filtered.length?filtered.map(function(x){
        var date=x.finishedAt?new Date(x.finishedAt).toLocaleString("ru-RU"):"—";
        var pendingWritten=false;try{pendingWritten=JSON.parse(String(x.payload||"{}")).status==="pending_teacher_review";}catch(e){}
        var grade=pendingWritten?"На проверке":(x.grade!==""&&x.grade!=null?x.grade:"—");
        var attempt=Number(x.attempts)||1;
        return "<tr><td>"+window.escapeHtml(date)+"</td><td>"+window.escapeHtml(x.group||"—")+"</td><td>"+window.escapeHtml(x.name||x.email||"—")+"</td><td>"+window.escapeHtml(courseTitle(x.courseId||""))+"</td><td>"+window.escapeHtml(x.testTitle||x.testId||"Работа")+"</td><td style='text-align:center;font-weight:bold'>"+window.escapeHtml(grade)+"</td><td style='text-align:center'>"+attempt+"</td></tr>";
      }).join(""):'<tr><td colspan="7" style="text-align:center;color:var(--muted)">Нет записей по выбранной дисциплине</td></tr>';
      var pendingHost=document.getElementById("english-vpr-pending");
      if(pendingHost){
        var pending=filtered.filter(function(x){if(!/^english_vpr_(basic|technical)_/.test(String(x.testId||"")))return false;try{return JSON.parse(String(x.payload||"{}")).status==="pending_teacher_review";}catch(e){return false;}});
        pendingHost.innerHTML=pending.length?'<h3>Письменная часть английского ВПР — ожидает проверки ('+pending.length+')</h3>'+pending.map(function(x){
          var p={};try{p=JSON.parse(String(x.payload||"{}"));}catch(e){}
          var answers=Array.isArray(p.writtenAnswers)?p.writtenAnswers:[];
          var max=answers.reduce(function(s,a){return s+(Number(a.maxPoints)||1);},0);
          var details=answers.map(function(a,i){var q=typeof a.question==="string"?a.question:(a.question&&(a.question.text||a.question.question))||JSON.stringify(a.question||"");return '<div style="padding:10px 0;border-top:1px solid var(--border)"><b>Вопрос '+(i+1)+':</b> '+window.escapeHtml(q)+'<p style="white-space:pre-wrap;margin:6px 0"><b>Ответ студента:</b> '+window.escapeHtml(a.answer||"—")+'</p></div>';}).join("");
          return '<details class="module"><summary>'+window.escapeHtml(x.name||x.email)+' · '+window.escapeHtml(x.testTitle||x.testId)+' · попытка '+window.escapeHtml(x.attempts||1)+' · '+answers.length+' ответов</summary>'+details+
            '<label>Баллы за письменную часть (0–'+max+') <input class="self-input" type="number" min="0" max="'+max+'" step="0.5" data-vpr-points style="width:100px"></label>'+
            '<label style="display:block;margin-top:8px">Комментарий студенту <textarea class="self-input" data-vpr-feedback maxlength="4000" style="width:100%;min-height:70px"></textarea></label>'+
            '<button class="btn btn-primary" type="button" data-grade-english-vpr data-email="'+window.escapeHtml(x.email)+'" data-course="'+window.escapeHtml(x.courseId)+'" data-test="'+window.escapeHtml(x.testId)+'" data-attempts="'+window.escapeHtml(x.attempts||1)+'">Сохранить проверку и итоговую оценку</button></details>';
        }).join(""):'';
      }
      var status=document.getElementById("journal-load-status");if(status)status.textContent="Записей: "+filtered.length+" · источник: сервер";
    }
    var resultRows=[];
    document.getElementById("english-vpr-pending").addEventListener("click",function(event){
      var button=event.target.closest("[data-grade-english-vpr]");if(!button)return;
      var card=button.closest("details"),points=card&&card.querySelector("[data-vpr-points]"),feedback=card&&card.querySelector("[data-vpr-feedback]");
      var value=points?Number(points.value):NaN;
      if(!isFinite(value)||value<0||value>Number(points.max)){window.alert("Укажите корректное количество баллов за письменную часть.");return;}
      button.disabled=true;button.textContent="Сохранение…";
      window.API.gradeEnglishVprWrittenPart({email:button.dataset.email,courseId:button.dataset.course,testId:button.dataset.test,attempts:Number(button.dataset.attempts),points:value,feedback:feedback?feedback.value:""})
        .then(function(r){if(!r||!r.success)throw new Error(r&&r.error||"Не удалось сохранить проверку");return window.API.getResults({});})
        .then(function(r){if(!r||!r.success)throw new Error(r&&r.error||"Проверка сохранена, но журнал не обновился");resultRows=r.results||[];renderResults(resultRows);})
        .catch(function(e){window.alert(e.message);button.disabled=false;button.textContent="Сохранить проверку и итоговую оценку";});
    });
    filterSelect.addEventListener("change",function(){renderResults(resultRows);});
    courseSelect.addEventListener("change",populateStudents);
    document.getElementById("journal-save-grade").addEventListener("click",function(){
      var status=document.getElementById("journal-status");
      var payload={courseId:courseSelect.value,email:studentSelect.value,testTitle:document.getElementById("journal-title").value.trim(),date:document.getElementById("journal-date").value,grade:document.getElementById("journal-grade").value,feedback:document.getElementById("journal-feedback").value.trim()};
      if(!payload.courseId||!payload.email||!payload.testTitle||!payload.date||!payload.grade){status.textContent="Заполните дисциплину, студента, название, дату и оценку.";return;}
      status.textContent="Сохранение на сервере…";
      window.API.saveManualGrade(payload).then(function(r){
        if(!r||!r.success)throw new Error(r&&r.error||"Не удалось сохранить оценку");
        status.textContent="Оценка сохранена в журнале.";
        document.getElementById("journal-title").value="";
        document.getElementById("journal-grade").value="";
        document.getElementById("journal-feedback").value="";
        return window.API.getResults({});
      }).then(function(r){
        if(!r||!r.success)throw new Error(r&&r.error||"Оценка сохранена, но журнал не удалось обновить");
        resultRows=r.results||[];renderResults(resultRows);
      }).catch(function(e){status.textContent=e.message;});
    });
    Promise.all([window.API.getStudents(),window.API.getResults({})]).then(function(values){
      var studentResult=values[0],result=values[1];
      if(!studentResult||!studentResult.success)throw new Error(studentResult&&studentResult.error||"Не удалось загрузить список студентов");
      if(!result||!result.success)throw new Error(result&&result.error||"Не удалось загрузить журнал");
      students=(studentResult.students||[]).filter(function(st){return String(st.role||"").toLowerCase()==="student";});
      populateStudents();resultRows=result.results||[];renderResults(resultRows);
    }).catch(function(e){
      var status=document.getElementById("journal-load-status");if(status)status.textContent="Ошибка загрузки журнала: "+e.message;
      studentSelect.innerHTML='<option value="">Список студентов недоступен</option>';
    });
};

window.renderCertificatePage = function() {
    var app = $("app"); if (!app) return; app.innerHTML = "";
    document.getElementById("crumbs").textContent = "Сертификат";
    app.appendChild(el('<a class="backlink no-print" href="#/" style="color:var(--accent);">← На главную</a>'));
    if (!window.state.student) return;
    var courseName = window.MDK_DATA && window.MDK_DATA[window.state.activeCourseId] ? window.MDK_DATA[window.state.activeCourseId].title : "МДК";
    var isApproved = window.state.results && window.state.results.certificateApproved;
    
    app.innerHTML += `<div class="no-print" style="text-align:center; margin:20px 0;"><button class="btn" onclick="window.print()">🖨 Распечатать сертификат</button></div>
    <div id="printable-cert" style="background:#fff; color:#000; padding:40px; max-width:900px; margin:0 auto; border:10px double #c14a2a; text-align:center; position:relative;">
        <h1 style="font-size:40px; color:#c14a2a; font-family:'Monomakh', serif;">СЕРТИФИКАТ</h1>
        <p style="font-size:20px; margin:40px 0;">подтверждает, что</p>
        <h2 style="font-size:36px; border-bottom:2px solid #ccc; display:inline-block; padding-bottom:5px;">${window.escapeHtml(window.state.student.name)}</h2>
        <p style="font-size:18px; margin-top:40px;">успешно прошел(ла) обучение по программе</p>
        <h3 style="font-size:24px; color:#c14a2a; margin-top:10px;">${window.escapeHtml(courseName)}</h3>
        <div style="margin-top:60px; display:flex; justify-content:space-between;"><div style="text-align:left;">Дата: ${new Date().toLocaleDateString('ru-RU')}</div><div style="text-align:right;">Подпись: _______________</div></div>
        ${!isApproved ? `<div style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%) rotate(-30deg); font-size:80px; font-weight:bold; color:rgba(255,0,0,0.1); pointer-events:none;">ОБРАЗЕЦ</div>` : ""}
    </div>`;
};

window.renderProfilePage = function(route) {
    var app = document.getElementById("app"); if (!app) return; app.innerHTML = "";
    if (!window.state.student && !window.state.staff) { location.hash = "#/"; return; }
    document.getElementById("crumbs").textContent = "Личный кабинет";
    app.appendChild(el('<a class="backlink" href="#/" style="color:var(--accent);">← На главную</a>'));
    if (window.renderSocialHubNav) app.appendChild(el(window.renderSocialHubNav()));
    var isTeacher = !!window.state.staff;

    if (isTeacher) {
        app.innerHTML += `<section class="hero profile-social-hero" style="text-align:center; padding:40px;"><div class="profile-cover" aria-hidden="true"></div><div class="profile-avatar" aria-hidden="true">👨‍🏫</div><h2>${window.escapeHtml(window.state.staff.name)}</h2><p>Личный кабинет преподавателя</p></section>
        <div class="module" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(200px,1fr)); gap:15px;">
            <a href="#/journal" class="btn" style="padding:20px; background:var(--accent); color:#fff;">📒 Журнал</a>
            <a href="#/reports" class="btn" style="padding:20px; background:var(--gold); color:#000;">📊 Отчеты</a>
            <a href="#/admin" class="btn" style="padding:20px; background:var(--ok); color:#000;">⚙️ Админка</a>
            <a href="#/account" class="btn ghost" style="padding:20px;">🔑 Настройки аккаунта</a>
        </div>`;
        return;
    }

    if (window.state.student) {
        var lvl = window.getLevel(window.state.xp); 
        var avHtml = window.state.avatar ? `<img src="${window.state.avatar}" style="width:100%; height:100%; object-fit:cover;">` : "👨‍🎓";
        app.innerHTML += `<section class="module profile-social-card" style="text-align:center; padding:40px;">
            <div class="profile-cover" aria-hidden="true"></div><div class="profile-avatar" style="width:120px; height:120px; margin:0 auto 20px; border-radius:50%; border:4px solid var(--accent); overflow:hidden; display:flex; align-items:center; justify-content:center; font-size:60px;">${avHtml}</div>
            <h2 style="margin-bottom:10px;">${window.escapeHtml(window.state.nickname || window.state.student.name)}</h2>
            <p style="color:var(--muted); margin-bottom:15px;">Группа: ${window.escapeHtml(window.state.student.group)}</p>
            <div style="display:flex; justify-content:center; gap:15px; margin-bottom:20px;"><div style="background:var(--card-soft); padding:10px 20px; border-radius:20px;"><b style="color:var(--gold);">${window.state.xp} XP</b> · Ур. ${lvl}</div></div>
            <div style="display:flex; gap:10px; justify-content:center;"><a href="#/grades" class="btn" style="background:var(--ok); color:#fff;">📊 Мои оценки</a><a href="#/shop" class="btn">🛒 Магазин XP</a><a href="#/account" class="btn ghost">🔑 Настройки аккаунта</a></div>
        </section>`;
    }
};

window.renderAchievementsPage = function() {
    var app = document.getElementById("app"); if (!app) return; app.innerHTML = "";
    document.getElementById("crumbs").textContent = "Достижения";
    app.appendChild(el('<a class="backlink" href="#/" style="color:var(--accent);">← На главную</a>'));
    app.innerHTML += `<section class="hero"><h1>🏆 Достижения</h1></section>`;
    var allAch = window.ACHIEVEMENTS || [];
    var unlocked = window.state.unlockedAchievements || [];
    var html = `<div style="display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:16px;">`;
    allAch.forEach(ach => {
        var isUnlocked = unlocked.includes(ach.id);
        var opacity = isUnlocked ? "1" : "0.4";
        var icon = isUnlocked ? ach.icon : "🔒";
        html += `<div class="module" style="padding:20px; text-align:center; opacity:${opacity};"><div style="font-size:48px; margin-bottom:10px;">${icon}</div><h4 style="margin:0 0 5px 0; color:var(--accent);">${ach.title}</h4><p style="font-size:13px; color:var(--muted); margin:0;">${ach.desc}</p></div>`;
    });
    html += `</div>`;
    app.innerHTML += html;
};

// ==========================================
// 5. СТРАНИЦА ТЕМЫ
// ==========================================
window.renderTopicPage = function(courseId, topicId, activeTab) {
    var app = document.getElementById("app"); if (!app) return; app.innerHTML = "";
    var course = window.MDK_DATA[courseId]; if (!course) { app.innerHTML = '<div class="module">Курс не найден</div>'; return; }
    var topic = null; 
    
    function findTopicInTree(items) {
        (items || []).forEach(function(item) {
            if (String(item.id) === String(topicId)) topic = item;
            if (!topic && Array.isArray(item.subtopics)) findTopicInTree(item.subtopics);
        });
    }
    (course.sections || []).forEach(function(section) { findTopicInTree(section.topics || []); });
    if (Array.isArray(course.ktpStructure)) {
        course.ktpStructure.forEach(function(section) {
            (section.topics || []).forEach(function(item) {
                if (String(item.sourceTopicId || "") !== String(topicId)) return;
                var original = topic;
                if (!original) {
                    (window.MDK_DATA[courseId].sections || []).forEach(function(sourceSection) {
                        (sourceSection.topics || []).forEach(function(candidate) {
                            if (String(candidate.id) === String(topicId)) original = candidate;
                        });
                    });
                }
                topic = {
                    id: topicId, code: item.code || "", title: item.title || "",
                    lectures: String(courseId) === "07.01" ? [] : (original && original.lectures || []),
                    practicals: (function () {
                        var rows = (original && original.practicals || []).slice();
                        var seen = new Set(rows.map(function (p) { return String(p.code || "").trim().toLowerCase(); }));
                        (Array.isArray(item.practicals) ? item.practicals : []).forEach(function (p) {
                            var code = String(p.code || "").trim().toLowerCase();
                            if (!code) return;
                            var existingIndex = rows.findIndex(function (row) {
                                return String(row.code || "").trim().toLowerCase() === code;
                            });
                            if (existingIndex >= 0) {
                                // Keep any richer saved content, but let the approved KTP
                                // entry supply its canonical code, title and hours.
                                rows[existingIndex] = Object.assign(
                                    { isKtpEntry: true },
                                    p,
                                    rows[existingIndex],
                                    { code: p.code, title: p.title || rows[existingIndex].title, hours: p.hours }
                                );
                            } else {
                                rows.push(Object.assign({ isKtpEntry: true }, p));
                                seen.add(code);
                            }
                        });
                        return rows;
                    })(),
                    selfWork: original && original.selfWork || [],
                    test: original && original.test || [],
                    outlineCards: Array.isArray(item.theoryItems) ? item.theoryItems.slice() : [],
                    practiceCards: Array.isArray(item.practicals) ? item.practicals.slice() : [],
                    courseSectionCode: section.code || "", courseSectionTitle: section.title || ""
                };
            });
        });
    }
    if (!topic && window.customContent.topics) {
        var ct = window.customContent.topics.find(function(t) { return String(t.id) === String(topicId) || String(t.sourceTopicId || "") === String(topicId); });
        if (ct) {
            topic = { id: topicId, code: ct.code || "", title: ct.title || "Тема курса", lectures: [], practicals: [], selfWork: [], test: [] };
        }
    }
    var customTopicTests = (window.customContent.tests || []).filter(function (t) { return String(t.mdkId || t.courseId) === String(courseId) && String(t.topicId) === String(topicId); });
    var customTopicLectures = (window.customContent.lectures || []).filter(function (lecture) {
        return String(lecture.mdkId || lecture.courseId) === String(courseId) && String(lecture.topicId) === String(topicId);
    });
    if (!topic && customTopicLectures.length) {
        topic = { id: topicId, code: "", title: "Дополнительные материалы Mastercam", lectures: [], practicals: [], selfWork: [], test: [] };
    }
    function safeCustomLectureHtml(html) {
        var box = document.createElement("div");
        box.innerHTML = String(html || "");
        // Preserve only narrowly allowlisted presentation styles from the rich-text editor.
        function safeLectureStyle(value) {
            var safe = [];
            String(value || "").split(";").forEach(function (declaration) {
                var parts = declaration.split(":");
                if (parts.length < 2) return;
                var property = parts.shift().trim().toLowerCase(), setting = parts.join(":").trim().toLowerCase();
                if (property === "text-align" && /^(left|center|right|justify)$/.test(setting)) safe.push(property + ":" + setting);
                else if (property === "font-size" && /^(?:[8-9]|[1-3][0-9]|4[0-8])(?:px|pt)$/.test(setting)) safe.push(property + ":" + setting);
                else if (property === "font-family" && /^(arial|calibri|georgia|times new roman|verdana)$/.test(setting.replace(/["']/g, ""))) safe.push(property + ":" + setting.replace(/["']/g, ""));
                else if ((property === "color" || property === "background-color") && (/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(setting) || /^rgb\(\s*(?:25[0-5]|2[0-4][0-9]|1?[0-9]?[0-9])\s*,\s*(?:25[0-5]|2[0-4][0-9]|1?[0-9]?[0-9])\s*,\s*(?:25[0-5]|2[0-4][0-9]|1?[0-9]?[0-9])\s*\)$/.test(setting))) safe.push(property + ":" + setting);
                else if (property === "border-collapse" && /^(collapse|separate)$/.test(setting)) safe.push(property + ":" + setting);
                else if ((property === "padding" || property === "margin") && /^(?:0|[0-3]?[0-9](?:px|pt))(?:\s+(?:0|[0-3]?[0-9](?:px|pt))){0,3}$/.test(setting)) safe.push(property + ":" + setting);
                else if ((property === "width" || property === "max-width") && /^(?:100%|[0-9]{1,3}(?:px|%))$/.test(setting)) safe.push(property + ":" + setting);
                else if (property === "border" && /^(?:0|[1-3]px solid (?:#[0-9a-f]{3,8}|black|gray|grey|white))$/.test(setting)) safe.push(property + ":" + setting);
            });
            return safe.join(";");
        }
        Array.from(box.querySelectorAll("font")).forEach(function (node) {
            var sizes = {"1":"10px","2":"13px","3":"16px","4":"18px","5":"24px","6":"32px","7":"40px"};
            var span = document.createElement("span"), size = sizes[node.getAttribute("size") || "3"];
            span.style.fontSize = size;
            var face = String(node.getAttribute("face") || "").replace(/["']/g, "").toLowerCase();
            if (/^(arial|calibri|georgia|times new roman|verdana)$/.test(face)) span.style.fontFamily = face;
            var color = String(node.getAttribute("color") || "");
            if (/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(color)) span.style.color = color;
            while (node.firstChild) span.appendChild(node.firstChild);
            node.parentNode.replaceChild(span, node);
        });
        var allowed = ["P","BR","HR","H1","H2","H3","H4","H5","H6","DIV","SPAN","B","STRONG","I","EM","U","S","UL","OL","LI","TABLE","THEAD","TBODY","TFOOT","TR","TH","TD","CAPTION","BLOCKQUOTE","PRE","CODE","SUB","SUP","FIGURE","FIGCAPTION","IMG","A","IFRAME","VIDEO","SOURCE"];
        Array.from(box.querySelectorAll("*")).reverse().forEach(function (node) {
            if (allowed.indexOf(node.tagName) < 0) {
                var parent = node.parentNode;
                while (node.firstChild) parent.insertBefore(node.firstChild, node);
                parent.removeChild(node);
                return;
            }
            Array.from(node.attributes).forEach(function (attr) {
                var name = attr.name.toLowerCase(), value = attr.value;
                if (name === "class" || name === "title" || name === "colspan" || name === "rowspan" || name === "scope") return;
                if (name === "style") {
                    var cleanedStyle = safeLectureStyle(value);
                    if (cleanedStyle) node.setAttribute("style", cleanedStyle); else node.removeAttribute("style");
                    return;
                }
                if (node.tagName === "IFRAME" && name === "src" && /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{6,20}$/.test(value)) return;
                if (node.tagName === "IFRAME" && name === "title") return;
                if (node.tagName === "IFRAME" && name === "loading" && value === "lazy") return;
                if (node.tagName === "IFRAME" && name === "allow" && value === "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share") return;
                if (node.tagName === "IFRAME" && name === "allowfullscreen") return;
                if ((node.tagName === "VIDEO" || node.tagName === "SOURCE") && name === "src" && /^https:\/\/.+\.(?:mp4|webm|ogg)(?:[?#].*)?$/i.test(value)) return;
                if (node.tagName === "VIDEO" && name === "controls") return;
                if (node.tagName === "VIDEO" && name === "playsinline") return;
                if (node.tagName === "VIDEO" && name === "preload" && /^(metadata|none)$/.test(value)) return;
                if (node.tagName === "SOURCE" && name === "type" && /^video\/(?:mp4|webm|ogg)$/.test(value)) return;
                if (node.tagName === "IMG" && name === "src" && /^(https?:|\.\/|\.\.\/|\/|data:image\/(?:png|jpeg|gif|webp);base64,)/i.test(value) && !/^\s*javascript:/i.test(value)) return;
                if (node.tagName === "IMG" && ["alt", "width", "height", "loading"].indexOf(name) >= 0 && (name !== "loading" || /^(lazy|eager)$/i.test(value))) return;
                if (node.tagName === "A" && name === "href" && /^(https?:|mailto:|\.\/|\.\.\/|\/|#)/i.test(value)) return;
                node.removeAttribute(attr.name);
            });
            if (node.tagName === "IFRAME" && node.hasAttribute("src")) {
                node.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation");
                node.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
            }
            if (node.tagName === "A" && node.hasAttribute("href")) {
                node.setAttribute("rel", "noopener noreferrer");
                if (/^https?:/i.test(node.getAttribute("href"))) node.setAttribute("target", "_blank");
            }
        });
        return box.innerHTML;
    }
    if (topic && customTopicLectures.length) {
        if(!Array.isArray(topic.__originalLectures))topic.__originalLectures=(topic.lectures||[]).slice();
        var builtInLectures=topic.__originalLectures.map(function(base){
            var override=customTopicLectures.find(function(item){return item.isBuiltInOverride===true&&String(item.sourceLectureCode||"")===String(base.code||"");});
            return override?{id:override.id,code:base.code,title:override.title||base.title,content:safeCustomLectureHtml(override.content||""),homework:override.homework||"",hidden:override.hidden===true}:base;
        }).filter(function(lecture){return lecture.hidden!==true;});
        var additionalLectures=customTopicLectures.filter(function(lecture){return lecture.isBuiltInOverride!==true;}).map(function(lecture){
            return {id:lecture.id,code:lecture.code||"Доп. лекция",title:lecture.title||"Материал преподавателя",content:safeCustomLectureHtml(lecture.content||""),homework:lecture.homework||""};
        });
        topic.lectures=builtInLectures.concat(additionalLectures);
    }
    if (!topic) { app.innerHTML = '<div class="module">Тема не найдена</div>'; return; }
    
    function getEmbeddedEnglishListening(lecture) {
        if (lecture && typeof lecture.listeningId === "string" && /^en-c\d{2}-s\d{2}-l\d{2}$/.test(lecture.listeningId)) return lecture.listeningId;
        var track = topic.sourceTrack || course.sourceTrack ||
            (courseId === "ENB" ? "basic" : (courseId === "ENT" ? "technical" : ""));
        var map = {
            basic: {
                "b-unit1": [1, 1, 0],
                "b-unit2": [1, 2, 0],
                "b-unit3": [2, 1, 0],
                "b-unit4": [2, 2, 0],
                "b-unit6": [2, 2, 3]
            },
            technical: {
                "t-unit1": [3, 1, 0],
                "t-unit2": [3, 1, 3],
                "t-unit3": [3, 2, 0],
                "t-unit12": [3, 2, 3],
                "t-unit4": [4, 1, 0],
                "t-unit5": [4, 1, 2],
                "t-unit6": [4, 1, 4],
                "t-unit7": [4, 1, 6],
                "t-unit8": [4, 2, 0],
                "t-unit9": [4, 2, 2],
                "t-unit10": [4, 2, 5],
                "t-unit11": [5, 1, 0]
            }
        };
        var route = map[track] && map[track][topic.id];
        var match = String(lecture && lecture.code || "").match(/\.(\d+)$/);
        if (!route || !match) return null;
        var lessonNumber = Number(match[1]) + route[2];
        if (!Number.isFinite(lessonNumber) || lessonNumber < 1 || lessonNumber > 12) return null;
        var pad = String(lessonNumber).padStart(2, "0");
        return "en-c" + String(route[0]).padStart(2, "0") + "-s" + String(route[1]).padStart(2, "0") + "-l" + pad;
    }

    document.getElementById("crumbs").textContent = topic.code + " " + topic.title;
    app.appendChild(el(`<a class="backlink" href="#/" style="color:var(--accent);">← Назад к плану</a>`));
    app.appendChild(el(`<section class="hero"><h1 class="neon-text">${topic.code} ${topic.title}</h1></section>`));
    
    var hasOutlineCards = Array.isArray(topic.outlineCards) && topic.outlineCards.length > 0;
    var hasPracticeCards = Array.isArray(topic.practiceCards) && topic.practiceCards.length > 0;
    var hasCourseCards = hasOutlineCards || hasPracticeCards;
    var hasLectures = Array.isArray(topic.lectures) && topic.lectures.length > 0;
    var defaultTopicTab = hasCourseCards && !hasLectures ? "cards" : "lectures";
    var tabsHtml = `<div style="display:flex; gap:10px; margin-bottom:20px; flex-wrap:wrap;">
        ${hasCourseCards ? `<button class="btn tab ${defaultTopicTab === "cards" ? "active" : "ghost"}" id="tab-cards" onclick="window.switchTopicTab('cards')">🗂️ Карточки темы</button>` : ''}
        ${hasLectures ? `<button class="btn tab ${defaultTopicTab === "lectures" ? "active" : "ghost"}" id="tab-lectures" onclick="window.switchTopicTab('lectures')">📖 Лекции</button>` : ''}
        ${(topic.practicals && topic.practicals.length) ? `<button class="btn tab ghost" id="tab-practicals" onclick="window.switchTopicTab('practicals')">🛠️ Практика</button>` : ''}
        ${(topic.selfWork && topic.selfWork.length) ? `<button class="btn tab ghost" id="tab-selfwork" onclick="window.switchTopicTab('selfwork')">📝 Самостоятельная</button>` : ''}
        ${((topic.test && topic.test.length) || customTopicTests.length) ? `<button class="btn tab ghost" id="tab-test" onclick="window.switchTopicTab('test')">🎯 Тест</button>` : ''}
    </div><div id="topicContent" class="module"></div>`;
    app.innerHTML += tabsHtml;

    window.switchTopicTab = function(tabName) {
        document.querySelectorAll(".tab").forEach(btn => { btn.classList.remove("active"); btn.classList.add("ghost"); });
        var activeBtn = document.getElementById(`tab-${tabName}`); if (activeBtn) { activeBtn.classList.add("active"); activeBtn.classList.remove("ghost"); }
        var contentArea = document.getElementById("topicContent"); if (!contentArea) return; contentArea.innerHTML = "";

        if (tabName === 'cards') {
            if (hasOutlineCards) {
                contentArea.innerHTML += '<h3 style="margin-top:0">Содержание учебного материала</h3>';
                topic.outlineCards.forEach(function(item, index) {
                    var card = document.createElement("article");
                    card.className = "card";
                    card.style.cssText = "margin:10px 0;padding:14px 16px;border:1px solid var(--border);background:var(--card);border-radius:10px;";
                    var text = String(item || ""), match = text.match(/^(\\S+)\\s+(.*)$/);
                    if (match) {
                        var heading = document.createElement("b"); heading.textContent = match[1];
                        var body = document.createElement("span"); body.textContent = match[2];
                        card.appendChild(heading); card.appendChild(document.createTextNode(" ")); card.appendChild(body);
                    } else card.textContent = text;
                    contentArea.appendChild(card);
                });
            }
            if (hasPracticeCards) {
                var practiceHeading = document.createElement("h3");
                practiceHeading.style.marginTop = "24px"; practiceHeading.textContent = "Практические и лабораторные занятия";
                contentArea.appendChild(practiceHeading);
                topic.practiceCards.forEach(function(item) {
                    var card = document.createElement("article");
                    card.className = "card";
                    card.style.cssText = "margin:10px 0;padding:14px 16px;border:1px solid var(--border);background:var(--card);border-radius:10px;";
                    var code = document.createElement("b"); code.textContent = String(item.code || "");
                    var title = document.createElement("span"); title.textContent = String(item.title || "");
                    card.appendChild(code); card.appendChild(document.createTextNode(" ")); card.appendChild(title);
                    contentArea.appendChild(card);
                });
            }
        }
        else if (tabName === 'lectures') {
            if (topic.lectures && topic.lectures.length) {
                topic.lectures.forEach(lec => {
                    var details = document.createElement("details");
                    details.className = "lec-accordion";
                    details.open = true;
                    details.style.cssText = "margin-bottom:10px; background:var(--card); border:1px solid var(--border); border-radius:8px;";
                    var summary = document.createElement("summary");
                    summary.style.cssText = "padding:15px; font-weight:bold; cursor:pointer;";
                    summary.textContent = String(lec.code || "") + " " + String(lec.title || "");
                    details.appendChild(summary);
                    var lectureBody = document.createElement("div");
                    lectureBody.className = "lec-content";
                    lectureBody.style.cssText = "padding:20px; border-top:1px solid var(--border); line-height:1.6; font-size:15px;";
                    lectureBody.innerHTML = lec.content || "";
                    details.appendChild(lectureBody);
                    if (courseId !== "ENB" && courseId !== "ENT" && String(lec.homework || "").trim()) {
                        var homeworkBox = document.createElement("section");
                        homeworkBox.className = "lecture-homework";
                        homeworkBox.style.cssText = "margin:0 20px 16px;padding:12px 14px;border:1px solid var(--border);border-left:4px solid var(--accent);border-radius:9px;background:var(--card-soft);";
                        var homeworkTitle = document.createElement("b"); homeworkTitle.textContent = "Домашнее задание"; homeworkBox.appendChild(homeworkTitle);
                        var homeworkText = document.createElement("div"); homeworkText.style.cssText = "margin-top:6px;white-space:pre-wrap;"; homeworkText.textContent = String(lec.homework); homeworkBox.appendChild(homeworkText);
                        details.appendChild(homeworkBox);
                    }
                    var lectureFiles = (window.customContent && window.customContent.files || []).filter(function(item) { return String(item.mdkId || item.courseId || "") === String(courseId) && String(item.topicId || "") === String(topicId) && String(item.lectureId || "") === String(lec.id || ""); });
                    if (lectureFiles.length) {
                        var lectureFilesBox = document.createElement("section"); lectureFilesBox.style.cssText = "margin:0 20px 16px;padding:12px;border:1px solid var(--border);border-radius:9px;background:var(--card-soft);";
                        var lectureFilesTitle = document.createElement("b"); lectureFilesTitle.textContent = "📎 Материалы лекции"; lectureFilesBox.appendChild(lectureFilesTitle);
                        lectureFiles.forEach(function(fileItem) {
                            var isVideo = /^video\//i.test(String(fileItem.mimeType || "")) && /^coursevideo:/.test(String(fileItem.fileRef || ""));
                            var row = document.createElement("div"); row.style.cssText = "margin-top:12px;padding:10px;border:1px solid var(--border);border-radius:9px;background:var(--card);";
                            var fileName = document.createElement("div"); fileName.style.cssText = "font-weight:600;margin-bottom:8px;"; fileName.textContent = (isVideo ? "🎬 " : "📎 ") + String(fileItem.title || fileItem.fileName || "Учебный материал");
                            row.appendChild(fileName);
                            if (isVideo) {
                                var player = document.createElement("video"); player.controls = true; player.playsInline = true; player.preload = "none"; player.setAttribute("aria-label", "Видеоурок: " + String(fileItem.fileName || fileItem.title || ""));
                                player.style.cssText = "display:block;width:100%;max-height:520px;min-height:180px;border-radius:10px;background:#000;";
                                row.appendChild(player);
                                if (!window.__lectureVideoCleanupObserver && window.MutationObserver) {
                                    var lectureVideoAppRoot = document.getElementById("app");
                                    if (lectureVideoAppRoot) {
                                        window.__lectureVideoCleanupObserver = new MutationObserver(function(records) {
                                            records.forEach(function(record) {
                                                Array.from(record.removedNodes || []).forEach(function(removedNode) {
                                                    if (!removedNode || removedNode.nodeType !== 1) return;
                                                    var removedPlayers = [];
                                                    if (removedNode.matches && removedNode.matches("video[data-object-url]")) removedPlayers.push(removedNode);
                                                    if (removedNode.querySelectorAll) removedPlayers = removedPlayers.concat(Array.from(removedNode.querySelectorAll("video[data-object-url]")));
                                                    removedPlayers.forEach(function(removedPlayer) {
                                                        var oldObjectUrl = removedPlayer.dataset && removedPlayer.dataset.objectUrl;
                                                        if (!oldObjectUrl) return;
                                                        URL.revokeObjectURL(oldObjectUrl);
                                                        delete removedPlayer.dataset.objectUrl;
                                                    });
                                                });
                                            });
                                        });
                                        window.__lectureVideoCleanupObserver.observe(lectureVideoAppRoot, { childList: true, subtree: true });
                                    }
                                }
                                var hint = document.createElement("p"); hint.style.cssText = "font-size:13px;color:var(--muted);margin:8px 0;"; hint.textContent = "Плеер готов. Нажмите кнопку ниже, чтобы загрузить видео для просмотра.";
                                row.appendChild(hint);
                                player.addEventListener("error", function() {
                                    hint.textContent = "Браузер не смог воспроизвести этот файл. Проверьте формат и кодек: рекомендуется MP4 (H.264 + AAC).";
                                });
                                var loadButton = document.createElement("button"); loadButton.type = "button"; loadButton.className = "btn ghost"; loadButton.textContent = "▶ Загрузить видео в плеер";
                                loadButton.addEventListener("click", async function() {
                                    loadButton.disabled = true; var parts = [];
                                    try {
                                        var chunkCount = Number(fileItem.chunkCount || 0);
                                        if (!chunkCount || chunkCount > 160) throw new Error("Некорректное количество частей видео.");
                                        for (var partIndex = 0; partIndex < chunkCount; partIndex++) {
                                            loadButton.textContent = "Загружаем видео… " + Math.round((partIndex + 1) / chunkCount * 100) + "%";
                                            var partResult = await window.API.getCourseVideoChunk(fileItem.id, fileItem.fileRef, partIndex);
                                            if (!partResult || !partResult.success || !partResult.data) throw new Error(partResult && partResult.error || "Не удалось получить часть видео №" + (partIndex + 1));
                                            var partBinary = atob(partResult.data), partBytes = new Uint8Array(partBinary.length);
                                            for (var bi = 0; bi < partBinary.length; bi++) partBytes[bi] = partBinary.charCodeAt(bi);
                                            parts.push(partBytes);
                                        }
                                        var videoBlob = new Blob(parts, { type: fileItem.mimeType || "video/mp4" }), videoUrl = URL.createObjectURL(videoBlob);
                                        if (player.dataset.objectUrl) URL.revokeObjectURL(player.dataset.objectUrl);
                                        player.dataset.objectUrl = videoUrl; player.src = videoUrl; player.load();
                                        hint.textContent = "Видео загружено. Нажмите ▶ на плеере для просмотра.";
                                        loadButton.textContent = "↻ Загрузить видео повторно"; loadButton.disabled = false;
                                    } catch (error) {
                                        hint.textContent = "Не удалось загрузить видео: " + (error.message || "повторите попытку");
                                        loadButton.textContent = "Повторить загрузку видео"; loadButton.disabled = false;
                                    }
                                });
                                row.appendChild(loadButton);
                            } else {
                                var downloadButton = document.createElement("button"); downloadButton.type = "button"; downloadButton.className = "btn ghost"; downloadButton.textContent = "⬇ Скачать " + String(fileItem.fileName || "файл");
                                downloadButton.addEventListener("click", async function() {
                                    downloadButton.disabled = true; downloadButton.textContent = "Загружаем файл…";
                                    try {
                                        var result = await window.API.getCourseFile(fileItem.id, fileItem.fileRef);
                                        if (!result || !result.success || !result.data) throw new Error(result && result.error || "Не удалось получить файл.");
                                        var binary = atob(result.data), bytes = new Uint8Array(binary.length);
                                        for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
                                        var blob = new Blob([bytes], { type: result.mimeType || "application/octet-stream" }), url = URL.createObjectURL(blob), anchor = document.createElement("a");
                                        anchor.href = url; anchor.download = result.fileName || "учебный-материал"; document.body.appendChild(anchor); anchor.click(); anchor.remove();
                                        setTimeout(function() { URL.revokeObjectURL(url); }, 60000);
                                        downloadButton.textContent = "⬇ Скачать ещё раз";
                                    } catch (error) { downloadButton.textContent = "Ошибка: " + (error.message || "повторите попытку"); }
                                    finally { downloadButton.disabled = false; }
                                });
                                row.appendChild(downloadButton);
                            }
                            lectureFilesBox.appendChild(row);
                        });
                        details.appendChild(lectureFilesBox);
                    }
                    // Teacher material is rendered only in the authenticated staff view.
                    var privateTeacherMaterial = (window.customContent && window.customContent.teacherMaterials || []).find(function(item) { return item.listeningId && item.listeningId === lec.listeningId; });
                    var teacherHtml = lec.teacherContent || (privateTeacherMaterial && privateTeacherMaterial.teacherContent) || "";
                    if (window.state && window.state.staff && teacherHtml) {
                        var teacherDetails = document.createElement("details");
                        teacherDetails.className = "lec-teacher-material";
                        teacherDetails.style.cssText = "margin:12px 20px 18px;padding:12px;border:1px dashed var(--accent);border-radius:8px;background:var(--card-soft);";
                        var teacherSummary = document.createElement("summary");
                        teacherSummary.textContent = "🔒 Ключи и методические материалы преподавателя";
                        teacherSummary.style.cssText = "cursor:pointer;font-weight:700;";
                        teacherDetails.appendChild(teacherSummary);
                        var teacherBody = document.createElement("div");
                        teacherBody.className = "lec-teacher-content";
                        teacherBody.style.cssText = "margin-top:12px;line-height:1.6;";
                        teacherBody.innerHTML = teacherHtml;
                        teacherDetails.appendChild(teacherBody);
                        details.appendChild(teacherDetails);
                    }

                    var listeningId = getEmbeddedEnglishListening(lec);
                    var listening = listeningId && window.EnglishListeningCatalogue &&
                        window.EnglishListeningCatalogue.getById
                        ? window.EnglishListeningCatalogue.getById(listeningId) : null;
                    if (listening && window.EnglishListeningLesson && window.EnglishListeningLesson.render) {
                        var listeningSection = document.createElement("section");
                        listeningSection.className = "english-listening-inline";
                        listeningSection.style.cssText = "margin:16px 0 4px; padding:16px; border:1px solid var(--border); border-radius:10px; background:var(--card-soft);";
                        var listeningTitle = document.createElement("h4");
                        listeningTitle.textContent = "🎧 Аудирование · " + listening.title;
                        listeningSection.appendChild(listeningTitle);
                        var listeningMount = document.createElement("div");
                        listeningSection.appendChild(listeningMount);
                        details.appendChild(listeningSection);
                        window.EnglishListeningLesson.render(listeningMount, {
                            mode: "practice",
                            script: listening.script,
                            lang: "en-GB",
                            repeatCount: 2,
                            rate: 0.88,
                            questions: listening.questions
                        });
                    }
                    contentArea.appendChild(details);
                });
            } else {
                contentArea.innerHTML += "<p>Текстовых лекций нет.</p>";
            }

            var files = window.customContent.files ? window.customContent.files.filter(f => f.mdkId === courseId && f.topicId === topicId) : [];
            if (files.length > 0) {
                var filesSection = document.createElement("section");
                filesSection.style.cssText = "margin-top:20px;padding-top:15px;border-top:2px solid var(--border);";
                var filesHeading = document.createElement("h3");
                filesHeading.textContent = "📎 Прикреплённые материалы";
                filesSection.appendChild(filesHeading);
                var filesList = document.createElement("div");
                filesList.style.cssText = "display:flex;flex-direction:column;gap:8px;";
                files.forEach(function(fileItem) {
                    var label = String(fileItem.title || fileItem.fileName || "Учебный материал");
                    if (fileItem.fileRef && /^coursefile:[A-Za-z0-9_-]{10,}$/.test(String(fileItem.fileRef))) {
                        var button = document.createElement("button");
                        button.type = "button";
                        button.className = "btn ghost";
                        button.style.cssText = "justify-content:flex-start;padding:12px 15px;text-align:left;";
                        button.textContent = "📄 " + label + " · " + String(fileItem.fileName || "");
                        button.addEventListener("click", async function() {
                            button.disabled = true;
                            var oldText = button.textContent;
                            button.textContent = "Загрузка файла…";
                            try {
                                var result = await window.API.getCourseFile(fileItem.id, fileItem.fileRef);
                                if (!result || !result.success || !result.data) throw new Error(result && result.error || "Не удалось получить файл.");
                                var binary = atob(result.data), bytes = new Uint8Array(binary.length);
                                for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
                                var blob = new Blob([bytes], { type: result.mimeType || "application/octet-stream" });
                                var url = URL.createObjectURL(blob), anchor = document.createElement("a");
                                anchor.href = url; anchor.download = result.fileName || "учебный-материал";
                                document.body.appendChild(anchor); anchor.click(); anchor.remove();
                                setTimeout(function() { URL.revokeObjectURL(url); }, 60000);
                                button.textContent = oldText;
                            } catch (error) {
                                button.textContent = "Ошибка загрузки: " + (error.message || "повторите попытку");
                            } finally { button.disabled = false; }
                        });
                        filesList.appendChild(button);
                    } else if (/^https?:\/\//i.test(String(fileItem.fileUrl || ""))) {
                        var link = document.createElement("a");
                        link.href = fileItem.fileUrl; link.target = "_blank"; link.rel = "noopener noreferrer";
                        link.className = "btn ghost"; link.textContent = "📄 " + label;
                        filesList.appendChild(link);
                    }
                });
                filesSection.appendChild(filesList);
                contentArea.appendChild(filesSection);
            }
            window.unlockAchievement('reader');
        }
        else if (tabName === 'practicals') {
            if (topic.practicals && topic.practicals.some(function(p){return p.code === 'ПР-MC-01';})) window.unlockAchievement('mastercam_1');
            if (!topic.practicals || !topic.practicals.length) { contentArea.innerHTML = "<p>Практических работ нет.</p>"; return; }
            topic.practicals.forEach(prac => {
                var savedAns = window.state.results[`prac_${prac.code}`] || '';
                var resourcesHtml = (prac.resources || []).map(function(resource) {
                    return '<a class="btn ghost" href="' + window.escapeHtml(resource.url) + '" target="_blank" rel="noopener noreferrer" style="margin:6px 8px 6px 0;">' + window.escapeHtml(resource.icon || '📁') + ' ' + window.escapeHtml(resource.title) + ' ↗</a>';
                }).join('');
                contentArea.innerHTML += `<div class="card" style="margin-bottom:15px;"><h3 style="color:var(--accent); margin-top:0;">${prac.code} ${prac.title}</h3>${prac.goal ? `<p><b>Цель:</b> ${prac.goal}</p>` : ''}${prac.task ? `<p><b>Задание:</b> ${prac.task}</p>` : ''}${prac.isKtpEntry && Number(prac.hours) > 0 ? `<p><b>По КТП:</b> ${Number(prac.hours)} акад. ч.</p>` : ''}${resourcesHtml ? '<div class="prac-resources"><b>Материалы к уроку:</b><div>' + resourcesHtml + '</div></div>' : ''}${prac.notice ? '<p class="prac-notice">' + window.escapeHtml(prac.notice) + '</p>' : ''}${(prac.variants && prac.variants.length) ? `<p><b>Варианты:</b> ${prac.variants.join(', ')}</p>` : ''}<div style="margin-top:20px; padding-top:15px; border-top:1px dashed var(--border);"><label style="font-size:14px; font-weight:bold; color:var(--text-soft);">Ваш письменный ответ / Решение:</label><textarea class="self-input" id="prac_input_${prac.code}" rows="5" style="margin-top:8px; font-family:monospace;" placeholder="Введите здесь ваше решение...">${savedAns}</textarea><button class="btn" onclick="window.savePracAnswer('${prac.code}')" style="margin-top:10px;">💾 Сохранить ответ</button></div></div>`;
            });
        }
        else if (tabName === 'selfwork') {
            if (!topic.selfWork || !topic.selfWork.length) { contentArea.innerHTML = "<p>Самостоятельных работ нет.</p>"; return; }
            topic.selfWork.forEach((work, workIndex) => {
                var workCode = work.code || (topic.id + "_СР" + (workIndex + 1));
                var testKey = "self_" + topic.id + "_" + workIndex;
                var testData = window.EXTRA_TESTS && window.EXTRA_TESTS[testKey];
                if (!testData && window.EXTRA_TESTS && work.code) {
                    testData = window.EXTRA_TESTS["self_" + String(work.code).replace(/\\s+/g, "")];
                }
                var isDone = window.state.results && window.state.results[testKey];
                contentArea.innerHTML += `<div class="card" style="margin-bottom:15px;"><h3 style="color:var(--accent); margin-top:0;">${window.escapeHtml(workCode)} ${window.escapeHtml(work.title || "")}</h3><p><b>Задание:</b> ${window.escapeHtml(work.task || "Изучить материал и подготовить ответ.")}</p>${(work.questions && work.questions.length) ? `<p><b>Вопросы:</b></p><ul>${work.questions.map(q => `<li>${window.escapeHtml(q)}</li>`).join('')}</ul>` : ''}</div>`;
                if (testData && Array.isArray(testData.questions) && testData.questions.length) {
                    contentArea.innerHTML += `<div style="text-align:center; padding:20px; background:var(--card-soft); border-radius:8px; margin-bottom:15px; border:1px solid var(--border);"><h3>🎯 Тест самоконтроля</h3><p style="font-size:14px; color:var(--muted);">Вопросов: ${testData.questions.length}</p>${isDone ? `<p>Последняя оценка: <b>${isDone.grade || "—"}</b></p>` : ""}<button class="btn" onclick="window.startInlineTest('${topic.id}', ${workIndex})" style="padding:10px 20px;">${isDone ? "Пройти заново" : "Начать тест"}</button></div>`;
                } else {
                    var savedAns = window.state.results["self_" + workCode] || "";
                    contentArea.innerHTML += `<div style="margin-top:15px; padding-top:15px; border-top:1px dashed var(--border);"><label style="font-size:14px; font-weight:bold; color:var(--text-soft);">Ваш ответ:</label><textarea class="self-input" id="self_input_${workCode}" rows="4" style="margin-top:8px;" placeholder="Введите ответ...">${window.escapeHtml(savedAns)}</textarea><button class="btn" onclick="window.saveSelfAnswer('${workCode}')" style="margin-top:10px;">💾 Сохранить ответ</button></div>`;
                }
            });
        }
        else if (tabName === 'test') {
            var customHtml = customTopicTests.map(function (test) {
                return '<div class="card" style="padding:16px;margin:10px 0"><h3>'+window.escapeHtml(test.title)+'</h3><p>Вопросов: '+((test.questions||[]).length)+'</p><button class="btn" onclick="window.startCustomInlineTest(\''+window.escapeHtml(test.id)+'\')">Начать тест</button></div>';
            }).join("");
            if (customHtml) contentArea.innerHTML = '<h3>Тесты преподавателя</h3>'+customHtml;
            if (topic.test && topic.test.length) {
                var testId = "test_" + topic.id; var isDone = window.state.results && window.state.results[testId];
                contentArea.innerHTML += isDone ? '<div style="text-align:center;padding:20px;background:var(--card-soft);border-radius:8px"><h3>Тест уже пройден</h3><p>Оценка: <b>'+isDone.grade+'</b></p><button class="btn" onclick="window.startInlineTest(\''+topic.id+'\',null)">Пройти заново</button></div>' : '<div style="text-align:center;padding:20px;background:var(--card-soft);border-radius:8px"><h3>Тест по теме</h3><p>Вопросов: '+topic.test.length+'</p><button class="btn" onclick="window.startInlineTest(\''+topic.id+'\',null)">Начать тест</button></div>';
            }
            if (!customHtml && !(topic.test && topic.test.length)) contentArea.innerHTML = "<p>Вопросов нет.</p>";
        }
    };

    window.startCustomInlineTest = async function(testId) {
        var test = (window.customContent.tests || []).find(function (t) { return String(t.id) === String(testId); });
        var area = document.getElementById("topicContent");
        if (!test || !area) { if (area) area.textContent = "Тест не найден."; return; }
        var courseId = test.courseId || test.mdkId || (window.state && window.state.activeCourseId) || "";
        if (!window.API || !window.API.getCustomTest || !window.API.submitCustomTest) {
            area.textContent = "Защищённый режим тестирования недоступен. Обратитесь к преподавателю.";
            return;
        }
        area.dataset.testId = "custom_" + testId;
        area.dataset.proctorAssessment = "1";
        area.textContent = "Получаем индивидуальный вариант теста…";
        try {
            var attempt = await window.API.getCustomTest(testId, courseId);
            if (!attempt || !attempt.success || !Array.isArray(attempt.questions) || !attempt.attemptId) {
                throw new Error(attempt && attempt.error || "Сервер не выдал защищённую попытку.");
            }
            var questions = attempt.questions, answers = [], index = 0, started = Date.now();
            if (!questions.length) throw new Error("В тесте пока нет вопросов.");
            function draw() {
                if (index >= questions.length) {
                    area.innerHTML = "<p>Проверяем ответы на сервере…</p>";
                    window.API.submitCustomTest({
                        testId: testId, courseId: courseId, attemptId: attempt.attemptId,
                        answers: answers, timeSpent: Math.round((Date.now() - started) / 1000)
                    }).then(function (result) {
                        if (!result || !result.success) throw new Error(result && result.error || "Не удалось проверить тест.");
                        // Keep the freshly verified custom-test grade in the active student view.
                        // The server remains authoritative; saveStudent_ strips client-supplied grade fields.
                        if (!window.state.results) window.state.results = {};
                        window.state.results["custom_" + testId] = {grade:result.grade,percent:result.percent,score:result.score,maxScore:result.maxScore,attempts:result.attempts};
                        if (window.saveStudentData) window.saveStudentData();
                        area.dataset.proctorAssessment = "0";
                        area.innerHTML = '<div style="text-align:center;padding:28px;background:var(--card-soft);border-radius:12px"><h2>Тест завершён</h2><p>Верных ответов: <b>'+result.score+' из '+result.maxScore+'</b></p><p>Результат: <b>'+result.percent+'%</b></p><h1 style="font-size:48px;color:var(--accent)">Оценка: '+result.grade+'</h1><button class="btn" onclick="window.switchTopicTab(\'test\')">Вернуться к тестам</button></div>';
                    }).catch(function (error) {
                        area.dataset.proctorAssessment = "0";
                        area.textContent = error.message || "Ошибка проверки теста.";
                    });
                    return;
                }
                var q = questions[index], html = '<div class="museum-muted">Вопрос '+(index+1)+' из '+questions.length+'</div><h3>'+window.escapeHtml(q.q||"")+'</h3>'; if(q.imageData && /^data:image\/(?:png|jpeg|gif|webp);base64,/i.test(q.imageData)){html += '<img src="'+window.escapeHtml(q.imageData)+'" alt="Иллюстрация к вопросу" style="display:block;max-width:100%;max-height:420px;object-fit:contain;margin:12px auto 18px;border:1px solid var(--border);border-radius:10px;padding:6px;background:var(--card)">';}
                var questionType = String(q.type || q.kind || "single").toLowerCase();
                if (questionType === "numeric" || questionType === "num" || questionType === "number") {
                    html += '<label style="display:block;margin:12px 0"><span class="museum-muted">Введите числовой ответ</span><input id="customNumericAnswer" class="self-input" type="text" inputmode="decimal" autocomplete="off" placeholder="Например, 12,5" style="display:block;width:100%;margin-top:6px"></label><button class="btn" id="customNumericSubmit">Ответить и продолжить</button>';
                    area.innerHTML = html;
                    area.querySelector("#customNumericSubmit").onclick = function() {
                        var input=area.querySelector("#customNumericAnswer"),raw=input.value.trim(),normalized=raw.replace(",", ".");
                        if(!raw||!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)||!Number.isFinite(Number(normalized))){window.showToast("Введите корректное число. Можно использовать запятую или точку.","err");return;}
                        answers[index]=normalized;index++;draw();
                    };
                } else if (questionType === "short_text" || questionType === "text") {
                    html += '<label style="display:block;margin:12px 0"><span class="museum-muted">Введите краткий ответ</span><textarea id="customShortTextAnswer" class="self-input" rows="3" maxlength="2000" placeholder="Ваш ответ" style="display:block;width:100%;margin-top:6px"></textarea></label><button class="btn" id="customShortTextSubmit">Ответить и продолжить</button>';
                    area.innerHTML = html;
                    area.querySelector("#customShortTextSubmit").onclick = function() {
                        var input=area.querySelector("#customShortTextAnswer"),raw=input.value.trim();
                        if(!raw){window.showToast("Введите ответ перед продолжением.","err");return;}
                        answers[index]=raw;index++;draw();
                    };
                } else if (questionType === "order" || questionType === "ordering") {
                    html += '<p class="museum-muted">Расставьте элементы в правильной последовательности. Перетаскивайте строки или используйте кнопки ↑ и ↓.</p><ol id="customOrderList" style="list-style:none;padding:0;margin:10px 0">'+(q.items || []).map(function(item, i) {
                        return '<li draggable="true" data-order-index="'+i+'" style="display:flex;gap:8px;align-items:center;padding:10px;margin:6px 0;border:1px solid var(--border);border-radius:10px;background:var(--card);cursor:grab"><span style="flex:1">'+window.escapeHtml(item)+'</span><button type="button" class="btn ghost" data-order-up aria-label="Переместить выше">↑</button><button type="button" class="btn ghost" data-order-down aria-label="Переместить ниже">↓</button></li>';
                    }).join("")+'</ol><button class="btn" id="customOrderSubmit">Ответить и продолжить</button>';
                    area.innerHTML = html;
                    var orderList = area.querySelector("#customOrderList"), dragged = null;
                    orderList.querySelectorAll("[draggable=true]").forEach(function(item) {
                        item.addEventListener("dragstart", function(){dragged=item;item.style.opacity=".5";});
                        item.addEventListener("dragend", function(){item.style.opacity="";dragged=null;});
                        item.addEventListener("dragover", function(event){event.preventDefault();});
                        item.addEventListener("drop", function(event){event.preventDefault();if(dragged&&dragged!==item){var rect=item.getBoundingClientRect();orderList.insertBefore(dragged,event.clientY<rect.top+rect.height/2?item:item.nextSibling);}});
                    });
                    orderList.querySelectorAll("[data-order-up]").forEach(function(button){button.onclick=function(){var item=button.parentElement;if(item.previousElementSibling)orderList.insertBefore(item,item.previousElementSibling);};});
                    orderList.querySelectorAll("[data-order-down]").forEach(function(button){button.onclick=function(){var item=button.parentElement;if(item.nextElementSibling)orderList.insertBefore(item.nextElementSibling,item);};});
                    area.querySelector("#customOrderSubmit").onclick = function() {
                        answers[index] = Array.from(orderList.querySelectorAll("[data-order-index]")).map(function(item){return Number(item.dataset.orderIndex);});
                        index++; draw();
                    };
                } else if (questionType === "matching" || questionType === "match") {
                    html += '<p class="museum-muted">Выберите правую часть для каждой строки.</p>';
                    (q.pairs || []).forEach(function(pair, i) {
                        html += '<label style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:center;padding:10px;margin:7px 0;border:1px solid var(--border);border-radius:10px"><span>'+window.escapeHtml(pair.left || "")+'</span><select data-match-left="'+i+'" class="self-input"><option value="">Выберите соответствие…</option>'+(q.options || []).map(function(option, j){return '<option value="'+j+'">'+window.escapeHtml(option)+'</option>';}).join("")+'</select></label>';
                    });
                    html += '<button class="btn" id="customMatchSubmit" style="margin-top:12px">Ответить и продолжить</button>';
                    area.innerHTML = html;
                    area.querySelector("#customMatchSubmit").onclick = function() {
                        var selects = Array.from(area.querySelectorAll("[data-match-left]"));
                        if (selects.some(function(select){return select.value === "";})) { window.showToast("Установите соответствие для каждой строки.","err"); return; }
                        var chosen = selects.map(function(select){return Number(select.value);});
                        if (new Set(chosen).size !== chosen.length) { window.showToast("Каждую правую часть можно использовать только один раз.","err"); return; }
                        answers[index] = chosen; index++; draw();
                    };
                } else if (questionType === "multi" || questionType === "multiple" || questionType === "multiple_choice") {
                    html += '<p class="museum-muted">Выберите все подходящие варианты.</p>';
                    (q.options || []).forEach(function(option, i) {
                        html += '<label class="custom-multi-option" style="display:flex;align-items:flex-start;gap:10px;padding:12px;margin:7px 0;border:1px solid var(--border);border-radius:10px;cursor:pointer"><input type="checkbox" data-custom-answer="'+i+'" style="margin-top:4px;transform:scale(1.15)"><span>'+window.escapeHtml(option)+'</span></label>';
                    });
                    html += '<button class="btn" id="customMultiSubmit" style="margin-top:12px">Ответить и продолжить</button>';
                    area.innerHTML = html;
                    area.querySelector("#customMultiSubmit").onclick = function() {
                        answers[index] = Array.from(area.querySelectorAll("[data-custom-answer]:checked")).map(function(input){return Number(input.dataset.customAnswer);});
                        index++; draw();
                    };
                } else {
                    (q.options || []).forEach(function(option, i) {
                        html += '<button class="btn ghost" data-custom-answer="'+i+'" style="display:block;width:100%;text-align:left;margin:7px 0">'+window.escapeHtml(option)+'</button>';
                    });
                    area.innerHTML = html;
                    area.querySelectorAll("[data-custom-answer]").forEach(function(button) {
                        button.onclick = function() { answers[index] = Number(button.dataset.customAnswer); index++; draw(); };
                    });
                }
            }
            draw();
        } catch (error) {
            area.dataset.proctorAssessment = "0";
            area.textContent = error.message || "Не удалось открыть защищённый тест.";
        }
    };

    window.startInlineTest = function(topicId, selfWorkCode) {
        var contentArea = document.getElementById("topicContent"); 
        var questions = [];
        
        var routeParts = (location.hash || "").replace(/^#/, "").split("/").filter(Boolean);
        var courseId = routeParts[0] === "topic" ? routeParts[1] : (window.state && window.state.activeCourseId);
        var course = window.MDK_DATA && window.MDK_DATA[courseId];
        var topic = null;
        if (course) (course.sections || []).forEach(s => (s.topics || []).forEach(t => { if (t.id === topicId) topic = t; }));
        if (selfWorkCode !== null && selfWorkCode !== undefined) {
            var workIndex = typeof selfWorkCode === "number" ? selfWorkCode : (topic ? (topic.selfWork || []).findIndex(w => w.code === selfWorkCode) : -1);
            if (workIndex < 0) workIndex = 0;
            var testData = window.EXTRA_TESTS && window.EXTRA_TESTS[`self_${topicId}_${workIndex}`];
            if (!testData && window.EXTRA_TESTS) {
                var legacyKey = Object.keys(window.EXTRA_TESTS).find(k => k.indexOf("self_" + topicId + "_") === 0 && window.EXTRA_TESTS[k] && window.EXTRA_TESTS[k].questions);
                if (legacyKey) testData = window.EXTRA_TESTS[legacyKey];
            }
            if (testData && testData.questions) questions = [...testData.questions];
            if (!questions.length && topic && topic.test) questions = [...topic.test];
        } else {
            if (topic && topic.test) questions = [...topic.test];
            if (window.HARD_TESTS && window.HARD_TESTS[topicId]) questions = questions.concat(window.HARD_TESTS[topicId]);
        }
        

        // Защищённая выдача: студент получает формулировки без ключей, проверка выполняется на сервере.
        if (window.state && window.state.student && window.API && window.API.getBuiltInTest && window.API.submitBuiltInTest) {
            contentArea.dataset.testId = selfWorkCode !== null && selfWorkCode !== undefined ? ("self_" + topicId + "_" + (typeof selfWorkCode === "number" ? selfWorkCode : 0)) : ("test_" + topicId);
            window._activeAssessmentCourseId = courseId;
            contentArea.setAttribute("translate","no");
            contentArea.classList.add("notranslate");
            var serverWorkIndex = selfWorkCode !== null && selfWorkCode !== undefined ? (typeof selfWorkCode === "number" ? selfWorkCode : (topic ? (topic.selfWork || []).findIndex(w => w.code === selfWorkCode) : 0)) : -1;
            if (serverWorkIndex < 0) serverWorkIndex = 0;
            var serverTestId = selfWorkCode !== null && selfWorkCode !== undefined ? "self_" + topicId + "_" + serverWorkIndex : "test_" + topicId;
            var serverBankIds = selfWorkCode !== null && selfWorkCode !== undefined ? ["self_" + topicId + "_" + serverWorkIndex, "topic_" + topicId] : ["topic_" + topicId, "hard_" + topicId];
            contentArea.innerHTML = "<p>Загружаем вопросы из защищённого банка…</p>";
            window.API.getBuiltInTest(courseId, serverTestId, serverBankIds).then(function(serverBank) {
                if (!serverBank || !serverBank.success || !serverBank.questions || !serverBank.questions.length) {
                    var serverReason = serverBank && serverBank.error ? String(serverBank.error) :
                        (serverBank && serverBank.notImported ? "В хранилище не найдены запрошенные банки." : "Сервер не вернул вопросы.");
                    var bankDiagnostics = "";
                    if (serverBank && serverBank.notImported) {
                        bankDiagnostics = '<p style="font-size:12px;color:var(--muted)"><b>Запрошено:</b> ' + safeText((serverBank.requestedBankIds || serverBankIds).join(", ")) +
                            '<br><b>Проверено:</b> ' + safeText((serverBank.resolvedBankIds || []).join(", ")) +
                            '<br><b>Есть в QuestionBank для этой дисциплины:</b> ' + safeText((serverBank.availableBankIds || []).join(", ") || "нет записей") + '</p>';
                    }
                    contentArea.innerHTML = '<div class="module"><h3>Не удалось загрузить защищённый тест</h3><p>Проверьте наличие банка вопросов для дисциплины МДК 07.01.</p><p><b>Ответ сервера:</b> ' + safeText(serverReason) + '</p><p style="font-size:12px;color:var(--muted)">Дисциплина: ' + safeText(courseId) + '<br>Тест: ' + safeText(serverTestId) + '<br>Банки: ' + safeText(serverBankIds.join(", ")) + '</p>' + bankDiagnostics + '<p>Перед повторным импортом сравните список банков выше с идентификаторами в закрытом листе QuestionBank.</p></div>';
                    return;
                }
                var secureQuestions = serverBank.questions, secureAnswers = [], secureIndex = 0, selectedMulti = {};
                contentArea.dataset.proctorAssessment = "1";
                function safeText(value) { return window.escapeHtml ? window.escapeHtml(String(value == null ? "" : value)) : String(value == null ? "" : value).replace(/[&<>"]/g, function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); }
                function drawSecureQuestion() {
                    if (secureIndex >= secureQuestions.length) {
                        contentArea.innerHTML = "<p>Проверяем ответы на сервере…</p>";
                        window.API.submitBuiltInTest({courseId:courseId,testId:serverTestId,bankIds:serverBankIds,attemptId:serverBank.attemptId,answers:secureAnswers,timeSpent:0,testTitle:topic ? topic.title : serverTestId}).then(function(result) {
                            if (!result || !result.success) throw new Error(result && result.error || "Сервер не смог проверить ответы.");
                            contentArea.dataset.proctorAssessment = "0";
                            var penaltyText = Number(result.penaltyPoints) > 0 ? "<p>Штраф за повторные нарушения: -" + result.penaltyPoints + " п.п.</p>" : "";
                            if (!window.state.results) window.state.results = {};
                            window.state.results[serverTestId] = {grade:result.grade,percent:result.percent,penaltyPoints:result.penaltyPoints||0};
                            if (window.saveStudentData) window.saveStudentData();
                            if (window.unlockAchievement) window.unlockAchievement("hacker");
                            contentArea.innerHTML = '<div style="text-align:center;padding:28px;background:var(--card-soft);border-radius:12px"><h2>Тест завершён</h2><p>Верных ответов: <b>'+result.score+' из '+result.maxScore+'</b></p><p>Результат: <b>'+result.percent+'%</b></p><h1 style="font-size:48px;color:var(--accent)">Оценка: '+result.grade+'</h1>'+penaltyText+'<button class="btn" id="secureTestReturn">Вернуться</button></div>';
                            var back=document.getElementById("secureTestReturn");if(back)back.onclick=function(){window.switchTopicTab(selfWorkCode!==null&&selfWorkCode!==undefined?"selfwork":"test");};
                        }).catch(function(error) {
                            contentArea.dataset.proctorAssessment="0";
                            contentArea.textContent="Ошибка проверки: "+(error.message||error);
                        });
                        return;
                    }
                    var entry=secureQuestions[secureIndex], q=entry.question||{}, type=String(q.type||"mc").toLowerCase();
                    var html='<div class="museum-muted">Вопрос '+(secureIndex+1)+' из '+secureQuestions.length+'</div><h3>'+safeText(q.q||q.question||"")+'</h3>';
                    if(type==="text"||type==="short_text") {
                        html+='<label style="display:block;margin:12px 0"><span class="museum-muted">Введите краткий ответ</span><textarea id="secureTextAnswer" class="self-input" rows="3" maxlength="2000" placeholder="Ваш ответ" style="display:block;width:100%;margin-top:6px"></textarea></label><button class="btn" id="secureNext">Ответить</button>';
                    } else if(type==="num"||type==="numeric"||type==="number") {
                        html+='<input id="secureAnswerInput" class="self-input" type="text" inputmode="decimal" placeholder="Введите числовой ответ"><button class="btn" id="secureNext">Ответить</button>';
                    } else if(type==="multi"||type==="multiple"||type==="multiple_choice") {
                        html+='<p>Выберите все подходящие варианты</p>'+(q.options||[]).map(function(opt,i){return '<button class="btn ghost" data-secure-multi="'+i+'" style="display:block;width:100%;text-align:left;margin:6px 0">'+safeText(opt)+'</button>';}).join("")+'<button class="btn" id="secureNext">Ответить</button>';
                    } else if(type==="order"||type==="ordering") {
                        var orderItems=q.items||[];
                        html+='<p>Расположите элементы в правильной последовательности</p>'+orderItems.map(function(item,i){return '<label style="display:flex;gap:10px;align-items:center;margin:8px 0"><span style="flex:1">'+safeText(item)+'</span><select class="self-input secure-order-position" data-secure-order="'+i+'" style="max-width:100px"><option value="">Позиция</option>'+orderItems.map(function(_,n){return '<option value="'+(n+1)+'">'+(n+1)+'</option>';}).join("")+'</select></label>';}).join("")+'<button class="btn" id="secureNext">Ответить</button>';
                    } else if(type==="match"||type==="matching") {
                        var matchPairs=q.pairs||[],matchOptions=q.options||[];
                        html+='<p>Сопоставьте элементы левого и правого столбцов</p>'+matchPairs.map(function(pair,i){return '<label style="display:flex;gap:10px;align-items:center;margin:8px 0"><span style="flex:1">'+safeText(pair.left||"")+'</span><select class="self-input secure-match-option" data-secure-match="'+i+'" style="flex:1"><option value="">Выберите соответствие</option>'+matchOptions.map(function(option,n){return '<option value="'+n+'">'+safeText(option)+'</option>';}).join("")+'</select></label>';}).join("")+'<button class="btn" id="secureNext">Ответить</button>';
                    } else {
                        html+=(q.options||[]).map(function(opt,i){return '<button class="btn ghost" data-secure-choice="'+i+'" style="display:block;width:100%;text-align:left;margin:6px 0">'+safeText(opt)+'</button>';}).join("");
                    }
                    contentArea.innerHTML=html;
                    if(type==="multi"||type==="multiple"||type==="multiple_choice") {
                        selectedMulti={};
                        contentArea.querySelectorAll("[data-secure-multi]").forEach(function(btn){btn.onclick=function(){var n=Number(btn.getAttribute("data-secure-multi"));selectedMulti[n]=!selectedMulti[n];btn.classList.toggle("active",!!selectedMulti[n]);};});
                        var next=contentArea.querySelector("#secureNext");if(next)next.onclick=function(){secureAnswers.push(Object.keys(selectedMulti).filter(function(k){return selectedMulti[k];}).map(Number).sort(function(a,b){return a-b;}));secureIndex++;drawSecureQuestion();};
                    } else if(type==="text"||type==="short_text") {
                        var textNext=contentArea.querySelector("#secureNext");if(textNext)textNext.onclick=function(){var input=contentArea.querySelector("#secureTextAnswer");if(!input||!String(input.value).trim()){input&&input.focus();return;}secureAnswers.push(input.value);secureIndex++;drawSecureQuestion();};
                    } else if(type==="num"||type==="numeric"||type==="number") {
                        var numNext=contentArea.querySelector("#secureNext");if(numNext)numNext.onclick=function(){var input=contentArea.querySelector("#secureAnswerInput");if(!input||!String(input.value).trim()){input&&input.focus();return;}secureAnswers.push(input.value);secureIndex++;drawSecureQuestion();};
                    } else if(type==="order"||type==="ordering") {
                        var orderNext=contentArea.querySelector("#secureNext");if(orderNext)orderNext.onclick=function(){
                            var fields=Array.prototype.slice.call(contentArea.querySelectorAll(".secure-order-position")),positions=fields.map(function(field){return Number(field.value)||0;});
                            if(positions.some(function(n){return n<1;})||new Set(positions).size!==positions.length){window.showToast&&window.showToast("Укажите каждую позицию один раз.","err");return;}
                            var answer=new Array(fields.length);fields.forEach(function(field,i){answer[Number(field.value)-1]=(q.items||[])[i];});
                            secureAnswers.push(answer);secureIndex++;drawSecureQuestion();
                        };
                    } else if(type==="match"||type==="matching") {
                        var matchNext=contentArea.querySelector("#secureNext");if(matchNext)matchNext.onclick=function(){
                            var fields=Array.prototype.slice.call(contentArea.querySelectorAll(".secure-match-option")),answer=fields.map(function(field){return field.value===""?"":(q.options||[])[Number(field.value)];});
                            if(answer.some(function(value){return !value;})){window.showToast&&window.showToast("Выберите соответствие для каждой строки.","err");return;}
                            secureAnswers.push(answer);secureIndex++;drawSecureQuestion();
                        };
                    } else {
                        contentArea.querySelectorAll("[data-secure-choice]").forEach(function(btn){btn.onclick=function(){secureAnswers.push(Number(btn.getAttribute("data-secure-choice")));secureIndex++;drawSecureQuestion();};});
                    }
                }
                drawSecureQuestion();
            }).catch(function(error) {
                contentArea.textContent="Не удалось загрузить защищённый тест: "+(error.message||error)+". Обратитесь к преподавателю.";
            });
            return;
        }
        // Fail closed: students must never fall back to client-side answer keys.
        if (window.state && window.state.student) {
            contentArea.dataset.proctorAssessment = "0";
            contentArea.innerHTML = '<div class="module"><h3>Защищённый тест недоступен</h3><p>Серверный банк вопросов не подключён. Ответы не будут проверяться в браузере. Сообщите преподавателю.</p></div>';
            return;
        }
        if (!window.state || !window.state.staff) {
            contentArea.dataset.proctorAssessment = "0";
            contentArea.innerHTML = '<div class="module"><h3>Предпросмотр теста недоступен</h3><p>Войдите в учётную запись преподавателя. Ключи ответов не хранятся в открытых файлах портала.</p></div>';
            return;
        }
        if (!questions.length) { contentArea.innerHTML = "<p>Вопросы не найдены.</p>"; return; }
        questions = questions.sort(() => Math.random() - 0.5);
        var previewOnly = true;
        var currentQ = 0, correct = 0;
        function renderQ() {
            if (currentQ >= questions.length) {
                contentArea.dataset.proctorAssessment="0";
                if (previewOnly) {
                    contentArea.innerHTML = '<div class="module" style="text-align:center"><h2>Предпросмотр завершён</h2><p>Вопросы показаны без ключей и оценки. Студенческая попытка проверяется защищённым серверным банком.</p><button class="btn" onclick="window.switchTopicTab(\'test\')">Вернуться</button></div>';
                    return;
                }
                var pct = Math.round((correct / questions.length) * 100); 
                var grade = pct >= 90 ? 5 : pct >= 75 ? 4 : pct >= 60 ? 3 : 2;
                var resKey = selfWorkCode !== null && selfWorkCode !== undefined ? `self_${topicId}_${typeof selfWorkCode === "number" ? selfWorkCode : 0}` : `test_${topicId}`;
                window.state.results[resKey] = { grade: grade }; 
                window.saveStudentData(); 
                window.unlockAchievement('hacker');
                
                if (window.state.student && window.API) {
                    window.API.saveResult({
                        email: window.state.student.email, name: window.state.student.name, group: window.state.student.group,
                        testId: resKey, testTitle: topic.title, grade: grade, score: correct, maxScore: questions.length, percent: pct, timeSpent: 0, courseId: courseId
                    }).then(function(saved){
                        if(saved&&Number(saved.penaltyPoints)>0){
                            window.state.results[resKey]={grade:saved.grade,percent:saved.percent,penaltyPoints:saved.penaltyPoints};
                            window.saveStudentData();
                            var gradeHeading=contentArea.querySelector("h1");if(gradeHeading)gradeHeading.textContent="Оценка с учётом штрафа: "+saved.grade;
                            var penaltyNote=document.createElement("p");penaltyNote.textContent="Штраф за повторное нарушение правил: -"+saved.penaltyPoints+" процентных пунктов. Отчёт преподавателю отправлен.";
                            var resultCard=contentArea.querySelector("div");if(resultCard)resultCard.appendChild(penaltyNote);
                        }
                    }).catch(function(error){window.showToast("Не удалось сохранить результат: "+(error.message||"ошибка"),"err");});
                }

                contentArea.innerHTML = `<div style="text-align:center; padding:30px; background:var(--card-soft); border-radius:12px;"><h2 style="color:var(--ok);">Тест завершен!</h2><p>Верных: <b>${correct}</b> из <b>${questions.length}</b></p><h1 style="font-size:48px; color:var(--accent);">Оценка: ${grade}</h1><button class="btn" onclick="window.switchTopicTab('${selfWorkCode ? 'selfwork' : 'test'}')">Вернуться</button></div>`; 
                return;
            }
            var q = questions[currentQ];
            var html = `<div style="display:flex; justify-content:space-between; margin-bottom:15px;"><b>Вопрос ${currentQ+1} из ${questions.length}</b></div><div style="font-weight:bold; margin-bottom:15px; font-size:16px;">${q.q}</div>`;
            q.options.forEach((opt, i) => { html += `<button class="btn ghost" style="display:block; width:100%; text-align:left; margin-top:5px; padding:10px;" onclick="window.answerInlineTest(${i})">${opt}</button>`; });
            contentArea.innerHTML = html;
        }
        window.answerInlineTest = function(selected) { if (!previewOnly && Number(selected) === Number(questions[currentQ].correct)) correct++; currentQ++; renderQ(); };
        renderQ();
    };
    window.switchTopicTab(activeTab && !(activeTab === "lectures" && !hasLectures && hasCourseCards) ? activeTab : defaultTopicTab);
};

window.canAccessCourse = function(courseId) {
    if (!window.state.student && !window.state.staff) return false;
    if (window.state.staff && window.state.staff.role === "admin") return true;
    var rawCourses = window.state.student ? (window.state.student.courses || []) : (window.state.staff.courses || []);
    // Старые профили могли хранить список дисциплин строкой. Разбираем его на
    // отдельные идентификаторы, чтобы ENB не давал доступ к ENT по подстроке.
    var courses = (Array.isArray(rawCourses) ? rawCourses : String(rawCourses).split(/[,;|\s]+/))
        .map(function(id) { return String(id || "").trim().toUpperCase(); })
        .filter(Boolean);
    var requested = String(courseId || "").trim().toUpperCase();
    return courses.indexOf(requested) !== -1 ||
        ((requested === "ENB" || requested === "ENT") && courses.indexOf("EN") !== -1);
};
window.syncCourseSelector = function() {
    var sel=document.getElementById("mdkSelector"); if(!sel)return;
    if(window.state&&window.state.activeCourseId==="EN")window.state.activeCourseId="ENB";
    Array.prototype.forEach.call(sel.options,function(opt){opt.hidden=!!opt.value&&!(window.canAccessCourse&&window.canAccessCourse(opt.value));});
    if(window.state.student||window.state.staff){var allowed=Array.prototype.filter.call(sel.options,opt=>!!opt.value&&window.canAccessCourse(opt.value));if(allowed.length){if(!window.canAccessCourse(window.state.activeCourseId))window.state.activeCourseId=allowed[0].value;sel.value=window.state.activeCourseId;}else sel.value="";}
};

// ==========================================
// 6. ГЛАВНАЯ СТРАНИЦА
// ==========================================
window.renderHomePage = function() {
    var app = document.getElementById("app"); if (!app) return; app.innerHTML = "";
    var mdkId = window.state.activeCourseId || "07.01";
    if (window.canAccessCourse && !window.canAccessCourse(mdkId)) {
        var permitted = Object.keys(window.MDK_DATA || {}).filter(id => id !== "basic" && id !== "technical" && id !== "EN" && window.canAccessCourse(id));
        mdkId = permitted[0] || "";
        if (mdkId) { window.state.activeCourseId = mdkId; window.saveStudentData(); }
    }
    var course = mdkId && window.MDK_DATA && window.MDK_DATA[mdkId] ? JSON.parse(JSON.stringify(window.MDK_DATA[mdkId])) : null;
    if (!course && window.state.student) {
        app.innerHTML = '<section class="hero"><h1>Доступ к дисциплинам пока не выдан</h1><p>Попросите преподавателя прислать ссылку-приглашение или назначить вам дисциплину.</p></section>';
        return;
    }

    if (course) {
        var isClearedPlan = ["ENB", "ENT", "MCAM"].indexOf(String(mdkId)) === -1;
        var customTopics = window.customContent.topics ? window.customContent.topics.filter(function(t) {
            return t.mdkId === mdkId && (!isClearedPlan || (t.planResetVersion === 1 && !t.sourceTopicId && !t.parentTopicId));
        }) : [];
        if (isClearedPlan) {
            var allFreshTopics = window.customContent.topics ? window.customContent.topics.filter(function(t) {
                return t.mdkId === mdkId && t.planResetVersion === 1;
            }) : [];
            course.sections = [{
                title: "Учебный план",
                topics: customTopics.map(function(ct) {
                    var children = allFreshTopics.filter(function(child) {
                        return String(child.parentTopicId || "") === String(ct.id);
                    });
                    return {
                        id: ct.id,
                        code: ct.code || "",
                        title: ct.title || "",
                        subtopics: children.map(function(child) {
                            return { id: child.id, code: child.code || "", title: child.title || "" };
                        })
                    };
                })
            }];
        } else if (customTopics.length > 0) {
            if (course.sections.length > 0) {
                customTopics.forEach(function(ct) {
                    course.sections[0].topics.push({ id: ct.id, code: String(ct.code || ct.title || "").split(" ")[0], title: ct.title || "" });
                });
            } else {
                course.sections.push({ title: "Добавленные темы", topics: customTopics.map(function(ct) {
                    return { id: ct.id, code: String(ct.code || ct.title || "").split(" ")[0], title: ct.title || "" };
                }) });
            }
        }
    }

    var title = course ? course.title : "Добро пожаловать!"; 
    var module = course ? course.module : "Выберите раздел.";
    var paletteHtml = `<div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:20px;">`;
    Object.keys(window.MDK_DATA || {}).filter(id => id !== "basic" && id !== "technical" && id !== "EN" && (window.canAccessCourse ? window.canAccessCourse(id) : true)).forEach(id => {
        var c = window.MDK_DATA[id]; var isActive = id === mdkId;
        paletteHtml += `<button class="btn ${isActive ? '' : 'ghost'}" onclick="window.state.activeCourseId='${id}'; window.saveStudentData(); window.renderHomePage();" style="padding:10px 20px;">${c.shortName}</button>`;
    });
    paletteHtml += `</div>`;

    app.innerHTML = `<section class="hero" style="text-align: left; padding: 40px;"><span class="brand-badge" style="margin-bottom: 10px; display: inline-block;">${course ? course.shortName : "Портал"}</span><h1 style="font-size: 2.2rem; margin-bottom: 10px;">${title}</h1><p style="font-size: 1.1rem; color: var(--text-soft);">${module}</p>${paletteHtml}</section>`;
    
    if (course && course.sections && String(mdkId) === "MCAM") {
        var mcamEscape = window.escapeHtml || function(value) { return String(value == null ? "" : value).replace(/[&<>"]/g, function(ch) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]; }); };
        var mcamLectureRows = ((window.customContent && window.customContent.lectures) || []).filter(function(row) {
            return String(row.mdkId || row.courseId || "") === "MCAM" && row.isBuiltInOverride !== true && row.teacherOnly !== true;
        });
        var mcamTopicRows = ((window.customContent && window.customContent.topics) || []).filter(function(row) {
            return String(row.mdkId || row.courseId || "") === "MCAM";
        });
        var mcamTopicIds = [];
        mcamLectureRows.forEach(function(row) { if (row.topicId && mcamTopicIds.indexOf(String(row.topicId)) < 0) mcamTopicIds.push(String(row.topicId)); });
        mcamTopicRows.forEach(function(row) {
            var id = String(row.sourceTopicId || row.id || "");
            if (id && mcamTopicIds.indexOf(id) < 0) mcamTopicIds.push(id);
        });
        // These built-in topics were retired. Keep their saved lecture records intact,
        // but do not expose the legacy topic links in the additional-materials list.
        var retiredMcamTopicIds = { "mc-t11": true, "mc-t12": true };
        mcamTopicIds = mcamTopicIds.filter(function(id) { return !retiredMcamTopicIds[id]; });
        function findMcamSourceTopic(items, id) {
            var found = null;
            (items || []).some(function(item) {
                if (String(item.id) === String(id)) { found = item; return true; }
                return findMcamSourceTopic(item.subtopics, id) ? (found = findMcamSourceTopic(item.subtopics, id), true) : false;
            });
            return found;
        }
        var mcamListHtml = '<section class="module" style="padding:20px;margin:20px 0;"><h3 style="margin-top:0;">Дополнительные темы и лекции Mastercam</h3>';
        if (!mcamTopicIds.length) {
            mcamListHtml += '<p style="color:var(--muted);margin:0;">Сохранённые дополнительные лекции появятся здесь после загрузки учебных материалов.</p>';
        } else {
            mcamTopicIds.forEach(function(id) {
                var source = findMcamSourceTopic(course.sections, id);
                var custom = mcamTopicRows.find(function(row) { return String(row.id) === id || String(row.sourceTopicId || "") === id; });
                var title = String(custom && custom.title || source && source.title || "Тема Mastercam");
                var code = String(custom && custom.code || source && source.code || "");
                var count = mcamLectureRows.filter(function(row) { return String(row.topicId) === id; }).length;
                var label = (code ? code + " " : "") + title;
                mcamListHtml += '<a href="#/topic/MCAM/' + encodeURIComponent(id) + '" class="topic" style="display:flex;justify-content:space-between;gap:12px;align-items:center;margin:9px 0;padding:13px 15px;border:1px solid var(--border);border-radius:10px;background:var(--card-soft);text-decoration:none;color:var(--text);"><span><b>' + mcamEscape(label) + '</b><small style="display:block;color:var(--muted);margin-top:4px;">' + count + ' дополнительных лекций</small></span><span>Открыть →</span></a>';
            });
        }
        mcamListHtml += '</section>';
        app.innerHTML += mcamListHtml;
    } else if (course && course.sections) {
        var contentHtml = '<div class="steps-title" style="font-size:20px; font-weight:bold; margin:20px 0 10px;">Учебный план</div>';
        var escapePlan = window.escapeHtml || function(value){return String(value==null?"":value).replace(/[&<>"']/g,function(ch){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch];});};
        var linkedTopicIds = {};
        if (Array.isArray(course.ktpStructure) && course.ktpStructure.length) {
            course.ktpStructure.forEach(function(section){
                contentHtml += '<section class="module" style="padding:20px;margin-bottom:15px;"><h3 style="color:var(--accent);margin-top:0;">'+escapePlan(section.code||"Раздел")+' · '+escapePlan(section.title||"")+'</h3>';
                (section.topics||[]).forEach(function(mainTopic){
                    var topic = null;
                    (course.sections||[]).forEach(function(sourceSection){(sourceSection.topics||[]).forEach(function(candidate){if(String(candidate.id)===String(mainTopic.sourceTopicId||""))topic=candidate;});});
                    if(!topic) {
                        topic = { id: mainTopic.sourceTopicId, code: mainTopic.code || "", title: mainTopic.title || "",
                            outlineCards: Array.isArray(mainTopic.theoryItems) ? mainTopic.theoryItems : [],
                            practiceCards: Array.isArray(mainTopic.practicals) ? mainTopic.practicals : [] };
                    }
                    if(!topic)return;
                    linkedTopicIds[String(topic.id)]=true;
                    var isDone = window.state.results && window.state.results['topic_'+topic.id] ? "✅ " : "";
                    contentHtml += '<div style="padding:12px 14px;margin:10px 0;border:1px solid var(--border);border-radius:10px;background:var(--card-soft);">';
                    contentHtml += '<a href="#/topic/'+encodeURIComponent(mdkId)+'/'+encodeURIComponent(topic.id)+'" class="topic" style="display:flex;justify-content:space-between;gap:12px;text-decoration:none;color:var(--text);"><span>'+isDone+'<b>'+escapePlan(mainTopic.code||topic.code||"Тема")+'</b> '+escapePlan(mainTopic.title||topic.title||"")+'</span><span>→</span></a>';
                    if(Array.isArray(mainTopic.theoryItems)&&mainTopic.theoryItems.length){
                        contentHtml += '<h4 style="margin:12px 0 4px;">Содержание учебного материала</h4><ol style="margin:6px 0 0 22px;padding-left:14px;color:var(--text-soft);">';
                        mainTopic.theoryItems.forEach(function(item){contentHtml += '<li style="padding:3px 0;">'+escapePlan(item)+'</li>';});
                        contentHtml += '</ol>';
                    }
                    if(Array.isArray(mainTopic.practicals) && mainTopic.practicals.length) {
                        contentHtml += '<div style="margin-top:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;">';
                        mainTopic.practicals.forEach(function(practical) {
                            contentHtml += '<div class="card" style="padding:10px 12px;border:1px solid var(--border);background:var(--card);border-radius:8px;"><b>'+escapePlan(practical.code||"ПЗ")+'</b><div style="margin-top:4px;">'+escapePlan(practical.title||"")+'</div></div>';
                        });
                        contentHtml += '</div>';
                    }
                    contentHtml += '</div>';
                });
                contentHtml += '</section>';
            });
            var extras=[];
            (course.sections||[]).forEach(function(section){(section.topics||[]).forEach(function(topic){if(!linkedTopicIds[String(topic.id)])extras.push(topic);});});
            if(extras.length){
                contentHtml += '<section class="module" style="padding:20px;margin-bottom:15px;"><h3 style="margin-top:0;">Дополнительные темы и материалы</h3><div style="display:flex;flex-direction:column;gap:10px;">';
                extras.forEach(function(topic){
                    var isDone=window.state.results&&window.state.results['topic_'+topic.id]?"✅ ":"";
                    contentHtml += '<a href="#/topic/'+encodeURIComponent(mdkId)+'/'+encodeURIComponent(topic.id)+'" class="topic" style="background:var(--card-soft);padding:12px 15px;border-radius:8px;display:flex;justify-content:space-between;text-decoration:none;color:var(--text);border:1px solid var(--border);"><span>'+isDone+'<b>'+escapePlan(topic.code||"")+'</b> '+escapePlan(topic.title||"")+'</span><span>→</span></a>';
                    if (Array.isArray(topic.subtopics) && topic.subtopics.length) {
                        contentHtml += '<div style="display:flex;flex-direction:column;gap:6px;margin:6px 0 8px 22px;padding-left:12px;border-left:2px solid var(--border);">';
                        topic.subtopics.forEach(function(child) {
                            contentHtml += '<a href="#/topic/'+encodeURIComponent(mdkId)+'/'+encodeURIComponent(child.id)+'" class="topic" style="padding:8px 10px;text-decoration:none;color:var(--text-soft);border-radius:7px;background:var(--card-soft);"><span>↳ <b>'+escapePlan(child.code||"")+'</b> '+escapePlan(child.title||"")+'</span></a>';
                        });
                        contentHtml += '</div>';
                    }
                });
                contentHtml += '</div></section>';
            }
        } else {
            course.sections.forEach(function(section) {
                contentHtml += '<div class="module" style="padding:20px;margin-bottom:15px;"><h3 style="color:var(--accent);margin-top:0;">'+escapePlan(section.title||section.code||"Раздел")+'</h3><div style="display:flex;flex-direction:column;gap:10px;">';
                (section.topics||[]).forEach(function(topic) {
                    var isDone=window.state.results&&window.state.results['topic_'+topic.id]?"✅ ":"";
                    contentHtml += '<a href="#/topic/'+encodeURIComponent(mdkId)+'/'+encodeURIComponent(topic.id)+'" class="topic" style="background:var(--card-soft);padding:12px 15px;border-radius:8px;display:flex;justify-content:space-between;text-decoration:none;color:var(--text);border:1px solid var(--border);"><span>'+isDone+'<b>'+escapePlan(topic.code||"")+'</b> '+escapePlan(topic.title||"")+'</span><span>→</span></a>';
                });
                contentHtml += '</div></div>';
            });
        }
        app.innerHTML += contentHtml;
    }
    window.applyGlobalEffects();
};

// ==========================================
// 7. РОУТИНГ И АВТОРИЗАЦИЯ
// ==========================================
function setupLogin() {
    var overlay = document.getElementById("loginOverlay"); 
    if (!overlay) return;

    // Восстанавливаем интерфейс авторизованного пользователя после F5.
    // Токен хранится в localStorage, поэтому вход сохраняется между вкладками и перезапусками браузера.
    var hasSessionToken = false;
    try { hasSessionToken = !!(localStorage.getItem("mdk.session") || sessionStorage.getItem("mdk.session")); } catch (e) {}
    var hasCachedIdentity = !!(window.state && (window.state.student || window.state.staff));
    if (hasSessionToken && hasCachedIdentity) {
        overlay.style.display = "none";
    } else {
        if (!hasSessionToken && window.state) {
            window.state.student = null;
            window.state.staff = null;
        }
        overlay.style.display = "flex";
    }
    
    function applyAuthSession(res, email) {
        if (window.invalidateGlobalCustomContentLoad) window.invalidateGlobalCustomContentLoad(true);
        var role = (res.role || "student").toLowerCase();
        if (window.OfflineMaterialsCache) {
            window.OfflineMaterialsCache.clearOtherUsers({ email: email, role: role }).then(function() {
                if (window.OfflineMaterialsUI) window.OfflineMaterialsUI.refresh();
            }).catch(function(error) {
                console.warn("Не удалось очистить офлайн-материалы другого аккаунта", error);
            });
        }
        if (role === "teacher" || role === "admin") {
            window.state.staff = { name: res.name || email, role: role, email: email, courses: res.courses || [] };
            window.state.student = null;
        } else {
            window.state.student = { name: res.name || email, group: res.group || "", email: email, role: role, courses: res.courses || [] };
            window.state.staff = null;
        }
        // Восстанавливаем прогресс именно текущего аккаунта, не смешивая данные разных пользователей на одном устройстве.
        var profile = res.profile || {};
        var isStudent = role === "student";
        window.state.xp = isStudent ? (Number(profile.xp) || 0) : 0;
        window.state.results = isStudent && profile.results && typeof profile.results === "object" ? profile.results : {};
        window.state.unlockedAchievements = isStudent && Array.isArray(profile.unlockedAchievements) ? profile.unlockedAchievements : [];
        window.state.gcodeProgress = isStudent && profile.gcodeProgress && typeof profile.gcodeProgress === "object" ? profile.gcodeProgress : null;
        window.state.activeCourseId = isStudent && (res.courses || []).indexOf(profile.activeCourseId) >= 0 ? profile.activeCourseId : ((res.courses || [])[0] || "07.01");
        window.state.avatar = isStudent ? (profile.avatar || null) : null;
        window.state.avatarEmoji = isStudent ? (profile.avatarEmoji || "👩‍🔧") : "👨‍🏫";
        window.state.avatarEffect = isStudent ? (profile.avatarEffect || "plain") : "plain";
        window.state.nickname = isStudent ? (profile.nickname || null) : null;
        window.state.purchasedThemes = isStudent && Array.isArray(profile.purchasedThemes) ? profile.purchasedThemes : [];
        window.state.purchasedTextEffects = isStudent && Array.isArray(profile.purchasedTextEffects) ? profile.purchasedTextEffects : [];
        window.state.activeTextEffect = isStudent ? (profile.activeTextEffect || "none") : "none";
        window.state.purchasedBgEffects = isStudent && Array.isArray(profile.purchasedBgEffects) ? profile.purchasedBgEffects : [];
        window.state.activeBgEffect = isStudent ? (profile.activeBgEffect || "none") : "none";
        window.state.purchasedCardEffects = isStudent && Array.isArray(profile.purchasedCardEffects) ? profile.purchasedCardEffects : [];
        window.state.activeCardEffect = isStudent ? (profile.activeCardEffect || "none") : "none";
        window.saveStudentData(); 
        window.renderUserChip();
        if (window.syncCourseSelector) window.syncCourseSelector();
        overlay.style.display = "none";
        window.unlockAchievement("welcome");
        location.hash = "#/";
        if (isStudent && window.API && window.API.logActivity) {
            window.API.logActivity({
                eventType: "session_start",
                details: "Успешный вход в портал",
                route: "/",
                pageTitle: "Начало сессии",
                courseId: String(window.state.activeCourseId || ""),
                clientAt: new Date().toISOString()
            }).catch(function(error) { console.warn("Не удалось записать начало сессии", error); });
        }
        if (window.loadGlobalCustomContent) window.loadGlobalCustomContent(function(){ window.router(); });
        else window.router();
    }

    function doUnifiedLogin() {
        var email = document.getElementById("loginEmail").value.trim(); 
        var pass = document.getElementById("loginPassword").value;
        var btn = document.getElementById("btnLoginUnified");
        
        if (!email || !pass) { alert("Введите email и пароль"); return; }
        
        btn.disabled = true; 
        btn.textContent = "1. Отправка..."; 
        
        if (typeof window.API === "undefined") {
            alert("Критическая ошибка: API не загружен. Файл api.js не подключен или содержит ошибку.");
            btn.disabled = false; btn.textContent = "Войти"; return;
        }

        setTimeout(() => { if(btn) btn.textContent = "2. Ожидание Google (до 15 сек)..."; }, 1000);
        console.log("Попытка входа...", email);

        window.API.login(email, pass).then(function(res) {
            console.log("Ответ сервера:", res);
            if (res && res.success) {
                btn.textContent = "Успех!";
                applyAuthSession(res, email);
            } else {
                alert("Ошибка сервера: " + (res && res.error ? res.error : "Сервер не вернул success=true. Проверьте логику Code.gs"));
                btn.disabled = false; btn.textContent = "Войти";
            }
        }).catch(function(err) {
            console.error("Ошибка запроса:", err);
            alert("СБОЙ СЕТИ или CORS!\n\n" + err.message + "\n\nПроверьте:\n1. Опубликована ли НОВАЯ ВЕРСИЯ скрипта?\n2. Выбран ли доступ 'Все' (Anyone)?");
            btn.disabled = false; btn.textContent = "Войти";
        });
    }

    var btn = document.getElementById("btnLoginUnified"); 
    if (btn) btn.onclick = function(e) { e.preventDefault(); doUnifiedLogin(); };
    var form = document.getElementById("unifiedLoginForm"); 
    if (form) form.onsubmit = function(e) { e.preventDefault(); doUnifiedLogin(); };
    var showReg=document.getElementById("showRegisterBtn"),regForm=document.getElementById("portalRegisterForm");
    var inviteFromUrl="";try{inviteFromUrl=new URLSearchParams(location.search).get("invite")||"";}catch(e){}
    if(document.getElementById("regInvite")&&inviteFromUrl)document.getElementById("regInvite").value=inviteFromUrl;
    if(showReg)showReg.onclick=function(){if(regForm)regForm.style.display="block";form.style.display="none";};
    var hideReg=document.getElementById("hideRegisterBtn");if(hideReg)hideReg.onclick=function(){regForm.style.display="none";form.style.display="block";};
    if(regForm)regForm.onsubmit=function(e){
      e.preventDefault();var btn=document.getElementById("btnRegister");
      var surname=document.getElementById("regSurname").value.trim(),firstName=document.getElementById("regFirstName").value.trim(),group=document.getElementById("regGroup").value.trim(),email=document.getElementById("regEmail").value.trim(),pass=document.getElementById("regPassword").value,invite=document.getElementById("regInvite").value.trim();
      if(!surname||!firstName){alert("Укажите фамилию и имя. Оба поля обязательны.");return;}if(!invite){alert("Введите код приглашения.");return;}if(pass.length<8){alert("Пароль должен содержать не менее 8 символов.");return;}
      btn.disabled=true;btn.textContent="Регистрация…";
      window.API.register(email,pass,surname,firstName,group,invite).then(function(res){
        if(!res||!res.success)throw new Error(res&&res.error||"Не удалось зарегистрироваться.");
        return window.API.login(email,pass);
      }).then(function(res){if(!res||!res.success)throw new Error(res&&res.error||"Регистрация выполнена. Теперь войдите.");applyAuthSession(res,email);})
      .catch(function(err){alert(err.message);btn.disabled=false;btn.textContent="Зарегистрироваться";});
    };
}

window.handleAuthExpired = function(reason) {
    if (window.OfflineMaterialsCache && window.state) {
        var expiredUser = window.state.student || window.state.staff;
        if (expiredUser) window.OfflineMaterialsCache.clear(expiredUser).catch(function(error) { console.warn("Не удалось очистить офлайн-кэш", error); });
    }
    if (window.invalidateGlobalCustomContentLoad) window.invalidateGlobalCustomContentLoad(true);
    // Вызывается API-клиентом только при явном отказе сервера по авторизации.
    if (window.API && window.API.logout) window.API.logout();
    if (window.state) { window.state.student = null; window.state.staff = null; }
    try { localStorage.removeItem("mdk.state"); } catch (e) {}
    var overlay = document.getElementById("loginOverlay");
    if (overlay) overlay.style.display = "flex";
    if (window.renderUserChip) window.renderUserChip();
    if (window.updateMenuVisibility) window.updateMenuVisibility();
    if (window.showToast) window.showToast(reason || "Сессия завершилась. Войдите снова.", "err");
};

window.handleLogout = function() {
    if (window.OfflineMaterialsCache && window.state) {
        var logoutUser = window.state.student || window.state.staff;
        if (logoutUser) window.OfflineMaterialsCache.clear(logoutUser).catch(function(error) { console.warn("Не удалось очистить офлайн-кэш", error); });
    }
    if (window.invalidateGlobalCustomContentLoad) window.invalidateGlobalCustomContentLoad(true);
    // Событие отправляется до удаления токена: fetchAPI успевает приложить действующую сессию.
    if (window.state && window.state.student && window.API && window.API.logActivity) {
        try {
            window.API.logActivity({
                eventType: "session_end",
                details: "Выход из портала",
                route: location.hash.slice(1) || "/",
                pageTitle: "Завершение сессии",
                courseId: String(window.state.activeCourseId || ""),
                clientAt: new Date().toISOString()
            }).catch(function(error) { console.warn("Не удалось записать завершение сессии", error); });
        } catch (error) { console.warn("Не удалось отправить событие завершения сессии", error); }
    }
    if (window.API && window.API.logout) window.API.logout();
    window.state.student = null; window.state.staff = null;
    localStorage.removeItem("mdk.state"); window.renderUserChip();
    var overlay = document.getElementById("loginOverlay");
    if (overlay) overlay.style.display = "flex";
    location.hash = "#/"; window.renderHomePage();
};

window.installStudentActivityCapture = window.installStudentActivityCapture || function() {
    if (window._studentActivityCaptureInstalled || !document || !document.addEventListener) return;
    window._studentActivityCaptureInstalled = true;
    document.addEventListener("click", function(event) {
        if (!window.state || !window.state.student || !window.API || !window.API.logActivity) return;
        var target = event.target && event.target.closest ? event.target.closest('a[href^="#/"],[role="tab"],.tab-btn,.nav-tab,[data-tab],[data-activity-label],button,[role="button"]') : null;
        if (!target || target.closest("[data-no-activity],input,textarea,select,.answer-option,.question-option,[data-answer]")) return;
        var isTab = target.getAttribute("role") === "tab" || target.classList.contains("tab-btn") || target.classList.contains("nav-tab") || target.hasAttribute("data-tab");
        var label = target.getAttribute("data-activity-label") || target.getAttribute("aria-label") || target.getAttribute("title") || target.textContent || target.getAttribute("href") || "Элемент интерфейса";
        label = String(label).replace(/\s+/g, " ").trim().slice(0, 120);
        if (!label) return;
        var isNavigation = target.matches('a[href^="#/"],[role="tab"],.tab-btn,.nav-tab,[data-tab],[data-activity-label]');
        if (!isNavigation && !/(начать|открыть|перейти|смотреть|запустить|продолжить|отправить|сдать|проверить|завершить|сохранить|показать|скачать|загрузить|войти|выйти|обновить|создать|добавить|удалить|редактировать|следующий|назад|пройти|выполнить)/i.test(label)) return;
        var route = location.hash.slice(1) || "/";
        var parts = route.split("/").filter(Boolean);
        var course = parts[0] === "topic" && parts[1] ? String(parts[1]) : String(window.state.activeCourseId || "");
        window.API.logActivity({
            eventType: isTab ? "tab_switch" : "click",
            details: label,
            route: route,
            pageTitle: (document.querySelector("#app h1") || document.querySelector("#app h2"))?.textContent || document.title || "",
            courseId: course,
            clientAt: new Date().toISOString()
        }).catch(function(error) { console.warn("Не удалось записать действие в журнал активности", error); });
    }, true);
};

window.router = function() {
    var hash = location.hash.slice(1) || "/"; 
    var parts = hash.split("/").filter(p => p);
    var overlay = document.getElementById("loginOverlay");

    if (!window.state.student && !window.state.staff) {
        if (overlay) overlay.style.display = "flex"; 
        return;
    }
    if (overlay) overlay.style.display = "none";
    window._portalRouteStack = window._portalRouteStack || [];
    if (window._portalRouteStack[window._portalRouteStack.length - 1] !== hash) {
        window._portalRouteStack.push(hash);
        if (window._portalRouteStack.length > 30) window._portalRouteStack.shift();
    }
    if (window.updatePortalNavigation) window.updatePortalNavigation();
    if (window.state.student) window.installStudentActivityCapture();
    if (window.state.student && window.API && window.API.logActivity) {
        var activityRoute = location.hash.slice(1) || "/";
        var activityParts = activityRoute.split("/").filter(Boolean);
        var activityCourse = activityParts[0] === "topic" && activityParts[1] ? String(activityParts[1]) : String(window.state.activeCourseId || "");
        var activityKey = activityRoute + "|" + activityCourse;
        if (window._lastActivityRouteKey !== activityKey) {
            window._lastActivityRouteKey = activityKey;
            window.API.logActivity({eventType: "page_view", route: activityRoute, pageTitle: activityRoute, courseId: activityCourse, clientAt: new Date().toISOString()})
                .catch(function (error) { console.warn("Не удалось записать переход в журнал активности", error); });
        }
    }

    var app = document.getElementById("app"); if(!app) return;

    if (parts.length === 0 || parts[0] === "") { window.renderHomePage(); return; }
    var page = parts[0];
    
    if (page === "topic" && parts.length >= 3) {
        var topicView = String(parts[3] || "lectures");
        if (String(parts[1]) === "MCAM" && topicView !== "test") { var customMcamTopic = (window.customContent && window.customContent.topics || []).some(function (item) { return String(item.mdkId || item.courseId) === "MCAM" && (String(item.id) === String(parts[2]) || String(item.sourceTopicId || "") === String(parts[2])); }); var customMcamLecture = (window.customContent && window.customContent.lectures || []).some(function (item) { return String(item.mdkId || item.courseId) === "MCAM" && String(item.topicId) === String(parts[2]) && item.isBuiltInOverride !== true; }); if (!customMcamTopic && !customMcamLecture) { location.hash = "#/feed"; return; } }
        if (window.canAccessCourse && !window.canAccessCourse(parts[1])) { window.renderHomePage(); return; }
        window.renderTopicPage(parts[1], parts[2], topicView); return;
    }
    if (page === "english-media" && window.renderEnglishMediaPage) { if(window.canAccessCourse&&!window.canAccessCourse(window.state.activeCourseId||"EN")){window.renderHomePage();return;} window.renderEnglishMediaPage(parts[1] || ""); return; }
    if (page === "english-cards" && window.renderEnglishCardsPage) { if(window.canAccessCourse&&!window.canAccessCourse("EN")){window.renderHomePage();return;} window.renderEnglishCardsPage(parts[1] || ""); return; }
    if (page === "english-tests" && window.renderEnglishTestsPage) { var hasEnglishAccess = !window.canAccessCourse || ["EN","ENB","ENT"].some(function(id){return window.canAccessCourse(id);}); if(!hasEnglishAccess){window.renderHomePage();return;} window.renderEnglishTestsPage(parts[1] || ""); return; }
    if (page === "resources" && window.renderPortalResourcesPage) { window.renderPortalResourcesPage(); return; }
    if (page === "videos") { window.renderVideosPage(); return; }
    if (page === "safety") { window.renderSafetyPage(); return; }
    if (page === "passports") { window.renderPassportsPage(); return; }
    if (page === "gcode-trainer") { window.renderGcodeTrainerPage(); return; }
    if (page === "training") {
        if (parts.length > 1 && window.canAccessCourse && !window.canAccessCourse(parts[1])) { window.renderHomePage(); return; }
        if (parts.length > 1) {
            var mdkId = parts[1];
            if (window.renderSecureTrainingPage) window.renderSecureTrainingPage(mdkId);
            else window.renderTrainingListPage();
        } else { window.renderTrainingListPage(); }
        return; 
    }
    if (page === "messages" && window.renderMessagesPage) { window.renderMessagesPage(parts[1] ? decodeURIComponent(parts[1]) : ""); return; }
    if (page === "group-chats" && window.renderGroupChatsPage) { window.renderGroupChatsPage(); return; }
    if (page === "grades") { window.renderStudentGradesPage(); return; }
    if (page === "journal") { window.renderTeacherJournalPage(); return; }
    if (page === "teacher-dashboard" && window.renderTeacherDashboard) { window.renderTeacherDashboard(); return; }
    if ((page === "teacher-storage" || page === "my-storage") && window.renderTeacherStoragePage) { window.renderTeacherStoragePage(); return; }
    if (page === "student-progress" && window.renderStudentProgressPage) { window.renderStudentProgressPage(parts[1] || ""); return; }
    if (page === "learning-path" && window.renderLearningPathPage) { window.renderLearningPathPage(); return; }
    if (page === "missions" && window.renderLearningMissionsPage) { window.renderLearningMissionsPage(); return; }
    if (page === "seasonal" && window.renderSeasonalEventsPage) { window.renderSeasonalEventsPage(); return; }
    if (page === "portfolio" && window.renderPortfolioPage) { window.renderPortfolioPage(); return; }
    if (page === "subject-tutor" && window.renderSubjectTutor) { window.renderSubjectTutor(); return; }
    if (page === "gcode-lab" && window.renderGCodeLabPortal) { window.renderGCodeLabPortal(); return; }
    if (page === "materials-lab" && window.renderMaterialsLab) { window.renderMaterialsLab(); return; }
    if (page === "machining-lab" && window.renderMachiningLab) { window.renderMachiningLab(); return; }
    if (page === "normalization-lab" && window.renderNormalizationLab) { window.renderNormalizationLab(); return; }
    if (page === "screen-studio" && window.renderScreenStudioPage) { window.renderScreenStudioPage(); return; }
    if (page === "metrology-trainer" && window.renderMetrologyLabPlus) { window.renderMetrologyLabPlus(); return; }
    if (page === "certificate") { window.renderCertificatePage(); return; }
    if (page === "profile") { window.renderProfilePage(hash); return; }
    if (page === "achievements") { window.renderAchievementsPage(); return; }
    if (page === "shop" && window.renderShopPage) { window.renderShopPage(); return; }
    if (page === "games" && window.renderArcadePage) { window.renderArcadePage(); return; }
    if (page === "final" && window.renderFinalExamPage) { window.renderFinalExamPage(parts[1]); return; }
    if (page === "reports" && window.renderCourseReportsPage) { window.renderCourseReportsPage(); return; }
    if (page === "teacher-tasks" && window.renderTeacherTasksPage) { window.renderTeacherTasksPage(parts[1] ? decodeURIComponent(parts[1]) : ""); return; }
    if (page === "schedule" && window.renderSchedulePage) { window.renderSchedulePage(); return; }
    if (page === "rating" && window.renderRatingPage) { window.renderRatingPage(); return; }
    if (page === "teams" && window.renderTeamLeaguePage) { window.renderTeamLeaguePage(); return; }
    if (page === "museum" && window.renderLearningMuseumPage) { window.renderLearningMuseumPage(); return; }
    if (page === "museum-curator" && window.renderMuseumCuratorPage) { window.renderMuseumCuratorPage(); return; }
    if (page === "admin" && window.renderAdminPanel) { window.renderAdminPanel(); return; }
    if (page === "access" && window.renderAccessPage) { window.renderAccessPage(); return; }
    window.renderHomePage();
};

window.updatePortalNavigation = function() {
    var drawer = document.getElementById("drawer");
    if (!drawer) return;
    var route = location.hash.slice(1) || "/";
    drawer.querySelectorAll(".drawer-item[href^=\"#/\"]").forEach(function(link) {
        var href = link.getAttribute("href").slice(1);
        var active = href === route || (href !== "/" && route.indexOf(href + "/") === 0);
        link.classList.toggle("is-current", active);
        if (active) {
            link.setAttribute("aria-current", "page");
            var group = link.closest("details.drawer-group");
            if (group) group.open = true;
        } else link.removeAttribute("aria-current");
    });
    var current = drawer.querySelector(".drawer-item.is-current");
    var status = document.getElementById("drawerSearchResults");
    var search = document.getElementById("drawerSearch");
    if (status && (!search || !search.value.trim())) status.textContent = current ? "Сейчас открыт раздел: " + current.textContent.trim().replace(/\\s+/g, " ") : "";
    var crumbs = document.getElementById("crumbs");
    if (crumbs) {
        var label = current ? current.textContent.trim().replace(/\\s+/g, " ") : (route === "/" ? "Главная" : (route.indexOf("/topic/") === 0 ? "Материалы курса" : "Раздел портала"));
        crumbs.replaceChildren();
        var routeStack = window._portalRouteStack || [];
        if (routeStack.length > 1) {
            var back = document.createElement("a");
            back.href = "#portal-back";
            back.className = "crumb-back";
            back.textContent = "← Назад";
            back.setAttribute("aria-label", "Вернуться на предыдущую страницу портала");
            back.addEventListener("click", function(event) {
                event.preventDefault();
                if ((window._portalRouteStack || []).length > 1) history.back();
            });
            crumbs.appendChild(back);
        }
        if (route !== "/") {
            var home = document.createElement("a"); home.href = "#/"; home.textContent = "Главная"; crumbs.appendChild(home);
            var separator = document.createElement("span"); separator.className = "crumb-separator"; separator.textContent = "›"; separator.setAttribute("aria-hidden", "true"); crumbs.appendChild(separator);
        }
        var currentCrumb = document.createElement("span"); currentCrumb.textContent = label; currentCrumb.setAttribute("aria-current", "page"); crumbs.appendChild(currentCrumb);
    }
};

function setupDrawer() {
    var burgerBtn = document.getElementById("burgerBtn"), drawer = document.getElementById("drawer"), drawerOverlay = document.getElementById("drawerOverlay"), drawerClose = document.getElementById("drawerClose");
    var search = document.getElementById("drawerSearch"), clear = document.getElementById("drawerSearchClear"), status = document.getElementById("drawerSearchResults");
    if (!burgerBtn || !drawer || !drawerOverlay) return;
    var previousBodyOverflow = "";
    function closeDrawer(restoreFocus) {
        drawer.classList.remove("open"); drawerOverlay.classList.remove("open");
        drawer.setAttribute("aria-hidden", "true"); drawer.inert = true; burgerBtn.setAttribute("aria-expanded", "false");
        burgerBtn.setAttribute("aria-label", "Открыть навигацию");
        document.body.style.overflow = previousBodyOverflow;
        if (restoreFocus) burgerBtn.focus();
    }
    function openDrawer() {
        if (drawer.classList.contains("open")) return;
        previousBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        drawer.classList.add("open"); drawerOverlay.classList.add("open");
        drawer.setAttribute("aria-hidden", "false"); drawer.inert = false; burgerBtn.setAttribute("aria-expanded", "true");
        burgerBtn.setAttribute("aria-label", "Закрыть навигацию");
        if (search) search.focus();
        else if (drawerClose) drawerClose.focus();
    }
    function keepFocusInside(event) {
        if (event.key !== "Tab" || !drawer.classList.contains("open")) return;
        var focusable = Array.prototype.slice.call(drawer.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'))
            .filter(function(element) { return element.offsetWidth || element.offsetHeight || element === document.activeElement; });
        if (!focusable.length) { event.preventDefault(); drawer.focus(); return; }
        var first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && (document.activeElement === first || !drawer.contains(document.activeElement))) {
            event.preventDefault(); last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !drawer.contains(document.activeElement))) {
            event.preventDefault(); first.focus();
        }
    }
    window.resetDrawerNavigationFilter = function() {
        drawer.querySelectorAll(".drawer-item[data-nav-original-display]").forEach(function(item) {
            if (item.getAttribute("data-nav-filtered") === "1") item.style.display = item.getAttribute("data-nav-original-display") || "";
            item.removeAttribute("data-nav-original-display"); item.removeAttribute("data-nav-filtered");
        });
        drawer.querySelectorAll("details.drawer-group[data-nav-was-open]").forEach(function(group) {
            group.style.display = ""; group.open = group.getAttribute("data-nav-was-open") === "1" || !!group.querySelector(".drawer-item.is-current");
            group.removeAttribute("data-nav-was-open");
        });
        if (search) search.value = "";
        if (status) status.textContent = "";
    };
    function applySearch() {
        if (!search) return;
        var query = search.value.trim().toLocaleLowerCase("ru");
        var links = Array.from(drawer.querySelectorAll(".drawer-item"));
        var visibleCount = 0;
        links.forEach(function(item) {
            if (!item.hasAttribute("data-nav-original-display")) item.setAttribute("data-nav-original-display", item.style.display || "");
            var original = item.getAttribute("data-nav-original-display");
            var allowedByRole = original !== "none";
            var match = !query || (allowedByRole && item.textContent.toLocaleLowerCase("ru").indexOf(query) >= 0);
            if (query) {
                item.style.display = match ? (original || "flex") : "none";
                item.setAttribute("data-nav-filtered", "1");
            } else {
                item.style.display = original;
                item.removeAttribute("data-nav-filtered");
                item.removeAttribute("data-nav-original-display");
            }
            if (match && allowedByRole) visibleCount++;
        });
        drawer.querySelectorAll("details.drawer-group").forEach(function(group) {
            if (!group.hasAttribute("data-nav-was-open")) group.setAttribute("data-nav-was-open", group.open ? "1" : "0");
            var children = Array.from(group.querySelectorAll(".drawer-item"));
            var hasVisible = children.some(function(item) { return item.style.display !== "none"; });
            group.style.display = hasVisible ? "" : "none";
            if (query) group.open = hasVisible;
            else {
                group.style.display = "";
                group.open = group.getAttribute("data-nav-was-open") === "1" || !!group.querySelector(".drawer-item.is-current");
                group.removeAttribute("data-nav-was-open");
            }
        });
        if (status) status.textContent = query ? (visibleCount ? "Найдено разделов: " + visibleCount : "Ничего не найдено. Попробуйте другое слово.") : "";
        if (!query) window.updatePortalNavigation();
    }
    burgerBtn.onclick = openDrawer;
    drawerOverlay.onclick = function() { closeDrawer(true); };
    if (drawerClose) drawerClose.onclick = function() { closeDrawer(true); };
    if (search) search.addEventListener("input", applySearch);
    if (clear) clear.onclick = function() { if (search) { search.value = ""; applySearch(); search.focus(); } };
    drawer.querySelectorAll(".drawer-item").forEach(function(item) {
        item.addEventListener("click", function() {
            if (search) { search.value = ""; applySearch(); }
            closeDrawer(false);
            var main = document.getElementById("app");
            if (main) main.focus();
        });
    });
    document.addEventListener("keydown", function(event) {
        var tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : "";
        var typing = tag === "input" || tag === "textarea" || tag === "select" || (event.target && event.target.isContentEditable);
        if (event.key === "/" && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.preventDefault(); if (!drawer.classList.contains("open")) openDrawer(); if (search) search.focus();
        }
        if (event.key === "Escape" && drawer.classList.contains("open")) {
            if (search && search.value) { search.value = ""; applySearch(); search.focus(); }
            else closeDrawer(true);
        }
        keepFocusInside(event);
    });
    window.updatePortalNavigation();
}

window.addEventListener("hashchange", function () { window.router(); });
window.addEventListener("DOMContentLoaded", function() {
    setupLogin(); 
    setupDrawer(); 
    window.setupNotificationCenter();
    window.renderUserChip();
    window.updateMenuVisibility();
    window.setupStudentMaterialsAutoRefresh();
    window.loadGlobalCustomContent(() => { window.router(); });
});
