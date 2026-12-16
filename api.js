"use strict";
var APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbw0dGPf0HOelu33KON9q6TsA-tnUUdtcuVMbViwXOtKOH6MwxJA_Y5dzlh_ocn3vKEM/exec";
function getStoredSessionToken() {
  try {
    var token = localStorage.getItem("mdk.session") || "";
    if (token) return token;
    token = sessionStorage.getItem("mdk.session") || "";
    if (token) { try { localStorage.setItem("mdk.session", token); } catch(e) {} }
    return token;
  } catch(e) { return ""; }
}
function setStoredSessionToken(token) {
  try { localStorage.setItem("mdk.session", String(token || "")); } catch(e) {}
  try { sessionStorage.removeItem("mdk.session"); } catch(e) {}
}
function clearStoredSessionToken() {
  try { localStorage.removeItem("mdk.session"); } catch(e) {}
  try { sessionStorage.removeItem("mdk.session"); } catch(e) {}
}
// Apps Script bridge HTML posts through window.top, so the portal receives
// the message from its own window. Require that exact sender AND a trusted
// Google HtmlService origin; the per-request nonce binds the response.
function isPortalBridgeSource(source) {
  return !!source && source === window;
}

function isTrustedBridgeOrigin(origin) {
  // Apps Script may deliver HtmlService through a nested googleusercontent.com
  // frame. The response nonce binds the message to this exact request.
  if (typeof origin !== "string" || origin.indexOf("https://") !== 0) return false;
  try {
    var hostname = new URL(origin).hostname.toLowerCase();
    return hostname === "script.google.com" ||
      hostname === "googleusercontent.com" ||
      hostname.endsWith(".googleusercontent.com");
  } catch (e) {
    return false;
  }
}

function encodeBase64Bytes(buffer) {
  var bytes = new Uint8Array(buffer), binary = "", chunkSize = 0x8000;
  for (var offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length)));
  }
  return btoa(binary);
}

function portalPayloadTransport(action, params) {
  var json = JSON.stringify(params);
  // Large lesson HTML sent as a hidden form field can be several hundred KB.
  // Gzip only saveCustomContent requests; every other API action keeps its existing wire format.
  if (action !== "saveCustomContent" || json.length < 48000 ||
      typeof CompressionStream === "undefined" || typeof Blob === "undefined" || typeof Response === "undefined") {
    return Promise.resolve({field: "payload", value: json});
  }
  try {
    var compressedStream = new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"));
    return new Response(compressedStream).arrayBuffer().then(function(buffer) {
      var encoded = encodeBase64Bytes(buffer);
      // If compression is ineffective, keep the original payload rather than
      // adding base64 overhead.
      return encoded.length < json.length * 0.9
        ? {field: "payloadGzip", value: encoded}
        : {field: "payload", value: json};
    }).catch(function() {
      return {field: "payload", value: json};
    });
  } catch (error) {
    return Promise.resolve({field: "payload", value: json});
  }
}

function fetchAPI(action, params, method, timeoutMs) {
  params = Object.assign({}, params || {});
  params.action = action;
  var token = getStoredSessionToken();
  if (token) params.token = token;
  var timeout = Math.max(30000, Number(timeoutMs) || 30000);

  return portalPayloadTransport(action, params).then(function(transport) {
    return new Promise(function(resolve, reject) {
      var nonce = "mdk-" + Date.now() + "-" + Math.random().toString(36).slice(2);
      var frameName = "mdk_api_" + nonce.replace(/[^a-zA-Z0-9_]/g, "_");
      var iframe = document.createElement("iframe");
      iframe.name = frameName;
      iframe.title = "Служебный канал связи с учебным порталом";
      iframe.style.display = "none";
      iframe.setAttribute("aria-hidden", "true");

      var form = document.createElement("form");
      form.method = "POST";
      form.action = APPS_SCRIPT_URL;
      form.target = frameName;
      form.acceptCharset = "UTF-8";
      form.style.display = "none";

      function addField(name, value) {
        var field = document.createElement("input");
        field.type = "hidden";
        field.name = name;
        field.value = value;
        form.appendChild(field);
      }

      addField("portalBridge", "1");
      addField("portalNonce", nonce);
      addField(transport.field, transport.value);

      var finished = false;
      var timer = null;
      function cleanup() {
        window.removeEventListener("message", onMessage);
        if (timer) clearTimeout(timer);
        if (form.parentNode) form.parentNode.removeChild(form);
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }
      function finish(error, result) {
        if (finished) return;
        finished = true;
        cleanup();
        if (error) reject(error);
        else resolve(result);
      }
      var bridgeDiagnostics = {messages: 0, sourceRejected: 0, nonceRejected: 0, lastOrigin: ""};
      function onMessage(event) {
        var message = event.data;
        if (!message || message.channel !== "mdk-portal-api") return;
        bridgeDiagnostics.messages++;
        bridgeDiagnostics.lastOrigin = String(event.origin || "");
        if (!isPortalBridgeSource(event.source) || !isTrustedBridgeOrigin(event.origin)) {
          bridgeDiagnostics.sourceRejected++;
          return;
        }
        if (message.nonce !== nonce) {
          bridgeDiagnostics.nonceRejected++;
          return;
        }
        if (!Object.prototype.hasOwnProperty.call(message, "result")) {
          finish(new Error("Сервер вернул ответ без данных."));
          return;
        }
        finish(null, message.result);
      }

      window.addEventListener("message", onMessage);
      timer = setTimeout(function() {
        var error = new Error("Google Apps Script не вернул ответ через iframe-канал за " + Math.round(timeout / 1000) + " сек." +
          " [bridge: сообщений=" + bridgeDiagnostics.messages +
          ", чужой источник=" + bridgeDiagnostics.sourceRejected +
          ", неверный nonce=" + bridgeDiagnostics.nonceRejected +
          ", origin=" + (bridgeDiagnostics.lastOrigin || "нет") + "]");
        error.name = "TimeoutError";
        finish(error);
      }, timeout);

      var host = document.body || document.documentElement;
      host.appendChild(iframe);
      host.appendChild(form);
      try {
        form.submit();
      } catch (error) {
        finish(error);
      }
    });
  }).then(function(result) {
    if (result && result.error && /сессия|авторизац|войдите/i.test(result.error)) {
      clearStoredSessionToken();
      if (typeof window.handleAuthExpired === "function") window.handleAuthExpired(result.error);
    }
    return result;
  }).catch(function(err) {
    var name = (err && err.name) || "Error";
    var message = (err && err.message) || String(err || "неизвестная ошибка");
    var diagnostic = name === "TimeoutError"
      ? message
      : "Не удалось получить ответ от Google Apps Script через iframe-канал: " + message;
    var wrapped = new Error(diagnostic + " [действие: " + action + "; тип: " + name + "]");
    wrapped.name = name;
    wrapped.cause = err;
    wrapped.action = action;
    console.error("API [" + action + "] request failed", {name:name, message:message, stack:err && err.stack, url:APPS_SCRIPT_URL});
    throw wrapped;
  });
}
window.API = {
 login:function(email,password){return fetchAPI("login",{email:email,password:password},"POST").then(function(r){if(r&&r.success&&r.token)setStoredSessionToken(r.token);return r;});},
 logout:function(){clearStoredSessionToken();},
 changeCredentials:function(data){return fetchAPI("changeCredentials",data||{},"POST");},
 requestPasswordReset:function(email,note){return fetchAPI("requestPasswordReset",{email:email,note:note||""},"POST");},
 getPasswordRequests:function(){return fetchAPI("getPasswordRequests",{},"GET");},
 resolvePasswordReset:function(id,temporaryPassword){return fetchAPI("resolvePasswordReset",{id:id,temporaryPassword:temporaryPassword},"POST");},
 getPortalSettings:function(){return fetchAPI("getPortalSettings",{},"GET");},
 setGamesAccess:function(gamesByRole){return fetchAPI("setGamesAccess",{gamesByRole:gamesByRole},"POST");},
 register:function(email,password,surname,firstName,group,invite){return fetchAPI("register",{email:email,password:password,surname:surname,firstName:firstName,group:group,invite:invite},"POST");},
 getStudents:function(){return fetchAPI("getStudents",{},"GET");},
 saveStudent:function(key,name,group,payload){var email=String(key||"").indexOf("@")>=0?String(key).trim():(window.state&&window.state.student&&window.state.student.email)||String(key||"").split("|")[0];return fetchAPI("saveStudent",{email:email,name:name,group:group,payload:payload},"POST");},
 getResults:function(filters){return fetchAPI("getResults",filters||{},"GET");},
 getPublicSubjectRatings:function(){return fetchAPI("getPublicSubjectRatings",{}, "GET");},
 getMyCourseResults:function(courseId){return fetchAPI("getMyCourseResults",{courseId:courseId||""},"GET");},
 saveGCodeProgress:function(progress){return fetchAPI("saveGCodeProgress",{progress:progress||{}}, "POST");},
 saveResult:function(data){data=Object.assign({},data||{});if(!data.courseId&&window.state)data.courseId=window.state.activeCourseId||"";return fetchAPI("saveResult",data,"POST");},
 saveTeacherResult:function(data){return fetchAPI("saveTeacherResult",data||{},"POST");},
 saveManualGrade:function(data){return fetchAPI("saveManualGrade",data||{},"POST");},
 getCustomContent:function(){return fetchAPI("getCustomContent",{},"GET",120000);},
 diagnoseCourseContent:function(contentId){return fetchAPI("diagnoseCourseContent",{contentId:contentId},"POST");},
 importEnglishTeacherMaterials:function(materials){return fetchAPI("importEnglishTeacherMaterials",{materials:materials||[]},"POST",120000);},
 getCustomContentAccess:function(courseId,id){return fetchAPI("getCustomContentAccess",{courseId:courseId,id:id},"GET");},
 setCustomContentAccess:function(courseId,id,open){return fetchAPI("setCustomContentAccess",{courseId:courseId,id:id,open:open},"POST");},
 getTopicAccess:function(courseId,topicId){return fetchAPI("getTopicAccess",{courseId:courseId,topicId:topicId},"GET");},
 setTopicAccess:function(courseId,topicId,open){return fetchAPI("setTopicAccess",{courseId:courseId,topicId:topicId,open:open},"POST");},
 grantTestAttempts:function(courseId,testId,email,extraAttempts){return fetchAPI("grantTestAttempts",{courseId:courseId,testId:testId,email:email,extraAttempts:extraAttempts},"POST");},
 requestTestAttempts:function(courseId,testId,message){return fetchAPI("requestTestAttempts",{courseId:courseId,testId:testId,message:message||""},"POST");},
 getTestAttemptStatus:function(courseId,testId,email){return fetchAPI("getTestAttemptStatus",{courseId:courseId,testId:testId,email:email||""},"GET");},
 gradeWrittenResult:function(email,courseId,testId,grade,feedback){return fetchAPI("gradeWrittenResult",{email:email,courseId:courseId,testId:testId,grade:grade,feedback:feedback||""},"POST");},
 logProctorEvent:function(data){return fetchAPI("logProctorEvent",data||{},"POST");},
 getProctorEvents:function(courseId,email,testId){return fetchAPI("getProctorEvents",{courseId:courseId,email:email||"",testId:testId||""},"GET");},
 getAttemptAudit:function(courseId,email,testId){return fetchAPI("getAttemptAudit",{courseId:courseId,email:email||"",testId:testId||""},"GET");},
 logActivity:function(data){return fetchAPI("logActivity",data||{},"POST");},
 getActivityLog:function(courseId,email,group,offset,limit){return fetchAPI("getActivityLog",{courseId:courseId||"",email:email||"",group:group||"",offset:offset||0,limit:limit||250},"GET");},
 getTutoringLink:function(courseId){return fetchAPI("getTutoringLink",{courseId:courseId},"GET");},
 saveTutoringLink:function(courseId,data){return fetchAPI("saveTutoringLink",Object.assign({courseId:courseId},data||{}),"POST");},
 getCustomTest:function(testId,courseId){return fetchAPI("getCustomTest",{testId:testId,courseId:courseId||""},"POST");},
 submitCustomTest:function(data){return fetchAPI("submitCustomTest",data||{},"POST");},
 backupQuestionBanks:function(backupId,banks){return fetchAPI("backupQuestionBanks",{backupId:backupId,banks:banks},"POST",120000);},
 restoreQuestionBanks:function(backupId){return fetchAPI("restoreQuestionBanks",{backupId:backupId},"POST",120000);},
 importQuestionBanks:function(banks){return fetchAPI("importQuestionBanks",{banks:banks},"POST",120000);},
 getQuestionBank:function(courseId,bankId){return fetchAPI("getQuestionBank",{courseId:courseId,bankId:bankId||""},"GET");},
 saveQuestionBank:function(courseId,bankId,questions){return fetchAPI("saveQuestionBank",{courseId:courseId,bankId:bankId,questions:questions||[]},"POST",120000);},
 getQuestionBankStats:function(){return fetchAPI("getQuestionBankStats",{},"GET",60000);},
 getEnglishVprExam:function(track){return fetchAPI("getEnglishVprExam",{track:track},"GET");},
 startEnglishVprExam:function(track){return fetchAPI("startEnglishVprExam",{track:track},"POST");},
 saveEnglishVprExamDraft:function(track,attemptId,answers){return fetchAPI("saveEnglishVprExamDraft",{track:track,attemptId:attemptId,answers:answers},"POST",30000);},
 importEnglishSemesterTests:function(track,tests){return fetchAPI("importEnglishSemesterTests",{track:track,tests:tests},"POST",120000);},
 importEnglishExamVariants:function(exams){return fetchAPI("importEnglishExamVariants",{exams:exams},"POST",120000);},
  startEnglishFinalExam:function(courseNo,semester){return fetchAPI("startEnglishFinalExam",{courseNo:courseNo,semester:semester},"POST",30000);},
  resumeEnglishFinalExam:function(attemptId){return fetchAPI("resumeEnglishFinalExam",{attemptId:attemptId},"POST",30000);},
  saveEnglishFinalExamResponses:function(attemptId,responses){return fetchAPI("saveEnglishFinalExamResponses",{attemptId:attemptId,responses:responses},"POST",30000);},
  submitEnglishFinalExam:function(attemptId,responses){return fetchAPI("submitEnglishFinalExam",{attemptId:attemptId,responses:responses||{}}, "POST",30000);},
  getEnglishFinalExamReviews:function(){return fetchAPI("getEnglishFinalExamReviews",{},"POST",30000);},
  gradeEnglishFinalExamWritten:function(attemptId,grades){return fetchAPI("gradeEnglishFinalExamWritten",{attemptId:attemptId,grades:grades},"POST",30000);},
 getEnglishSemesterTests:function(track){return fetchAPI("getEnglishSemesterTests",{track:track},"GET");},
 startEnglishSemesterTest:function(data){return fetchAPI("startEnglishSemesterTest",data||{},"POST");},
 submitEnglishSemesterTest:function(data){return fetchAPI("submitEnglishSemesterTest",data||{},"POST",120000);},
 submitEnglishVprExam:function(data){return fetchAPI("submitEnglishVprExam",data||{},"POST",120000);},
 gradeEnglishVprWrittenPart:function(data){return fetchAPI("gradeEnglishVprWrittenPart",data||{},"POST",120000);},
 importEnglishVprBank:function(track){return fetchAPI("importEnglishVprBank",{track:track},"POST",120000);},
 getBuiltInTest:function(courseId,testId,bankIds){return fetchAPI("getBuiltTest",{courseId:courseId,testId:testId,bankIds:bankIds||[]},"POST");},
 submitBuiltInTest:function(data){return fetchAPI("submitBuiltTest",data||{},"POST");},
 getFinalExam:function(courseId){return fetchAPI("getFinalExam",{courseId:courseId},"POST");},
 submitFinalExam:function(data){return fetchAPI("submitFinalExam",data||{},"POST");},
 getGameAnswer:function(gameId,categoryIndex,questionIndex){return fetchAPI("getGameAnswer",{gameId:gameId,categoryIndex:categoryIndex,questionIndex:questionIndex},"POST");},
 uploadTestImage:function(courseId,dataUrl,name){return fetchAPI("uploadTestImage",{courseId:courseId,dataUrl:dataUrl,name:name||"question-image.jpg"},"POST",60000);},
 uploadExamFile:function(courseId,bankId,fileName,dataUrl){return fetchAPI("uploadExamFile",{courseId:courseId,bankId:bankId,fileName:fileName,dataUrl:dataUrl},"POST",60000);},
 getExamFile:function(attachmentId,examId){return fetchAPI("getExamFile",{attachmentId:attachmentId,examId:examId||""},"POST",60000);},
 deleteExamFile:function(courseId,attachmentId){return fetchAPI("deleteExamFile",{courseId:courseId,attachmentId:attachmentId},"POST",60000);},
 uploadCourseFile:function(courseId,topicId,title,fileName,dataUrl,lectureId,storageProvider){return fetchAPI("uploadCourseFile",{courseId:courseId,topicId:topicId,title:title,fileName:fileName,dataUrl:dataUrl,lectureId:lectureId||"",storageProvider:storageProvider||"portal"},"POST",60000);},
 getCourseVideoUploadStatus:function(uploadId){return fetchAPI("getCourseVideoUploadStatus",{uploadId:uploadId},"POST",60000);},
 startCourseVideoUpload:function(data){return fetchAPI("startCourseVideoUpload",data||{},"POST",60000);},
 uploadCourseVideoChunk:function(uploadId,index,chunkBase64){return fetchAPI("uploadCourseVideoChunk",{uploadId:uploadId,index:index,chunkBase64:chunkBase64},"POST",60000);},
 finishCourseVideoUpload:function(uploadId){return fetchAPI("finishCourseVideoUpload",{uploadId:uploadId},"POST",120000);},
 getCourseVideoChunk:function(itemId,fileRef,index){return fetchAPI("getCourseVideoChunk",{itemId:itemId,fileRef:fileRef,index:index},"POST",60000);},
 getCourseFile:function(itemId,fileRef){return fetchAPI("getCourseFile",{itemId:itemId,fileRef:fileRef},"POST",60000);},
 getPersonalCloudFiles:function(provider){return fetchAPI("getPersonalCloudFiles",{provider:provider},"GET");},
 downloadPersonalCloudFile:function(provider,fileId){return fetchAPI("downloadPersonalCloudFile",{provider:provider,fileId:fileId},"POST",60000);},
 copyAssignmentAttachmentsToPersonalCloud:function(assignmentId,attachmentIds,provider){return fetchAPI("copyAssignmentAttachmentsToPersonalCloud",{assignmentId:assignmentId,attachmentIds:Array.isArray(attachmentIds)?attachmentIds:[],provider:provider},"POST",120000);},
 getTeacherCloudStorage:function(){return fetchAPI("getTeacherCloudStorage",{},"GET");},
 backupTeacherMaterials:function(provider){return fetchAPI("backupTeacherMaterials",{provider:provider},"POST",120000);},
 previewTeacherRestore:function(backupId){return fetchAPI("previewTeacherRestore",{backupId:backupId},"POST",120000);},
 restoreTeacherMaterials:function(backupId){return fetchAPI("restoreTeacherMaterials",{backupId:backupId},"POST",180000);},
 beginTeacherCloudOAuth:function(provider){return fetchAPI("beginTeacherCloudOAuth",{provider:provider},"POST");},
 disconnectTeacherCloudStorage:function(provider){return fetchAPI("disconnectTeacherCloudStorage",{provider:provider},"POST");},
 getWebinars:function(){return fetchAPI("getWebinars",{},"GET");},
 getWebinarAttendance:function(id){return fetchAPI("getWebinarAttendance",{webinarId:id},"POST");},
 updateWebinarStatus:function(id,status){return fetchAPI("updateWebinarStatus",{webinarId:id,status:status},"POST");},
 createWebinar:function(data){return fetchAPI("createWebinar",data||{},"POST");},
 joinWebinar:function(id){return fetchAPI("joinWebinar",{webinarId:id},"POST");},
 webinarAttendance:function(id,event){return fetchAPI("webinarAttendance",{webinarId:id,event:event},"POST");},
 saveCustomContent:function(data){return fetchAPI("saveCustomContent",data||{},"POST",120000);},
 deleteCustomContent:function(id,courseId){return fetchAPI("deleteCustomContent",{id:id,courseId:courseId||""},"POST",120000);},
 setTeacherCourses:function(email,courses){return fetchAPI("setTeacherCourses",{email:email,courses:courses},"POST");},
setUserRole:function(email,role){return fetchAPI("setUserRole",{email:email,role:role},"POST");},
 adminCreateUser:function(data){return fetchAPI("adminCreateUser",data||{},"POST");},
 adminDeleteUser:function(email){return fetchAPI("adminDeleteUser",{email:email},"POST");},
 setStudentCourses:function(email,courses){return fetchAPI("setStudentCourses",{email:email,courses:courses},"POST");},
 createInvite:function(data){return fetchAPI("createInvite",data||{},"POST");},
 getInvites:function(){return fetchAPI("getInvites",{},"GET");},
 deactivateInvite:function(code){return fetchAPI("deactivateInvite",{code:code},"POST");},
 getSchedule:function(){return fetchAPI("getSchedule",{},"GET");},
 saveSchedule:function(data){return fetchAPI("saveSchedule",{schedule:JSON.stringify(data)},"POST");},
 createAssignment:function(data){return fetchAPI("createAssignment",data||{},"POST");},
 getAssignments:function(){return fetchAPI("getAssignments",{},"GET");},
 uploadAssignmentAttachment:function(assignmentId,fileName,dataUrl){return fetchAPI("uploadAssignmentAttachment",{assignmentId:assignmentId,fileName:fileName,dataUrl:dataUrl},"POST",60000);},
 getAssignmentAttachment:function(attachmentId){return fetchAPI("getAssignmentAttachment",{attachmentId:attachmentId},"POST",60000);},
 discardAssignmentAttachments:function(attachmentIds){return fetchAPI("discardAssignmentAttachments",{attachmentIds:Array.isArray(attachmentIds)?attachmentIds:[]},"POST",60000);},
 submitAssignment:function(assignmentId,answer,attachmentIds){return fetchAPI("submitAssignment",{assignmentId:assignmentId,answer:answer,attachmentIds:attachmentIds||[]},"POST");},
 gradeAssignment:function(submissionId,grade,feedback,regrade){return fetchAPI("gradeAssignment",{submissionId:submissionId,grade:grade,feedback:feedback||"",regrade:regrade===true},"POST");},
 createChatConversation:function(data){return fetchAPI("createChatConversation",data||{},"POST");},
 createDirectChat:function(recipientEmail,courseId){return fetchAPI("createDirectChat",{recipientEmail:recipientEmail,courseId:courseId},"POST");},
 getChatConversations:function(){return fetchAPI("getChatConversations",{},"POST");},
 getChatMembers:function(conversationId){return fetchAPI("getChatMembers",{conversationId:conversationId},"POST");},
 getChatMessages:function(conversationId,limit,before){return fetchAPI("getChatMessages",{conversationId:conversationId,limit:limit||30,before:before||""},"POST");},
 searchChatMessages:function(conversationId,query){return fetchAPI("searchChatMessages",{conversationId:conversationId,query:query},"POST");},
 sendChatMessage:function(conversationId,body,clientNonce,replyToMessageId,attachmentIds){return fetchAPI("sendChatMessage",{conversationId:conversationId,body:body,clientNonce:clientNonce,replyToMessageId:replyToMessageId||"",attachmentIds:attachmentIds||[]},"POST");},
 uploadChatAttachment:function(conversationId,fileName,dataUrl){return fetchAPI("uploadChatAttachment",{conversationId:conversationId,fileName:fileName,dataUrl:dataUrl},"POST",60000);},
 getChatAttachment:function(conversationId,attachmentId){return fetchAPI("getChatAttachment",{conversationId:conversationId,attachmentId:attachmentId},"POST",60000);},
 discardChatAttachments:function(conversationId,attachmentIds){return fetchAPI("discardChatAttachments",{conversationId:conversationId,attachmentIds:attachmentIds||[]},"POST",60000);},
 editChatMessage:function(conversationId,messageId,body){return fetchAPI("editChatMessage",{conversationId:conversationId,messageId:messageId,body:body},"POST");},
 deleteChatMessage:function(conversationId,messageId){return fetchAPI("deleteChatMessage",{conversationId:conversationId,messageId:messageId},"POST");},
 toggleChatReaction:function(conversationId,messageId,reaction){return fetchAPI("toggleChatReaction",{conversationId:conversationId,messageId:messageId,reaction:reaction},"POST");},
 pinChatMessage:function(conversationId,messageId){return fetchAPI("pinChatMessage",{conversationId:conversationId,messageId:messageId},"POST");},
 addChatMember:function(conversationId,memberEmail){return fetchAPI("addChatMember",{conversationId:conversationId,memberEmail:memberEmail},"POST");},
 removeChatMember:function(conversationId,memberEmail){return fetchAPI("removeChatMember",{conversationId:conversationId,memberEmail:memberEmail},"POST");},
 leaveChatConversation:function(conversationId){return fetchAPI("leaveChatConversation",{conversationId:conversationId},"POST");},
 markChatRead:function(conversationId){return fetchAPI("markChatRead",{conversationId:conversationId},"POST");},
 updateChatConversation:function(conversationId,title,description){return fetchAPI("updateChatConversation",{conversationId:conversationId,title:title,description:description||""},"POST");},
 archiveChatConversation:function(conversationId){return fetchAPI("archiveChatConversation",{conversationId:conversationId},"POST");},
 getSocialFeed:function(){return fetchAPI("getSocialFeed",{},"POST");},
 createSocialPost:function(body){return fetchAPI("createSocialPost",{body:body},"POST");},
 addSocialComment:function(postId,body){return fetchAPI("addSocialComment",{postId:postId,body:body},"POST");},
 toggleSocialReaction:function(postId,reaction){return fetchAPI("toggleSocialReaction",{postId:postId,reaction:reaction},"POST");},
 deleteSocialPost:function(postId){return fetchAPI("deleteSocialPost",{postId:postId},"POST");},
 getMusicLibrary:function(){return fetchAPI("getMusicLibrary",{},"POST");},
 addMusicTrack:function(data){return fetchAPI("addMusicTrack",data||{},"POST");},
 toggleMusicFavorite:function(trackId){return fetchAPI("toggleMusicFavorite",{trackId:trackId},"POST");},
 createMusicPlaylist:function(title){return fetchAPI("createMusicPlaylist",{title:title},"POST");},
 updateMusicPlaylist:function(playlistId,title,trackIds){return fetchAPI("updateMusicPlaylist",{playlistId:playlistId,title:title,trackIds:trackIds||[]},"POST");},
 deleteMusicPlaylist:function(playlistId){return fetchAPI("deleteMusicPlaylist",{playlistId:playlistId},"POST");},
 getMyWorks:function(){return fetchAPI("getMyWorks",{},"POST");},
 saveMyWork:function(data){return fetchAPI("saveMyWork",data||{},"POST");},
 deleteMyWork:function(id){return fetchAPI("deleteMyWork",{id:id},"POST");},
 auditLegacyMessages:function(){return fetchAPI("auditLegacyMessages",{},"POST");},
 getMessageContacts:function(courseId){return fetchAPI("getMessagesContacts",{courseId:courseId},"POST");},
 getMessages:function(courseId,contactEmail){return fetchAPI("getMessages",{courseId:courseId,contactEmail:contactEmail},"POST");},
 getSavedMessages:function(){return fetchAPI("getSavedMessages",{},"POST");},
 saveSavedMessage:function(body){return fetchAPI("saveSavedMessage",{body:body},"POST");},
 deleteSavedMessage:function(id){return fetchAPI("deleteSavedMessage",{id:id},"POST");},
 saveChatMessageFavorite:function(conversationId,messageId){return fetchAPI("saveChatMessageFavorite",{conversationId:conversationId,messageId:messageId},"POST");},
 sendMessage:function(courseId,recipientEmail,body){return fetchAPI("sendMessage",{courseId:courseId,recipientEmail:recipientEmail,body:body},"POST");},
 getNotifications:function(){return fetchAPI("getNotifications",{},"GET");},
 markNotificationRead:function(id){return fetchAPI("markNotificationRead",{id:id},"POST");},
 markAllNotificationsRead:function(){return fetchAPI("markAllNotificationsRead",{},"POST");},
 createGameRoom:function(data){return fetchAPI("createGameRoom",data||{},"POST");},
 joinGameRoom:function(data){return fetchAPI("joinGameRoom",data||{},"POST");},
 getGameRoom:function(code){return fetchAPI("getGameRoom",{code:code},"GET");},
 updateGameRoom:function(code,state){return fetchAPI("updateGameRoom",{code:code,state:state},"POST");},
 sendGameAction:function(data){return fetchAPI("sendGameAction",data||{},"POST");},
 getGameActions:function(code,after){return fetchAPI("getGameActions",{code:code,after:after||0},"GET");},
 leaveGameRoom:function(code){return fetchAPI("leaveGameRoom",{code:code},"POST");}
};
