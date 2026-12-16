/**
 * Учебный портал: Google Apps Script + Google Sheets.
 * Совместим с api.js в репозитории mdk0401.
 *
 * Первичная настройка:
 * 1) ID Google-таблицы уже указан ниже в CFG.SPREADSHEET_ID.
 * 2) Запустить setupPortal().
 * 3) Зарегистрировать учётную запись на сайте.
 * 4) Запустить promoteUserToAdmin("email@example.com").
 * 5) Развернуть новую версию веб-приложения.
 */

const CFG = {
  SPREADSHEET_ID: "1UEO0ynuLlbmtixSVTAmbqSnpvbna_PeQlDzu_ztKedk",
  USERS: "Users",
  RESULTS: "Results",
  CONTENT: "CourseContent",
  SCHEDULE: "Schedule",
  INVITES: "Invites",
  PASSWORD_REQUESTS: "PasswordRequests",
  SETTINGS: "PortalSettings",
  GAME_ROOMS: "GameRooms",
  GAME_ACTIONS: "GameActions",
  SESSION_PREFIX: "portal_session:",
  SESSION_TTL: 604800, // 7 дней; серверное хранилище сессий не зависит от вытесняемого CacheService
  LEGACY_SALT: "portal_spo_2026",
  COURSES: ["07.01", "04.01", "02.01", "02.02", "MCAM", "MAT", "MET", "OT", "PFI", "SPRUT_TP", "SAPR", "OTP", "NALADKA", "EN", "ENB", "ENT"]
};

const HEADERS = {
  Users: ["Email", "PasswordHash", "Name", "Group", "Role", "UpdatedAt", "Courses", "Payload", "PasswordSalt", "LoginChangedAt", "PasswordChangedAt"],
  Results: ["Email", "Name", "Group", "TestId", "TestTitle", "Grade", "Score", "MaxScore", "Percent", "TimeSpent", "Attempts", "FinishedAt", "CourseId", "Submission", "PenaltyPoints", "ViolationCount", "Feedback", "ReviewedBy", "ReviewedAt"],
  CourseContent: ["Id", "CourseId", "TopicId", "Type", "Title", "Payload", "UpdatedBy", "UpdatedAt"],
  CourseContentChunks: ["ContentId", "VersionId", "ChunkIndex", "ChunkText", "UpdatedAt"],
  Schedule: ["Schedule"],
  Invites: ["Code", "Courses", "CreatedBy", "CreatedAt", "ExpiresAt", "MaxUses", "Uses", "Active"],
  PasswordRequests: ["Id", "Email", "RequestedAt", "Status", "Note", "ResolvedAt", "ResolvedBy"],
  PortalSettings: ["Key", "Value", "UpdatedAt", "UpdatedBy"],
  GameRooms: ["Code", "HostEmail", "State", "CreatedAt", "ExpiresAt", "Status"],
  GameActions: ["Id", "RoomCode", "Email", "Type", "Payload", "CreatedAt"],
  Assignments: ["Id", "CourseId", "Title", "Topic", "Level", "WorkType", "DueAt", "TargetType", "TargetValue", "Instructions", "Criteria", "CreatedBy", "CreatedAt", "Status"],
  AssignmentSubmissions: ["Id", "AssignmentId", "StudentEmail", "StudentName", "Group", "Answer", "SubmittedAt", "Status", "Grade", "Feedback", "ReviewedBy", "ReviewedAt", "AttachmentsJSON"],
  AssignmentSubmissionHistory: ["Id", "AssignmentId", "SubmissionId", "StudentEmail", "StudentName", "Group", "Answer", "SubmittedAt", "AttemptNo", "Grade", "Feedback", "ReviewedBy", "ReviewedAt", "Status", "AttachmentsJSON"],
  AssignmentFiles: ["Id", "AssignmentId", "StudentEmail", "DriveFileId", "FileName", "MimeType", "Size", "Status", "SubmissionId", "AttemptNo", "CreatedAt"],
  Notifications: ["Id", "RecipientEmail", "Type", "Title", "Message", "CourseId", "RelatedId", "CreatedAt", "ReadAt"],
  Messages: ["Id", "CourseId", "SenderEmail", "RecipientEmail", "Body", "CreatedAt", "ReadAt"],
  SavedMessages: ["Id", "OwnerEmail", "Body", "CreatedAt", "UpdatedAt", "Kind", "ConversationId", "MessageId", "SenderEmail", "ChatTitle", "MessageCreatedAt", "AttachmentSummary"],
  ChatConversations: ["ConversationId", "Type", "Title", "Description", "CourseId", "CreatedBy", "CreatedAt", "UpdatedAt", "LastMessageAt", "LastMessagePreview", "Status", "JoinPolicy"],
  ChatMembers: ["ConversationId", "MemberEmail", "Role", "AddedBy", "AddedAt", "LastReadAt", "MutedAt", "Status"],
  ChatMessages: ["MessageId", "ConversationId", "SenderEmail", "Body", "CreatedAt", "EditedAt", "DeletedAt", "ReplyToMessageId", "ClientNonce", "PinnedAt", "PinnedBy", "ReactionsJSON"],
  ChatAttachments: ["Id", "ConversationId", "MessageId", "UploadedBy", "DriveFileId", "FileName", "MimeType", "Size", "Status", "CreatedAt"],
  ProctorEvents: ["Id", "StudentEmail", "StudentName", "Group", "CourseId", "TestId", "AttemptNo", "EventType", "Page", "ClientTime", "ServerTime", "Details", "ViolationNo", "Action", "PenaltyPoints"],
  AttemptAudit: ["Id", "EventType", "ActorEmail", "StudentEmail", "StudentName", "Group", "CourseId", "TestId", "TestTitle", "ExtraAttempts", "AttemptNo", "Grade", "Score", "MaxScore", "Percent", "CreatedAt", "PreviousGrade", "PreviousFeedback", "Feedback"],
  QuestionBank: ["CourseId", "BankId", "QuestionId", "QuestionJSON", "UpdatedAt", "UpdatedBy"],
  QuestionBankBackup: ["BackupId", "CourseId", "BankId", "RowJSON", "BackedUpAt", "BackedUpBy"],
  ExamFiles: ["Id", "CourseId", "BankId", "DriveFileId", "FileName", "MimeType", "Size", "Status", "UploadedBy", "CreatedAt"],
  EnglishVPRBank: ["Track", "ExamJSON", "Active", "UpdatedAt", "UpdatedBy"],
  EnglishSemesterBank: ["Track", "TestsJSON", "Active", "UpdatedAt", "UpdatedBy"],
  EnglishExamVariantsBank: ["ExamId", "CourseNo", "CourseId", "Track", "Semester", "VariantId", "BlueprintId", "VariantJSON", "Active", "UpdatedAt", "UpdatedBy"],
  EnglishExamAttempts: ["AttemptId", "StudentEmail", "StudentName", "Group", "CourseId", "ExamId", "VariantId", "Status", "StartedAt", "DeadlineAt", "SubmittedAt", "AttemptJSON", "ResponsesJSON", "ResultJSON", "UpdatedAt"],
  ActivityLog: ["Id", "Email", "Name", "Group", "Role", "CourseId", "Route", "PageTitle", "CreatedAt", "ClientAt", "EventType", "Details"],
  Webinars: ["WebinarId", "CourseId", "Title", "Description", "StartsAt", "RoomName", "Status", "CreatedBy", "CreatedAt", "Provider", "JoinUrl"],
  WebinarAttendance: ["WebinarId", "Email", "Name", "Event", "FirstJoinedAt", "LastLeftAt", "UpdatedAt"],
  SocialPosts: ["PostId", "AuthorEmail", "AuthorName", "Role", "Audience", "Body", "CreatedAt", "UpdatedAt", "Hidden", "Pinned"],
  SocialComments: ["CommentId", "PostId", "AuthorEmail", "AuthorName", "Body", "CreatedAt", "Hidden"],
  SocialReactions: ["PostId", "Email", "Reaction", "CreatedAt", "UpdatedAt"],
  MusicTracks: ["TrackId", "Title", "Artist", "Genre", "SourceName", "SourceUrl", "AddedBy", "AddedAt", "Active", "AudioUrl"],
  MusicFavorites: ["Email", "TrackId", "CreatedAt"],
  MusicPlaylists: ["PlaylistId", "OwnerEmail", "Title", "TrackIdsJson", "CreatedAt", "UpdatedAt"],
  SocialWorks: ["WorkId", "OwnerEmail", "Title", "WorkType", "Body", "Status", "CreatedAt", "UpdatedAt", "PublishedAt"],
  TeacherCloudBackups: ["BackupId", "OwnerEmail", "Provider", "FileRef", "FileName", "CreatedAt", "ItemCount", "CourseCount", "FormatVersion"]
};

/* ---------- HTTP entry points ---------- */

function doGet(e) {
  const params = e && e.parameter ? e.parameter : {};
  if (String(params.action || "").toLowerCase().replace(/[_-]/g, "") === "cloudoauthcallback") return handleTeacherCloudOAuthCallback_(params);
  return handleRequest_(e);
}

function portalRequestParams_(e) {
  const params = {};
  const supplied = e && e.parameter ? e.parameter : {};
  Object.keys(supplied).forEach(function (key) { params[key] = supplied[key]; });
  const postData = e && e.postData ? e.postData : null;
  const raw = postData && typeof postData.contents === "string" ? postData.contents : "";
  const contentType = String(postData && postData.type || "").toLowerCase();
  if (raw && (contentType.indexOf("application/x-www-form-urlencoded") >= 0 ||
      (!contentType && raw.indexOf("=") >= 0 && raw.charAt(0) !== "{"))) {
    raw.split("&").forEach(function (part) {
      if (!part) return;
      const splitAt = part.indexOf("=");
      const rawKey = splitAt >= 0 ? part.slice(0, splitAt) : part;
      const rawValue = splitAt >= 0 ? part.slice(splitAt + 1) : "";
      try {
        const key = decodeURIComponent(rawKey.split("+").join(" "));
        const value = decodeURIComponent(rawValue.split("+").join(" "));
        if (key && params[key] === undefined) params[key] = value;
      } catch (ignore) {}
    });
  }
  return params;
}

function doPost(e) {
  const params = portalRequestParams_(e);
  const postData = e && e.postData ? e.postData : {};
  const body = String(postData.contents || "");
  const bodyFieldNames = body
    ? body.split("&").slice(0, 12).map(function (part) {
        return decodeURIComponent(String(part).split("=")[0].replace(/\+/g, " "));
      })
    : [];
  console.log("[Portal POST envelope] parameterKeys=" + Object.keys(params).sort().join(",") +
    " postDataType=" + String(postData.type || "") +
    " bodyLength=" + body.length +
    " bodyFieldNames=" + bodyFieldNames.join(","));
  const bridge = String(params.portalBridge || "") === "1";
  return handleRequest_(e, bridge, params);
}

function handleRequest_(e, bridge, suppliedParams) {
  const requestParams = suppliedParams || portalRequestParams_(e);
  const bridgeNonce = String(requestParams.portalNonce || "");
  const requestStartedAt = Date.now();
  let requestAction = "";
  try {
    const data = {};
    if (requestParams.payloadGzip) {
      const compressedBytes = Utilities.base64Decode(String(requestParams.payloadGzip));
      const unzippedBlob = Utilities.ungzip(Utilities.newBlob(compressedBytes, "application/gzip", "portal-payload.json.gz"));
      const parsed = JSON.parse(unzippedBlob.getDataAsString("UTF-8"));
      Object.keys(parsed || {}).forEach(function (key) { data[key] = parsed[key]; });
    } else if (requestParams.payload) {
      const parsed = JSON.parse(String(requestParams.payload));
      Object.keys(parsed || {}).forEach(function (key) { data[key] = parsed[key]; });
    } else if (e && e.postData && e.postData.contents &&
        String(e.postData.type || "").toLowerCase().indexOf("application/json") >= 0) {
      const parsed = JSON.parse(e.postData.contents || "{}");
      Object.keys(parsed || {}).forEach(function (key) { data[key] = parsed[key]; });
    }
    Object.keys(requestParams).forEach(function (key) {
      if (key === "portalBridge" || key === "portalNonce" || key === "payload" || key === "payloadGzip") return;
      if (data[key] === undefined) data[key] = requestParams[key];
    });

    const action = String(data.action || "").toLowerCase().replace(/[_-]/g, "");
    requestAction = action;
    let result;

    switch (action) {
      case "login": result = login_(data); break;
      case "changecredentials": result = changeCredentials_(data); break;
      case "requestpasswordreset": result = requestPasswordReset_(data); break;
      case "getpasswordrequests": result = getPasswordRequests_(data); break;
      case "resolvepasswordreset": result = resolvePasswordReset_(data); break;
      case "getportalsettings": result = getPortalSettings_(data); break;
      case "getsocialfeed": result = getSocialFeed_(data); break;
      case "createsocialpost": result = createSocialPost_(data); break;
      case "addsocialcomment": result = addSocialComment_(data); break;
      case "togglesocialreaction": result = toggleSocialReaction_(data); break;
      case "deletesocialpost": result = deleteSocialPost_(data); break;
      case "getmusiclibrary": result = getMusicLibrary_(data); break;
      case "addmusictrack": result = addMusicTrack_(data); break;
      case "togglemusicfavorite": result = toggleMusicFavorite_(data); break;
      case "createmusicplaylist": result = createMusicPlaylist_(data); break;
      case "updatemusicplaylist": result = updateMusicPlaylist_(data); break;
      case "deletemusicplaylist": result = deleteMusicPlaylist_(data); break;
      case "getmyworks": result = getMyWorks_(data); break;
      case "savemywork": result = saveMyWork_(data); break;
      case "deletemywork": result = deleteMyWork_(data); break;
      case "setgamesaccess": result = setGamesAccess_(data); break;
      case "register": result = register_(data); break;
      case "savestudent": result = saveStudent_(data); break;
      case "getstudents": result = getStudents_(data); break;
      case "saveresult": result = saveResult_(data); break;
      case "saveteacherresult": result = saveTeacherResult_(data); break;
      case "savemanualgrade": result = saveManualGrade_(data); break;
      case "getresults": result = getResults_(data); break;
      case "getpublicsubjectratings": result = getPublicSubjectRatings_(data); break;
      case "getmycourseresults": result = getMyCourseResults_(data); break;
      case "savegcodeprogress": result = saveGCodeProgress_(data); break;
      case "getcustomcontent": result = getCustomContent_(data); break;
      case "diagnosecoursecontent": result = diagnoseCourseContent_(data); break;
      case "importenglishteachermaterials": result = importEnglishTeacherMaterials_(data); break;
      case "getcustomcontentaccess": result = getCustomContentAccess_(data); break;
      case "setcustomcontentaccess": result = setCustomContentAccess_(data); break;
      case "gettopicaccess": result = getTopicAccess_(data); break;
      case "settopicaccess": result = setTopicAccess_(data); break;
      case "granttestattempts": result = grantTestAttempts_(data); break;
      case "requesttestattempts": result = requestTestAttempts_(data); break;
      case "gettestattemptstatus": result = getTestAttemptStatus_(data); break;
      case "logproctorevent": result = logProctorEvent_(data); break;
      case "getproctorevents": result = getProctorEvents_(data); break;
      case "getattemptaudit": result = getAttemptAudit_(data); break;
      case "logactivity": result = logActivity_(data); break;
      case "getactivitylog": result = getActivityLog_(data); break;
      case "gettutoringlink": result = getTutoringLink_(data); break;
      case "savetutoringlink": result = saveTutoringLink_(data); break;
      case "getcustomtest": result = getCustomTest_(data); break;
      case "submitcustomtest": result = submitCustomTest_(data); break;
      case "backupquestionbanks": result = backupQuestionBanks_(data); break;
      case "restorequestionbanks": result = restoreQuestionBanks_(data); break;
      case "importquestionbanks": result = importQuestionBanks_(data); break;
      case "getquestionbank": result = getQuestionBank_(data); break;
      case "savequestionbank": result = saveQuestionBank_(data); break;
      case "getquestionbankstats": result = getQuestionBankStats_(data); break;
      case "importenglishvprbank": result = importEnglishVprBank_(data); break;
      case "getenglishvprexam": result = getEnglishVprExam_(data); break;
      case "startenglishvprexam": result = startEnglishVprExam_(data); break;
      case "saveenglishvprexamdraft": result = saveEnglishVprExamDraft_(data); break;
      case "importenglishsemestertests": result = importEnglishSemesterTests_(data); break;
      case "importenglishexamvariants": result = importEnglishExamVariants_(data); break;
      case "startenglishfinalexam": result = startEnglishFinalExam_(data); break;
      case "resumeenglishfinalexam": result = resumeEnglishFinalExam_(data); break;
      case "saveenglishfinalexamresponses": result = saveEnglishFinalExamResponses_(data); break;
      case "submitenglishfinalexam": result = submitEnglishFinalExam_(data); break;
      case "getenglishfinalexamreviews": result = getEnglishFinalExamReviews_(data); break;
      case "gradeenglishfinalexamwritten": result = gradeEnglishFinalExamWritten_(data); break;
      case "getenglishsemestertests": result = getEnglishSemesterTests_(data); break;
      case "startenglishsemestertest": result = startEnglishSemesterTest_(data); break;
      case "submitenglishsemestertest": result = submitEnglishSemesterTest_(data); break;
      case "submitenglishvprexam": result = submitEnglishVprExam_(data); break;
      case "gradeenglishvprwrittenpart": result = gradeEnglishVprWrittenPart_(data); break;
      case "getbuilttest":
      case "getbuiltintest": result = getBuiltInTest_(data); break;
      case "submitbuilttest":
      case "submitbuiltintest": result = submitBuiltInTest_(data); break;
      case "getfinalexam": result = getFinalExam_(data); break;
      case "submitfinalexam": result = submitFinalExam_(data); break;
      case "getgameanswer": result = getGameAnswer_(data); break;
      case "uploadtestimage": result = uploadTestImage_(data); break;
      case "uploadcoursefile": result = uploadCourseFile_(data); break;
      case "startcoursevideoupload": result = startCourseVideoUpload_(data); break;
      case "getcoursevideouploadstatus": result = getCourseVideoUploadStatus_(data); break;
      case "uploadcoursevideochunk": result = uploadCourseVideoChunk_(data); break;
      case "finishcoursevideoupload": result = finishCourseVideoUpload_(data); break;
      case "getcoursevideochunk": result = getCourseVideoChunk_(data); break;
      case "getcoursefile": result = getCourseFile_(data); break;
      case "getwebinars": result = getWebinars_(data); break;
      case "getwebinarattendance": result = getWebinarAttendance_(data); break;
      case "updatewebinarstatus": result = updateWebinarStatus_(data); break;
      case "getpersonalcloudfiles": result = getPersonalCloudFiles_(data); break;
      case "downloadpersonalcloudfile": result = downloadPersonalCloudFile_(data); break;
      case "copyassignmentattachmentstopersonalcloud": result = copyAssignmentAttachmentsToPersonalCloud_(data); break;
      case "getteachercloudstorage": result = getTeacherCloudStorage_(data); break;
      case "backupteachermaterials": result = backupTeacherMaterials_(data); break;
      case "previewteacherrestore": result = previewTeacherRestore_(data); break;
      case "restoreteachermaterials": result = restoreTeacherMaterials_(data); break;
      case "beginteachercloudoauth": result = beginTeacherCloudOAuth_(data); break;
      case "disconnectteachercloudstorage": result = disconnectTeacherCloudStorage_(data); break;
      case "createwebinar": result = createWebinar_(data); break;
      case "joinwebinar": result = joinWebinar_(data); break;
      case "webinarattendance": result = webinarAttendance_(data); break;
      case "uploadexamfile": result = uploadExamFile_(data); break;
      case "getexamfile": result = getExamFile_(data); break;
      case "deleteexamfile": result = deleteExamFile_(data); break;
      case "savecustomcontent": result = saveCustomContent_(data); break;
      case "deletecustomcontent": result = deleteCustomContent_(data); break;
      case "setteachercourses": result = setTeacherCourses_(data); break;
      case "setuserrole": result = setUserRole_(data); break;
      case "admincreateuser": result = adminCreateUser_(data); break;
      case "admindeleteuser": result = adminDeleteUser_(data); break;
      case "setstudentcourses": result = setStudentCourses_(data); break;
      case "createinvite": result = createInvite_(data); break;
      case "getinvites": result = getInvites_(data); break;
      case "deactivateinvite": result = deactivateInvite_(data); break;
      case "getschedule": result = getSchedule_(data); break;
      case "saveschedule": result = saveSchedule_(data); break;
      case "creategameroom": result = createGameRoom_(data); break;
      case "joingameroom": result = joinGameRoom_(data); break;
      case "getgameroom": result = getGameRoom_(data); break;
      case "updategameroom": result = updateGameRoom_(data); break;
      case "sendgameaction": result = sendGameAction_(data); break;
      case "getgameactions": result = getGameActions_(data); break;
      case "createassignment": result = createAssignment_(data); break;
      case "getassignments": result = getAssignments_(data); break;
      case "submitassignment": result = submitAssignment_(data); break;
      case "uploadassignmentattachment": result = uploadAssignmentAttachment_(data); break;
      case "getassignmentattachment": result = getAssignmentAttachment_(data); break;
      case "discardassignmentattachments": result = discardAssignmentAttachments_(data); break;
      case "gradeassignment": result = gradeAssignment_(data); break;
      case "gradewrittenresult": result = gradeWrittenResult_(data); break;
      case "auditlegacymessages": result = auditLegacyMessages_(data); break;
      case "getmessagescontacts": result = getMessageContacts_(data); break;
      case "getmessages": result = getMessages_(data); break;
      case "getsavedmessages": result = getSavedMessages_(data); break;
      case "savesavedmessage": result = saveSavedMessage_(data); break;
      case "deletesavedmessage": result = deleteSavedMessage_(data); break;
      case "savechatmessagefavorite": result = saveChatMessageFavorite_(data); break;
      case "createchatconversation": result = createChatConversation_(data); break;
      case "createdirectchat": result = createDirectChat_(data); break;
      case "getchatconversations": result = getChatConversations_(data); break;
      case "getchatmembers": result = getChatMembers_(data); break;
      case "getchatmessages": result = getChatMessages_(data); break;
      case "searchchatmessages": result = searchChatMessages_(data); break;
      case "sendchatmessage": result = sendChatMessage_(data); break;
      case "uploadchatattachment": result = uploadChatAttachment_(data); break;
      case "getchatattachment": result = getChatAttachment_(data); break;
      case "discardchatattachments": result = discardChatAttachments_(data); break;
      case "editchatmessage": result = editChatMessage_(data); break;
      case "deletechatmessage": result = deleteChatMessage_(data); break;
      case "togglechatreaction": result = toggleChatReaction_(data); break;
      case "pinchatmessage": result = pinChatMessage_(data); break;
      case "addchatmember": result = addChatMember_(data); break;
      case "removechatmember": result = removeChatMember_(data); break;
      case "leavechatconversation": result = leaveChatConversation_(data); break;
      case "markchatread": result = markChatRead_(data); break;
      case "updatechatconversation": result = updateChatConversation_(data); break;
      case "archivechatconversation": result = archiveChatConversation_(data); break;
      case "sendmessage": result = sendMessage_(data); break;
      case "getnotifications": result = getNotifications_(data); break;
      case "marknotificationread": result = markNotificationRead_(data); break;
      case "markallnotificationsread": result = markAllNotificationsRead_(data); break;
      case "leavegameroom": result = leaveGameRoom_(data); break;
      default:
        result = { success: false, error: "Неизвестное действие: " + action };
    }
    console.log("[Portal API timing] action=" + (requestAction || "unknown") + " totalMs=" + (Date.now() - requestStartedAt) + " bridge=" + Boolean(bridge));
    return bridge ? portalBridgeHtml_(result, bridgeNonce) : json_(result);
  } catch (error) {
    console.error("[Portal API failure] action=" + (requestAction || "unknown") + " totalMs=" + (Date.now() - requestStartedAt));
    console.error(error && error.stack ? error.stack : error);
    const failure = { success: false, error: String(error && error.message ? error.message : error) };
    return bridge ? portalBridgeHtml_(failure, bridgeNonce) : json_(failure);
  }
}

function portalBridgeHtml_(value, nonce) {
  const envelope = JSON.stringify({
    channel: "mdk-portal-api",
    nonce: String(nonce || ""),
    result: value
  }).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
  const html = '<!doctype html><html><head><meta charset="utf-8"></head><body><script>' +
    'window.top.postMessage(' + envelope + ', "*");' +
    '</script></body></html>';
  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Spreadsheet and sheets ---------- */

function getSpreadsheet_() {
  const id = CFG.SPREADSHEET_ID || PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  if (!id) {
    throw new Error("Не задан SPREADSHEET_ID. Укажите ID таблицы в CFG.SPREADSHEET_ID.");
  }
  return SpreadsheetApp.openById(id);
}

function ensureSheet_(name) {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);

  const headers = HEADERS[name];
  if (!headers) throw new Error("Неизвестный лист: " + name);

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    return sheet;
  }

  const lastColumn = Math.max(sheet.getLastColumn(), 1);
  const existing = sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(String);
  headers.forEach(function (header) {
    if (existing.indexOf(header) === -1) {
      sheet.getRange(1, sheet.getLastColumn() + 1).setValue(header);
      existing.push(header);
    }
  });
  return sheet;
}

function users_() { return ensureSheet_(CFG.USERS); }
function results_() { return ensureSheet_(CFG.RESULTS); }
// Attempt checks need only Email, TestId and CourseId (columns A, D and M).
// Read A:M once, excluding large submission payloads and audit-only columns.
function resultAttemptRows_() {
  const sheet=results_(),lastRow=sheet.getLastRow();
  return lastRow>1?sheet.getRange(2,1,lastRow-1,13).getValues():[];
}
function content_() { return ensureSheet_(CFG.CONTENT); }
function contentChunks_() { return ensureSheet_("CourseContentChunks"); }

// Google Sheets cells are limited to 50,000 characters. Store large JSON payloads
// as versioned 40k chunks and keep only a small manifest in CourseContent.
function writeCourseContentPayload_(contentId, payloadText) {
  const text = String(payloadText || "{}");
  // Reject malformed content before writing any rows or publishing a manifest.
  try { JSON.parse(text); } catch (error) {
    throw new Error("Не удалось проверить содержимое учебного материала до записи: " + String(error && error.message || error));
  }
  if (text.length <= 44000) return text;

  const version = Utilities.getUuid();
  const chunkSize = 40000;
  const rows = [];
  for (let offset = 0, index = 0; offset < text.length; offset += chunkSize, index++) {
    rows.push([String(contentId), version, index, text.slice(offset, offset + chunkSize), new Date().toISOString()]);
  }

  const chunks = contentChunks_();
  const firstRow = chunks.getLastRow() + 1;
  chunks.getRange(firstRow, 1, rows.length, 5).setValues(rows);

  // Read back and verify the exact version, order and content before returning
  // a manifest. A failed verification must never look like a successful save.
  try {
    const storedRows = chunks.getRange(firstRow, 1, rows.length, 5).getValues();
    let reconstructed = "";
    for (let i = 0; i < rows.length; i++) {
      const expected = rows[i], actual = storedRows[i];
      if (String(actual[0]) !== String(contentId) ||
          String(actual[1]) !== version ||
          Number(actual[2]) !== i ||
          String(actual[3] || "") !== expected[3]) {
        throw new Error("не совпала часть №" + (i + 1));
      }
      reconstructed += String(actual[3] || "");
    }
    if (reconstructed.length !== text.length || reconstructed !== text) {
      throw new Error("длина или содержимое частей после записи не совпадает с исходным текстом");
    }
    JSON.parse(reconstructed);
  } catch (verificationError) {
    try { deleteCourseContentChunks_(contentId, version); } catch (cleanupError) {
      console.warn("Не удалось очистить непроверенные части материала " + contentId + ": " + cleanupError);
    }
    throw new Error("Сервер не подтвердил целостность большого материала. Запись не опубликована; повторите сохранение. " +
      String(verificationError && verificationError.message || verificationError));
  }

  console.log("Course content chunk verification: id=" + contentId +
    ", chars=" + text.length + ", chunks=" + rows.length + ", verified=true");
  return JSON.stringify({__portalChunked: 1, version: version, count: rows.length});
}

function readCourseContentMarker_(contentId) {
  const sheet = content_(), lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  const found = sheet.getRange(2, 1, lastRow - 1, 1).createTextFinder(String(contentId)).matchEntireCell(true).findNext();
  if (!found) return null;
  try {
    const value = JSON.parse(String(sheet.getRange(found.getRow(), 6).getValue() || ""));
    return value && value.__portalChunked === 1 ? value : null;
  } catch (e) { return null; }
}

function diagnoseCourseContent_(data) {
  const user = auth_(data);
  if (String(user.role || "").toLowerCase() !== "admin") throw new Error("Только администратор может запускать диагностику материалов.");
  const contentId = String(data.contentId || "").trim();
  if (!contentId) throw new Error("Не указан contentId.");

  // Search only the ID column first. Reading every CourseContent payload can
  // pull many large JSON cells into Apps Script and exceed the iframe timeout.
  const sheet = content_(), lastRow = sheet.getLastRow();
  if (lastRow < 2) throw new Error("Лист CourseContent пуст.");
  const found = sheet.getRange(2, 1, lastRow - 1, 1)
    .createTextFinder(contentId).matchEntireCell(true).findAll();
  if (found.length !== 1) throw new Error("Ожидалась одна запись CourseContent, найдено: " + found.length);
  const row = sheet.getRange(found[0].getRow(), 1, 1, 8).getValues()[0];
  let marker = {};
  try { marker = JSON.parse(String(row[5] || "{}")); } catch (e) { throw new Error("Не удалось прочитать маркер записи: " + String(e)); }
  if (!marker || marker.__portalChunked !== 1) return {success:true, contentId:contentId, chunked:false, title:String(row[4] || ""), payloadLength:String(row[5] || "").length};

  // Locate matching chunk rows using the ID column, then read only those
  // contiguous ranges instead of every chunk payload in the workbook.
  const chunksSheet = contentChunks_(), chunkLastRow = chunksSheet.getLastRow();
  const chunkMatches = chunkLastRow > 1
    ? chunksSheet.getRange(2, 1, chunkLastRow - 1, 1)
        .createTextFinder(contentId).matchEntireCell(true).findAll()
    : [];
  const chunkRows = chunkMatches.map(function(cell) { return cell.getRow(); }).sort(function(a,b) { return a-b; });
  const chunks = [];
  let blockStart = null, blockEnd = null;
  function flushChunkBlock_() {
    if (blockStart === null) return;
    const block = chunksSheet.getRange(blockStart, 1, blockEnd - blockStart + 1, 5).getValues();
    block.forEach(function(chunk) {
      if (String(chunk[0]) === contentId && String(chunk[1]) === String(marker.version)) chunks.push(chunk);
    });
    blockStart = null;
    blockEnd = null;
  }
  chunkRows.forEach(function(rowNumber) {
    if (blockStart === null) { blockStart = rowNumber; blockEnd = rowNumber; }
    else if (rowNumber === blockEnd + 1) blockEnd = rowNumber;
    else { flushChunkBlock_(); blockStart = rowNumber; blockEnd = rowNumber; }
  });
  flushChunkBlock_();

  chunks.sort(function(a,b) { return Number(a[2]) - Number(b[2]); });
  const indexes = chunks.map(function(chunk) { return Number(chunk[2]); });
  const lengths = chunks.map(function(chunk) { return String(chunk[3] || "").length; });
  const joined = chunks.map(function(chunk) { return String(chunk[3] || ""); }).join("");
  let parseError = "";
  let parsePosition = null;
  try { JSON.parse(joined); } catch (e) {
    parseError = String(e && e.message || e);
    const match = parseError.match(/position (\d+)/i);
    if (match) parsePosition = Number(match[1]);
  }
  let badChunkIndex = null, offsetWithinChunk = null;
  if (parsePosition !== null) {
    let offset = 0;
    for (let i = 0; i < lengths.length; i++) {
      if (parsePosition < offset + lengths[i]) { badChunkIndex = indexes[i]; offsetWithinChunk = parsePosition - offset; break; }
      offset += lengths[i];
    }
  }
  const duplicateIndexes = indexes.filter(function(value, index) { return indexes.indexOf(value) !== index; });
  const missingIndexes = [];
  for (let i = 0; i < Number(marker.count || 0); i++) if (indexes.indexOf(i) === -1) missingIndexes.push(i);
  return {
    success:true, contentId:contentId, courseId:String(row[1] || ""), type:String(row[3] || ""),
    title:String(row[4] || ""), version:String(marker.version || ""), expectedChunks:Number(marker.count || 0),
    actualChunks:chunks.length, totalCharacters:joined.length, indexes:indexes, chunkLengths:lengths,
    duplicateIndexes:duplicateIndexes, missingIndexes:missingIndexes, parseValid:!parseError,
    parseError:parseError, parsePosition:parsePosition, badChunkIndex:badChunkIndex,
    offsetWithinChunk:offsetWithinChunk,
    // Read-only excerpts help an administrator inspect a malformed final chunk
    // without returning the full lesson or changing any stored data.
    headPreview: !parseError ? "" : joined.slice(0, 500),
    tailPreview: !parseError ? "" : joined.slice(-1600),
    finalChunkPreview: !parseError ? "" : String(chunks.length ? chunks[chunks.length - 1][3] : "").slice(-500)
  };
}

function readCourseContentPayload_(contentId, storedValue, chunkIndex) {
  let parsed = {};
  try { parsed = JSON.parse(String(storedValue || "{}")); } catch (e) { return {}; }
  if (!parsed || parsed.__portalChunked !== 1) return parsed;
  let selected = null;
  if (chunkIndex) {
    selected = chunkIndex[String(contentId) + "::" + String(parsed.version)] || [];
  } else {
    const sheet = contentChunks_(), lastRow = sheet.getLastRow();
    if (lastRow < 2) throw new Error("Не найдены части большого учебного материала: " + contentId);
    selected = sheet.getRange(2, 1, lastRow - 1, 4).getValues().filter(function(row) {
      return String(row[0]) === String(contentId) && String(row[1]) === String(parsed.version);
    });
  }
  selected.sort(function(a, b) { return Number(a[2]) - Number(b[2]); });
  if (selected.length !== Number(parsed.count)) throw new Error("Материал сохранён не полностью. Не хватает частей: " + contentId);
  return JSON.parse(selected.map(function(row) { return String(row[3] || ""); }).join(""));
}

function deleteCourseContentChunks_(contentId, versionId) {
  const sheet = contentChunks_(), lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  // Do not call deleteRow once per chunk: that forces Sheets to shift the
  // remaining grid repeatedly and can keep saveCustomContent_ running for minutes.
  // Chunk rows are immutable and versioned, so clear matching contiguous ranges
  // in a few batched operations instead. Empty rows are safe; readers select by
  // ContentId + VersionId and ignore them.
  const rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  const remove = [];
  rows.forEach(function(row, index) {
    if (String(row[0]) === String(contentId) && (!versionId || String(row[1]) === String(versionId))) remove.push(index + 2);
  });
  if (!remove.length) return 0;
  remove.sort(function(a, b) { return a - b; });
  let start = remove[0], previous = remove[0], cleared = 0;
  for (let i = 1; i <= remove.length; i++) {
    const current = remove[i];
    if (current === previous + 1) { previous = current; continue; }
    sheet.getRange(start, 1, previous - start + 1, 5).clearContent();
    cleared += previous - start + 1;
    if (i < remove.length) start = previous = current;
  }
  return cleared;
}

function schedule_() { return ensureSheet_(CFG.SCHEDULE); }
function invites_() { return ensureSheet_(CFG.INVITES); }
function passwordRequests_() { return ensureSheet_(CFG.PASSWORD_REQUESTS); }
function settings_() { return ensureSheet_(CFG.SETTINGS); }
function assignments_() { return ensureSheet_("Assignments"); }
function assignmentSubmissions_() { return ensureSheet_("AssignmentSubmissions"); }
function assignmentSubmissionHistory_() { return ensureSheet_("AssignmentSubmissionHistory"); }
function assignmentFiles_() { return ensureSheet_("AssignmentFiles"); }
function notifications_() { return ensureSheet_("Notifications"); }
function proctorEvents_() { return ensureSheet_("ProctorEvents"); }
function attemptAudit_() { return ensureSheet_("AttemptAudit"); }
function activityLog_() { return ensureSheet_("ActivityLog"); }
function appendAttemptAudit_(record) { const sh=attemptAudit_();sh.appendRow([Utilities.getUuid(),record.EventType||"",record.ActorEmail||"",record.StudentEmail||"",record.StudentName||"",record.Group||"",record.CourseId||"",record.TestId||"",record.TestTitle||"",record.ExtraAttempts===undefined?"":record.ExtraAttempts,record.AttemptNo===undefined?"":record.AttemptNo,record.Grade===undefined?"":record.Grade,record.Score===undefined?"":record.Score,record.MaxScore===undefined?"":record.MaxScore,record.Percent===undefined?"":record.Percent,new Date().toISOString(),record.PreviousGrade===undefined?"":record.PreviousGrade,record.PreviousFeedback||"",record.Feedback||""]); }

function proctorPenalty_(studentEmail,courseId,testId,attemptNo) {
  const sh=proctorEvents_(),lastRow=sh.getLastRow();
  let penalty=0,count=0;
  if(lastRow<=1)return {penaltyPoints:0,violationCount:0};
  // B:G contains identity and attempt scope; M:O contains violation and penalty totals.
  // Avoid loading the potentially large Page, Details and timestamp fields on every assessment request.
  const identityRows=sh.getRange(2,2,lastRow-1,6).getValues();
  const sanctionRows=sh.getRange(2,13,lastRow-1,3).getValues();
  for(let i=0;i<identityRows.length;i++){
    const identity=identityRows[i],sanction=sanctionRows[i];
    if(email_(identity[0])===email_(studentEmail)&&String(identity[3]||"")===String(courseId)&&String(identity[4]||"")===String(testId)&&(!attemptNo||Number(identity[5]||1)===Number(attemptNo))){
      count=Math.max(count,Number(sanction[0])||0);
      penalty=Math.max(penalty,Number(sanction[2])||0);
    }
  }
  return {penaltyPoints:Math.min(30,penalty),violationCount:count};
}
function gradeFromPercent_(percent) { return percent>=90?5:percent>=75?4:percent>=60?3:2; }
function notifyProctorSanction_(student,courseId,testId,attemptNo,violationNo,penaltyPoints,eventType) {
  let sent=0;const sh=users_(),vals=sh.getDataRange().getValues(),m=headerMap_(sh),message="Студент: "+student.name+" ("+student.email+"), группа "+student.group+". Тест: "+testId+", попытка №"+attemptNo+". Зафиксировано нарушений: "+violationNo+". Штраф: -"+penaltyPoints+" процентных пунктов. Последнее событие: "+eventType+". Время отчёта: "+new Date().toISOString()+".";
  vals.slice(1).forEach(function(row){
    const role=String(row[m.Role]||"").toLowerCase(),mail=email_(row[m.Email]);
    if(!mail)return;
    const assigned={email:mail,role:role,courses:String(row[m.Courses]||"")};
    if(role==="admin"||(role==="teacher"&&hasCourseAccess_(assigned,courseId))){
      appendMappedRecord_(notifications_(),{Id:Utilities.getUuid(),RecipientEmail:mail,Type:"warning",Title:"Нарушение правил тестирования",Message:message,CourseId:courseId,RelatedId:testId,CreatedAt:new Date().toISOString()});sent++;
    }
  });
  return sent;
}


/**
 * Запустите вручную один раз после добавления SPREADSHEET_ID.
 * Функция создаёт недостающие листы и заголовки, но не удаляет данные.
 */
function setupPortal() {
  [CFG.USERS, CFG.RESULTS, CFG.CONTENT, "CourseContentChunks", CFG.SCHEDULE, CFG.INVITES, CFG.PASSWORD_REQUESTS, CFG.SETTINGS, CFG.GAME_ROOMS, CFG.GAME_ACTIONS, "Assignments", "AssignmentSubmissions", "AssignmentSubmissionHistory", "AssignmentFiles", "Notifications", "ProctorEvents", "AttemptAudit", "QuestionBank", "ExamFiles", "EnglishVPRBank", "EnglishExamVariantsBank", "EnglishExamAttempts", "ActivityLog", "SavedMessages", "ChatConversations", "ChatMembers", "ChatMessages", "ChatAttachments", "SocialPosts", "SocialComments", "SocialReactions", "MusicTracks", "MusicFavorites", "SocialWorks"].forEach(ensureSheet_);
  const ss = getSpreadsheet_();
  Logger.log("Портал настроен. Таблица: " + ss.getName());
  return "Готово. Созданы/проверены листы Users, Results, CourseContent, Schedule, Invites, PasswordRequests, PortalSettings, Assignments, AssignmentSubmissions, AssignmentSubmissionHistory, AssignmentFiles, Notifications, ProctorEvents, AttemptAudit, QuestionBank, EnglishExamVariantsBank, EnglishExamAttempts, ActivityLog.";
}

/* ---------- Common helpers and authentication ---------- */

function email_(value) {
  return String(value || "").trim().toLowerCase();
}

// Сопоставляет текстовый код курса с числовым значением из Google Sheets,
// не меняя остальные текстовые идентификаторы.
var COURSE_ID_TIME_ZONE_CACHE_ = "";

function sameCourseId_(a, b) {
  const right = String(b === null || b === undefined ? "" : b).trim();

  // Google Sheets may silently convert a course code such as 07.01
  // into a Date object (7 January). Compare it in the spreadsheet timezone.
  if (a instanceof Date && !isNaN(a.getTime()) && /^\d{1,2}\.\d{1,2}$/.test(right)) {
    if (!COURSE_ID_TIME_ZONE_CACHE_) {
      COURSE_ID_TIME_ZONE_CACHE_ = getSpreadsheet_().getSpreadsheetTimeZone();
    }
    if (Utilities.formatDate(a, COURSE_ID_TIME_ZONE_CACHE_, "dd.MM") === right) return true;
  }

  const left = String(a === null || a === undefined ? "" : a).trim();
  if (left === right) return true;
  if (typeof a === "number" && right !== "" && isFinite(Number(right))) return a === Number(right);
  if (typeof b === "number" && left !== "" && isFinite(Number(left))) return Number(left) === b;
  return false;
}

function normalizeCourseId_(value) {
  if (value instanceof Date && !isNaN(value.getTime())) {
    if (!COURSE_ID_TIME_ZONE_CACHE_) {
      COURSE_ID_TIME_ZONE_CACHE_ = getSpreadsheet_().getSpreadsheetTimeZone();
    }
    return Utilities.formatDate(value, COURSE_ID_TIME_ZONE_CACHE_, "dd.MM");
  }
  return String(value === null || value === undefined ? "" : value).trim();
}

// Canonicalize group labels for matching, filters and reports without changing
// existing student records: normalize Unicode, whitespace, dash variants and case.
function normalizeGroupName_(value) {
  return String(value === null || value === undefined ? "" : value)
    .normalize("NFKC")
    .replace(/[‐‑‒–—−]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s*-\s*/g, "-")
    .toLocaleUpperCase("ru-RU");
}

function bytesToHex_(bytes) {
  return bytes.map(function (byte) {
    return ("0" + ((byte + 256) % 256).toString(16)).slice(-2);
  }).join("");
}

function passwordHash_(password, salt) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(salt) + "|" + String(password),
    Utilities.Charset.UTF_8
  );
  return bytesToHex_(digest);
}

function legacyPasswordHash_(password) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    CFG.LEGACY_SALT + String(password || ""),
    Utilities.Charset.UTF_8
  );
  return bytesToHex_(digest);
}

function headerMap_(sheet) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
  const map = {};
  headers.forEach(function (header, index) { map[header] = index; });
  return map;
}

function appendMappedRecord_(sheet, record) {
  const map = headerMap_(sheet), width = sheet.getLastColumn();
  const row = new Array(width).fill("");
  Object.keys(record || {}).forEach(function (key) {
    if (map[key] !== undefined) row[map[key]] = record[key];
  });
  sheet.appendRow(row);
}

function updateMappedRecord_(sheet, rowNumber, record) {
  const map = headerMap_(sheet), width = sheet.getLastColumn();
  const row = sheet.getRange(rowNumber, 1, 1, width).getValues()[0];
  Object.keys(record || {}).forEach(function (key) {
    if (map[key] !== undefined) row[map[key]] = record[key];
  });
  sheet.getRange(rowNumber, 1, 1, width).setValues([row]);
}

function userByEmail_(email) {
  const sheet=users_(),lastRow=sheet.getLastRow(),lastColumn=sheet.getLastColumn(),target=email_(email);
  if(!target||lastRow<2||lastColumn<1)return null;
  const headers=sheet.getRange(1,1,1,lastColumn).getValues()[0].map(String),index={};
  headers.forEach(function(header,i){index[header]=i;});
  if(index.Email===undefined)return null;
  // Search only the Email column; do not download every student's large Payload on each authenticated API call.
  const found=sheet.getRange(2,index.Email+1,lastRow-1,1).createTextFinder(target).matchEntireCell(true).matchCase(false).findNext();
  if(!found)return null;
  const rowNumber=found.getRow(),row=sheet.getRange(rowNumber,1,1,lastColumn).getValues()[0];
  return {
    row:rowNumber,
    email:target,
    passwordHash:String(row[index.PasswordHash]||""),
    passwordSalt:String(row[index.PasswordSalt]||""),
    loginChangedAt:index.LoginChangedAt!==undefined?String(row[index.LoginChangedAt]||""):"",
    passwordChangedAt:index.PasswordChangedAt!==undefined?String(row[index.PasswordChangedAt]||""):"",
    name:String(row[index.Name]||""),
    group:normalizeGroupName_(row[index.Group]),
    role:String(row[index.Role]||"student").toLowerCase(),
    courses:String(row[index.Courses]||""),
    payload:String(row[index.Payload]||"")
  };
}

function writeUserFields_(user, fields) {
  const sheet = users_();
  const map = headerMap_(sheet);
  const row = sheet.getRange(user.row, 1, 1, sheet.getLastColumn()).getValues()[0];
  Object.keys(fields).forEach(function (key) {
    if (map[key] !== undefined) row[map[key]] = fields[key];
  });
  sheet.getRange(user.row, 1, 1, row.length).setValues([row]);
}

function createSession_(user) {
  const token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, "");
  const key = CFG.SESSION_PREFIX + token;
  const expiresAt = Date.now() + CFG.SESSION_TTL * 1000;
  // Do not enumerate the entire ScriptProperties store during login.
  // getProperties() plus one deleteProperty() per expired session made sign-in
  // progressively slower as sessions accumulated, sometimes exceeding the
  // browser's 30-second iframe response timeout.
  PropertiesService.getScriptProperties().setProperty(key, JSON.stringify({
    email: email_(user.email),
    expiresAt: expiresAt
  }));
  return token;
}

// Run from a daily time trigger (installed by installPortalSessionCleanupTrigger_)
// rather than during a user's login. This keeps login latency independent of
// the number of historical session properties.
function cleanupExpiredPortalSessions_() {
  const properties = PropertiesService.getScriptProperties();
  const all = properties.getProperties();
  const now = Date.now();
  let removed = 0;
  Object.keys(all).forEach(function(propertyKey) {
    if (propertyKey.indexOf(CFG.SESSION_PREFIX) !== 0) return;
    let expired = false;
    try {
      const saved = JSON.parse(all[propertyKey]);
      expired = !saved || !saved.expiresAt || Number(saved.expiresAt) <= now;
    } catch (e) {
      expired = true;
    }
    if (expired) {
      properties.deleteProperty(propertyKey);
      removed++;
    }
  });
  console.log("Portal session cleanup: removed " + removed + " expired entries.");
  return removed;
}

function installPortalSessionCleanupTrigger_() {
  const handler = "cleanupExpiredPortalSessions_";
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === handler) ScriptApp.deleteTrigger(trigger);
  });
  ScriptApp.newTrigger(handler).timeBased().everyDays(1).atHour(3).create();
  return {success:true, message:"Ежедневная очистка просроченных сессий установлена."};
}

function auth_(data) {
  const token = String(data.token || "");
  if (!token) throw new Error("Требуется авторизация. Войдите в портал заново.");

  const key = CFG.SESSION_PREFIX + token;
  const properties = PropertiesService.getScriptProperties();
  const raw = properties.getProperty(key);
  let email = "";
  if (raw) {
    try {
      const saved = JSON.parse(raw);
      if (saved && saved.email && Number(saved.expiresAt) > Date.now()) {
        email = email_(saved.email);
      } else {
        properties.deleteProperty(key);
      }
    } catch (e) {
      // Поддерживаем сессии, созданные старой версией скрипта, до их истечения.
      email = email_(raw);
    }
  }
  // Совместимость с токенами, выданными до обновления Code.gs.
  if (!email) email = email_(CacheService.getScriptCache().get(key) || "");
  if (!email) throw new Error("Сессия истекла. Войдите в портал заново.");

  const user = userByEmail_(email);
  if (!user) throw new Error("Пользователь не найден.");
  return user;
}

function admin_(data) {
  const user = auth_(data);
  if (user.role !== "admin") throw new Error("Операция доступна только администратору.");
  return user;
}

function hasCourseAccess_(user, courseId) {
  if (user.role === "admin") return true;
  if (user.role !== "teacher" && user.role !== "student") return false;
  const assigned = String(user.courses || "").split(",").map(function (id) { return id.trim(); }).filter(Boolean);
  const requested = String(courseId || "").trim();
  // Legacy/general English enrollment grants access to both English tracks.
  // Keep this fallback symmetric for teachers and students so ENB/ENT journals,
  // assignments and protected assessments use the same authorization rule.
  if ((requested === "ENB" || requested === "ENT") && assigned.indexOf("EN") !== -1) return true;
  return assigned.indexOf(requested) !== -1;
}

function editor_(data, courseId) {
  const user = auth_(data);
  if (user.role !== "admin" && !(user.role === "teacher" && hasCourseAccess_(user, courseId))) {
    throw new Error("У вас нет прав редактировать эту дисциплину.");
  }
  return user;
}

/* ---------- Registration and login ---------- */

function register_(data) {
  const email = email_(data.email);
  const password = String(data.password || "");
  const surname = String(data.surname || "").trim().replace(/\s+/g, " ");
  const firstName = String(data.firstName || "").trim().replace(/\s+/g, " ");
  const fullName = [surname, firstName].filter(Boolean).join(" ");
  const group = normalizeGroupName_(data.group);
  const inviteCode = String(data.invite || data.inviteCode || "").trim();
  if (!surname || !firstName) return { success: false, error: "Укажите фамилию и имя. Оба поля обязательны." };
  if (!group) return { success: false, error: "Укажите учебную группу." };
  if (!email || email.indexOf("@") < 1) return { success: false, error: "Укажите корректный email." };
  if (password.length < 8) return { success: false, error: "Пароль должен содержать не менее 8 символов." };

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (userByEmail_(email)) return { success: false, error: "Пользователь с таким email уже зарегистрирован." };
    const invite = inviteCode ? findInvite_(inviteCode) : null;
    if (inviteCode && (!invite || !invite.active || invite.uses >= invite.maxUses || new Date(invite.expiresAt).getTime() < Date.now())) return { success:false, error:"Приглашение недействительно, истекло или уже использовано." };
    if (!inviteCode) {
      const all=users_().getDataRange().getValues(), um=headerMap_(users_());
      const adminExists=all.slice(1).some(function(row){return String(row[um.Role]||"").toLowerCase()==="admin";});
      if(adminExists)return {success:false,error:"Для регистрации необходима ссылка или код приглашения преподавателя."};
    }
    const salt = Utilities.getUuid() + Utilities.getUuid();
    const sheet = users_();
    const map = headerMap_(sheet);
    const row = new Array(sheet.getLastColumn()).fill("");
    const values = {
      Email: email,
      PasswordHash: passwordHash_(password, salt),
      Name: fullName,
      Group: group,
      Role: "student",
      UpdatedAt: new Date().toISOString(),
      Courses: invite ? invite.courses.join(",") : "",
      Payload: "",
      PasswordSalt: salt
    };
    Object.keys(values).forEach(function (key) {
      if (map[key] !== undefined) row[map[key]] = values[key];
    });
    sheet.appendRow(row);
    if(invite) invites_().getRange(invite.row, 7).setValue(invite.uses + 1);
    return { success: true, courses: invite ? invite.courses : [] };
  } finally { lock.releaseLock(); }
}

function findInvite_(code) {
  const sh=invites_(), vals=sh.getDataRange().getValues(), m=headerMap_(sh);
  for(let i=1;i<vals.length;i++) if(String(vals[i][m.Code]||"")===String(code)) return {row:i+1,courses:String(vals[i][m.Courses]||"").split(",").filter(Boolean),expiresAt:vals[i][m.ExpiresAt],maxUses:Number(vals[i][m.MaxUses])||1,uses:Number(vals[i][m.Uses])||0,active:String(vals[i][m.Active]).toLowerCase()!=="false"};
  return null;
}

function login_(data) {
  const loginStartedAt = Date.now();
  let loginStageAt = loginStartedAt;
  const loginTiming = function(stage) {
    const now = Date.now();
    console.log("[Portal login timing] " + stage + " stageMs=" + (now - loginStageAt) + " elapsedMs=" + (now - loginStartedAt));
    loginStageAt = now;
  };
  const email = email_(data.email);
  const password = String(data.password || "");
  if (!email || !password) return { success: false, error: "Введите email и пароль." };

  const cache = CacheService.getScriptCache();
  const attemptKey = "login_attempts:" + bytesToHex_(Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256, email, Utilities.Charset.UTF_8
  ));
  const attempts = Number(cache.get(attemptKey) || 0);
  if (attempts >= 8) return { success: false, error: "Слишком много попыток. Подождите 15 минут и попробуйте снова." };

  const user = userByEmail_(email);
  loginTiming("user_lookup");
  let valid = false;
  if (user) {
    valid = user.passwordSalt
      ? user.passwordHash === passwordHash_(password, user.passwordSalt)
      : user.passwordHash === legacyPasswordHash_(password);

    // Перевод старых аккаунтов на индивидуальную соль при первом успешном входе.
    if (valid && !user.passwordSalt) {
      const salt = Utilities.getUuid() + Utilities.getUuid();
      writeUserFields_(user, {
        PasswordSalt: salt,
        PasswordHash: passwordHash_(password, salt),
        UpdatedAt: new Date().toISOString()
      });
    }
  }

  loginTiming("password_check");
  if (!valid) {
    cache.put(attemptKey, String(attempts + 1), 900);
    return { success: false, error: "Неверный email или пароль." };
  }

  cache.remove(attemptKey);
  // Возвращаем только безопасные поля оформления из собственного payload пользователя.
  let savedPayload = {};
  try { savedPayload = JSON.parse(user.payload || "{}"); } catch (e) {}
  const profile = {
    gcodeProgress: savedPayload.gcodeProgress && typeof savedPayload.gcodeProgress === "object" ? savedPayload.gcodeProgress : null,
    xp: Number(savedPayload.xp) || 0,
    activeCourseId: String(savedPayload.activeCourseId || ""),
    results: safeStudentProgressResults_(savedPayload.results),
    unlockedAchievements: Array.isArray(savedPayload.unlockedAchievements) ? savedPayload.unlockedAchievements : [],
    avatar: savedPayload.avatar || null,
    avatarEmoji: savedPayload.avatarEmoji || null,
    avatarEffect: savedPayload.avatarEffect || null,
    nickname: savedPayload.nickname || null,
    purchasedThemes: Array.isArray(savedPayload.purchasedThemes) ? savedPayload.purchasedThemes : [],
    purchasedTextEffects: Array.isArray(savedPayload.purchasedTextEffects) ? savedPayload.purchasedTextEffects : [],
    activeTextEffect: savedPayload.activeTextEffect || "none",
    purchasedBgEffects: Array.isArray(savedPayload.purchasedBgEffects) ? savedPayload.purchasedBgEffects : [],
    activeBgEffect: savedPayload.activeBgEffect || "none",
    purchasedCardEffects: Array.isArray(savedPayload.purchasedCardEffects) ? savedPayload.purchasedCardEffects : [],
    activeCardEffect: savedPayload.activeCardEffect || "none"
  };
  loginTiming("profile_build");
  const sessionToken = createSession_(user);
  loginTiming("session_create");
  console.log("[Portal login timing] complete elapsedMs=" + (Date.now() - loginStartedAt));
  return {
    success: true,
    email: user.email,
    name: user.name,
    group: user.group,
    role: user.role,
    courses: user.courses ? user.courses.split(",").filter(Boolean) : [],
    profile: profile,
    token: sessionToken
  };
}

/* ---------- Student profile and test results ---------- */

// Legacy profile grades are browser-writable payload data, not an authoritative
// assessment record. Only rows in the protected Results sheet may contribute grades.
function isTrustedLegacyGrade_(record) {
  return false;
}
function safeStudentProgressResults_(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const safe = {};
  Object.keys(value).forEach(function(key) {
    const item = value[key];
    if (item && typeof item === "object" && (item.grade != null || item.score != null || item.percent != null)) return;
    safe[key] = item;
  });
  return safe;
}


function protectedQuestionBankMap_() {
  const cache=CacheService.getScriptCache(),cacheKey="protectedQuestionBankMap:v1",cached=cache.get(cacheKey);
  if(cached){try{return JSON.parse(cached);}catch(e){}}
  const sh=questionBank_(),values=sh.getDataRange().getValues(),m=headerMap_(sh),map={};
  values.slice(1).forEach(function(row){
    const courseId=String(row[m.CourseId]||""),bankId=String(row[m.BankId]||"");
    if(!courseId||!bankId)return;
    if(!map[courseId])map[courseId]={};
    map[courseId][bankId]=true;
  });
  try{cache.put(cacheKey,JSON.stringify(map),600);}catch(e){}
  return map;
}
function isProtectedAssessment_(testId,courseId,bankMap) {
  const id=String(testId||""),map=bankMap||{};
  if(id.indexOf("__final__")===0||id.indexOf("custom_")===0||/^english_vpr_/.test(id)||/^english_semester_/.test(id))return true;
  function protectedFor(cid) {
    const banks=map[cid]||{};
    if(id.indexOf("test_")===0){
      const topic=id.slice(5);
      return !!(banks["topic_"+topic]||banks["hard_"+topic]);
    }
    const self=id.match(/^self_(.+)_\d+$/);
    if(self)return !!(banks[id]||banks["topic_"+self[1]]);
    return false;
  }
  if(courseId)return protectedFor(String(courseId));
  return Object.keys(map).some(protectedFor);
}
function saveStudent_(data) {
  const current = auth_(data);
  const targetEmail = email_(data.email || current.email);
  if (targetEmail !== current.email) {
    const targetCheck = userByEmail_(targetEmail);
    if (current.role !== "admin" && !(current.role === "teacher" && targetCheck && targetCheck.role === "student" && targetCheck.courses.split(",").some(function(id){ return hasCourseAccess_(current,id); }))) throw new Error("Нельзя изменять данные этого пользователя.");
  }

  const target = userByEmail_(targetEmail);
  if (!target) throw new Error("Пользователь не найден.");

  const fields = { UpdatedAt: new Date().toISOString() };
  if (data.name !== undefined) fields.Name = String(data.name).trim().replace(/\s+/g, " ");
  if (data.group !== undefined) {
    const requestedGroup = normalizeGroupName_(data.group);
    const existingGroup = normalizeGroupName_(target.group);
    if (current.role !== "admin" && requestedGroup !== existingGroup) {
      throw new Error("Изменять учебную группу может только администратор.");
    }
    if (current.role === "admin" && target.role === "student" && !requestedGroup) {
      throw new Error("Для студента учебная группа обязательна.");
    }
    fields.Group = requestedGroup;
  }
  if (data.payload !== undefined) {
    const incoming = typeof data.payload === "string" ? (function(){try{return JSON.parse(data.payload||"{}");}catch(e){return {};}})() : (data.payload || {});
    if (current.role === "teacher") {
      let existing = {};
      try { existing = JSON.parse(target.payload || "{}"); } catch (e) { existing = {}; }
      existing.manualGrades = incoming.manualGrades || existing.manualGrades || {};
      fields.Payload = JSON.stringify(existing);
    } else if (current.role === "student") {
      const payload = incoming && typeof incoming === "object" ? incoming : {};
      // Оценки из журнала — серверные данные преподавателя. Синхронизация
      // локального состояния студента не должна их затирать или подменять.
      let existingPayload={};
      try { existingPayload=JSON.parse(target.payload||"{}"); } catch(e) {}
      if(existingPayload.manualGrades && typeof existingPayload.manualGrades==="object") payload.manualGrades=existingPayload.manualGrades;
      else delete payload.manualGrades;
      if (payload.results && typeof payload.results === "object" && !Array.isArray(payload.results)) {
        const bankMap=protectedQuestionBankMap_();
        Object.keys(payload.results).forEach(function(testId){
          const record=payload.results[testId];
          // Student profile sync may carry local completion markers, never grades or scores.
          if (isProtectedAssessment_(testId,String(record&&record.courseId||""),bankMap) ||
              (record && typeof record === "object" && (record.grade != null || record.score != null || record.percent != null))) {
            delete payload.results[testId];
          }
        });
      }
      fields.Payload = JSON.stringify(payload);
    } else {
      fields.Payload = typeof data.payload === "string" ? data.payload : JSON.stringify(data.payload || {});
    }
  }
  writeUserFields_(target, fields);
  return { success: true };
}

function getStudents_(data) {
  const user = auth_(data);
  if (user.role !== "admin" && user.role !== "teacher") throw new Error("Недостаточно прав.");

  const sheet = users_();
  const values = sheet.getDataRange().getValues();
  const map = headerMap_(sheet);
  const students = values.slice(1).filter(function (row) {
    if (!row[map.Email]) return false;
    // Администратору нужны все записи, включая преподавателей, для управления доступом.
    // Преподаватель получает только обучающихся, имеющих хотя бы одну общую дисциплину.
    return user.role === "admin" || String(row[map.Role]).toLowerCase() === "student";
  }).map(function (row) {
    const enrolled = String(row[map.Courses] || "").split(",").map(function(id){ return id.trim(); }).filter(Boolean);
    const visibleCourses = enrolled.filter(function(id) {
      return user.role === "admin" || hasCourseAccess_(user,id) ||
        (id === "EN" && (hasCourseAccess_(user,"ENB") || hasCourseAccess_(user,"ENT")));
    });
    let payload = {};
    try { payload = JSON.parse(row[map.Payload] || "{}"); } catch(e) {}
    return {
      email: row[map.Email],
      name: row[map.Name],
      group: normalizeGroupName_(row[map.Group]),
      role: row[map.Role],
      courses: visibleCourses,
      payload: user.role === "admin" ? String(row[map.Payload] || "") :
        JSON.stringify({manualGrades:payload.manualGrades||{},xp:Number(payload.xp)||0,avatar:payload.avatar||null,avatarEmoji:payload.avatarEmoji||null,avatarEffect:payload.avatarEffect||null})
    };
  }).filter(function(student) {
    return user.role === "admin" || student.courses.length > 0;
  });
  return { success: true, students: students };
}

function saveResult_(data, serverVerifiedEnglishVpr) {
  const user = auth_(data);
  const email = email_(data.email || user.email);
  if (email !== user.email && user.role !== "admin") {
    throw new Error("Нельзя отправлять результат за другого пользователя.");
  }

  const courseId = String(data.courseId || "");
  if (user.role === "student" && (!courseId || !hasCourseAccess_(user,courseId))) throw new Error("У вас нет доступа к этой дисциплине.");
  const testId = String(data.testId || "test");
  if (user.role === "student" && serverVerifiedEnglishVpr !== true && !/^(prac_|written_self_)/.test(testId)) {
    throw new Error("Результат студента должен отправляться через защищённый маршрут проверки или как письменный ответ без оценки.");
  }
  // Written submissions are ungraded until a teacher reviews them.
  // Never trust a grade/score/percent supplied by a student for these IDs.
  if (user.role === "student" && /^(prac_|written_self_)/.test(testId)) {
    const submittedGrade = Number(data.grade == null || data.grade === "" ? 0 : data.grade);
    const submittedScore = Number(data.score == null || data.score === "" ? 0 : data.score);
    const submittedPercent = Number(data.percent == null || data.percent === "" ? 0 : data.percent);
    if (submittedGrade !== 0 || submittedScore !== 0 || submittedPercent !== 0) {
      throw new Error("Письменная работа принимается без оценки. Оценку выставляет преподаватель после проверки.");
    }
  }
  if (user.role === "student" && testId.indexOf("custom_") === 0) throw new Error("Результаты дополнительных тестов принимаются только через серверную проверку.");
  // Assessment namespaces are never accepted through the generic browser
  // result endpoint. They must use their dedicated server-issued attempt flows.
  // Do not make this conditional on a bank currently existing: otherwise a
  // forged request could create a trusted-looking grade before import.
  if (user.role === "student" && /^english_vpr_/.test(testId) && serverVerifiedEnglishVpr !== true) {
    throw new Error("Результат английского ВПР принимается только через серверную проверку ответов.");
  }
  if (user.role === "student" && /^english_semester_/.test(testId)) {
    throw new Error("Результат семестровой контрольной принимается только через серверную проверку ответов.");
  }
  if (user.role === "student" && /^english_/.test(testId)) {
    throw new Error("Контрольные работы английского принимаются только через защищённую серверную проверку.");
  }
  const assessment=user.role==="student"&&(/^test_/.test(testId)||/^__final__/.test(testId)||/^self_.+_\d+$/.test(testId)||/^english_/.test(testId));
  if (user.role === "student" && /^__final__/.test(testId)) {
    throw new Error("Итоговый экзамен должен отправляться через защищённую серверную проверку.");
  }
  if (user.role === "student" && /^test_/.test(testId)) {
    throw new Error("Встроенные тесты должны отправляться через защищённую серверную проверку.");
  }
  // All numbered self-work test IDs are assessment attempts, even before
  // their bank is imported. Written answers use the separate written_self_ namespace.
  if (user.role === "student" && /^self_.+_\d+$/.test(testId)) {
    throw new Error("Самостоятельные тесты должны отправляться через защищённую серверную проверку.");
  }
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const sheet=results_(),values=resultAttemptRows_();
    const matchingRows=values.filter(function(row){return email_(row[0])===email&&String(row[3])===testId&&sameCourseId_(row[12]||courseId,courseId);});
    const prior=matchingRows.length;
    // A pending written submission is immutable until the teacher reviews it.
    // This prevents double-clicks/retries from creating duplicate journal entries.
    if(user.role==="student" && /^(prac_|written_self_)/.test(testId) && matchingRows.length) {
      const latest=matchingRows[matchingRows.length-1];
      if(Number(latest[5])===0) {
        throw new Error("Работа уже отправлена и ожидает проверки преподавателя.");
      }
      if(Number(latest[5])>2) {
        throw new Error("Работа уже проверена и зачтена. Повторная отправка не требуется.");
      }
    }
    if(assessment){
      const raw=settingValue_("testAttempts:"+email+":"+courseId+":"+testId);
      const limit=raw===""?1:1+Math.max(0,Number(raw)||0);
      if(prior>=limit)throw new Error("Работа уже завершена ("+prior+" из "+limit+"). Повторное прохождение закрыто. Если нужна дополнительная попытка, обратитесь к преподавателю.");
    }
    const attempts=prior+1;
    const rawGrade=data.grade===undefined||data.grade===null||data.grade===""?0:Math.max(0,Math.min(5,Number(data.grade)||0));
    const rawScore=Number(data.score)||0,maxScore=Number(data.maxScore)||0,rawPercent=Math.max(0,Math.min(100,Number(data.percent)||0)),title=String(data.testTitle||testId);
    const policy=assessment?proctorPenalty_(email,courseId,testId,attempts):{penaltyPoints:0,violationCount:0};
    const percent=Math.max(0,rawPercent-policy.penaltyPoints),grade=assessment?gradeFromPercent_(percent):rawGrade,score=maxScore?Math.round(maxScore*percent)/100:Math.max(0,rawScore);
    appendMappedRecord_(sheet,{Email:email,Name:String(data.name||user.name),Group:String(data.group||user.group),TestId:testId,TestTitle:title,Grade:grade,Score:score,MaxScore:maxScore,Percent:percent,TimeSpent:Math.max(0,Number(data.timeSpent)||0),Attempts:attempts,FinishedAt:new Date().toISOString(),CourseId:courseId,Submission:String(data.payload||"").slice(0,10000),PenaltyPoints:policy.penaltyPoints,ViolationCount:policy.violationCount});
    appendAttemptAudit_({EventType:"attempt_submitted",ActorEmail:user.email,StudentEmail:email,StudentName:user.name,Group:user.group,CourseId:courseId,TestId:testId,TestTitle:title,AttemptNo:attempts,Grade:grade,Score:score,MaxScore:maxScore,Percent:percent});
    if(user.role==="student" && /^(prac_|self_|written_self_)/.test(testId) && String(data.payload||"").trim()) {
      notifyCourseStaff_(courseId,"written_submission","Новая письменная работа на проверку",
        user.name+" ("+user.group+") отправил(а) письменную работу: "+title+". Откройте журнал результатов по дисциплине для проверки.",testId);
    }
    return {success:true,attempts:attempts,grade:grade,percent:percent,penaltyPoints:policy.penaltyPoints,violationCount:policy.violationCount};
  } finally {lock.releaseLock();}
}




/**
 * Преподавательская запись оценки за лабораторную работу.
 * Разрешена только для MET и только студенту, которому назначен этот курс.
 */
function saveTeacherResult_(data) {
  const teacher=auth_(data);
  if(teacher.role!=="teacher"&&teacher.role!=="admin") throw new Error("Выставлять оценки может только преподаватель.");
  const courseId=String(data.courseId||"").trim();
  if(courseId!=="MET") throw new Error("Этот метод предназначен для журнала метрологии.");
  editor_(data,courseId);
  const studentEmail=email_(data.email),student=userByEmail_(studentEmail);
  if(!student||student.role!=="student"||!hasCourseAccess_(student,courseId)) throw new Error("Студент не обучается по дисциплине «Метрология».");
  const grade=Number(data.grade),date=String(data.date||"").trim(),testId=String(data.testId||"").trim();
  const title=String(data.testTitle||"Лабораторная работа").trim().slice(0,180);
  const feedback=String(data.feedback||"").trim().slice(0,3000);
  if(!isFinite(grade)||grade<2||grade>5) throw new Error("Оценка должна быть от 2 до 5.");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Укажите корректную дату работы.");
  const dateParts=date.split("-").map(Number),checkDate=new Date(Date.UTC(dateParts[0],dateParts[1]-1,dateParts[2]));
  if(checkDate.getUTCFullYear()!==dateParts[0]||checkDate.getUTCMonth()!==dateParts[1]-1||checkDate.getUTCDate()!==dateParts[2]) throw new Error("Указана некорректная дата работы.");
  if(!/^metrology_[A-Za-z0-9_-]{1,120}$/.test(testId)) throw new Error("Некорректный идентификатор лабораторной работы.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const now=new Date().toISOString(),submission="Лабораторная работа: "+title+"; дата: "+date;
    const sheet=results_(),values=sheet.getDataRange().getValues();
    let existingRow=-1;
    for(let i=values.length-1;i>=1;i--){
      if(email_(values[i][0])===student.email&&String(values[i][3]||"")===testId&&sameCourseId_(values[i][12]||courseId,courseId)){existingRow=i+1;break;}
    }
    const record={Email:student.email,Name:student.name,Group:student.group,TestId:testId,TestTitle:title+" ("+date+")",Grade:grade,Score:grade,MaxScore:5,Percent:grade*20,Attempts:1,FinishedAt:now,CourseId:courseId,Submission:submission,Feedback:feedback,ReviewedBy:teacher.email,ReviewedAt:now};
    if(existingRow>0)updateMappedRecord_(sheet,existingRow,record);else appendMappedRecord_(sheet,record);
    appendAttemptAudit_({EventType:"teacher_grade_entered",ActorEmail:teacher.email,StudentEmail:student.email,StudentName:student.name,Group:student.group,CourseId:courseId,TestId:testId,TestTitle:title,Grade:grade,Score:grade,MaxScore:5,Percent:grade*20});
  } finally {lock.releaseLock();}
  createNotification_(student.email,"grade","Оценка за лабораторную работу","Преподаватель выставил оценку "+grade+"/5 за работу «"+title+"»."+(feedback?" Добавлен комментарий.":""),courseId,testId);
  return {success:true,grade:grade};
}


function saveManualGrade_(data) {
  const teacher=auth_(data);
  if(teacher.role!=="teacher"&&teacher.role!=="admin") throw new Error("Выставлять оценки может только преподаватель.");
  const courseId=normalizeCourseId_(data.courseId||"");
  if(!courseId||CFG.COURSES.indexOf(courseId)<0) throw new Error("Выберите дисциплину.");
  editor_(data,courseId);
  const studentEmail=email_(data.email),student=userByEmail_(studentEmail);
  if(!student||student.role!=="student"||!hasCourseAccess_(student,courseId)) throw new Error("Студент не обучается по выбранной дисциплине.");
  const title=String(data.testTitle||"").trim().slice(0,180);
  const grade=Number(data.grade),date=String(data.date||"").trim(),feedback=String(data.feedback||"").trim().slice(0,3000);
  if(!title) throw new Error("Укажите название работы.");
  if(!isFinite(grade)||grade<2||grade>5) throw new Error("Оценка должна быть от 2 до 5.");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Укажите корректную дату работы.");
  const parts=date.split("-").map(Number),check=new Date(Date.UTC(parts[0],parts[1]-1,parts[2]));
  if(check.getUTCFullYear()!==parts[0]||check.getUTCMonth()!==parts[1]-1||check.getUTCDate()!==parts[2]) throw new Error("Указана некорректная дата работы.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  let testId="";
  try {
    const authorizedTeacher=editor_(data,courseId);
    const currentStudent=userByEmail_(studentEmail);
    if(!currentStudent||currentStudent.role!=="student"||!hasCourseAccess_(currentStudent,courseId)) throw new Error("Студент больше не обучается по выбранной дисциплине.");
    // One manual grade per student/course/date/title: editing it updates the same
    // authoritative Results row instead of inflating the student's average.
    testId="manual_"+Utilities.base64EncodeWebSafe(courseId+"|"+currentStudent.email+"|"+date+"|"+title).replace(/=+$/,"").slice(0,100);
    const finishedAt=new Date(date+"T12:00:00.000Z").toISOString();
    const resultSheet=results_(),resultRows=resultSheet.getDataRange().getValues();
    let existingRow=-1;
    for(let i=resultRows.length-1;i>=1;i--){
      if(email_(resultRows[i][0])===currentStudent.email&&String(resultRows[i][3]||"")===testId&&sameCourseId_(resultRows[i][12]||courseId,courseId)){existingRow=i+1;break;}
    }
    const record={
      Email:currentStudent.email,Name:currentStudent.name,Group:currentStudent.group,
      TestId:testId,TestTitle:title,Grade:grade,Score:grade,MaxScore:5,Percent:grade*20,
      TimeSpent:0,Attempts:1,FinishedAt:finishedAt,CourseId:courseId,
      Submission:"",Feedback:feedback,ReviewedBy:authorizedTeacher.email,ReviewedAt:new Date().toISOString()
    };
    if(existingRow>0)updateMappedRecord_(resultSheet,existingRow,record);
    else appendMappedRecord_(resultSheet,record);
    appendAttemptAudit_({EventType:"manual_grade_entered",ActorEmail:authorizedTeacher.email,StudentEmail:currentStudent.email,StudentName:currentStudent.name,Group:currentStudent.group,CourseId:courseId,TestId:testId,TestTitle:title,Grade:grade,Score:grade,MaxScore:5,Percent:grade*20});
  } finally {lock.releaseLock();}
  createNotification_(student.email,"grade","Новая оценка","Преподаватель выставил оценку "+grade+"/5 за работу «"+title+"».",courseId,testId);
  return {success:true,grade:grade,testId:testId};
}


function gradeWrittenResult_(data) {
  const teacher=auth_(data);
  if(teacher.role!=="teacher"&&teacher.role!=="admin") throw new Error("Проверять письменные работы может только преподаватель.");
  const studentEmail=email_(data.email),courseId=String(data.courseId||""),testId=String(data.testId||"");
  const grade=Number(data.grade),feedback=String(data.feedback||"").slice(0,4000);
  if(!studentEmail||!courseId||!testId||!/^(prac_|self_|written_self_)/.test(testId)) throw new Error("Не выбрана письменная работа.");
  if(!isFinite(grade)||grade<2||grade>5) throw new Error("Оценка должна быть от 2 до 5.");
  const student=userByEmail_(studentEmail);
  if(!student||student.role!=="student"||!hasCourseAccess_(student,courseId)) throw new Error("Студент не обучается по этой дисциплине.");
  editor_(data,courseId);
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const sh=results_(),rows=sh.getDataRange().getValues();
    let rowIndex=-1;
    for(let i=rows.length-1;i>=1;i--) {
      if(email_(rows[i][0])===studentEmail&&String(rows[i][3]||"")===testId&&sameCourseId_(rows[i][12]||courseId,courseId)){rowIndex=i+1;break;}
    }
    if(rowIndex<0) throw new Error("Отправленная работа не найдена.");
    const currentRow=rows[rowIndex-1], currentGrade=Number(currentRow[5])||0, currentFeedback=String(currentRow[16]||"");
    const isRegrade=currentGrade>=2&&currentGrade<=5;
    if(isRegrade&&!(teacher.role==="admin"&&data.regrade===true)) {
      throw new Error("Работа уже проверена. Повторное выставление оценки доступно только администратору с явным подтверждением.");
    }
    updateMappedRecord_(sh,rowIndex,{Grade:grade,Percent:grade*20,Feedback:feedback,ReviewedBy:teacher.email,ReviewedAt:new Date().toISOString()});
    appendAttemptAudit_({EventType:isRegrade?"written_regraded":"written_graded",ActorEmail:teacher.email,StudentEmail:studentEmail,StudentName:student.name,Group:student.group,CourseId:courseId,TestId:testId,TestTitle:String(currentRow[4]||testId),Grade:grade,Percent:grade*20,PreviousGrade:isRegrade?currentGrade:"",PreviousFeedback:isRegrade?currentFeedback:"",Feedback:feedback});
  } finally {lock.releaseLock();}
  createNotification_(studentEmail,"grade","Письменная работа проверена","По работе «"+testId+"» выставлена оценка: "+grade+"/5."+(feedback?" Комментарий преподавателя добавлен.":""),courseId,testId);
  return {success:true,grade:grade};
}

/* ---------- Exam integrity events and tutoring links ---------- */
function logProctorEvent_(data) {
  const user=auth_(data);
  if(user.role!=="student") throw new Error("Фиксировать события попытки может только студентская сессия.");
  const courseId=String(data.courseId||""),testId=String(data.testId||"");
  const allowed=["visibility_hidden","window_blur","fullscreen_exit","copy_attempt","paste_attempt","contextmenu_attempt","screenshot_shortcut","devtools_shortcut","external_link"];
  const eventType=String(data.eventType||"");
  if(!courseId||!testId||allowed.indexOf(eventType)===-1||!hasCourseAccess_(user,courseId)) throw new Error("Некорректное событие контроля.");
  const eventGroup=(eventType==="visibility_hidden"||eventType==="window_blur"||eventType==="fullscreen_exit")?"focus_loss":eventType;
  const cache=CacheService.getScriptCache(),key="proctor:"+user.email+":"+courseId+":"+testId+":"+eventGroup;
  const now=Date.now(),last=Number(cache.get(key)||0);
  if(now-last<1000)return {success:true,throttled:true,action:"throttled",eventGroup:eventGroup};
  const page=String(data.page||"").slice(0,180),details=String(data.details||"").slice(0,240),clientTime=String(data.clientTime||"").slice(0,40);
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const sh=proctorEvents_();
    const resultRows=resultAttemptRows_();
    const attemptNo=resultRows.filter(function(row){return email_(row[0])===user.email&&String(row[3])===testId&&sameCourseId_(row[12]||courseId,courseId);}).length+1;
    // Счётчик нарушений ведётся по всему тесту и не сбрасывается при новой попытке.
    const previous=proctorPenalty_(user.email,courseId,testId).violationCount;
    const violationNo=previous+1,action=violationNo===1?"warning":"sanction";
    const penaltyPoints=Math.min(30,Math.max(0,violationNo-1)*10);
    appendMappedRecord_(sh,{Id:Utilities.getUuid(),StudentEmail:user.email,StudentName:user.name,Group:user.group,CourseId:courseId,TestId:testId,AttemptNo:attemptNo,EventType:eventType,Page:page,ClientTime:clientTime,ServerTime:new Date().toISOString(),Details:details,ViolationNo:violationNo,Action:action,PenaltyPoints:penaltyPoints});
    cache.put(key,String(now),30);
    let reportSent=false;
    if(action==="sanction"&&penaltyPoints>0){
      appendAttemptAudit_({EventType:"proctor_sanction",ActorEmail:user.email,StudentEmail:user.email,StudentName:user.name,Group:user.group,CourseId:courseId,TestId:testId,TestTitle:testId,AttemptNo:attemptNo,Percent:penaltyPoints});
      try{reportSent=notifyProctorSanction_(user,courseId,testId,attemptNo,violationNo,penaltyPoints,eventType)>0;}catch(reportError){console.error("Не удалось отправить отчёт преподавателю",reportError);}
    }
    return {success:true,violationNo:violationNo,attemptNo:attemptNo,action:action,penaltyPoints:penaltyPoints,reportSent:reportSent};
  } finally {lock.releaseLock();}
}

function logActivity_(data) {
  const user=auth_(data);
  if(user.role!=="student")return {success:true,ignored:true};
  const courseId=String(data.courseId||"");
  if(courseId&&!hasCourseAccess_(user,courseId))throw new Error("Нет доступа к дисциплине.");
  const route=String(data.route||"/").replace(/[\r\n]/g," ").slice(0,240);
  const pageTitle=String(data.pageTitle||"").replace(/[<>\r\n]/g," ").slice(0,120);
  const allowedTypes=["page_view","click","tab_switch","session_start","session_end"];
  const requestedType=String(data.eventType||"page_view");
  const eventType=allowedTypes.indexOf(requestedType)>=0?requestedType:"page_view";
  const details=String(data.details||"").replace(/[<>\r\n\u0000-\u001f]/g," ").replace(/\s+/g," ").trim().slice(0,180);
  if(!route||route.indexOf("javascript:")===0)throw new Error("Некорректный маршрут.");
  const now=new Date().toISOString();
  appendMappedRecord_(activityLog_(),{Id:Utilities.getUuid(),Email:user.email,Name:user.name,Group:user.group,Role:user.role,CourseId:courseId,Route:route,PageTitle:pageTitle,CreatedAt:now,ClientAt:String(data.clientAt||"").slice(0,40),EventType:eventType,Details:details});
  return {success:true,createdAt:now};
}
function getActivityLog_(data) {
  const user=auth_(data);
  if(user.role!=="admin"&&user.role!=="teacher")throw new Error("Журнал активности доступен только преподавателям и администраторам.");
  const courseId=String(data.courseId||""),wanted=email_(data.email||""),group=normalizeGroupName_(data.group);
  if(user.role==="teacher"&&courseId&&!hasCourseAccess_(user,courseId))throw new Error("Нет доступа к этой дисциплине.");
  const sh=activityLog_(),vals=sh.getDataRange().getValues(),m=headerMap_(sh);
  const rows=vals.slice(1).filter(function(row){
    const cid=String(row[m.CourseId]||"");
    return (!courseId||cid===courseId)&&(!wanted||email_(row[m.Email])===wanted)&&(!group||normalizeGroupName_(row[m.Group])===group)&&(user.role==="admin"||!!cid&&hasCourseAccess_(user,cid));
  }).map(function(row){return {email:String(row[m.Email]||""),name:String(row[m.Name]||""),group:normalizeGroupName_(row[m.Group]),courseId:String(row[m.CourseId]||""),route:String(row[m.Route]||""),pageTitle:String(row[m.PageTitle]||""),createdAt:String(row[m.CreatedAt]||""),clientAt:String(row[m.ClientAt]||""),eventType:m.EventType===undefined?"page_view":String(row[m.EventType]||"page_view"),details:m.Details===undefined?"":String(row[m.Details]||"")};});
  rows.sort(function(x,y){return String(y.createdAt).localeCompare(String(x.createdAt));});
  const offset=Math.max(0,Math.floor(Number(data.offset)||0));
  const limit=Math.min(500,Math.max(1,Math.floor(Number(data.limit)||250)));
  const events=rows.slice(offset,offset+limit);
  return {success:true,events:events,total:rows.length,offset:offset,limit:limit,hasMore:offset+events.length<rows.length};
}

function getAttemptAudit_(data) {
  const courseId=String(data.courseId||""),teacher=editor_(data,courseId),wanted=email_(data.email||""),testId=String(data.testId||"");
  const sh=attemptAudit_(),vals=sh.getDataRange().getValues(),m=headerMap_(sh);
  const rows=vals.slice(1).filter(function(r){return String(r[m.CourseId]||"")===courseId&&(!wanted||email_(r[m.StudentEmail])===wanted)&&(!testId||String(r[m.TestId]||"")===testId);}).map(function(r){return {eventType:String(r[m.EventType]||""),actorEmail:String(r[m.ActorEmail]||""),email:String(r[m.StudentEmail]||""),name:String(r[m.StudentName]||""),group:normalizeGroupName_(r[m.Group]),courseId:String(r[m.CourseId]||""),testId:String(r[m.TestId]||""),testTitle:String(r[m.TestTitle]||""),extraAttempts:r[m.ExtraAttempts],attemptNo:r[m.AttemptNo],grade:r[m.Grade],score:r[m.Score],maxScore:r[m.MaxScore],percent:r[m.Percent],createdAt:String(r[m.CreatedAt]||""),previousGrade:r[m.PreviousGrade],previousFeedback:String(r[m.PreviousFeedback]||""),feedback:String(r[m.Feedback]||"")};});
  rows.sort(function(a,b){return String(b.createdAt).localeCompare(String(a.createdAt));});
  return {success:true,events:rows.slice(0,200)};
}

function getProctorEvents_(data) {
  const courseId=String(data.courseId||""),teacher=editor_(data,courseId),wanted=email_(data.email||"");
  const testId=String(data.testId||""),sh=proctorEvents_(),vals=sh.getDataRange().getValues(),m=headerMap_(sh);
  const rows=vals.slice(1).filter(function(r){
    return String(r[m.CourseId]||"")===courseId&&(!wanted||email_(r[m.StudentEmail])===wanted)&&(!testId||String(r[m.TestId])===testId);
  }).map(function(r){return {email:String(r[m.StudentEmail]||""),name:String(r[m.StudentName]||""),group:String(r[m.Group]||""),courseId:String(r[m.CourseId]||""),testId:String(r[m.TestId]||""),eventType:String(r[m.EventType]||""),attemptNo:Number(r[m.AttemptNo]||1),violationNo:Number(r[m.ViolationNo]||0),action:String(r[m.Action]||""),penaltyPoints:Number(r[m.PenaltyPoints]||0),page:String(r[m.Page]||""),clientTime:String(r[m.ClientTime]||""),serverTime:String(r[m.ServerTime]||""),details:String(r[m.Details]||"")};});
  rows.sort(function(a,b){return String(b.serverTime).localeCompare(String(a.serverTime));});
  return {success:true,events:rows.slice(0,200)};
}
function tutoringSettingKey_(teacherEmail) {
  return "tutoring:teacher:" + email_(teacherEmail);
}
function parseTutoringLink_(raw) {
  let value={url:"",title:"Запись на дополнительные занятия",description:"",visible:false,audienceType:"all",audienceValue:""};
  if(raw){try{value=Object.assign(value,JSON.parse(raw)||{});}catch(e){}}
  value.url=String(value.url||"").trim();
  if(value.url&&!/^https?:\/\//i.test(value.url)){value.url="";value.visible=false;}
  value.title=String(value.title||"Запись на дополнительные занятия").slice(0,120);
  value.description=String(value.description||"").slice(0,500);
  value.visible=value.visible===true;
  value.audienceType=["all","group","individual"].indexOf(String(value.audienceType||"all"))>=0?String(value.audienceType||"all"):"all";
  value.audienceValue=String(value.audienceValue||"").trim().slice(0,200);
  if(value.audienceType!=="all"&&!value.audienceValue)value.visible=false;
  return value;
}
function legacyTutoringLink_(courseId,teacherEmail) {
  const sheet=settings_(),values=sheet.getDataRange().getValues(),m=headerMap_(sheet),key="tutoring:"+String(courseId||"");
  for(let i=1;i<values.length;i++){
    if(String(values[i][m.Key]||"")===key&&email_(values[i][m.UpdatedBy])===email_(teacherEmail)){
      return parseTutoringLink_(String(values[i][m.Value]||""));
    }
  }
  return parseTutoringLink_("");
}
function getTutoringLink_(data) {
  const user=auth_(data),courseId=String(data.courseId||"").trim();
  if(!courseId||!hasCourseAccess_(user,courseId))throw new Error("Нет доступа к дисциплине.");
  if(user.role==="teacher"||user.role==="admin"){
    const personalRaw=settingValue_(tutoringSettingKey_(user.email));
    const link=personalRaw?parseTutoringLink_(personalRaw):legacyTutoringLink_(courseId,user.email);
    return {success:true,link:link,links:[]};
  }
  if(user.role!=="student")throw new Error("Запись доступна только обучающимся и преподавателям.");
  const sheet=users_(),lastUserRow=sheet.getLastRow(),values=lastUserRow?sheet.getRange(1,1,lastUserRow,7).getValues():[],m=headerMap_(sheet);
  const settingsSheet=settings_(),settingsValues=settingsSheet.getDataRange().getValues(),sm=headerMap_(settingsSheet),settings=Object.create(null);
  for(let i=1;i<settingsValues.length;i++)settings[String(settingsValues[i][sm.Key]||"")]={value:String(settingsValues[i][sm.Value]||""),updatedBy:email_(settingsValues[i][sm.UpdatedBy])};
  const links=[];
  for(let i=1;i<values.length;i++){
    const row=values[i],role=String(row[m.Role]||"").toLowerCase(),teacherEmail=email_(row[m.Email]);
    if(role!=="teacher"||!teacherEmail)continue;
    const teacher={email:teacherEmail,role:role,courses:String(row[m.Courses]||"")};
    if(!hasCourseAccess_(teacher,courseId))continue;
    const personal=settings[tutoringSettingKey_(teacherEmail)];
    const legacy=settings["tutoring:"+courseId];
    const link=personal?parseTutoringLink_(personal.value):legacy&&legacy.updatedBy===teacherEmail?parseTutoringLink_(legacy.value):parseTutoringLink_("");
    if(!link.visible||!link.url)continue;
    const audienceType=link.audienceType||"all",audienceValue=String(link.audienceValue||"").trim();
    if(audienceType==="group"&&normalizeGroupName_(audienceValue)!==normalizeGroupName_(user.group))continue;
    if(audienceType==="individual"&&email_(audienceValue)!==email_(user.email))continue;
    links.push({teacherName:String(row[m.Name]||"Преподаватель"),title:link.title,description:link.description,url:link.url});
  }
  links.sort(function(a,b){return a.teacherName.localeCompare(b.teacherName,"ru");});
  return {success:true,links:links};
}
function saveTutoringLink_(data) {
  const courseId=String(data.courseId||"").trim(),teacher=editor_(data,courseId);
  if(teacher.role!=="teacher"&&teacher.role!=="admin")throw new Error("Настроить личную запись может только преподаватель.");
  const url=String(data.url||"").trim(),title=String(data.title||"Запись на дополнительные занятия").trim().slice(0,120);
  const description=String(data.description||"").trim().slice(0,500),visible=data.visible===true;
  if(url&&!/^https?:\/\//i.test(url))throw new Error("Ссылка должна начинаться с https:// или http://.");
  if(url.length>1000)throw new Error("Слишком длинная ссылка.");
  const audienceType=String(data.audienceType||"all"),audienceValue=String(data.audienceValue||"").trim();
  if(["all","group","individual"].indexOf(audienceType)<0)throw new Error("Выбран неизвестный тип адресата.");
  if(audienceType==="group"||audienceType==="individual"){
    if(!audienceValue)throw new Error("Укажите группу или электронную почту студента.");
    const usersSheet=users_(),rows=usersSheet.getDataRange().getValues(),m=headerMap_(usersSheet);
    const target=rows.slice(1).find(function(row){
      if(String(row[m.Role]||"").toLowerCase()!=="student"||!hasCourseAccess_({role:"student",courses:String(row[m.Courses]||"")},courseId))return false;
      return audienceType==="group"
        ? normalizeGroupName_(row[m.Group])===normalizeGroupName_(audienceValue)
        : email_(row[m.Email])===email_(audienceValue);
    });
    if(!target)throw new Error(audienceType==="group"?"В этой дисциплине не найдена указанная учебная группа.":"Студент с этой почтой не найден среди обучающихся по дисциплине.");
  }
  const link={url:url,title:title||"Запись на дополнительные занятия",description:description,visible:visible&&!!url,audienceType:audienceType,audienceValue:audienceType==="all"?"":audienceValue.slice(0,200)};
  writeSetting_(tutoringSettingKey_(teacher.email),JSON.stringify(link),teacher.email);
  return {success:true,link:link};
}


/* ---------- Private course messaging ---------- */
function messages_() { return ensureSheet_("Messages"); }
function messagePairAllowed_(sender, recipient, courseId) {
  if (!sender || !recipient || sender.email === recipient.email) return false;
  if (sender.role === "admin" || recipient.role === "admin") return sender.role === "admin" || recipient.role === "admin";
  if (!hasCourseAccess_(sender, courseId) || !hasCourseAccess_(recipient, courseId)) return false;
  return (sender.role === "student" && recipient.role === "teacher") || (sender.role === "teacher" && recipient.role === "student");
}
/**
 * Read-only audit for the legacy private-message sheet.
 * Admin-only; returns aggregate counts only and never exposes message content or identities.
 */
function auditLegacyMessages_(data) {
  admin_(data);
  const sh=messages_(), values=sh.getDataRange().getValues(), m=headerMap_(sh);
  const required=["Id","CourseId","SenderEmail","RecipientEmail","Body","CreatedAt"];
  required.forEach(function(key){if(m[key]===undefined)throw new Error("В листе Messages отсутствует столбец "+key+".");});
  const usersByEmail=Object.create(null), duplicateIds=Object.create(null), courseCounts=Object.create(null), pairKeys=Object.create(null);
  let total=0, nonEmpty=0, eligible=0, skipped=0, duplicateIdRows=0;
  const issues={missingId:0,missingCourse:0,missingSender:0,missingRecipient:0,missingBody:0,missingDate:0,invalidEmail:0,selfMessage:0,unknownSender:0,unknownRecipient:0,pairNotAllowed:0,duplicateId:0};
  function validEmail(value){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value||""));}
  function cachedUser(email){
    if(!Object.prototype.hasOwnProperty.call(usersByEmail,email))usersByEmail[email]=userByEmail_(email)||null;
    return usersByEmail[email];
  }
  for(let i=1;i<values.length;i++){
    const row=values[i];
    const id=String(row[m.Id]||"").trim(),course=String(row[m.CourseId]||"").trim();
    const senderEmail=email_(row[m.SenderEmail]),recipientEmail=email_(row[m.RecipientEmail]);
    const body=String(row[m.Body]||""),created=String(row[m.CreatedAt]||"");
    if(!id&&!course&&!senderEmail&&!recipientEmail&&!body&&!created)continue;
    total++;
    if(body)nonEmpty++;
    let bad=false;
    function issue(key){issues[key]++;bad=true;}
    if(!id)issue("missingId");
    if(!course)issue("missingCourse");
    if(!senderEmail)issue("missingSender");
    if(!recipientEmail)issue("missingRecipient");
    if(!body)issue("missingBody");
    if(!created)issue("missingDate");
    if((senderEmail&&!validEmail(senderEmail))||(recipientEmail&&!validEmail(recipientEmail)))issue("invalidEmail");
    if(senderEmail&&recipientEmail&&senderEmail===recipientEmail)issue("selfMessage");
    if(id){if(duplicateIds[id]){issue("duplicateId");duplicateIdRows++;}else duplicateIds[id]=true;}
    if(course)courseCounts[course]=(courseCounts[course]||0)+1;
    if(!bad){
      const sender=cachedUser(senderEmail),recipient=cachedUser(recipientEmail);
      if(!sender)issue("unknownSender");
      if(!recipient)issue("unknownRecipient");
      if(sender&&recipient){
        const accessAllowed=sender.role==="admin"&&recipient.role==="admin"
          ? true
          : sender.role==="admin"||recipient.role==="admin"
            ? hasCourseAccess_(sender.role==="admin"?recipient:sender,course)
            : messagePairAllowed_(sender,recipient,course);
        if(!accessAllowed)issue("pairNotAllowed");
      }
    }
    if(bad)skipped++;
    else {
      eligible++;
      const pair=[senderEmail,recipientEmail].sort().join("|")+"|"+course;
      pairKeys[pair]=true;
    }
  }
  return {success:true,readOnly:true,total:total,nonEmpty:nonEmpty,eligible:eligible,skipped:skipped,uniqueConversations:Object.keys(pairKeys).length,duplicateIdRows:duplicateIdRows,issues:issues,courseCounts:courseCounts};
}
function getMessageContacts_(data) {
  const user = auth_(data), courseId = String(data.courseId || "").trim();
  if (!courseId) throw new Error("Выберите дисциплину.");
  if (user.role !== "admin" && !hasCourseAccess_(user, courseId)) throw new Error("Нет доступа к этой дисциплине.");
  if (["student", "teacher", "admin"].indexOf(user.role) < 0) throw new Error("Роль не может использовать сообщения.");
  const sh = users_(), last = sh.getLastRow(), headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), map = {};
  headers.forEach(function (h, i) { map[h] = i; });
  const rows = last > 1 ? sh.getRange(2, 1, last - 1, Math.min(sh.getLastColumn(), 7)).getValues() : [];
  const contacts = [];
  rows.forEach(function (r) {
    const email = email_(r[map.Email]), role = String(r[map.Role] || "student").toLowerCase();
    if (!email || email === user.email) return;
    const target = { email: email, role: role, courses: String(r[map.Courses] || "") };
    if (!hasCourseAccess_(target, courseId)) return;
    const allowed = user.role === "student" ? role === "teacher" : user.role === "teacher" ? role === "student" : ["student", "teacher"].indexOf(role) >= 0;
    if (allowed) contacts.push({ email: email, name: String(r[map.Name] || email), group: String(r[map.Group] || ""), role: role });
  });
  const unreadBySender = {}, ms = messages_(), mv = ms.getDataRange().getValues(), mm = headerMap_(ms);
  for (let i = 1; i < mv.length; i++) {
    const row = mv[i];
    if (String(row[mm.CourseId] || "") === courseId && email_(row[mm.RecipientEmail]) === user.email && !row[mm.ReadAt]) {
      const sender = email_(row[mm.SenderEmail]); unreadBySender[sender] = (unreadBySender[sender] || 0) + 1;
    }
  }
  contacts.forEach(function (contact) { contact.unread = unreadBySender[contact.email] || 0; });
  contacts.sort(function (a, b) { return a.name.localeCompare(b.name, "ru"); });
  return { success: true, contacts: contacts };
}
function getMessages_(data) {
  const user = auth_(data), courseId = String(data.courseId || "").trim(), contactEmail = email_(data.contactEmail);
  if (!courseId || !contactEmail) throw new Error("Выберите собеседника и дисциплину.");
  const contact = userByEmail_(contactEmail);
  if (!contact || !messagePairAllowed_(user, contact, courseId)) throw new Error("Нет доступа к этой переписке.");
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = messages_(), values = sh.getDataRange().getValues(), m = headerMap_(sh), items = [];
    for (let i = 1; i < values.length; i++) {
      const row = values[i], sender = email_(row[m.SenderEmail]), recipient = email_(row[m.RecipientEmail]);
      if (String(row[m.CourseId] || "") !== courseId) continue;
      if (!((sender === user.email && recipient === contactEmail) || (sender === contactEmail && recipient === user.email))) continue;
      if (recipient === user.email && !row[m.ReadAt]) sh.getRange(i + 1, m.ReadAt + 1).setValue(new Date().toISOString());
      items.push({ id: String(row[m.Id] || ""), senderEmail: sender, body: String(row[m.Body] || ""), createdAt: String(row[m.CreatedAt] || ""), isMine: sender === user.email });
    }
    items.sort(function (a, b) { return String(a.createdAt).localeCompare(String(b.createdAt)); });
    return { success: true, messages: items.slice(-150) };
  } finally { lock.releaseLock(); }
}
function sendMessage_(data) {
  const user = auth_(data), courseId = String(data.courseId || "").trim(), recipientEmail = email_(data.recipientEmail), body = String(data.body || "").trim();
  if (!courseId || !recipientEmail) throw new Error("Выберите дисциплину и собеседника.");
  if (!body) throw new Error("Введите текст сообщения.");
  if (body.length > 4000) throw new Error("Сообщение не должно превышать 4000 символов.");
  const recipient = userByEmail_(recipientEmail);
  if (!recipient || !messagePairAllowed_(user, recipient, courseId)) throw new Error("Нельзя отправить сообщение этому пользователю по выбранной дисциплине.");
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const now = new Date().toISOString(), id = Utilities.getUuid();
    appendMappedRecord_(messages_(), { Id: id, CourseId: courseId, SenderEmail: user.email, RecipientEmail: recipientEmail, Body: body, CreatedAt: now, ReadAt: "" });
    createNotification_(recipientEmail, "message", "Новое сообщение", user.name + ": " + body.slice(0, 180), courseId, user.email);
    return { success: true, id: id, createdAt: now };
  } finally { lock.releaseLock(); }
}


/* ---------- Personal saved messages ---------- */
function savedMessages_() { return ensureSheet_("SavedMessages"); }
function getSavedMessages_(data) {
  const user=auth_(data), sh=savedMessages_(), values=sh.getDataRange().getValues(), m=headerMap_(sh), items=[];
  for(let i=1;i<values.length;i++){
    const row=values[i];
    if(email_(row[m.OwnerEmail])!==user.email) continue;
    items.push({id:String(row[m.Id]||""),body:String(row[m.Body]||""),createdAt:String(row[m.CreatedAt]||""),updatedAt:String(row[m.UpdatedAt]||""),kind:String(row[m.Kind]||"note"),conversationId:String(row[m.ConversationId]||""),messageId:String(row[m.MessageId]||""),senderEmail:String(row[m.SenderEmail]||""),chatTitle:String(row[m.ChatTitle]||""),messageCreatedAt:String(row[m.MessageCreatedAt]||""),attachmentSummary:String(row[m.AttachmentSummary]||"")});
  }
  items.sort(function(a,b){return String(b.createdAt).localeCompare(String(a.createdAt));});
  return {success:true,messages:items.slice(0,300)};
}
function saveSavedMessage_(data) {
  const user=auth_(data), body=chatText_(data.body,4000);
  if(!body) throw new Error("Введите текст заметки.");
  const sh=savedMessages_(), now=new Date().toISOString(), id=Utilities.getUuid();
  appendMappedRecord_(sh,{Id:id,OwnerEmail:user.email,Body:body,CreatedAt:now,UpdatedAt:now});
  return {success:true,id:id,createdAt:now};
}
function deleteSavedMessage_(data) {
  const user=auth_(data), id=String(data.id||"");
  if(!id) throw new Error("Не указана заметка.");
  const sh=savedMessages_(), values=sh.getDataRange().getValues(), m=headerMap_(sh);
  for(let i=1;i<values.length;i++){
    if(String(values[i][m.Id]||"")!==id) continue;
    if(email_(values[i][m.OwnerEmail])!==user.email) throw new Error("Нет доступа к этой заметке.");
    sh.deleteRow(i+1); return {success:true};
  }
  throw new Error("Заметка не найдена.");
}
function saveChatMessageFavorite_(data) {
  const conversationId=String(data.conversationId||"").trim(), messageId=String(data.messageId||"").trim();
  if(!conversationId||!messageId)throw new Error("Не выбрано сообщение для избранного.");
  const ctx=chatRequireAccess_(data,conversationId), messages=chatMessages_(), mm=headerMap_(messages), rows=messages.getDataRange().getValues();
  let message=null;
  for(let i=1;i<rows.length;i++)if(String(rows[i][mm.MessageId]||"")===messageId&&String(rows[i][mm.ConversationId]||"")===conversationId&&!String(rows[i][mm.DeletedAt]||"")){message=rows[i];break;}
  if(!message)throw new Error("Сообщение удалено или недоступно.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const sh=savedMessages_(),values=sh.getDataRange().getValues(),map=headerMap_(sh);
    for(let i=1;i<values.length;i++)if(email_(values[i][map.OwnerEmail])===ctx.user.email&&String(values[i][map.ConversationId]||"")===conversationId&&String(values[i][map.MessageId]||"")===messageId)return {success:true,id:String(values[i][map.Id]||""),saved:true,duplicate:true};
    const attachmentSheet=chatAttachments_(),attachmentRows=attachmentSheet.getDataRange().getValues(),am=headerMap_(attachmentSheet);
    const attachmentCount=attachmentRows.slice(1).filter(function(row){return String(row[am.ConversationId]||"")===conversationId&&String(row[am.MessageId]||"")===messageId&&String(row[am.Status]||"")==="attached";}).length;
    const now=new Date().toISOString(),id=Utilities.getUuid(),conversationTitle=String(ctx.conversation.data[ctx.conversation.map.Title]||"Чат");
    appendMappedRecord_(sh,{Id:id,OwnerEmail:ctx.user.email,Body:String(message[mm.Body]||""),CreatedAt:now,UpdatedAt:now,Kind:"chat",ConversationId:conversationId,MessageId:messageId,SenderEmail:email_(message[mm.SenderEmail]),ChatTitle:conversationTitle,MessageCreatedAt:String(message[mm.CreatedAt]||""),AttachmentSummary:attachmentCount?"Вложения: "+attachmentCount:""});
    return {success:true,id:id,saved:true};
  }finally{lock.releaseLock();}
}

/* ---------- Private group chats and channels ---------- */
function chatConversations_() { return ensureSheet_("ChatConversations"); }
function chatMembers_() { return ensureSheet_("ChatMembers"); }
function chatMessages_() { return ensureSheet_("ChatMessages"); }
function chatAttachments_() { return ensureSheet_("ChatAttachments"); }
function chatText_(value, max) { return String(value === null || value === undefined ? "" : value).trim().slice(0, max); }
function chatFindConversation_(id) {
  const sh=chatConversations_(), vals=sh.getDataRange().getValues(), m=headerMap_(sh), wanted=String(id||"");
  for(let i=1;i<vals.length;i++) if(String(vals[i][m.ConversationId]||"")===wanted) return {row:i+1,data:vals[i],map:m};
  return null;
}
function chatFindMember_(conversationId, memberEmail) {
  const sh=chatMembers_(), vals=sh.getDataRange().getValues(), m=headerMap_(sh), email=email_(memberEmail);
  for(let i=1;i<vals.length;i++) if(String(vals[i][m.ConversationId]||"")===String(conversationId) && email_(vals[i][m.MemberEmail])===email) return {row:i+1,data:vals[i],map:m};
  return null;
}
function chatActiveMembers_(conversationId) {
  const sh=chatMembers_(), vals=sh.getDataRange().getValues(), m=headerMap_(sh), out=[];
  for(let i=1;i<vals.length;i++) if(String(vals[i][m.ConversationId]||"")===String(conversationId) && String(vals[i][m.Status]||"") === "active") out.push({row:i+1,email:email_(vals[i][m.MemberEmail]),role:String(vals[i][m.Role]||"member"),lastReadAt:String(vals[i][m.LastReadAt]||"")});
  return out;
}
function chatRequireAccess_(data, conversationId) {
  const user=auth_(data), found=chatFindConversation_(conversationId);
  if(!found || String(found.data[found.map.Status]||"")!=="active") throw new Error("Чат не найден или недоступен.");
  const member=chatFindMember_(conversationId,user.email);
  if(!member || String(member.data[member.map.Status]||"")!=="active") throw new Error("Чат не найден или недоступен.");
  const courseId=String(found.data[found.map.CourseId]||"").trim();
  if(courseId && !hasCourseAccess_(user,courseId)) throw new Error("Чат не найден или недоступен.");
  return {user:user,conversation:found,member:member,courseId:courseId};
}
function chatRequireManager_(ctx) {
  const role=String(ctx.member.data[ctx.member.map.Role]||"");
  if(role!=="owner" && role!=="admin") throw new Error("Недостаточно прав для управления чатом.");
}
function createDirectChat_(data) {
  const user=auth_(data), targetEmail=email_(data.recipientEmail), courseId=chatText_(data.courseId,40);
  if(!targetEmail||!courseId)throw new Error("Укажите собеседника и дисциплину.");
  if(targetEmail===user.email)throw new Error("Нельзя открыть диалог с самим собой.");
  const target=userByEmail_(targetEmail);
  if(!target)throw new Error("Пользователь не найден.");
  const allowed=user.role==="admin"?(target.role==="admin"||hasCourseAccess_(target,courseId)):target.role==="admin"?hasCourseAccess_(user,courseId):messagePairAllowed_(user,target,courseId);
  if(!allowed)throw new Error("Личный диалог доступен только участникам одной дисциплины и разрешённым ролям.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const conversations=chatConversations_(),rows=conversations.getDataRange().getValues(),map=headerMap_(conversations);
    for(let i=1;i<rows.length;i++){
      const row=rows[i],id=String(row[map.ConversationId]||"");
      if(String(row[map.Type]||"")!=="direct"||String(row[map.CourseId]||"")!==courseId||String(row[map.Status]||"")!=="active")continue;
      const members=chatActiveMembers_(id).map(function(x){return x.email;});
      if(members.length===2&&members.indexOf(user.email)>=0&&members.indexOf(targetEmail)>=0)return {success:true,conversationId:id,existing:true};
    }
    const now=new Date().toISOString(),id=Utilities.getUuid();
    appendMappedRecord_(conversations,{ConversationId:id,Type:"direct",Title:String(target.name||targetEmail),Description:"Личный диалог",CourseId:courseId,CreatedBy:user.email,CreatedAt:now,UpdatedAt:now,LastMessageAt:"",LastMessagePreview:"",Status:"active",JoinPolicy:"private"});
    const members=chatMembers_();
    appendMappedRecord_(members,{ConversationId:id,MemberEmail:user.email,Role:"member",AddedBy:user.email,AddedAt:now,LastReadAt:"",MutedAt:"",Status:"active"});
    appendMappedRecord_(members,{ConversationId:id,MemberEmail:targetEmail,Role:"member",AddedBy:user.email,AddedAt:now,LastReadAt:"",MutedAt:"",Status:"active"});
    createNotification_(targetEmail,"chat","Новый личный диалог","Вам написали в личный диалог.",courseId,id);
    return {success:true,conversationId:id,existing:false};
  }finally{lock.releaseLock();}
}
function createChatConversation_(data) {
  const user=auth_(data), type=String(data.type||"group").toLowerCase(), title=chatText_(data.title,100), description=chatText_(data.description,500), courseId=chatText_(data.courseId,40);
  if(type!=="group" && type!=="channel") throw new Error("Неверный тип чата.");
  if(type==="channel" && user.role!=="teacher" && user.role!=="admin") throw new Error("Создавать каналы могут только преподаватели и администраторы.");
  if(!title) throw new Error("Укажите название чата.");
  if(courseId && !hasCourseAccess_(user,courseId)) throw new Error("Нет доступа к выбранной дисциплине.");
  if(!courseId && user.role!=="teacher" && user.role!=="admin") throw new Error("Создавать чаты вне дисциплин могут только преподаватели и администраторы.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const now=new Date().toISOString(), id=Utilities.getUuid();
    appendMappedRecord_(chatConversations_(),{ConversationId:id,Type:type,Title:title,Description:description,CourseId:courseId,CreatedBy:user.email,CreatedAt:now,UpdatedAt:now,LastMessageAt:"",LastMessagePreview:"",Status:"active",JoinPolicy:"invite_only"});
    appendMappedRecord_(chatMembers_(),{ConversationId:id,MemberEmail:user.email,Role:"owner",AddedBy:user.email,AddedAt:now,LastReadAt:"",MutedAt:"",Status:"active"});
    return {success:true,conversationId:id};
  } finally {lock.releaseLock();}
}
function getChatConversations_(data) {
  const user=auth_(data), sh=chatMembers_(), vals=sh.getDataRange().getValues(), m=headerMap_(sh), own=[];
  for(let i=1;i<vals.length;i++) if(email_(vals[i][m.MemberEmail])===user.email && String(vals[i][m.Status]||"")==="active") own.push({id:String(vals[i][m.ConversationId]||""),role:String(vals[i][m.Role]||"member"),lastReadAt:String(vals[i][m.LastReadAt]||"")});
  // Считаем непрочитанные сообщения одним проходом по нужным столбцам,
  // не перечитывая весь лист для каждого чата.
  const unreadByConversation={};
  const messageSheet=chatMessages_(), messageMap=headerMap_(messageSheet), messageLast=messageSheet.getLastRow();
  if(messageLast>1){
    const messageConversations=messageSheet.getRange(2,messageMap.ConversationId+1,messageLast-1,1).getValues();
    const messageSenders=messageSheet.getRange(2,messageMap.SenderEmail+1,messageLast-1,1).getValues();
    const messageTimes=messageSheet.getRange(2,messageMap.CreatedAt+1,messageLast-1,1).getValues();
    const messageDeleted=messageSheet.getRange(2,messageMap.DeletedAt+1,messageLast-1,1).getValues();
    const readByConversation={};own.forEach(function(entry){readByConversation[entry.id]=entry.lastReadAt;});
    for(let i=0;i<messageConversations.length;i++){
      const conversationId=String(messageConversations[i][0]||"");
      if(!Object.prototype.hasOwnProperty.call(readByConversation,conversationId))continue;
      if(email_(messageSenders[i][0])===user.email || String(messageDeleted[i][0]||""))continue;
      if(String(messageTimes[i][0]||"")>String(readByConversation[conversationId]||""))unreadByConversation[conversationId]=(unreadByConversation[conversationId]||0)+1;
    }
  }
  const out=[];
  own.forEach(function(entry){
    const c=chatFindConversation_(entry.id); if(!c || String(c.data[c.map.Status]||"")!=="active") return;
    const courseId=String(c.data[c.map.CourseId]||""); if(courseId && !hasCourseAccess_(user,courseId)) return;
    const type=String(c.data[c.map.Type]||"group");
    let title=String(c.data[c.map.Title]||"");
    if(type==="direct"){
      const other=chatActiveMembers_(entry.id).find(function(member){return member.email!==user.email;});
      const profile=other?userByEmail_(other.email):null;
      title=profile&&profile.name?String(profile.name):"Личный диалог";
    }
    out.push({conversationId:entry.id,type:type,title:title,description:String(c.data[c.map.Description]||""),courseId:courseId,role:entry.role,lastReadAt:entry.lastReadAt,lastMessageAt:String(c.data[c.map.LastMessageAt]||""),lastMessagePreview:String(c.data[c.map.LastMessagePreview]||""),unreadCount:unreadByConversation[entry.id]||0});
  });
  out.sort(function(a,b){return String(b.lastMessageAt).localeCompare(String(a.lastMessageAt));});
  return {success:true,conversations:out};
}
function getChatMembers_(data) {
  const id=String(data.conversationId||""), ctx=chatRequireAccess_(data,id);
  const role=String(ctx.member.data[ctx.member.map.Role]||""), canManage=role==="owner"||role==="admin";
  const members=chatActiveMembers_(id).map(function(entry){
    const profile=userByEmail_(entry.email);
    return {name:profile&&profile.name?String(profile.name):"Участник",group:profile?String(profile.group||""):"",role:entry.role,isMe:entry.email===ctx.user.email,email:canManage?entry.email:""};
  });
  members.sort(function(a,b){const rank={owner:0,admin:1,member:2};return (rank[a.role]||3)-(rank[b.role]||3)||a.name.localeCompare(b.name,"ru");});
  return {success:true,members:members,canManage:canManage};
}
function getChatMessages_(data) {
  const id=String(data.conversationId||""), ctx=chatRequireAccess_(data,id), sh=chatMessages_(), m=headerMap_(sh);
  const limit=Math.max(1,Math.min(50,Number(data.limit)||30)), before=String(data.before||"");
  let cursorTime="",cursorId="";
  if(before){const parts=before.split("|");if(parts.length!==2)throw new Error("Некорректный курсор истории.");cursorTime=parts[0];cursorId=parts[1];}
  const savedSheet=savedMessages_(),savedRows=savedSheet.getDataRange().getValues(),savedMap=headerMap_(savedSheet),savedByMessage={};
  for(let si=1;si<savedRows.length;si++)if(email_(savedRows[si][savedMap.OwnerEmail])===ctx.user.email&&String(savedRows[si][savedMap.ConversationId]||"")===id&&String(savedRows[si][savedMap.MessageId]||""))savedByMessage[String(savedRows[si][savedMap.MessageId])]=String(savedRows[si][savedMap.Id]||"");
  const lastRow=sh.getLastRow(), candidates=[];
  if(lastRow>1){
    const conv=sh.getRange(2,m.ConversationId+1,lastRow-1,1).getValues();
    const ids=sh.getRange(2,m.MessageId+1,lastRow-1,1).getValues();
    const times=sh.getRange(2,m.CreatedAt+1,lastRow-1,1).getValues();
    const deleted=sh.getRange(2,m.DeletedAt+1,lastRow-1,1).getValues();
    for(let i=0;i<conv.length;i++){
      if(String(conv[i][0]||"")!==id || String(deleted[i][0]||"")) continue;
      const created=String(times[i][0]||""), mid=String(ids[i][0]||"");
      if(before && !(created<cursorTime || (created===cursorTime && mid<cursorId))) continue;
      candidates.push({row:i+2,id:mid,createdAt:created});
    }
  }
  candidates.sort(function(a,b){return String(b.createdAt).localeCompare(String(a.createdAt)) || String(b.id).localeCompare(String(a.id));});
  const selected=candidates.slice(0,limit), hasMore=candidates.length>limit, oldest=selected[selected.length-1], items=[];
  const attachmentSheet=chatAttachments_(),attachmentRows=attachmentSheet.getDataRange().getValues(),attachmentMap=headerMap_(attachmentSheet);
  selected.forEach(function(entry){
    const r=sh.getRange(entry.row,1,1,sh.getLastColumn()).getValues()[0];
    const reactionsRaw=String(r[m.ReactionsJSON]||"{}");let reactionMap={};try{reactionMap=JSON.parse(reactionsRaw)||{};}catch(_){reactionMap={};}const reactionCounts={like:0,heart:0,laugh:0,wow:0};Object.keys(reactionMap).forEach(function(email){if(Object.prototype.hasOwnProperty.call(reactionCounts,reactionMap[email]))reactionCounts[reactionMap[email]]++;});
    const attachments=attachmentRows.slice(1).filter(function(a){return String(a[attachmentMap.MessageId]||"")===entry.id&&String(a[attachmentMap.ConversationId]||"")===id&&String(a[attachmentMap.Status]||"")==="attached";}).map(function(a){return {id:String(a[attachmentMap.Id]||""),fileName:String(a[attachmentMap.FileName]||"Файл"),mimeType:String(a[attachmentMap.MimeType]||""),size:Number(a[attachmentMap.Size])||0};});
    items.push({id:entry.id,senderEmail:email_(r[m.SenderEmail]),body:String(r[m.Body]||""),createdAt:entry.createdAt,editedAt:String(r[m.EditedAt]||""),replyToMessageId:String(r[m.ReplyToMessageId]||""),isMine:email_(r[m.SenderEmail])===ctx.user.email,pinned:!!String(r[m.PinnedAt]||""),savedMessageId:savedByMessage[entry.id]||"",reactions:reactionCounts,myReaction:reactionMap[ctx.user.email]||"",attachments:attachments});
  });
  items.reverse();
  return {success:true,messages:items,nextCursor:hasMore&&oldest?oldest.createdAt+"|"+oldest.id:""};
}function searchChatMessages_(data) {
  const id=String(data.conversationId||""), ctx=chatRequireAccess_(data,id);
  const query=chatText_(data.query,100).toLocaleLowerCase();
  if(query.length<2)throw new Error("Введите не менее двух символов для поиска.");
  const sh=chatMessages_(),m=headerMap_(sh),last=sh.getLastRow(),matches=[];
  if(last>1){
    const conversations=sh.getRange(2,m.ConversationId+1,last-1,1).getValues();
    const ids=sh.getRange(2,m.MessageId+1,last-1,1).getValues();
    const senders=sh.getRange(2,m.SenderEmail+1,last-1,1).getValues();
    const bodies=sh.getRange(2,m.Body+1,last-1,1).getValues();
    const times=sh.getRange(2,m.CreatedAt+1,last-1,1).getValues();
    const deleted=sh.getRange(2,m.DeletedAt+1,last-1,1).getValues();
    const pinned=sh.getRange(2,m.PinnedAt+1,last-1,1).getValues();
    for(let i=0;i<conversations.length;i++){
      if(String(conversations[i][0]||"")!==id||String(deleted[i][0]||""))continue;
      const body=String(bodies[i][0]||"");
      if(body.toLocaleLowerCase().indexOf(query)<0)continue;
      matches.push({id:String(ids[i][0]||""),senderEmail:email_(senders[i][0]),body:body,createdAt:String(times[i][0]||""),isMine:email_(senders[i][0])===ctx.user.email,pinned:!!String(pinned[i][0]||""),editedAt:"",replyToMessageId:"",reactions:{like:0,heart:0,laugh:0,wow:0},myReaction:""});
    }
  }
  matches.sort(function(a,b){return String(b.createdAt).localeCompare(String(a.createdAt))||String(b.id).localeCompare(String(a.id));});
  return {success:true,messages:matches.slice(0,30),total:matches.length,query:query};
}
function chatAttachmentFolder_() {
  const props=PropertiesService.getScriptProperties(),key="CHAT_ATTACHMENT_FOLDER_ID";
  let folder=null;const saved=props.getProperty(key);
  if(saved){try{folder=DriveApp.getFolderById(saved);}catch(e){}}
  if(!folder){folder=DriveApp.createFolder("Учебный портал — вложения групповых чатов");props.setProperty(key,folder.getId());}
  folder.setSharing(DriveApp.Access.PRIVATE,DriveApp.Permission.NONE);return folder;
}
function uploadChatAttachment_(data){
  const conversationId=String(data.conversationId||"").trim(),ctx=chatRequireAccess_(data,conversationId);
  const chatType=String(ctx.conversation.data[ctx.conversation.map.Type]||"group"),chatRole=String(ctx.member.data[ctx.member.map.Role]||"member");
  if(chatType==="channel"&&chatRole!=="owner"&&chatRole!=="admin")throw new Error("Прикреплять файлы в канал могут только администраторы.");
  const raw=String(data.dataUrl||""),match=raw.match(/^data:(image\/(?:jpeg|png|webp)|application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|audio\/(?:webm|ogg|mp4|wav)(?:;codecs=[a-z0-9,-]+)?);base64,([A-Za-z0-9+/=]+)$/i);
  if(!match)throw new Error("Поддерживаются JPG, PNG, WEBP, PDF, DOC, DOCX и аудио WEBM, OGG, MP4, WAV.");
  if(match[2].length>4200000)throw new Error("Размер одного файла не должен превышать 3 МБ.");
  const bytes=Utilities.base64Decode(match[2]);if(!bytes.length||bytes.length>3000000)throw new Error("Размер одного файла не должен превышать 3 МБ.");
  const mime=match[1].toLowerCase().split(";")[0],sig=bytes.slice(0,12).map(function(b){return (b+256)%256;}),starts=function(t){return String.fromCharCode.apply(null,sig.slice(0,t.length))===t;};
  const valid=mime==="application/pdf"?starts("%PDF-"):mime==="image/jpeg"?starts("\xFF\xD8\xFF"):mime==="image/png"?starts("\x89PNG\r\n\x1A\n"):mime==="image/webp"?starts("RIFF")&&String.fromCharCode.apply(null,bytes.slice(8,12))==="WEBP":mime==="application/msword"?starts("\xD0\xCF\x11\xE0"):mime==="application/vnd.openxmlformats-officedocument.wordprocessingml.document"?starts("PK\x03\x04"):mime==="audio/webm"?starts("\x1A\x45\xDF\xA3"):mime==="audio/ogg"?starts("OggS"):mime==="audio/mp4"?String.fromCharCode.apply(null,bytes.slice(4,8))==="ftyp":mime==="audio/wav"?starts("RIFF")&&String.fromCharCode.apply(null,bytes.slice(8,12))==="WAVE":false;
  if(!valid)throw new Error("Содержимое файла не соответствует заявленному формату.");
  const original=String(data.fileName||"attachment").replace(/[\\\\/]/g,"_").replace(/[<>:"|?*\x00-\x1F]/g,"_").slice(0,100);
  const ext=mime==="image/jpeg"?".jpg":mime==="image/png"?".png":mime==="image/webp"?".webp":mime==="application/pdf"?".pdf":mime==="application/msword"?".doc":mime==="application/vnd.openxmlformats-officedocument.wordprocessingml.document"?".docx":mime==="audio/webm"?".webm":mime==="audio/ogg"?".ogg":mime==="audio/mp4"?".m4a":".wav";
  const namedExt=(original.match(/\.(jpg|jpeg|png|webp|pdf|doc|docx|webm|ogg|m4a|mp4|wav)$/i)||[])[0]||"";
  const matches=!namedExt||(mime==="image/jpeg"?/^\.(jpg|jpeg)$/i.test(namedExt):mime==="image/png"?namedExt.toLowerCase()===".png":mime==="image/webp"?namedExt.toLowerCase()===".webp":mime==="application/pdf"?namedExt.toLowerCase()===".pdf":mime==="application/msword"?namedExt.toLowerCase()===".doc":mime==="application/vnd.openxmlformats-officedocument.wordprocessingml.document"?namedExt.toLowerCase()===".docx":mime==="audio/webm"?namedExt.toLowerCase()===".webm":mime==="audio/ogg"?namedExt.toLowerCase()===".ogg":mime==="audio/mp4"?/^\.(m4a|mp4)$/i.test(namedExt):namedExt.toLowerCase()===".wav");
  if(!matches)throw new Error("Расширение имени файла не соответствует его формату.");
  const name=namedExt?original:original+ext,lock=LockService.getScriptLock();lock.waitLock(10000);let file=null;
  try{
    const sh=chatAttachments_(),rows=sh.getDataRange().getValues(),m=headerMap_(sh),now=Date.now();let pending=0;
    rows.slice(1).forEach(function(r,i){if(String(r[m.ConversationId]||"")!==conversationId||email_(r[m.UploadedBy])!==ctx.user.email||String(r[m.Status]||"")!=="pending")return;const created=new Date(r[m.CreatedAt]||0).getTime();if(created&&now-created>24*60*60*1000){try{DriveApp.getFileById(String(r[m.DriveFileId]||"")).setTrashed(true);}catch(e){}updateMappedRecord_(sh,i+2,{Status:"expired"});}else pending++;});
    if(pending>=5)throw new Error("Можно подготовить не более пяти вложений одновременно.");
    const folder=chatAttachmentFolder_();file=folder.createFile(Utilities.newBlob(bytes,mime,name));assertPortalPrivateFile_(file,folder,null);
    const id=Utilities.getUuid();appendMappedRecord_(sh,{Id:id,ConversationId:conversationId,MessageId:"",UploadedBy:ctx.user.email,DriveFileId:file.getId(),FileName:name,MimeType:mime,Size:bytes.length,Status:"pending",CreatedAt:new Date().toISOString()});
    return {success:true,id:id,fileName:name,mimeType:mime,size:bytes.length};
  }catch(error){if(file){try{file.setTrashed(true);}catch(e){}}throw error;}finally{lock.releaseLock();}
}
function discardChatAttachments_(data){
  const conversationId=String(data.conversationId||""),ctx=chatRequireAccess_(data,conversationId);
  const ids=Array.isArray(data.attachmentIds)?data.attachmentIds.map(function(x){return String(x||"").trim();}).filter(Boolean):[];
  if(!ids.length||ids.length>5||new Set(ids).size!==ids.length)throw new Error("Укажите от 1 до 5 разных вложений.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const sh=chatAttachments_(),rows=sh.getDataRange().getValues(),m=headerMap_(sh);
    const targets=ids.map(function(id){const index=rows.slice(1).findIndex(function(r){return String(r[m.Id]||"")===id;});if(index<0)throw new Error("Вложение не найдено.");const row=rows[index+1];if(String(row[m.ConversationId]||"")!==conversationId||email_(row[m.UploadedBy])!==ctx.user.email||String(row[m.Status]||"")!=="pending")throw new Error("Нельзя удалить это вложение.");return {row:index+2,driveId:String(row[m.DriveFileId]||"")};});
    targets.forEach(function(t){if(t.driveId)DriveApp.getFileById(t.driveId).setTrashed(true);updateMappedRecord_(sh,t.row,{Status:"discarded"});});
    return {success:true,discarded:targets.length};
  }finally{lock.releaseLock();}
}
function getChatAttachment_(data){
  const conversationId=String(data.conversationId||"");chatRequireAccess_(data,conversationId);const id=String(data.attachmentId||"");
  if(!id)throw new Error("Не указан файл.");
  const sh=chatAttachments_(),rows=sh.getDataRange().getValues(),m=headerMap_(sh),row=rows.slice(1).find(function(r){return String(r[m.Id]||"")===id&&String(r[m.ConversationId]||"")===conversationId&&String(r[m.Status]||"")==="attached";});
  if(!row)throw new Error("Вложение не найдено.");
  const messages=chatMessages_(),messageRows=messages.getDataRange().getValues(),messageMap=headerMap_(messages);
  const linkedMessage=messageRows.slice(1).find(function(r){return String(r[messageMap.MessageId]||"")===String(row[m.MessageId]||"")&&String(r[messageMap.ConversationId]||"")===conversationId&&!String(r[messageMap.DeletedAt]||"");});
  if(!linkedMessage)throw new Error("Сообщение с вложением удалено или недоступно.");
  const folder=chatAttachmentFolder_(),file=assertPortalPrivateFile_(DriveApp.getFileById(String(row[m.DriveFileId]||"")),folder,null),blob=file.getBlob(),bytes=blob.getBytes(),mime=String(blob.getContentType()||"");
  if(bytes.length>3000000||mime!==String(row[m.MimeType]||""))throw new Error("Файл не прошёл проверку размера или типа.");
  return {success:true,fileName:String(row[m.FileName]||file.getName()),mimeType:mime,data:Utilities.base64Encode(bytes),size:bytes.length};
}
function sendChatMessage_(data) {
  const id=String(data.conversationId||""), body=String(data.body||"").trim(), nonce=chatText_(data.clientNonce,100);
  const attachmentIds=Array.isArray(data.attachmentIds)?data.attachmentIds.map(function(x){return String(x||"").trim();}).filter(Boolean):[];
  if(attachmentIds.length>5||new Set(attachmentIds).size!==attachmentIds.length)throw new Error("Можно прикрепить не более пяти разных файлов.");
  if((!body&&!attachmentIds.length)||body.length>4000) throw new Error("Введите сообщение или прикрепите файл (текст — до 4000 символов).");
  if(!nonce) throw new Error("Не указан ключ защиты от повторной отправки.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const ctx=chatRequireAccess_(data,id), type=String(ctx.conversation.data[ctx.conversation.map.Type]||"group"), role=String(ctx.member.data[ctx.member.map.Role]||"member");
    if(type==="channel" && role!=="owner" && role!=="admin") throw new Error("Публиковать сообщения в канале могут только администраторы.");
    const sh=chatMessages_(), m=headerMap_(sh), last=sh.getLastRow();
    if(last>1){
      const conv=sh.getRange(2,m.ConversationId+1,last-1,1).getValues(), senders=sh.getRange(2,m.SenderEmail+1,last-1,1).getValues(), nonces=sh.getRange(2,m.ClientNonce+1,last-1,1).getValues(), ids=sh.getRange(2,m.MessageId+1,last-1,1).getValues();
      for(let i=0;i<conv.length;i++) if(String(conv[i][0]||"")===id && email_(senders[i][0])===ctx.user.email && String(nonces[i][0]||"")===nonce) return {success:true,id:String(ids[i][0]||""),duplicate:true};
    }
    const attachmentSheet=chatAttachments_(),attachmentRows=attachmentSheet.getDataRange().getValues(),attachmentMap=headerMap_(attachmentSheet);
    const selectedAttachments=attachmentIds.map(function(fileId){const index=attachmentRows.slice(1).findIndex(function(row){return String(row[attachmentMap.Id]||"")===fileId;});if(index<0)throw new Error("Одно из вложений не найдено.");const row=attachmentRows[index+1];if(String(row[attachmentMap.ConversationId]||"")!==id||email_(row[attachmentMap.UploadedBy])!==ctx.user.email||String(row[attachmentMap.Status]||"")!=="pending")throw new Error("Нет доступа к одному из вложений или оно уже отправлено.");return index+2;});
    const now=new Date().toISOString(), messageId=Utilities.getUuid(), replyTo=String(data.replyToMessageId||"").trim();
    if(replyTo){
      let validReply=false;
      if(last>1){const conv=sh.getRange(2,m.ConversationId+1,last-1,1).getValues(),ids=sh.getRange(2,m.MessageId+1,last-1,1).getValues(),deleted=sh.getRange(2,m.DeletedAt+1,last-1,1).getValues();for(let i=0;i<conv.length;i++)if(String(ids[i][0]||"")===replyTo&&String(conv[i][0]||"")===id&&!String(deleted[i][0]||"")){validReply=true;break;}}
      if(!validReply)throw new Error("Нельзя ответить на это сообщение.");
    }
    appendMappedRecord_(sh,{MessageId:messageId,ConversationId:id,SenderEmail:ctx.user.email,Body:body,CreatedAt:now,EditedAt:"",DeletedAt:"",ReplyToMessageId:replyTo,ClientNonce:nonce});
    selectedAttachments.forEach(function(rowNumber){updateMappedRecord_(attachmentSheet,rowNumber,{MessageId:messageId,Status:"attached"});});
    const preview=body||(attachmentIds.length===1?"📎 Вложение":"📎 "+attachmentIds.length+" вложения");
    updateMappedRecord_(chatConversations_(),ctx.conversation.row,{UpdatedAt:now,LastMessageAt:now,LastMessagePreview:preview.slice(0,120)});
    chatActiveMembers_(id).forEach(function(member){if(member.email!==ctx.user.email)createNotification_(member.email,"chat","Новое сообщение","Откройте чат, чтобы прочитать новое сообщение.",ctx.courseId,id);});
    return {success:true,id:messageId,createdAt:now,attachments:attachmentIds.length};
  } finally {lock.releaseLock();}
}function editChatMessage_(data) {
  const id=String(data.conversationId||""), messageId=String(data.messageId||""), body=String(data.body||"").trim();
  if(!body || body.length>4000) throw new Error("Сообщение должно содержать от 1 до 4000 символов.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const ctx=chatRequireAccess_(data,id), sh=chatMessages_(), m=headerMap_(sh), last=sh.getLastRow();
    if(last>1){
      const ids=sh.getRange(2,m.MessageId+1,last-1,1).getValues(),convs=sh.getRange(2,m.ConversationId+1,last-1,1).getValues(),senders=sh.getRange(2,m.SenderEmail+1,last-1,1).getValues(),deleted=sh.getRange(2,m.DeletedAt+1,last-1,1).getValues();
      for(let i=0;i<ids.length;i++)if(String(ids[i][0]||"")===messageId&&String(convs[i][0]||"")===id){
        if(email_(senders[i][0])!==ctx.user.email||String(deleted[i][0]||""))throw new Error("Нельзя изменить это сообщение.");
        const now=new Date().toISOString();updateMappedRecord_(sh,i+2,{Body:body,EditedAt:now});return {success:true,editedAt:now};
      }
    }
    throw new Error("Сообщение не найдено.");
  } finally {lock.releaseLock();}
}function deleteChatMessage_(data) {
  const id=String(data.conversationId||""), messageId=String(data.messageId||"");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const ctx=chatRequireAccess_(data,id), sh=chatMessages_(), m=headerMap_(sh), last=sh.getLastRow();
    if(last>1){
      const ids=sh.getRange(2,m.MessageId+1,last-1,1).getValues(),convs=sh.getRange(2,m.ConversationId+1,last-1,1).getValues(),senders=sh.getRange(2,m.SenderEmail+1,last-1,1).getValues(),deleted=sh.getRange(2,m.DeletedAt+1,last-1,1).getValues();
      for(let i=0;i<ids.length;i++)if(String(ids[i][0]||"")===messageId&&String(convs[i][0]||"")===id){
        if(email_(senders[i][0])!==ctx.user.email||String(deleted[i][0]||""))throw new Error("Нельзя удалить это сообщение.");
        updateMappedRecord_(sh,i+2,{Body:"",DeletedAt:new Date().toISOString()});return {success:true};
      }
    }
    throw new Error("Сообщение не найдено.");
  } finally {lock.releaseLock();}
}function toggleChatReaction_(data){
  const id=String(data.conversationId||""),messageId=String(data.messageId||""),reaction=String(data.reaction||"");
  if(["like","heart","laugh","wow"].indexOf(reaction)<0)throw new Error("Неизвестная реакция.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const ctx=chatRequireAccess_(data,id),sh=chatMessages_(),m=headerMap_(sh),last=sh.getLastRow();
    for(let row=2;row<=last;row++){
      const values=sh.getRange(row,1,1,sh.getLastColumn()).getValues()[0];
      if(String(values[m.MessageId]||"")!==messageId||String(values[m.ConversationId]||"")!==id||String(values[m.DeletedAt]||""))continue;
      let reactions={};try{reactions=JSON.parse(String(values[m.ReactionsJSON]||"{}"))||{};}catch(_){reactions={};}
      if(reactions[ctx.user.email]===reaction)delete reactions[ctx.user.email];else reactions[ctx.user.email]=reaction;
      updateMappedRecord_(sh,row,{ReactionsJSON:JSON.stringify(reactions)});
      const counts={like:0,heart:0,laugh:0,wow:0};Object.keys(reactions).forEach(function(email){if(Object.prototype.hasOwnProperty.call(counts,reactions[email]))counts[reactions[email]]++;});
      return {success:true,myReaction:reactions[ctx.user.email]||"",reactions:counts};
    }
    throw new Error("Сообщение не найдено.");
  }finally{lock.releaseLock();}
}
function pinChatMessage_(data){
  const id=String(data.conversationId||""),messageId=String(data.messageId||""),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const ctx=chatRequireAccess_(data,id);chatRequireManager_(ctx);const sh=chatMessages_(),m=headerMap_(sh),last=sh.getLastRow();
    for(let row=2;row<=last;row++){
      const values=sh.getRange(row,1,1,sh.getLastColumn()).getValues()[0];
      if(String(values[m.MessageId]||"")!==messageId||String(values[m.ConversationId]||"")!==id||String(values[m.DeletedAt]||""))continue;
      const pinned=!!String(values[m.PinnedAt]||"");
      updateMappedRecord_(sh,row,{PinnedAt:pinned?"":new Date().toISOString(),PinnedBy:pinned?"":ctx.user.email});
      return {success:true,pinned:!pinned};
    }
    throw new Error("Сообщение не найдено.");
  }finally{lock.releaseLock();}
}
function addChatMember_(data) {
  const id=String(data.conversationId||""), targetEmail=email_(data.memberEmail);
  if(!targetEmail) throw new Error("Не указан участник.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const ctx=chatRequireAccess_(data,id);chatRequireManager_(ctx);
    const target=userByEmail_(targetEmail);if(!target)throw new Error("Не удалось добавить участника.");
    if(ctx.courseId && !hasCourseAccess_(target,ctx.courseId))throw new Error("Не удалось добавить участника.");
    const existing=chatFindMember_(id,targetEmail), now=new Date().toISOString();
    if(existing && String(existing.data[existing.map.Status]||"")==="active")return {success:true,alreadyMember:true};
    if(existing)updateMappedRecord_(chatMembers_(),existing.row,{Role:"member",AddedBy:ctx.user.email,AddedAt:now,Status:"active",LastReadAt:""});
    else appendMappedRecord_(chatMembers_(),{ConversationId:id,MemberEmail:targetEmail,Role:"member",AddedBy:ctx.user.email,AddedAt:now,LastReadAt:"",MutedAt:"",Status:"active"});
    createNotification_(targetEmail,"chat","Вас добавили в чат","Вам доступен новый чат.",ctx.courseId,id);
    return {success:true};
  } finally {lock.releaseLock();}
}
function removeChatMember_(data) {
  const id=String(data.conversationId||""), targetEmail=email_(data.memberEmail);
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const ctx=chatRequireAccess_(data,id);chatRequireManager_(ctx);
    const target=chatFindMember_(id,targetEmail);
    if(!target || String(target.data[target.map.Status]||"")!=="active")throw new Error("Участник не найден.");
    if(String(target.data[target.map.Role]||"")==="owner")throw new Error("Владельца чата нельзя удалить.");
    updateMappedRecord_(chatMembers_(),target.row,{Status:"removed"});return {success:true};
  } finally {lock.releaseLock();}
}
function leaveChatConversation_(data) {
  const id=String(data.conversationId||""), ctx=chatRequireAccess_(data,id);
  if(String(ctx.member.data[ctx.member.map.Role]||"")==="owner")throw new Error("Владелец должен передать права или архивировать чат.");
  updateMappedRecord_(chatMembers_(),ctx.member.row,{Status:"left"});return {success:true};
}
function markChatRead_(data) {
  const id=String(data.conversationId||""), ctx=chatRequireAccess_(data,id);
  updateMappedRecord_(chatMembers_(),ctx.member.row,{LastReadAt:new Date().toISOString()});return {success:true};
}
function updateChatConversation_(data) {
  const id=String(data.conversationId||""), ctx=chatRequireAccess_(data,id);chatRequireManager_(ctx);
  const title=chatText_(data.title,100), description=chatText_(data.description,500);
  if(!title)throw new Error("Название чата обязательно.");
  updateMappedRecord_(chatConversations_(),ctx.conversation.row,{Title:title,Description:description,UpdatedAt:new Date().toISOString()});return {success:true};
}
function archiveChatConversation_(data) {
  const id=String(data.conversationId||""), ctx=chatRequireAccess_(data,id);chatRequireManager_(ctx);
  updateMappedRecord_(chatConversations_(),ctx.conversation.row,{Status:"archived",UpdatedAt:new Date().toISOString()});return {success:true};
}

/* ---------- In-app notifications ---------- */
function createNotification_(recipientEmail, type, title, message, courseId, relatedId) {
  const recipient=email_(recipientEmail); if(!recipient)return;
  notifications_().appendRow([Utilities.getUuid(),recipient,String(type||"info").slice(0,40),String(title||"Уведомление").slice(0,180),String(message||"").slice(0,500),String(courseId||""),String(relatedId||""),new Date().toISOString(),""]);
}

// Рассылает уведомление всем преподавателям, имеющим доступ к дисциплине,
// и администратору. Это надёжнее, чем уведомлять только автора задания.
function notifyCourseStaff_(courseId, type, title, message, relatedId) {
  const sh=users_(), values=sh.getDataRange().getValues(), m=headerMap_(sh), sent={};
  values.slice(1).forEach(function(row) {
    const role=String(row[m.Role]||"").toLowerCase(), mail=email_(row[m.Email]);
    if(!mail || sent[mail]) return;
    const recipient={email:mail,role:role,courses:String(row[m.Courses]||"")};
    if(role==="admin" || (role==="teacher" && hasCourseAccess_(recipient,courseId))) {
      createNotification_(mail,type,title,message,courseId,relatedId);
      sent[mail]=true;
    }
  });
  return Object.keys(sent).length;
}
function getNotifications_(data) {
  const user=auth_(data),sh=notifications_(),vals=sh.getDataRange().getValues(),m=headerMap_(sh);
  const items=vals.slice(1).map(function(r,i){
    if(email_(r[m.RecipientEmail])!==user.email)return null;
    return {id:String(r[m.Id]||""),type:String(r[m.Type]||"info"),title:String(r[m.Title]||""),message:String(r[m.Message]||""),courseId:String(r[m.CourseId]||""),relatedId:String(r[m.RelatedId]||""),createdAt:String(r[m.CreatedAt]||""),readAt:String(r[m.ReadAt]||""),row:i+2};
  }).filter(Boolean).sort(function(a,b){return String(b.createdAt).localeCompare(String(a.createdAt));}).slice(0,60);
  return {success:true,notifications:items,unread:items.filter(function(x){return !x.readAt;}).length};
}
function markNotificationRead_(data) {
  const user=auth_(data),id=String(data.id||"");if(!id)throw new Error("Не указано уведомление.");
  const sh=notifications_(),vals=sh.getDataRange().getValues(),m=headerMap_(sh);
  for(let i=1;i<vals.length;i++)if(String(vals[i][m.Id]||"")===id){
    if(email_(vals[i][m.RecipientEmail])!==user.email)throw new Error("Нет доступа к этому уведомлению.");
    if(!vals[i][m.ReadAt])sh.getRange(i+1,m.ReadAt+1).setValue(new Date().toISOString());
    return {success:true};
  }
  throw new Error("Уведомление не найдено.");
}
function markAllNotificationsRead_(data) {
  const user=auth_(data),lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const sh=notifications_(),vals=sh.getDataRange().getValues(),m=headerMap_(sh),now=new Date().toISOString();let count=0;
    for(let i=1;i<vals.length;i++)if(email_(vals[i][m.RecipientEmail])===user.email&&!vals[i][m.ReadAt]){sh.getRange(i+1,m.ReadAt+1).setValue(now);count++;}
    return {success:true,updated:count};
  } finally {lock.releaseLock();}
}

function assignmentResultRecords_(emailFilter) {
  const as=assignments_(),av=as.getDataRange().getValues(),ah=headerMap_(as);
  const ss=assignmentSubmissions_(),sh=headerMap_(ss),byId={},wanted=emailFilter?email_(emailFilter):"";
  let submissions=[];
  const submissionLastRow=ss.getLastRow(),submissionLastColumn=ss.getLastColumn();
  if(wanted&&submissionLastRow>1&&sh.StudentEmail!==undefined){
    // Find this student's submissions in the email column; avoid downloading every student's answer payload.
    const matches=ss.getRange(2,sh.StudentEmail+1,submissionLastRow-1,1).createTextFinder(wanted).matchEntireCell(true).matchCase(false).findAll();
    submissions=matches.map(function(cell){return ss.getRange(cell.getRow(),1,1,submissionLastColumn).getValues()[0];});
    submissions=submissions.filter(function(row){return email_(row[sh.StudentEmail])===wanted;});
  }else{
    submissions=ss.getDataRange().getValues().slice(1);
  }
  const wantedIds=new Set(submissions.map(function(row){return String(row[sh.Id]||"");}).filter(Boolean));
  const hs=assignmentSubmissionHistory_(),hm=headerMap_(hs),historyLastRow=hs.getLastRow(),attemptCounts={};
  if(historyLastRow>1&&hm.SubmissionId!==undefined&&(!wanted||wantedIds.size)){
    // Only SubmissionId is needed to count attempts; Answer and other history payloads stay unloaded.
    const historyIds=hs.getRange(2,hm.SubmissionId+1,historyLastRow-1,1).getValues();
    historyIds.forEach(function(row){
      const sid=String(row[0]||"");
      if(sid&&(!wanted||wantedIds.has(sid)))attemptCounts[sid]=(attemptCounts[sid]||0)+1;
    });
  }
  av.slice(1).forEach(function(r){if(r[ah.Id])byId[String(r[ah.Id])]=r;});
  return submissions.filter(function(r){return r[sh.Id]&&(!wanted||email_(r[sh.StudentEmail])===wanted);}).map(function(r){
    const a=byId[String(r[sh.AssignmentId])];if(!a)return null;
    const grade=r[sh.Grade]===""||r[sh.Grade]===null?"":Number(r[sh.Grade]);
    return {email:email_(r[sh.StudentEmail]),name:String(r[sh.StudentName]||""),group:normalizeGroupName_(r[sh.Group]),testId:"assignment_"+String(a[ah.Id]),testTitle:"Задание: "+String(a[ah.Title]||""),grade:grade,score:grade===""?0:grade,maxScore:5,percent:grade===""?0:grade*20,timeSpent:0,attempts:Math.max(1,attemptCounts[String(r[sh.Id])]||1),finishedAt:String(r[sh.SubmittedAt]||""),courseId:normalizeCourseId_(a[ah.CourseId]),payload:String(r[sh.Answer]||""),assignmentStatus:String(r[sh.Status]||"submitted"),feedback:String(r[sh.Feedback]||""),assignmentId:String(a[ah.Id])};
  }).filter(Boolean);
}

function getResults_(data) {
  const user=auth_(data);
  if(user.role!=="admin"&&user.role!=="teacher")throw new Error("Недостаточно прав.");
  const resultsSheet=results_(),resultMap=headerMap_(resultsSheet);
  let list=resultsSheet.getDataRange().getValues().slice(1).filter(function(r){return !!r[0];}).map(function(r){
    const submission=String(r[resultMap.Submission]===undefined?r[13]||"":r[resultMap.Submission]||"");
    const feedbackMatch=submission.match(/\\n\\nКомментарий преподавателя:([\\s\\S]*)$/);
    const storedFeedback=resultMap.Feedback===undefined?"":String(r[resultMap.Feedback]||"");
    const legacyFeedback=Number(r[5])>=2&&feedbackMatch?String(feedbackMatch[1]||"").trim():"";
    return {email:r[0],name:r[1],group:normalizeGroupName_(r[2]),testId:r[3],testTitle:r[4],grade:r[5],score:r[6],maxScore:r[7],percent:r[8],timeSpent:r[9],attempts:r[10],finishedAt:r[11],date:String(r[11]||"").slice(0,10),courseId:normalizeCourseId_(r[12]),payload:submission.replace(/\\n\\nКомментарий преподавателя:[\\s\\S]*$/,""),feedback:storedFeedback||legacyFeedback};
  });
  const sh=users_(),vals=sh.getDataRange().getValues(),m=headerMap_(sh),protectedBanks=protectedQuestionBankMap_();
  // Индексируем уже загруженные результаты один раз: без этого каждый legacy-результат
  // сравнивался со всем массивом и отчёт резко замедлялся по мере роста журнала.
  function resultCourseKey_(value){const v=normalizeCourseId_(value);return /^-?\d+(?:\.\d+)?$/.test(v)?String(Number(v)):v;}
  const resultKeys=new Set(list.map(function(x){return JSON.stringify([email_(x.email),String(x.testId),resultCourseKey_(x.courseId)]);}));
  const assignmentKeys=new Set(list.map(function(x){return JSON.stringify([email_(x.email),String(x.testId)]);}));
  vals.slice(1).forEach(function(row){
    if(String(row[m.Role]||"").toLowerCase()!=="student")return;
    let p={};try{p=JSON.parse(row[m.Payload]||"{}");}catch(e){}
    const rs=p.results||{};
    Object.keys(rs).forEach(function(key){
      const rec=rs[key];if(!rec||typeof rec!=="object"||rec.grade==null||!isTrustedLegacyGrade_(rec))return;
      const email=email_(row[m.Email]);
      let cid=normalizeCourseId_(rec.courseId||"");
      if(!cid){
        const matches=CFG.COURSES.filter(function(id){return key.indexOf(id)>=0;});
        if(matches.length===1)cid=matches[0];
        else{const enrolled=String(row[m.Courses]||"").split(",").filter(Boolean);if(enrolled.length===1)cid=enrolled[0];}
      }
      const resultKey=JSON.stringify([email,String(key),resultCourseKey_(cid)]);
      if(resultKeys.has(resultKey))return;
      if(isProtectedAssessment_(key,cid,protectedBanks))return;
      resultKeys.add(resultKey);
      assignmentKeys.add(JSON.stringify([email,String(key)]));
      list.push({email:email,name:row[m.Name],group:normalizeGroupName_(row[m.Group]),testId:key,testTitle:rec.testTitle||key,grade:rec.grade,score:rec.score||0,maxScore:rec.max||rec.maxScore||0,percent:rec.percent||0,timeSpent:rec.timeSpent||0,attempts:rec.attempts||1,finishedAt:rec.finishedAt||"",courseId:cid});
    });
  });
  assignmentResultRecords_().forEach(function(x){
    const key=JSON.stringify([x.email,String(x.testId)]);
    if(!assignmentKeys.has(key)){assignmentKeys.add(key);list.push(x);}
  });
  if(user.role==="teacher")list=list.filter(function(x){return hasCourseAccess_(user,x.courseId);});
  if(data.courseId)list=list.filter(function(x){return sameCourseId_(x.courseId,data.courseId);});
  list.sort(function(a,b){return String(b.finishedAt).localeCompare(String(a.finishedAt));});
  return {success:true,results:list};
}

function getPublicSubjectRatings_(data) {
  // Публичная таблица содержит только ФИО, группу и агрегированные учебные показатели.
  // Email и исходные payload обучающихся не возвращаются.
  const user = auth_(data);
  const rows = results_().getDataRange().getValues().slice(1).filter(function (r) { return !!r[0]; });
  // Совместимость со старой схемой: часть результатов может храниться в students.payload.
  const userSheet = users_(), userValues = userSheet.getDataRange().getValues(), userMap = headerMap_(userSheet), protectedBanks=protectedQuestionBankMap_();
  userValues.slice(1).forEach(function (row) {
    if (String(row[userMap.Role] || "").toLowerCase() !== "student" || !row[userMap.Email]) return;
    let payload = {};
    try { payload = JSON.parse(row[userMap.Payload] || "{}"); } catch (e) {}
    const legacy = payload.results || {};
    Object.keys(legacy).forEach(function (testId) {
      const rec = legacy[testId];
      if (!rec || typeof rec !== "object" || rec.grade == null || !isTrustedLegacyGrade_(rec)) return;
      let courseId = String(rec.courseId || "");
      if (!courseId) {
        const matches = CFG.COURSES.filter(function (id) { return testId.indexOf(id) >= 0; });
        if (matches.length === 1) courseId = matches[0];
        else {
          const enrolled = String(row[userMap.Courses] || "").split(",").filter(Boolean);
          if (enrolled.length === 1) courseId = enrolled[0];
        }
      }
      if (!courseId || isProtectedAssessment_(testId,courseId,protectedBanks)) return;
      const email = email_(row[userMap.Email]);
      if (rows.some(function (r) { return email_(r[0]) === email && String(r[3]) === String(testId) && String(r[12] || "") === courseId; })) return;
      rows.push([
        email, row[userMap.Name], row[userMap.Group], testId, rec.testTitle || testId,
        rec.grade, rec.score || 0, rec.max || rec.maxScore || 0, rec.percent || 0,
        rec.timeSpent || 0, rec.attempts || 1, rec.finishedAt || "", courseId
      ]);
    });
  });
  // Assignment submissions are stored separately from Results. Include reviewed
  // assignments here so public subject averages match the student's course summary
  // and the teacher journal instead of silently omitting manually graded work.
  const reviewedAssignmentKeys = Object.create(null);
  assignmentResultRecords_().forEach(function (x) {
    if (x.grade === "" || x.grade === null || x.grade === undefined) return;
    reviewedAssignmentKeys[JSON.stringify([x.email, x.courseId, x.testId])] = true;
    rows.push([
      x.email, x.name, x.group, x.testId, x.testTitle, x.grade,
      x.score, x.maxScore, x.percent, x.timeSpent, x.attempts,
      x.finishedAt, x.courseId
    ]);
  });
  const latest = {};
  rows.forEach(function (r) {
    const email = email_(r[0]), courseId = String(r[12] || "");
    if (!courseId || ((user.role === "student" || user.role === "teacher") && !hasCourseAccess_(user, courseId))) return;
    const testId = String(r[3] || ""), stamp = String(r[11] || "");
    const key = email + "|" + courseId + "|" + testId;
    if (!latest[key] || stamp >= String(latest[key][11] || "")) latest[key] = r;
  });
  const grouped = {};
  Object.keys(latest).forEach(function (key) {
    const r = latest[key], courseId = String(r[12] || ""), studentKey = email_(r[0]);
    if (!grouped[courseId]) grouped[courseId] = {};
    if (!grouped[courseId][studentKey]) grouped[courseId][studentKey] = {
      name: String(r[1] || "Обучающийся"), group: normalizeGroupName_(r[2]), gradeSum: 0, percentSum: 0, completed: 0
    };
    const st = grouped[courseId][studentKey], grade = Number(r[5]) || 0;
    const testId = String(r[3] || "");
    const assignmentKey = JSON.stringify([email_(r[0]), courseId, testId]);
    if (grade > 0 || reviewedAssignmentKeys[assignmentKey]) { st.gradeSum += grade; st.percentSum += Number(r[8]) || 0; st.completed += 1; }
  });
  const ratings = {};
  Object.keys(grouped).forEach(function (courseId) {
    ratings[courseId] = Object.keys(grouped[courseId]).map(function (key) {
      const st = grouped[courseId][key];
      return { name: st.name, group: st.group,
        averageGrade: st.completed ? Math.round(st.gradeSum / st.completed * 100) / 100 : 0,
        averagePercent: st.completed ? Math.round(st.percentSum / st.completed) : 0,
        completed: st.completed };
    }).sort(function (a, b) {
      return b.averageGrade - a.averageGrade || b.averagePercent - a.averagePercent || b.completed - a.completed;
    });
  });
  const subjectSummary = Object.keys(ratings).map(function (courseId) {
    const list = ratings[courseId], participants = list.length;
    const avg = participants ? list.reduce(function (sum, x) { return sum + x.averageGrade; }, 0) / participants : 0;
    return { courseId: courseId, participants: participants, averageGrade: Math.round(avg * 100) / 100 };
  }).sort(function (a, b) { return b.averageGrade - a.averageGrade || b.participants - a.participants; });
  return { success: true, ratings: ratings, subjects: subjectSummary };
}

function saveGCodeProgress_(data) {
  const user = auth_(data);
  if (user.role !== "student") throw new Error("Прогресс G-Code Lab доступен только обучающемуся.");
  const incoming = data.progress && typeof data.progress === "object" ? data.progress : {};
  const done = Array.isArray(incoming.done) ? Array.from(new Set(incoming.done.map(Number).filter(function(n){return Number.isInteger(n)&&n>=1&&n<=300;}))).slice(0,300) : [];
  const known = ["Первый запуск","Азбука G/M","Командир траектории","Геометр","Архитектор контуров","Буквенный мастер","Мастер алфавита","Словесный программист","Автор инструкций","Легенда ЧПУ"];
  const achievements = Array.isArray(incoming.achievements) ? incoming.achievements.filter(function(x){return known.indexOf(String(x))>=0;}) : [];
  const progress = { level: Math.max(1,Math.min(300,Math.floor(Number(incoming.level)||1))), xp: Math.max(0,Math.min(3000,Math.floor(Number(incoming.xp)||0))), done: done, achievements: achievements, streak: Math.max(0,Math.min(300,Math.floor(Number(incoming.streak)||0))), updatedAt: Number(incoming.updatedAt)||Date.now() };
  let payload = {};
  try { payload = JSON.parse(user.payload || "{}"); } catch (e) {}
  payload.gcodeProgress = progress;
  writeUserFields_(user, { Payload: JSON.stringify(payload), UpdatedAt: new Date().toISOString() });
  return { success: true, progress: progress };
}
function getMyCourseResults_(data) {
  const user=auth_(data),email=email_(user.email),requestedCourse=String(data.courseId||"");
  const resultSheet=results_(),resultMap=headerMap_(resultSheet);
  const list=resultSheet.getDataRange().getValues().slice(1).filter(function(r){
    return r[0]&&email_(r[0])===email&&(!requestedCourse||sameCourseId_(r[12],requestedCourse));
  }).map(function(r){
    return {testId:String(r[3]||""),testTitle:String(r[4]||r[3]||""),grade:r[5]===""||r[5]===null?"":Number(r[5])||0,score:Number(r[6])||0,maxScore:Number(r[7])||0,percent:Number(r[8])||0,timeSpent:Number(r[9])||0,finishedAt:String(r[11]||""),courseId:normalizeCourseId_(r[12]),payload:String(r[resultMap.Submission===undefined?13:resultMap.Submission]||""),feedback:String(resultMap.Feedback===undefined?"":r[resultMap.Feedback]||""),reviewedBy:String(resultMap.ReviewedBy===undefined?"":r[resultMap.ReviewedBy]||""),reviewedAt:String(resultMap.ReviewedAt===undefined?"":r[resultMap.ReviewedAt]||"")};
  });
  // auth_ already resolved this student's row; reuse its payload instead of downloading the full Users sheet again.
  let payload={};try{payload=JSON.parse(user.payload||"{}");}catch(e){}
  const legacy=payload.results||{},protectedBanks=protectedQuestionBankMap_();
  Object.keys(legacy).forEach(function(testId){
    const rec=legacy[testId];if(!rec||typeof rec!=="object"||rec.grade==null||!isTrustedLegacyGrade_(rec))return;
    let courseId=normalizeCourseId_(rec.courseId||"");
    if(!courseId){
      const matches=CFG.COURSES.filter(function(id){return testId.indexOf(id)>=0;});
      if(matches.length===1)courseId=matches[0];
      else{const enrolled=String(user.courses||"").split(",").filter(Boolean);if(enrolled.length===1)courseId=enrolled[0];}
    }
    if(requestedCourse&&!sameCourseId_(courseId,requestedCourse))return;
    if(isProtectedAssessment_(testId,courseId,protectedBanks))return;
    if(list.some(function(x){return x.testId===String(testId)&&sameCourseId_(x.courseId,courseId);}))return;
    list.push({testId:String(testId),testTitle:String(rec.testTitle||testId),grade:Number(rec.grade)||0,score:Number(rec.score)||0,maxScore:Number(rec.max||rec.maxScore)||0,percent:Number(rec.percent)||0,timeSpent:Number(rec.timeSpent)||0,finishedAt:String(rec.finishedAt||""),courseId:courseId});
  });
  // Оценки из журнала преподавателя хранятся в payload.manualGrades по дате.
  // У старого формата нет поля дисциплины, поэтому показываем их в общем журнале,
  // не приписывая произвольный курс.
  if(!requestedCourse){
    const manual=payload.manualGrades||{};
    Object.keys(manual).forEach(function(date){
      const value=manual[date];if(value===undefined||value===null||String(value).trim()==="")return;
      const id="manual_"+String(date);
      const parts=String(date).split(".");
      const isoDate=parts.length===3?(parts[2].length===2?"20"+parts[2]:parts[2])+"-"+parts[1]+"-"+parts[0]:"";
      // Once a legacy date-based mark has been migrated to Results, do not
      // show the same mark a second time beside its authoritative course row.
      if(list.some(function(x){
        if(x.testId===id)return true;
        return isoDate&&String(x.testId||"").indexOf("manual_")===0&&
          String(x.finishedAt||"").slice(0,10)===isoDate&&String(x.testTitle||"")==="Оценка за занятие";
      }))return;
      const numeric=Number(value);
      list.push({testId:id,testTitle:"Оценка преподавателя",grade:String(value),score:isFinite(numeric)?numeric:0,maxScore:5,percent:isFinite(numeric)?numeric*20:0,timeSpent:0,finishedAt:String(date),courseId:"",manual:true});
    });
  }
  assignmentResultRecords_(email).forEach(function(x){
    if((!requestedCourse||sameCourseId_(x.courseId,requestedCourse))&&!list.some(function(r){return r.testId===x.testId;})){
      list.push({testId:x.testId,testTitle:x.testTitle,grade:x.grade,score:x.score,maxScore:x.maxScore,percent:x.percent,timeSpent:0,finishedAt:x.finishedAt,courseId:x.courseId,payload:x.payload,assignmentStatus:x.assignmentStatus,feedback:x.feedback,assignmentId:x.assignmentId});
    }
  });
  list.sort(function(a,b){return String(a.finishedAt).localeCompare(String(b.finishedAt));});
  // Keep every attempt in results for the student's history, but calculate
  // summary statistics from only the latest attempt for each course/work pair.
  const latestByAssessment=Object.create(null);
  list.forEach(function(x){
    const key=JSON.stringify([normalizeCourseId_(x.courseId),String(x.testId||"")]);
    const previous=latestByAssessment[key];
    if(!previous||String(x.finishedAt||"")>=String(previous.finishedAt||""))latestByAssessment[key]=x;
  });
  const latestResults=Object.keys(latestByAssessment).map(function(key){return latestByAssessment[key];});
  const graded=latestResults.filter(function(x){return x.grade!==""&&x.grade!==null&&Number.isFinite(Number(x.grade))&&(Number(x.grade)>0||x.assignmentStatus==="reviewed");});
  const averageGrade=graded.length?Math.round(graded.reduce(function(n,x){return n+Number(x.grade||0);},0)/graded.length*100)/100:0;
  const averagePercent=graded.length?Math.round(graded.reduce(function(n,x){return n+Number(x.percent||0);},0)/graded.length):0;
  return {success:true,results:list,summary:{completed:latestResults.length,graded:graded.length,averageGrade:averageGrade,averagePercent:averagePercent}};
}

/* ---------- Assignments and student submissions ---------- */
function createAssignment_(data) {
  const courseId = String(data.courseId || "").trim();
  if (!courseId || CFG.COURSES.indexOf(courseId) < 0) throw new Error("Укажите корректную дисциплину.");
  const teacher = editor_(data, courseId);
  const title = String(data.title || "").trim().slice(0,180);
  const instructions = String(data.instructions || "").trim().slice(0,10000);
  const targetType = String(data.targetType || "");
  const rawTarget = String(data.targetValue || "").trim().slice(0,120);
  const targetValue = targetType === "individual" ? email_(rawTarget) : normalizeGroupName_(rawTarget);
  const dueAt = String(data.dueAt || "").trim();
  if (!title || !instructions) throw new Error("Заполните название и условие задания.");
  if (["group","individual"].indexOf(targetType) < 0 || !targetValue) throw new Error("Выберите адресата.");
  if (dueAt) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueAt)) throw new Error("Срок должен быть указан в формате даты.");
    const parts = dueAt.split("-").map(Number);
    const parsed = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    if (parsed.getUTCFullYear() !== parts[0] || parsed.getUTCMonth() !== parts[1] - 1 || parsed.getUTCDate() !== parts[2]) throw new Error("Указана некорректная дата срока.");
  }
  if (targetType === "individual" && targetValue.indexOf("@") < 1) throw new Error("Укажите корректный email обучающегося.");
  const us = users_(), rows = us.getDataRange().getValues(), um = headerMap_(us);
  const matches = rows.slice(1).filter(function(r) {
    if (String(r[um.Role] || "").toLowerCase() !== "student") return false;
    if (!hasCourseAccess_({role:"student",courses:String(r[um.Courses] || "")}, courseId)) return false;
    if (targetType === "individual") return email_(r[um.Email]) === targetValue;
    return normalizeGroupName_(r[um.Group]) === targetValue;
  });
  // Групповое назначение разрешено публиковать до регистрации обучающихся.
  if (targetType === "individual" && !matches.length) throw new Error("Обучающийся не найден или у него нет доступа к дисциплине.");
  const id = Utilities.getUuid(), now = new Date().toISOString();
  appendMappedRecord_(assignments_(), {
    Id:id, CourseId:courseId, Title:title,
    Topic:String(data.topic || "").trim().slice(0,180),
    Level:String(data.level || "Средний").slice(0,60),
    WorkType:String(data.workType || "Практическое задание").slice(0,80),
    DueAt:dueAt, TargetType:targetType, TargetValue:targetValue,
    Instructions:instructions, Criteria:String(data.criteria || "").slice(0,4000),
    CreatedBy:teacher.email, CreatedAt:now, Status:"active"
  });
  matches.forEach(function(row){
    const mail=email_(row[um.Email]);
    createNotification_(mail,"assignment","Новое учебное задание",
      "Вам назначена работа: «"+title+"»."+(dueAt?" Срок выполнения: "+dueAt+".":"")+
      " Откройте раздел «Назначенные мне работы».",courseId,id);
  });
  return {success:true,id:id,recipients:matches.length};
}
function getAssignments_(data) {
  const user = auth_(data);
  if (["student","teacher","admin"].indexOf(user.role) < 0) throw new Error("Недостаточно прав.");
  const sh = assignments_(), rows = sh.getDataRange().getValues(), h = headerMap_(sh);
  const ss = assignmentSubmissions_(), m = headerMap_(ss);
  const hs = assignmentSubmissionHistory_(), hm = headerMap_(hs), list = [];
  function rowsForStudent(sheet, map) {
    const lastRow = sheet.getLastRow(), lastColumn = sheet.getLastColumn();
    if (lastColumn < 1) return [];
    const header = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
    if (lastRow <= 1 || map.StudentEmail === undefined) return [header];
    // Student views must not download every student's answers or attempt history.
    const matches = sheet.getRange(2, map.StudentEmail + 1, lastRow - 1, 1)
      .createTextFinder(user.email).matchEntireCell(true).matchCase(false).findAll();
    const ownRows = matches.map(function(cell) {
      return sheet.getRange(cell.getRow(), 1, 1, lastColumn).getValues()[0];
    }).filter(function(row) { return email_(row[map.StudentEmail]) === user.email; });
    return [header].concat(ownRows);
  }
  const subs = user.role === "student" ? rowsForStudent(ss, m) : ss.getDataRange().getValues();
  const historyRows = user.role === "student" ? rowsForStudent(hs, hm) : hs.getDataRange().getValues();
  function historyFor(submission) {
    const sid = String(submission[m.Id] || "");
    const saved = historyRows.slice(1).filter(function(x){return String(x[hm.SubmissionId]||"")===sid;})
      .map(function(x){return {attempt:Number(x[hm.AttemptNo])||1,answer:String(x[hm.Answer]||""),submittedAt:String(x[hm.SubmittedAt]||""),grade:x[hm.Grade]===undefined||x[hm.Grade]===""?null:x[hm.Grade],feedback:String(x[hm.Feedback]||""),reviewedBy:String(x[hm.ReviewedBy]||""),reviewedAt:String(x[hm.ReviewedAt]||""),status:String(x[hm.Status]||""),attachments:(function(){try{return JSON.parse(String(x[hm.AttachmentsJSON]||"[]"));}catch(e){return [];}})()};})
      .sort(function(x,y){return x.attempt-y.attempt;});
    return saved.length?saved:[{attempt:1,answer:String(submission[m.Answer]||""),submittedAt:String(submission[m.SubmittedAt]||""),grade:submission[m.Grade]===undefined||submission[m.Grade]===""?null:submission[m.Grade],feedback:String(submission[m.Feedback]||""),reviewedBy:String(submission[m.ReviewedBy]||""),reviewedAt:String(submission[m.ReviewedAt]||""),status:String(submission[m.Status]||""),attachments:(function(){try{return JSON.parse(String(submission[m.AttachmentsJSON]||"[]"));}catch(e){return [];}})()}];
  }
  rows.slice(1).forEach(function(r){
    if (!r[h.Id]) return;
    const cid=String(r[h.CourseId]||""); if(!hasCourseAccess_(user,cid)) return;
    if(user.role==="student"){
      const typ=String(r[h.TargetType]||""),val=String(r[h.TargetValue]||"");
      if(typ!=="individual"&&typ!=="group")return;
      if(typ==="individual"&&email_(val)!==user.email)return;
      if(typ==="group"&&normalizeGroupName_(val)!==normalizeGroupName_(user.group))return;
      if(String(r[h.Status]||"active")!=="active")return;
    }
    const item={id:String(r[h.Id]),courseId:cid,title:String(r[h.Title]||""),topic:String(r[h.Topic]||""),level:String(r[h.Level]||""),workType:String(r[h.WorkType]||""),dueAt:String(r[h.DueAt]||""),targetType:String(r[h.TargetType]||""),targetValue:String(r[h.TargetValue]||""),instructions:String(r[h.Instructions]||""),criteria:String(r[h.Criteria]||""),createdAt:String(r[h.CreatedAt]||""),status:String(r[h.Status]||"active")};
    const own=subs.slice(1).filter(function(x){return String(x[m.AssignmentId])===item.id;});
    if(user.role==="student"){
      const ownStudent=own.filter(function(x){return email_(x[m.StudentEmail])===user.email;}).sort(function(x,y){return String(y[m.SubmittedAt]).localeCompare(String(x[m.SubmittedAt]));})[0];
      item.submission=ownStudent?{answer:String(ownStudent[m.Answer]||""),submittedAt:String(ownStudent[m.SubmittedAt]||""),status:String(ownStudent[m.Status]||"submitted"),grade:ownStudent[m.Grade]===""?null:ownStudent[m.Grade],feedback:String(ownStudent[m.Feedback]||""),attachments:(function(){try{return JSON.parse(String(ownStudent[m.AttachmentsJSON]||"[]"));}catch(e){return [];}})(),attempts:historyFor(ownStudent).length,history:historyFor(ownStudent)}:null;
    } else {
      item.submissions=own.map(function(x){const hist=historyFor(x);return {id:String(x[m.Id]),studentEmail:email_(x[m.StudentEmail]),studentName:String(x[m.StudentName]),group:normalizeGroupName_(x[m.Group]),answer:String(x[m.Answer]||""),submittedAt:String(x[m.SubmittedAt]||""),status:String(x[m.Status]||"submitted"),grade:x[m.Grade]===""?null:x[m.Grade],feedback:String(x[m.Feedback]||""),attachments:(function(){try{return JSON.parse(String(x[m.AttachmentsJSON]||"[]"));}catch(e){return [];}})(),attempts:hist.length,history:hist};});
    }
    list.push(item);
  });
  list.sort(function(x,y){return String(y.createdAt).localeCompare(String(x.createdAt));});
  return {success:true,assignments:list};
}

function assignmentEligible_(student, assignment) {
  const h = headerMap_(assignments_()), courseId = String(assignment[h.CourseId] || "");
  const type = String(assignment[h.TargetType] || ""), value = String(assignment[h.TargetValue] || "");
  const eligible = (type === "individual" && email_(value) === student.email) ||
    (type === "group" && normalizeGroupName_(value) === normalizeGroupName_(student.group));
  if (!hasCourseAccess_(student, courseId) || !eligible || String(assignment[h.Status] || "active") !== "active") {
    throw new Error("Это задание вам недоступно.");
  }
  return courseId;
}

function assignmentFileFolder_() {
  const props = PropertiesService.getScriptProperties(), key = "ASSIGNMENT_ATTACHMENT_FOLDER_ID";
  const saved = props.getProperty(key); let folder = null;
  if (saved) { try { folder = DriveApp.getFolderById(saved); } catch (e) {} }
  if (!folder) {
    folder = DriveApp.createFolder("Учебный портал — ответы и вложения студентов");
    props.setProperty(key, folder.getId());
  }
  folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  return folder;
}

function uploadAssignmentAttachment_(data) {
  const student = auth_(data);
  if (student.role !== "student") throw new Error("Прикреплять файлы к ответу может только обучающийся.");
  const assignmentId = String(data.assignmentId || "").trim();
  const as = assignments_(), rows = as.getDataRange().getValues(), h = headerMap_(as);
  const assignment = rows.slice(1).find(function(r) { return String(r[h.Id] || "") === assignmentId; });
  if (!assignment) throw new Error("Задание не найдено.");
  assignmentEligible_(student, assignment);

  const raw = String(data.dataUrl || "");
  const match = raw.match(/^data:(image\/(?:jpeg|png|webp)|application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document);base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) throw new Error("Поддерживаются фото JPG, PNG, WEBP и документы PDF, DOC, DOCX.");
  if (match[2].length > 4200000) throw new Error("Размер одного файла не должен превышать 3 МБ.");
  const bytes = Utilities.base64Decode(match[2]);
  if (!bytes.length || bytes.length > 3000000) throw new Error("Размер одного файла не должен превышать 3 МБ.");
  const mime = match[1].toLowerCase();
  const sig = bytes.slice(0, 8).map(function(b) { return (b + 256) % 256; });
  const starts = function(t) { return String.fromCharCode.apply(null, sig.slice(0, t.length)) === t; };
  const valid = mime === "application/pdf" ? starts("%PDF-") :
    mime === "image/jpeg" ? starts("\xFF\xD8\xFF") :
    mime === "image/png" ? starts("\x89PNG\r\n\x1A\n") :
    mime === "image/webp" ? starts("RIFF") && String.fromCharCode.apply(null, bytes.slice(8, 12)) === "WEBP" :
    mime === "application/msword" ? starts("\xD0\xCF\x11\xE0") :
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" && starts("PK\x03\x04");
  if (!valid) throw new Error("Содержимое файла не соответствует заявленному формату.");
  const original = String(data.fileName || "attachment").replace(/[\\/]/g, "_").slice(0, 100);
  const ext = mime === "image/jpeg" ? ".jpg" : mime === "image/png" ? ".png" : mime === "image/webp" ? ".webp" :
    mime === "application/pdf" ? ".pdf" : mime === "application/msword" ? ".doc" : ".docx";
  const namedExt = (original.match(/\.(jpg|jpeg|png|webp|pdf|doc|docx)$/i) || [])[0] || "";
  const extensionMatches = !namedExt || (mime === "image/jpeg" ? /^\.(jpg|jpeg)$/i.test(namedExt) :
    mime === "image/png" ? namedExt.toLowerCase() === ".png" : mime === "image/webp" ? namedExt.toLowerCase() === ".webp" :
    mime === "application/pdf" ? namedExt.toLowerCase() === ".pdf" :
    mime === "application/msword" ? namedExt.toLowerCase() === ".doc" : namedExt.toLowerCase() === ".docx");
  if (!extensionMatches) throw new Error("Расширение имени файла не соответствует его формату.");
  const name = namedExt ? original : original + ext;

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let file = null;
  try {
    const fs = assignmentFiles_(), fv = fs.getDataRange().getValues(), fm = headerMap_(fs), now = Date.now();
    let pending = 0;
    fv.slice(1).forEach(function(row, index) {
      if (email_(row[fm.StudentEmail]) !== student.email || String(row[fm.AssignmentId] || "") !== assignmentId ||
          String(row[fm.Status] || "") !== "pending") return;
      const created = new Date(row[fm.CreatedAt] || 0).getTime();
      if (isFinite(created) && created && now - created > 24 * 60 * 60 * 1000) {
        try { DriveApp.getFileById(String(row[fm.DriveFileId] || "")).setTrashed(true); } catch (e) {}
        updateMappedRecord_(fs, index + 2, {Status:"expired"});
      } else pending++;
    });
    if (pending >= 5) throw new Error("Уже загружено 5 файлов, которые ещё не отправлены. Отправьте их вместе с ответом или повторите попытку позже.");
    file = assignmentFileFolder_().createFile(Utilities.newBlob(bytes, mime, name));
    const id = Utilities.getUuid();
    appendMappedRecord_(fs, {Id:id,AssignmentId:assignmentId,StudentEmail:student.email,DriveFileId:file.getId(),
      FileName:name,MimeType:mime,Size:bytes.length,Status:"pending",CreatedAt:new Date().toISOString()});
    return {success:true,id:id,fileName:name,mimeType:mime,size:bytes.length};
  } catch (error) {
    if (file) { try { file.setTrashed(true); } catch (cleanupError) {} }
    throw error;
  } finally { lock.releaseLock(); }
}

function discardAssignmentAttachments_(data) {
  const student = auth_(data);
  if (student.role !== "student") throw new Error("Удалять незавершённые вложения может только обучающийся.");
  const ids = Array.isArray(data.attachmentIds) ? data.attachmentIds.map(function(id) { return String(id || "").trim(); }).filter(Boolean) : [];
  if (!ids.length || ids.length > 5 || new Set(ids).size !== ids.length) throw new Error("Укажите от 1 до 5 разных вложений.");

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const fs = assignmentFiles_(), rows = fs.getDataRange().getValues(), m = headerMap_(fs);
    const targets = ids.map(function(id) {
      const index = rows.slice(1).findIndex(function(row) { return String(row[m.Id] || "") === id; });
      if (index < 0) throw new Error("Одно из вложений не найдено.");
      const row = rows[index + 1];
      if (email_(row[m.StudentEmail]) !== student.email) throw new Error("Нет доступа к одному из вложений.");
      const status = String(row[m.Status] || "");
      if (status !== "pending" && status !== "attached" && status !== "discarded" && status !== "expired") {
        throw new Error("Нельзя удалить вложение в текущем состоянии.");
      }
      return { id:id, index:index + 2, row:row, status:status };
    });

    let discarded = 0, kept = 0;
    targets.forEach(function(target) {
      if (target.status !== "pending") { kept++; return; }
      const driveId = String(target.row[m.DriveFileId] || "");
      if (driveId) DriveApp.getFileById(driveId).setTrashed(true);
      updateMappedRecord_(fs, target.index, {Status:"discarded"});
      discarded++;
    });
    return {success:true,discarded:discarded,kept:kept};
  } finally {
    lock.releaseLock();
  }
}

function getAssignmentAttachment_(data) {
  const user = auth_(data), id = String(data.attachmentId || "");
  if (!id) throw new Error("Не указан файл ответа.");
  const fs = assignmentFiles_(), rows = fs.getDataRange().getValues(), m = headerMap_(fs);
  const record = rows.slice(1).find(function(r) { return String(r[m.Id] || "") === id; });
  if (!record || String(record[m.Status] || "") !== "attached") throw new Error("Вложение не найдено или ещё не отправлено.");
  const as = assignments_(), av = as.getDataRange().getValues(), ah = headerMap_(as);
  const assignment = av.slice(1).find(function(r) { return String(r[ah.Id] || "") === String(record[m.AssignmentId] || ""); });
  if (!assignment) throw new Error("Задание не найдено.");
  const courseId = String(assignment[ah.CourseId] || "");
  if (user.role === "student") {
    if (email_(record[m.StudentEmail]) !== user.email || !hasCourseAccess_(user, courseId)) throw new Error("У вас нет доступа к этому вложению.");
  } else if (user.role === "teacher" || user.role === "admin") {
    editor_(data, courseId);
  } else throw new Error("Недостаточно прав.");
  const file = DriveApp.getFileById(String(record[m.DriveFileId] || ""));
  const blob = file.getBlob(), content = blob.getBytes();
  if (content.length > 3000000) throw new Error("Файл превышает допустимый размер.");
  const mime = String(blob.getContentType() || record[m.MimeType] || "");
  if (mime !== String(record[m.MimeType] || "")) throw new Error("Тип сохранённого файла не совпадает с записью.");
  return {success:true,fileName:String(record[m.FileName] || file.getName()),mimeType:mime,data:Utilities.base64Encode(content),size:content.length};
}

function submitAssignment_(data) {
  const student = auth_(data);
  if (student.role !== "student") throw new Error("Отправлять ответы может только обучающийся.");
  const id = String(data.assignmentId || "");
  const answer = String(data.answer || "").trim().slice(0,12000);
  const attachmentIds = Array.isArray(data.attachmentIds) ? data.attachmentIds.map(String).filter(Boolean) : [];
  if (attachmentIds.length > 5 || new Set(attachmentIds).size !== attachmentIds.length) throw new Error("Можно прикрепить не более 5 разных файлов.");
  if (!id || (!answer && !attachmentIds.length)) throw new Error("Введите ответ или прикрепите хотя бы один файл.");
  const sh = assignments_(), rows = sh.getDataRange().getValues(), h = headerMap_(sh);
  const a = rows.slice(1).find(function(r){ return String(r[h.Id]) === id; });
  if (!a) throw new Error("Задание не найдено.");
  const cid = String(a[h.CourseId] || ""), typ = String(a[h.TargetType] || ""), val = String(a[h.TargetValue] || "");
  const eligible = (typ === "individual" && email_(val) === student.email) || (typ === "group" && normalizeGroupName_(val) === normalizeGroupName_(student.group));
  if (!hasCourseAccess_(student,cid) || !eligible || String(a[h.Status] || "active") !== "active") throw new Error("Это задание вам недоступно.");
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sub = assignmentSubmissions_(), v = sub.getDataRange().getValues(), m = headerMap_(sub);
    const i = v.slice(1).findIndex(function(r){ return String(r[m.AssignmentId]) === id && email_(r[m.StudentEmail]) === student.email; });
    const now = new Date().toISOString();
    const submissionId = i >= 0 ? String(v[i+1][m.Id]) : Utilities.getUuid();
    if (i >= 0 && String(v[i+1][m.Status] || "") === "reviewed") {
      const previousGrade = Number(v[i+1][m.Grade]);
      if (!isFinite(previousGrade) || previousGrade > 2) {
        throw new Error("Работа уже проверена и зачтена. Повторная отправка не требуется.");
      }
    }
    const hist = assignmentSubmissionHistory_(), hv = hist.getDataRange().getValues(), hm = headerMap_(hist);
    let filesSheet = null, fileRows = [], fm = {};
    if (attachmentIds.length) {
      filesSheet = assignmentFiles_();
      fileRows = filesSheet.getDataRange().getValues();
      fm = headerMap_(filesSheet);
    }
    const selectedFiles = attachmentIds.map(function(fileId) {
      const index = fileRows.slice(1).findIndex(function(row){return String(row[fm.Id]||"")===fileId;});
      if(index<0)throw new Error("Одно из вложений не найдено.");
      const row=fileRows[index+1];
      if(email_(row[fm.StudentEmail])!==student.email||String(row[fm.AssignmentId])!==id||String(row[fm.Status])!=="pending")throw new Error("Вложение принадлежит другому пользователю или уже использовано.");
      return {id:fileId,fileName:String(row[fm.FileName]||""),mimeType:String(row[fm.MimeType]||""),size:Number(row[fm.Size])||0};
    });
    const saved = hv.slice(1).filter(function(r){ return String(r[hm.SubmissionId] || "") === submissionId; });
    let attempt = saved.length + 1;
    if (i >= 0) {
      const previous = v[i+1], previousAt = String(previous[m.SubmittedAt] || now);
      const reviewSnapshot = {
        Grade:previous[m.Grade] === undefined ? "" : previous[m.Grade],
        Feedback:String(previous[m.Feedback] || ""),
        ReviewedBy:String(previous[m.ReviewedBy] || ""),
        ReviewedAt:String(previous[m.ReviewedAt] || ""),
        Status:String(previous[m.Status] || "submitted")
      };
      if (!saved.length) {
        appendMappedRecord_(hist, {Id:Utilities.getUuid(),AssignmentId:id,SubmissionId:submissionId,StudentEmail:student.email,StudentName:String(previous[m.StudentName] || student.name),Group:String(previous[m.Group] || student.group),Answer:String(previous[m.Answer] || ""),SubmittedAt:previousAt,AttemptNo:1,Grade:reviewSnapshot.Grade,Feedback:reviewSnapshot.Feedback,ReviewedBy:reviewSnapshot.ReviewedBy,ReviewedAt:reviewSnapshot.ReviewedAt,Status:reviewSnapshot.Status,AttachmentsJSON:String(previous[m.AttachmentsJSON]||"[]")});
        attempt = 2;
      } else {
        for (let h = hv.length - 1; h >= 1; h--) {
          if (String(hv[h][hm.SubmissionId] || "") === submissionId) {
            updateMappedRecord_(hist, h + 1, reviewSnapshot);
            break;
          }
        }
      }
    }
    appendMappedRecord_(hist, {Id:Utilities.getUuid(),AssignmentId:id,SubmissionId:submissionId,StudentEmail:student.email,StudentName:student.name,Group:student.group,Answer:answer,SubmittedAt:now,AttemptNo:attempt,AttachmentsJSON:JSON.stringify(selectedFiles),Grade:"",Feedback:"",ReviewedBy:"",ReviewedAt:"",Status:"submitted"});
    const record = {Id:submissionId,AssignmentId:id,StudentEmail:student.email,StudentName:student.name,Group:student.group,Answer:answer,SubmittedAt:now,Status:"submitted",AttachmentsJSON:JSON.stringify(selectedFiles),Grade:"",Feedback:"",ReviewedBy:"",ReviewedAt:""};
    if (i >= 0) updateMappedRecord_(sub, i + 2, record); else appendMappedRecord_(sub, record);
    selectedFiles.forEach(function(fileMeta) {
      const fileIndex=fileRows.slice(1).findIndex(function(row){return String(row[fm.Id]||"")===fileMeta.id;});
      if(fileIndex>=0)updateMappedRecord_(filesSheet,fileIndex+2,{Status:"attached",SubmissionId:submissionId,AttemptNo:attempt});
    });
    notifyCourseStaff_(cid,"submission",attempt > 1 ? "Повторная отправка задания" : "Новый ответ на задание",
      student.name + " (" + student.group + ") отправил(а) работу: " + String(a[h.Title] || "") + ". Откройте раздел «Задания и проверка работ».",id);
    return {success:true,submittedAt:now,attempt:attempt,submissionId:submissionId,attachments:selectedFiles};
  } finally { lock.releaseLock(); }
}
function gradeAssignment_(data) {
  const actor = auth_(data);
  if (actor.role !== "teacher" && actor.role !== "admin") throw new Error("Проверять ответы могут только преподаватели.");
  if (data.grade === undefined || data.grade === null || String(data.grade).trim() === "") throw new Error("Выберите оценку.");
  const grade = Number(data.grade);
  if (!isFinite(grade) || grade < 0 || grade > 5) throw new Error("Оценка должна быть от 0 до 5.");
  const id = String(data.submissionId || "");
  if (!id) throw new Error("Не указан ответ для проверки.");
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = assignmentSubmissions_(), vals = sh.getDataRange().getValues(), m = headerMap_(sh);
    const i = vals.slice(1).findIndex(function(r){ return String(r[m.Id]) === id; });
    if (i < 0) throw new Error("Ответ не найден.");
    const row = vals[i+1], aid = String(row[m.AssignmentId] || "");
    const as = assignments_(), av = as.getDataRange().getValues(), ah = headerMap_(as);
    const a = av.slice(1).find(function(r){ return String(r[ah.Id]) === aid; });
    if (!a) throw new Error("Назначение не найдено.");
    const courseId = String(a[ah.CourseId] || "");
    const teacher = editor_(data, courseId);
    const feedback = String(data.feedback || "").slice(0,4000);
    const currentGrade = row[m.Grade] === "" || row[m.Grade] == null ? null : Number(row[m.Grade]);
    const isRegrade = currentGrade !== null && isFinite(currentGrade) && currentGrade >= 0 && currentGrade <= 5 && String(row[m.Status] || "") === "reviewed";
    if (isRegrade && !(actor.role === "admin" && data.regrade === true)) {
      throw new Error("Работа уже проверена. Повторное выставление оценки доступно только администратору с явным подтверждением.");
    }
    const reviewedAt=new Date().toISOString();
    updateMappedRecord_(sh, i + 2, {Status:"reviewed",Grade:grade,Feedback:feedback,ReviewedBy:teacher.email,ReviewedAt:reviewedAt});
    // Keep the latest attempt snapshot in sync with the authoritative submission row
    // on the first review as well as on an explicitly authorized administrative regrade.
    const history=assignmentSubmissionHistory_(),historyRows=history.getDataRange().getValues(),historyMap=headerMap_(history);
    let latestHistoryRow=-1,latestAttempt=-1;
    historyRows.slice(1).forEach(function(historyRow,index){
      if(String(historyRow[historyMap.SubmissionId]||"")!==id)return;
      const attempt=Number(historyRow[historyMap.AttemptNo])||1;
      if(attempt>latestAttempt){latestAttempt=attempt;latestHistoryRow=index+2;}
    });
    if(latestHistoryRow>0)updateMappedRecord_(history,latestHistoryRow,{Grade:grade,Feedback:feedback,ReviewedBy:teacher.email,ReviewedAt:reviewedAt,Status:"reviewed"});
    appendAttemptAudit_({EventType:isRegrade?"assignment_regraded":"assignment_graded",ActorEmail:teacher.email,StudentEmail:email_(row[m.StudentEmail]),StudentName:String(row[m.StudentName] || ""),Group:String(row[m.Group] || ""),CourseId:courseId,TestId:"assignment_"+aid,TestTitle:"Задание: "+String(a[ah.Title] || ""),Grade:grade,Percent:grade*20});
    const retryNeeded=grade<=2;
    createNotification_(String(row[m.StudentEmail] || ""),retryNeeded?"assignment_retry":"grade",
      retryNeeded?"Работу нужно доработать":"Работа проверена",
      "По заданию «" + String(a[ah.Title] || "") + "» выставлена оценка: " + grade + "/5." +
      (feedback ? " Комментарий преподавателя: "+feedback : "") +
      (retryNeeded?" Исправь ошибки и отправь ответ повторно в разделе «Назначенные мне работы».":""),
      courseId,aid);
    return {success:true,retrySuggested:retryNeeded};
  } finally { lock.releaseLock(); }
}

/* ---------- Assignment due reminders ---------- */
// Устанавливается один раз вручную из редактора Google Apps Script.
// Запускает ежедневную проверку в часовом поясе проекта, ориентировочно в 09:00.
function installAssignmentReminderTrigger() {
  const existing=ScriptApp.getProjectTriggers().filter(function(t){return t.getHandlerFunction()==="sendAssignmentDueReminders_";});
  existing.forEach(function(t){ScriptApp.deleteTrigger(t);});
  ScriptApp.newTrigger("sendAssignmentDueReminders_").timeBased().everyDays(1).atHour(9).create();
  return "Ежедневное напоминание о сроках заданий включено (около 09:00, часовой пояс проекта).";
}

function sendAssignmentDueReminders_() {
  const now=new Date(),tomorrow=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
  const dueKey=Utilities.formatDate(tomorrow,Session.getScriptTimeZone(),"yyyy-MM-dd");
  const as=assignments_(),av=as.getDataRange().getValues(),ah=headerMap_(as);
  const us=users_(),uv=us.getDataRange().getValues(),um=headerMap_(us);
  const ss=assignmentSubmissions_(),sv=ss.getDataRange().getValues(),sm=headerMap_(ss);
  const ns=notifications_(),nv=ns.getDataRange().getValues(),nm=headerMap_(ns);
  const already={};
  nv.slice(1).forEach(function(r){
    if(String(r[nm.Type]||"")!=="assignment_due")return;
    already[String(r[nm.RelatedId]||"")]=true;
  });
  let sent=0;
  av.slice(1).forEach(function(a){
    const id=String(a[ah.Id]||""),course=String(a[ah.CourseId]||""),due=String(a[ah.DueAt]||"");
    if(!id||due!==dueKey||String(a[ah.Status]||"active")!=="active")return;
    const type=String(a[ah.TargetType]||""),target=type==="group"?normalizeGroupName_(a[ah.TargetValue]):String(a[ah.TargetValue]||"").trim().toLowerCase();
    if(type!=="group"&&type!=="individual")return;
    const submitted={};
    sv.slice(1).forEach(function(sub){
      if(String(sub[sm.AssignmentId]||"")===id)submitted[email_(sub[sm.StudentEmail])]=true;
    });
    uv.slice(1).forEach(function(userRow){
      if(String(userRow[um.Role]||"").toLowerCase()!=="student")return;
      const mail=email_(userRow[um.Email]),group=normalizeGroupName_(userRow[um.Group]);
      const recipient={role:"student",courses:String(userRow[um.Courses]||"")};
      if(!mail||!hasCourseAccess_(recipient,course)||submitted[mail])return;
      if(type==="individual"&&mail!==email_(target))return;
      if(type==="group"&&group!==target)return;
      const dedupe=id+"|"+mail+"|"+dueKey;
      if(already[dedupe])return;
      createNotification_(mail,"assignment_due","Завтра срок сдачи работы",
        "Напоминаем: завтра истекает срок выполнения задания «"+String(a[ah.Title]||"")+"». Если работа ещё не отправлена, откройте «Назначенные мне работы» и отправьте ответ.",
        course,dedupe);
      already[dedupe]=true;sent++;
    });
  });
  return {success:true,remindersSent:sent,dueDate:dueKey};
}

/* ---------- Teacher controls: topic access and test attempts ---------- */
function settingValue_(key) {
  const sh=settings_(), vals=sh.getDataRange().getValues(), m=headerMap_(sh);
  for(let i=1;i<vals.length;i++) if(String(vals[i][m.Key]||"")===key) return String(vals[i][m.Value]||"");
  return "";
}
function writeSetting_(key,value,actorEmail,lockAlreadyHeld) {
  // Serialize settings upserts. Callers already inside a ScriptLock transaction
  // pass lockAlreadyHeld=true to avoid attempting to acquire the non-reentrant lock twice.
  const lock=lockAlreadyHeld?null:LockService.getScriptLock();
  if(lock) lock.waitLock(10000);
  try {
    const sh=settings_(), vals=sh.getDataRange().getValues(), m=headerMap_(sh), now=new Date().toISOString();
    let row=0;
    for(let i=1;i<vals.length;i++) if(String(vals[i][m.Key]||"")===key){row=i+1;break;}
    const record=[key,String(value),now,String(actorEmail||"")];
    if(row) sh.getRange(row,1,1,record.length).setValues([record]); else sh.appendRow(record);
  } finally {
    if(lock) lock.releaseLock();
  }
}
function getTopicAccess_(data) {
  const user=auth_(data), courseId=String(data.courseId||""), topicId=String(data.topicId||"");
  if(!courseId||!topicId||!hasCourseAccess_(user,courseId)) throw new Error("Нет доступа к теме.");
  const raw=settingValue_("topicAccess:"+courseId+":"+topicId);
  let policy={open:true}; try{if(raw)policy=JSON.parse(raw)||policy;}catch(e){}
  return {success:true,open:policy.open!==false};
}
function setTopicAccess_(data) {
  const courseId=String(data.courseId||""), topicId=String(data.topicId||"");
  if(!courseId||!topicId) throw new Error("Не указана дисциплина или тема.");
  const teacher=editor_(data,courseId);
  writeSetting_("topicAccess:"+courseId+":"+topicId,JSON.stringify({open:data.open===true}),teacher.email);
  return {success:true,open:data.open===true};
}
function getTestAttemptStatus_(data) {
  const actor=auth_(data),courseId=String(data.courseId||""),testId=String(data.testId||"");
  if(!courseId||!testId) throw new Error("Укажите дисциплину и тест.");
  let targetEmail=actor.email;
  if(actor.role==="teacher"||actor.role==="admin") {
    editor_(data,courseId);
    targetEmail=email_(data.email);
    if(!targetEmail) throw new Error("Выберите студента для проверки попыток.");
    const target=userByEmail_(targetEmail);
    if(!target||target.role!=="student"||!hasCourseAccess_(target,courseId)) throw new Error("Студент не обучается по этой дисциплине.");
  } else if(actor.role!=="student"||!hasCourseAccess_(actor,courseId)) {
    throw new Error("Нет доступа к тесту.");
  }
  const isCustom=testId.indexOf("custom_")===0;
  const baseId=isCustom?testId.slice(7):testId;
  const keys=isCustom?[baseId,testId]:[testId];
  let raw="";
  for(let i=0;i<keys.length;i++) {
    raw=settingValue_("testAttempts:"+targetEmail+":"+courseId+":"+keys[i]);
    if(raw!=="") break;
  }
  const limit=raw===""?1:1+Math.max(0,Number(raw)||0);
  let used=0;
  const finalExamMatch=testId.match(/^english_final_c([1-5])_s([12])$/);
  if(finalExamMatch){
    const finalCourseId=Number(finalExamMatch[1])<=2?"ENB":"ENT";
    if(!sameCourseId_(courseId,finalCourseId)) throw new Error("Итоговый экзамен не относится к выбранной дисциплине.");
    const examSheet=ensureSheet_("EnglishExamAttempts"),examMap=headerMap_(examSheet),examLast=examSheet.getLastRow();
    if(examLast>1){
      used=examSheet.getRange(2,1,examLast-1,examSheet.getLastColumn()).getValues().filter(function(row){
        return email_(row[examMap.StudentEmail])===targetEmail&&String(row[examMap.ExamId]||"")===testId;
      }).length;
    }
  }else{
    const acceptedIds=isCustom?[testId,baseId]:[testId,"custom_"+testId];
    used=resultAttemptRows_().filter(function(r){
      return email_(r[0])===targetEmail&&acceptedIds.indexOf(String(r[3]||""))>=0&&sameCourseId_(r[12]||courseId,courseId);
    }).length;
  }
  return {success:true,email:targetEmail,testId:testId,used:used,limit:limit,remaining:Math.max(0,limit-used),extraAttempts:Math.max(0,limit-1),unlimited:false,allowed:used<limit};
}
function requestTestAttempts_(data) {
  const student=auth_(data);
  if(student.role!=="student") throw new Error("Запросить дополнительную попытку может только обучающийся.");
  const courseId=String(data.courseId||""),testId=String(data.testId||"").trim();
  if(!courseId||!testId||!hasCourseAccess_(student,courseId)) throw new Error("Нет доступа к выбранному тесту.");
  const status=getTestAttemptStatus_(data);
  if(status.allowed) throw new Error("У вас ещё есть доступные попытки ("+status.used+" из "+status.limit+").");
  const cache=CacheService.getScriptCache(),requestKey="attempt_request:"+student.email+":"+courseId+":"+testId.slice(0,120);
  if(cache.get(requestKey)) return {success:true,alreadyRequested:true,notified:0};
  const relatedId=JSON.stringify({email:student.email,testId:testId});
  const notified=notifyCourseStaff_(courseId,"attempt_request","Запрос дополнительной попытки",
    "Студент: "+student.name+" · "+student.group+" · "+student.email+". Тест: "+testId+". Использовано: "+status.used+" из "+status.limit+". Просит разрешить ещё одну попытку.",relatedId);
  if(!notified) throw new Error("Не найден преподаватель с доступом к этой дисциплине. Обратитесь к администратору.");
  appendAttemptAudit_({EventType:"attempts_requested",ActorEmail:student.email,StudentEmail:student.email,StudentName:student.name,Group:student.group,CourseId:courseId,TestId:testId,TestTitle:testId,ExtraAttempts:1});
  cache.put(requestKey,"1",600);
  return {success:true,alreadyRequested:false,notified:notified,used:status.used,limit:status.limit};
}

function resolveAttemptRequestNotifications_(studentEmail,courseId,testId) {
  const sh=notifications_(),rows=sh.getDataRange().getValues(),m=headerMap_(sh),stamp=new Date().toISOString();
  rows.slice(1).forEach(function(row,i){
    if(String(row[m.Type]||"")!=="attempt_request"||String(row[m.ReadAt]||""))return;
    if(!sameCourseId_(row[m.CourseId],courseId))return;
    let ref={};try{ref=JSON.parse(String(row[m.RelatedId]||"{}"));}catch(e){}
    if(email_(ref.email)===email_(studentEmail)&&String(ref.testId||"")===String(testId))updateMappedRecord_(sh,i+2,{ReadAt:stamp,Type:"attempt_request_resolved"});
  });
}

function clearExpiredEnglishSemesterAttemptForGrant_(studentEmail, courseId, testKey) {
  const track = courseId === "ENB" ? "basic" : courseId === "ENT" ? "technical" : "";
  const prefix = track ? "english_semester_" + track + "_" : "";
  if (!prefix || String(testKey || "").indexOf(prefix) !== 0) return false;
  const testId = String(testKey).slice(prefix.length);
  const bank = englishSemesterBank_();
  const values = bank.getDataRange().getValues(), map = headerMap_(bank);
  let tests = null;
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][map.Track] || "") === track &&
        String(values[i][map.Active] || "").toUpperCase() === "TRUE") {
      tests = JSON.parse(String(values[i][map.TestsJSON] || "[]"));
      break;
    }
  }
  const test = (tests || []).filter(function(item) { return String(item.id || "") === testId; })[0];
  if (!test) return false;
  const rows = resultAttemptRows_();
  const prior = rows.filter(function(row) {
    return email_(row[0]) === email_(studentEmail) && String(row[3] || "") === testKey &&
      sameCourseId_(row[12] || courseId, courseId);
  }).length;
  const attemptKey = englishSemesterAttemptCacheKey_(studentEmail, testKey, prior + 1);
  const cache = CacheService.getScriptCache();
  const raw = cache.get(attemptKey);
  if (!raw) return false;
  let attempt;
  try { attempt = JSON.parse(raw); } catch (e) { return false; }
  const elapsed = Math.max(0, Math.floor((Date.now() - Number(attempt.startedAt || 0)) / 1000));
  const allowed = Math.max(1, Number(test.time) || 45) * 60;
  if (attempt.status !== "expired" && elapsed <= allowed + 300) return false;
  cache.remove(attemptKey);
  return true;
}

function grantTestAttempts_(data) {
  const courseId=String(data.courseId||""), testId=String(data.testId||""), studentEmail=email_(data.email);
  if(!courseId||!testId||!studentEmail) throw new Error("Выберите дисциплину, тест и студента.");
  const extra=Math.max(0,Math.min(20,Math.floor(Number(data.extraAttempts)||0)));
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  let teacher,student;
  try {
    // Re-check both the teacher's current course permission and the student's
    // enrollment after acquiring the same lock used for the settings write.
    teacher=editor_(data,courseId);
    student=userByEmail_(studentEmail);
    if(!student||student.role!=="student"||!hasCourseAccess_(student,courseId)) throw new Error("Студент не обучается по этой дисциплине.");
    // Release an expired semester token before persisting the grant. If the
    // protected bank/cache cannot be checked, fail closed instead of reporting
    // a successful grant while leaving the student blocked by a stale token.
    // Never clear an active attempt: granting retries must not reset its timer.
    const expiredSemesterAttemptReset = extra > 0 ?
      clearExpiredEnglishSemesterAttemptForGrant_(studentEmail, courseId, testId) : false;
    writeSetting_("testAttempts:"+studentEmail+":"+courseId+":"+testId,String(extra),teacher.email,true);
    appendAttemptAudit_({EventType:"attempts_granted",ActorEmail:teacher.email,StudentEmail:student.email,StudentName:student.name,Group:student.group,CourseId:courseId,TestId:testId,ExtraAttempts:extra,ExpiredSemesterAttemptReset:expiredSemesterAttemptReset});
    resolveAttemptRequestNotifications_(studentEmail,courseId,testId);
    CacheService.getScriptCache().remove("attempt_request:"+studentEmail+":"+courseId+":"+testId.slice(0,120));
  } finally {lock.releaseLock();}
  createNotification_(student.email,"attempts","Выданы дополнительные попытки",
    "Преподаватель разрешил дополнительные попытки: "+extra+". Дисциплина: "+courseId+". Тест: "+testId+".",courseId,testId);
  return {success:true,extraAttempts:extra};
}

/* ---------- Teacher-created topics, lectures and tests ---------- */

function customContentIsOpen_(courseId, contentId, topicId, contentType) {
  function isOpen(key) {
    const raw = settingValue_(key);
    if (!raw) return true;
    try { return JSON.parse(raw).open !== false; } catch (e) { return true; }
  }
  if (contentType === "topic") return isOpen("topicAccess:" + courseId + ":" + contentId);
  if (!isOpen("contentAccess:" + courseId + ":" + contentId)) return false;
  if (topicId && !isOpen("topicAccess:" + courseId + ":" + topicId)) return false;
  return true;
}
function customContentRecord_(data) {
  const courseId = String(data.courseId || data.mdkId || ""), id = String(data.id || data.contentId || "");
  if (!courseId || !id) throw new Error("Не указана дисциплина или материал.");
  const actor = editor_(data, courseId);
  const rows = content_().getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === id && sameCourseId_(rows[i][1], courseId)) {
      return { actor: actor, id: id, courseId: courseId, topicId: String(rows[i][2] || ""), type: String(rows[i][3] || "") };
    }
  }
  throw new Error("Материал не найден в выбранной дисциплине.");
}
function getCustomContentAccess_(data) {
  const item = customContentRecord_(data);
  if (item.type === "topic") return { success: true, open: customContentIsOpen_(item.courseId, item.id, "", "topic"), topicOpen: true };
  const raw = settingValue_("contentAccess:" + item.courseId + ":" + item.id);
  let open = true;
  if (raw) { try { open = JSON.parse(raw).open !== false; } catch (e) {} }
  let topicOpen = true;
  if (item.topicId) {
    const topicRaw = settingValue_("topicAccess:" + item.courseId + ":" + item.topicId);
    if (topicRaw) { try { topicOpen = JSON.parse(topicRaw).open !== false; } catch (e) {} }
  }
  return { success: true, open: open, topicOpen: topicOpen, effectiveOpen: open && topicOpen };
}
function setCustomContentAccess_(data) {
  const item = customContentRecord_(data);
  if (item.type === "topic") throw new Error("Для тем используйте управление доступом к темам.");
  const open = data.open === true;
  writeSetting_("contentAccess:" + item.courseId + ":" + item.id, JSON.stringify({ open: open }), item.actor.email);
  return { success: true, open: open, id: item.id };
}

function getCustomContent_(data) {
  const user = auth_(data);
  const values = content_().getDataRange().getValues();
  const list = [];
  const visibility0701 = {
    role: String(user.role || ""),
    courseAccess: hasCourseAccess_(user, "07.01"),
    scannedCourseRows: 0,
    returnedCourseRows: 0,
    scannedLectures: 0,
    returnedLectures: 0,
    filteredNoCourseAccess: 0,
    filteredStudentLessonPlan: 0,
    filteredStudentAccessClosed: 0,
    filteredStudentGroup: 0,
    filteredTeacherOnly: 0,
    corruptedMaterials: []
  };
  // Large lessons are stored in CourseContentChunks. Build one in-memory index
  // per request instead of downloading the entire chunks sheet once per lesson.
  let chunkIndex = null;
  function readPayload(row) {
    let marker = {};
    try { marker = JSON.parse(String(row[5] || "{}")); } catch (e) {}
    if (marker && marker.__portalChunked === 1) {
      if (chunkIndex === null) {
        chunkIndex = {};
        const chunks = contentChunks_(), lastChunkRow = chunks.getLastRow();
        if (lastChunkRow > 1) {
          chunks.getRange(2, 1, lastChunkRow - 1, 4).getValues().forEach(function(chunk) {
            const key = String(chunk[0]) + "::" + String(chunk[1]);
            if (!chunkIndex[key]) chunkIndex[key] = [];
            chunkIndex[key].push(chunk);
          });
        }
      }
      return readCourseContentPayload_(row[0], row[5], chunkIndex);
    }
    return readCourseContentPayload_(row[0], row[5]);
  }
  function customContentVisibleToStudentGroup_(payload, user) {
    if (!payload || typeof payload !== "object") return true;
    const raw = payload.targetGroups;
    if (raw === undefined || raw === null || raw === "" || (Array.isArray(raw) && raw.length === 0)) return true;
    const allowed = (Array.isArray(raw) ? raw : String(raw).split(/[;,\n]/))
      .map(function (value) { return normalizeGroupName_(value); })
      .filter(Boolean);
    if (!allowed.length) return true;
    const studentGroup = normalizeGroupName_(user.group || "");
    return !!studentGroup && allowed.indexOf(studentGroup) !== -1;
  }
  const lectureGroupTargets = {};
  values.slice(1).forEach(function (row) {
    if (String(row[3] || "") !== "lecture" || !row[0]) return;
    let lecturePayload = {};
    try { lecturePayload = readPayload(row); } catch (error) {}
    if (lecturePayload && lecturePayload.targetGroups && (Array.isArray(lecturePayload.targetGroups) ? lecturePayload.targetGroups.length : String(lecturePayload.targetGroups).trim())) {
      lectureGroupTargets[normalizeCourseId_(row[1] || "") + "::" + String(row[0])] = lecturePayload.targetGroups;
    }
  });

  values.slice(1).forEach(function (row) {
    if (!row[0]) return;
    const courseId = normalizeCourseId_(row[1] || "");
    const is0701 = courseId === "07.01";
    if (is0701) {
      visibility0701.scannedCourseRows++;
      if (String(row[3] || "") === "lecture") visibility0701.scannedLectures++;
    }
    if (user.role !== "admin" && !hasCourseAccess_(user, courseId)) {
      if (is0701) visibility0701.filteredNoCourseAccess++;
      return;
    }
    // Students receive only materials whose individual switch and parent-topic switch are open.
    if (user.role === "student" && String(row[3] || "") === "lessonplan") {
      if (is0701) visibility0701.filteredStudentLessonPlan++;
      return;
    }
    if (user.role === "student" && !customContentIsOpen_(courseId, String(row[0] || ""), String(row[2] || ""), String(row[3] || ""))) {
      if (is0701) visibility0701.filteredStudentAccessClosed++;
      return;
    }

    let payload = {};
    try {
      payload = readPayload(row);
    } catch (error) {
      // Isolate a malformed material: do not let one damaged chunked record
      // hide every other valid course material from students and teachers.
      const damaged = {
        id: String(row[0] || ""),
        courseId: courseId,
        type: String(row[3] || "материал"),
        title: String(row[4] || row[0] || ""),
        error: String(error && error.message || error)
      };
      if (is0701) visibility0701.corruptedMaterials.push(damaged);
      if (typeof Logger !== "undefined" && Logger && typeof Logger.log === "function") {
        Logger.log("[Portal corrupted course material] " + JSON.stringify(damaged));
      }
      return;
    }

    // Group targeting is enforced on the server. Legacy materials without targetGroups
    // remain visible to all students enrolled in the discipline. Lecture attachments
    // inherit the visibility of their parent lecture rather than leaking to other groups.
    if (user.role === "student" && !customContentVisibleToStudentGroup_(payload, user) && is0701) {
      visibility0701.filteredStudentGroup++;
    }
    if (user.role === "student" && !customContentVisibleToStudentGroup_(payload, user)) return;
    if (user.role === "student" && String(row[3] || "") === "file" && payload && payload.lectureId) {
      const parentTargets = lectureGroupTargets[courseId + "::" + String(payload.lectureId)];
      if (parentTargets && !customContentVisibleToStudentGroup_({targetGroups: parentTargets}, user)) return;
    }
    if (user.role === "student" && payload && typeof payload === "object") delete payload.targetGroups;

    // Dedicated teacher-only English companion records must never be sent to students.
    if (user.role === "student" && payload && payload.teacherOnly === true) return (is0701 ? visibility0701.filteredTeacherOnly++ : undefined);
    if (user.role === "student" && payload && typeof payload === "object") {
      // Sanitize every nested object, not only the top-level payload or test questions.
      // Lecture companions and custom materials may contain nested teacher-only keys too.
      function stripStudentPrivateFields_(value, stripImageRefs) {
        if (!value || typeof value !== "object") return;
        if (Array.isArray(value)) { value.forEach(function (item) { stripStudentPrivateFields_(item, stripImageRefs); }); return; }
        Object.keys(value).forEach(function (key) {
          if (/^(correct|answer|expected|accepted|solution|explanation|rationale|grading|rubric|key|iscorrect|feedback|teacherOnly|teacherContent|teacherNotes|teacherKey|recordingScript|transcriptReveal|suggestedAnswers|markingGuide)/i.test(key) || (stripImageRefs && /^imageRef$/i.test(key))) {
            delete value[key];
          } else {
            stripStudentPrivateFields_(value[key], stripImageRefs);
          }
        });
      }
      stripStudentPrivateFields_(payload, String(row[3] || "") === "test");
    }

    // Teachers receive the image preview needed to edit their own question bank.
    if (user.role !== "student" && String(row[3] || "") === "test" && Array.isArray(payload.questions)) {
      payload.questions = hydrateTestQuestionImages_(payload.questions);
    }
    // Student sessions receive test prompts and options only. Answer keys remain server-side.
    if (user.role === "student" && String(row[3] || "") === "test" && Array.isArray(payload.questions)) {
      function stripTestKeys_(value) {
        if (!value || typeof value !== "object") return;
        if (Array.isArray(value)) { value.forEach(stripTestKeys_); return; }
        Object.keys(value).forEach(function(key) {
          if (/^(correct|answer|expected|accepted|solution|explanation|rationale|grading|rubric|key|iscorrect|feedback|teacherContent|teacherNotes|teacherKey|recordingScript|transcriptReveal|suggestedAnswers|markingGuide)/i.test(key) || /^imageRef$/i.test(key)) delete value[key];
          else stripTestKeys_(value[key]);
        });
      }
      payload.questions.forEach(stripTestKeys_);
    }
    if (user.role === "student" && String(row[3] || "") === "game" && Array.isArray(payload.categories)) {
      payload.categories = payload.categories.map(function (category) {
        const safeCategory = Object.assign({}, category || {});
        safeCategory.questions = (Array.isArray(category.questions) ? category.questions : []).map(function (question) {
          const safeQuestion = Object.assign({}, question || {});
          ["a", "answer", "correct", "solution", "explanation", "key"].forEach(function (key) { delete safeQuestion[key]; });
          return safeQuestion;
        });
        return safeCategory;
      });
    }
    list.push(Object.assign({}, payload, {
      // CourseContent columns are authoritative. Older payloads may contain stale
      // copies of these fields; allowing them to override the sheet columns can
      // make a saved lecture disappear from the client-side course/type filters.
      id: String(row[0]), mdkId: courseId, courseId: courseId,
      topicId: String(row[2] || ""), type: String(row[3] || ""), title: String(row[4] || "")
    }));
    if (is0701) {
      visibility0701.returnedCourseRows++;
      if (String(row[3] || "") === "lecture") visibility0701.returnedLectures++;
    }
  });

  if (typeof Logger !== "undefined" && Logger && typeof Logger.log === "function") {
    Logger.log("[Portal 07.01 visibility] " + JSON.stringify(visibility0701));
  }
  return { success: true, data: list };
}



/* ---------- Private built-in question bank ---------- */
function questionBank_() { return ensureSheet_("QuestionBank"); }
function assertPortalPrivateFile_(file, folder, descriptionPrefix) {
  if (!file || file.isTrashed()) throw new Error("Защищённый файл не найден или удалён.");
  if (!folder || folder.getSharingAccess() !== DriveApp.Access.PRIVATE) {
    throw new Error("Папка защищённых материалов должна быть закрыта для общего доступа.");
  }
  if (file.getSharingAccess() !== DriveApp.Access.PRIVATE) {
    throw new Error("Файл имеет небезопасные настройки доступа.");
  }
  const folderId = folder.getId();
  const parents = file.getParents();
  let belongsToFolder = false;
  while (parents.hasNext()) {
    if (parents.next().getId() === folderId) belongsToFolder = true;
  }
  if (!belongsToFolder) throw new Error("Файл находится вне закрытой папки портала.");
  if (descriptionPrefix && String(file.getDescription() || "").indexOf(descriptionPrefix) !== 0) {
    throw new Error("Файл не привязан к указанной дисциплине и теме.");
  }
  return file;
}
function examFiles_() { return ensureSheet_("ExamFiles"); }
function examFileFolder_() {
  const props=PropertiesService.getScriptProperties(),key="EXAM_DOCUMENT_FOLDER_ID";
  let folder=null;const saved=props.getProperty(key);
  if(saved){try{folder=DriveApp.getFolderById(saved);}catch(e){}}
  if(!folder){folder=DriveApp.createFolder("Учебный портал — материалы экзаменов");props.setProperty(key,folder.getId());}
  folder.setSharing(DriveApp.Access.PRIVATE,DriveApp.Permission.NONE);return folder;
}
function assertPortalPrivateFile_(file, folder, descriptionPrefix) {
  if (!file || file.isTrashed()) throw new Error("Защищённый файл не найден или удалён.");
  if (!folder || folder.getSharingAccess() !== DriveApp.Access.PRIVATE) {
    throw new Error("Папка защищённых материалов должна быть закрыта для общего доступа.");
  }
  if (file.getSharingAccess() !== DriveApp.Access.PRIVATE) {
    throw new Error("Файл имеет небезопасные настройки доступа.");
  }
  const folderId = folder.getId();
  const parents = file.getParents();
  let belongsToFolder = false;
  while (parents.hasNext()) {
    if (parents.next().getId() === folderId) belongsToFolder = true;
  }
  if (!belongsToFolder) throw new Error("Файл находится вне закрытой папки портала.");
  if (descriptionPrefix && String(file.getDescription() || "").indexOf(descriptionPrefix) !== 0) {
    throw new Error("Файл не привязан к указанной дисциплине и теме.");
  }
  return file;
}

function examFileList_(courseId,bankId) {
  const sh=examFiles_(),values=sh.getDataRange().getValues(),m=headerMap_(sh);
  return values.slice(1).filter(function(row){return sameCourseId_(row[m.CourseId],courseId)&&(!bankId||String(row[m.BankId])===String(bankId))&&String(row[m.Status]||"active")==="active";})
    .map(function(row){return {id:String(row[m.Id]||""),fileName:String(row[m.FileName]||"Файл"),mimeType:String(row[m.MimeType]||""),size:Number(row[m.Size])||0,bankId:String(row[m.BankId]||"")};});
}
function uploadExamFile_(data) {
  const courseId=normalizeCourseId_(data.courseId||""),actor=editor_(data,courseId),bankId=String(data.bankId||"").trim();
  if(["exam_primary","exam_extra","mdk_extra"].indexOf(bankId)<0)throw new Error("Файлы можно прикреплять только к экзаменационным банкам.");
  const raw=String(data.dataUrl||""),match=raw.match(/^data:(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document);base64,([A-Za-z0-9+/=]+)$/i);
  if(!match)throw new Error("Поддерживаются только PDF, DOC и DOCX.");
  if(match[2].length>4900000)throw new Error("Размер файла не должен превышать 3,5 МБ.");
  const bytes=Utilities.base64Decode(match[2]);if(!bytes.length||bytes.length>3500000)throw new Error("Размер файла не должен превышать 3,5 МБ.");
  const mime=match[1].toLowerCase(),sig=bytes.slice(0,12).map(function(b){return (b+256)%256;}),starts=function(t){return String.fromCharCode.apply(null,sig.slice(0,t.length))===t;};
  const valid=mime==="application/pdf"?starts("%PDF-"):mime==="application/msword"?starts("\xD0\xCF\x11\xE0"):starts("PK\x03\x04");
  if(!valid)throw new Error("Содержимое файла не соответствует заявленному формату.");
  const original=String(data.fileName||"exam-file").replace(/[\\\\/]/g,"_").slice(0,100);
  const ext=mime==="application/pdf"?".pdf":mime==="application/msword"?".doc":".docx";
  const namedExt=(original.match(/\.(pdf|doc|docx)$/i)||[])[0]||"";
  if(namedExt&&namedExt.toLowerCase()!==ext)throw new Error("Расширение имени файла не соответствует его формату.");
  const name=namedExt?original:original+ext,folder=examFileFolder_(),file=folder.createFile(Utilities.newBlob(bytes,mime,name));
  try{assertPortalPrivateFile_(file,folder,null);const id=Utilities.getUuid();appendMappedRecord_(examFiles_(),{Id:id,CourseId:courseId,BankId:bankId,DriveFileId:file.getId(),FileName:name,MimeType:mime,Size:bytes.length,Status:"active",UploadedBy:actor.email,CreatedAt:new Date().toISOString()});return {success:true,id:id,fileName:name,size:bytes.length};}
  catch(error){try{file.setTrashed(true);}catch(cleanupError){}throw error;}
}
function getExamFile_(data) {
  const user=auth_(data),id=String(data.attachmentId||"");if(!id)throw new Error("Не указан файл экзамена.");
  const sh=examFiles_(),values=sh.getDataRange().getValues(),m=headerMap_(sh),row=values.slice(1).find(function(x){return String(x[m.Id]||"")===id&&String(x[m.Status]||"active")==="active";});
  if(!row)throw new Error("Файл экзамена не найден.");
  const courseId=String(row[m.CourseId]||""),bankId=String(row[m.BankId]||"");
  if(user.role==="student"){const examId=String(data.examId||"");if(!hasCourseAccess_(user,courseId)||["exam_primary","exam_extra","mdk_extra"].indexOf(bankId)<0||!examId)throw new Error("У вас нет доступа к материалу экзамена.");const activeRaw=CacheService.getScriptCache().get("finalExam:"+examId);if(!activeRaw)throw new Error("Экзаменационная попытка завершена или истекла. Повторно открыть материалы нельзя.");let activeExam;try{activeExam=JSON.parse(activeRaw);}catch(e){throw new Error("Не удалось проверить экзаменационную попытку.");}if(activeExam.email!==user.email||activeExam.courseId!==courseId)throw new Error("Материал не относится к вашей активной экзаменационной попытке.");const startedAt=Number(activeExam.startedAt),durationSeconds=Number(activeExam.durationSeconds);if(!startedAt||!durationSeconds)throw new Error("У попытки отсутствуют данные таймера.");if(Math.floor((Date.now()-startedAt)/1000)>durationSeconds+300){CacheService.getScriptCache().remove("finalExam:"+examId);throw new Error("Время экзамена истекло. Доступ к материалам закрыт.");}}
  else if(user.role==="teacher"||user.role==="admin")editor_(data,courseId);else throw new Error("Недостаточно прав.");
  const file=assertPortalPrivateFile_(DriveApp.getFileById(String(row[m.DriveFileId]||"")),examFileFolder_(),null),blob=file.getBlob(),bytes=blob.getBytes(),mime=String(blob.getContentType()||"");
  if(bytes.length>3500000||mime!==String(row[m.MimeType]||""))throw new Error("Сохранённый файл не прошёл проверку размера или типа.");
  return {success:true,fileName:String(row[m.FileName]||file.getName()),mimeType:mime,data:Utilities.base64Encode(bytes),size:bytes.length};
}
function deleteExamFile_(data) {
  const courseId=normalizeCourseId_(data.courseId||""),actor=editor_(data,courseId),id=String(data.attachmentId||"");
  const sh=examFiles_(),values=sh.getDataRange().getValues(),m=headerMap_(sh),index=values.slice(1).findIndex(function(row){return String(row[m.Id]||"")===id&&sameCourseId_(row[m.CourseId],courseId)&&String(row[m.Status]||"active")==="active";});
  if(index<0)throw new Error("Файл экзамена не найден.");
  const row=values[index+1];assertPortalPrivateFile_(DriveApp.getFileById(String(row[m.DriveFileId]||"")),examFileFolder_(),null).setTrashed(true);
  updateMappedRecord_(sh,index+2,{Status:"deleted"});return {success:true};
}
/** Read-only inventory of the protected question bank. Admin only. */
function getQuestionBankStats_(data) {
  admin_(data);
  const sh = questionBank_(), values = sh.getDataRange().getValues(), m = headerMap_(sh);
  const courses = {}, bankKeys = {}; let totalRows = 0, invalidJson = 0, emptyQuestionIds = 0;
  for (let i = 1; i < values.length; i++) {
    const row = values[i], courseId = normalizeCourseId_(row[m.CourseId]), bankId = String(row[m.BankId] || "").trim();
    if (!courseId && !bankId && !row[m.QuestionJSON]) continue;
    const key = courseId + "|" + bankId;
    if (!courses[courseId]) courses[courseId] = { courseId: courseId, banks: 0, rows: 0, uniqueQuestions: 0, duplicateQuestionIds: 0, invalidJson: 0, emptyQuestionIds: 0 };
    if (!bankKeys[key]) { bankKeys[key] = { courseId: courseId, bankId: bankId, questions: 0, uniqueQuestions: 0, duplicateQuestionIds: 0, invalidJson: 0, seen: {} }; courses[courseId].banks++; }
    const course = courses[courseId], bank = bankKeys[key], questionId = String(row[m.QuestionId] || "");
    course.rows++; bank.questions++; totalRows++;
    if (!questionId) { course.emptyQuestionIds++; emptyQuestionIds++; }
    if (bank.seen[questionId]) { course.duplicateQuestionIds++; bank.duplicateQuestionIds++; }
    else { bank.seen[questionId] = true; course.uniqueQuestions++; bank.uniqueQuestions++; }
    try { const parsed = JSON.parse(String(row[m.QuestionJSON] || "")); if (!parsed || typeof parsed !== "object") throw new Error("invalid"); }
    catch (e) { course.invalidJson++; bank.invalidJson++; invalidJson++; }
  }
  const courseList = Object.keys(courses).sort().map(function(id) { return courses[id]; });
  const bankList = Object.keys(bankKeys).sort().map(function(key) { const b = bankKeys[key]; return { courseId: b.courseId, bankId: b.bankId, questions: b.questions, uniqueQuestions: b.uniqueQuestions, duplicateQuestionIds: b.duplicateQuestionIds, invalidJson: b.invalidJson }; });
  return { success: true, totals: { courses: courseList.length, banks: bankList.length, rows: totalRows, uniqueQuestions: courseList.reduce(function(n, c) { return n + c.uniqueQuestions; }, 0), duplicateQuestionIds: courseList.reduce(function(n, c) { return n + c.duplicateQuestionIds; }, 0), invalidJson: invalidJson, emptyQuestionIds: emptyQuestionIds }, courses: courseList, banks: bankList };
}

/**
 * Импорт встроенного банка выполняет только администратор.
 * Один объект banks: {courseId, bankId, title, questions:[...]}.
 * Повторный импорт того же courseId + bankId заменяет только этот банк.
 */
function importQuestionBanks_(data) {
  const actor = admin_(data);
  const banks = Array.isArray(data.banks) ? data.banks : [];
  if (!banks.length || banks.length > 100) throw new Error("Передайте от 1 до 100 банков за один импорт.");
  const allowed = CFG.COURSES, prepared = [], seen = {};
  let total = 0;
  banks.forEach(function(bank) {
    const courseId = String(bank.courseId || ""), bankId = String(bank.bankId || "").slice(0,180);
    const questions = Array.isArray(bank.questions) ? bank.questions : [];
    const key=courseId+"|"+bankId;
    if (allowed.indexOf(courseId)<0) throw new Error("Неизвестная дисциплина в банке «"+bankId+"»: «"+courseId+"». Допустимые дисциплины: "+allowed.join(", ")+".");
    if (!bankId) throw new Error("У банка не указан идентификатор (дисциплина «"+courseId+"»).");
    if (seen[key]) throw new Error("Повторяющийся идентификатор банка «"+bankId+"» для дисциплины «"+courseId+"».");
    seen[key]=true;
    if (!questions.length || questions.length>1000) throw new Error("Банк "+bankId+": допустимо от 1 до 1000 вопросов.");
    const out=questions.map(function(q,index){
      if(!q||typeof q!=="object")throw new Error("Некорректный вопрос в банке "+bankId+".");
      const json=JSON.stringify(q);
      if(json.length>45000)throw new Error("Вопрос "+(index+1)+" банка "+bankId+" превышает лимит 45 КБ.");
      return [courseId,bankId,String(q.id||(bankId+":"+index)).slice(0,220),json,new Date().toISOString(),actor.email];
    });
    total+=out.length;prepared.push({courseId:courseId,bankId:bankId,rows:out});
  });
  if(total>2500)throw new Error("Разбейте импорт на части: не более 2500 вопросов за запрос.");
  const sh=questionBank_(),lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const map=headerMap_(sh),targets={};
    prepared.forEach(function(bank){targets[bank.courseId+"|"+bank.bankId]=true;});
    const current=sh.getDataRange().getValues(),header=current.length?current[0]:HEADERS.QuestionBank;
    // Rebuild once: repeated row deletion and per-bank writes were timing out in Apps Script.
    const retained=current.slice(1).filter(function(row){
      const key=normalizeCourseId_(row[map.CourseId])+"|"+String(row[map.BankId]);
      return !targets[key];
    });
    const incoming=[];
    prepared.forEach(function(bank){Array.prototype.push.apply(incoming,bank.rows);});
    const output=[header].concat(retained,incoming);
    sh.clearContents();
    sh.getRange(1,1,output.length,6).setValues(output);
    CacheService.getScriptCache().remove("protectedQuestionBankMap:v1");
    return {success:true,banksImported:prepared.length,questionsImported:total};
  } finally {lock.releaseLock();}
}

function backupQuestionBanks_(data) {
 const actor=admin_(data),backupId=String(data.backupId||"").slice(0,120),banks=Array.isArray(data.banks)?data.banks:[];
 if(!backupId)throw new Error("Не указан идентификатор резервной копии.");
 if(!banks.length||banks.length>100)throw new Error("Передайте от 1 до 100 банков.");
 const keys={},prepared=[];
 banks.forEach(function(b){const courseId=String(b.courseId||""),bankId=String(b.bankId||"").slice(0,180),key=courseId+"|"+bankId;if(CFG.COURSES.indexOf(courseId)<0||!bankId)throw new Error("Некорректный банк: "+key);if(!keys[key]){keys[key]=true;prepared.push({courseId:courseId,bankId:bankId});}});
 const lock=LockService.getScriptLock();lock.waitLock(10000);
 try{
  const backup=ensureSheet_("QuestionBankBackup"),old=backup.getDataRange().getValues(),bm=headerMap_(backup),done={};
  for(let i=1;i<old.length;i++)if(String(old[i][bm.BackupId])===backupId)done[String(old[i][bm.CourseId])+"|"+String(old[i][bm.BankId])]=true;
  const sh=questionBank_(),values=sh.getDataRange().getValues(),m=headerMap_(sh),now=new Date().toISOString(),records=[];
  prepared.forEach(function(b){const key=b.courseId+"|"+b.bankId;if(done[key])return;let found=0;for(let i=1;i<values.length;i++)if(sameCourseId_(values[i][m.CourseId],b.courseId)&&String(values[i][m.BankId])===b.bankId){records.push([backupId,b.courseId,b.bankId,JSON.stringify(values[i]),now,actor.email]);found++;}if(!found)records.push([backupId,b.courseId,b.bankId,"",now,actor.email]);});
  if(records.length)backup.getRange(backup.getLastRow()+1,1,records.length,6).setValues(records);
  return {success:true,backupId:backupId,banksBackedUp:prepared.length,backupRows:records.length};
 }finally{lock.releaseLock();}
}
function restoreQuestionBanks_(data) {
 admin_(data);const backupId=String(data.backupId||"").slice(0,120);if(!backupId)throw new Error("Не указан идентификатор резервной копии.");
 const lock=LockService.getScriptLock();lock.waitLock(10000);
 try{
  const backup=ensureSheet_("QuestionBankBackup"),bv=backup.getDataRange().getValues(),bm=headerMap_(backup),groups={},order=[];
  for(let i=1;i<bv.length;i++)if(String(bv[i][bm.BackupId])===backupId){const courseId=String(bv[i][bm.CourseId]),bankId=String(bv[i][bm.BankId]),key=courseId+"|"+bankId;if(!groups[key]){groups[key]={courseId:courseId,bankId:bankId,rows:[]};order.push(key);}if(String(bv[i][bm.RowJSON]||""))groups[key].rows.push(JSON.parse(String(bv[i][bm.RowJSON])));}
  if(!order.length)throw new Error("Резервная копия не найдена: "+backupId);
  const sh=questionBank_(),values=sh.getDataRange().getValues(),m=headerMap_(sh),remove=[];
  for(let i=1;i<values.length;i++){for(let k=0;k<order.length;k++){const b=groups[order[k]];if(sameCourseId_(values[i][m.CourseId],b.courseId)&&String(values[i][m.BankId])===b.bankId){remove.push(i+1);break;}}}
  for(let end=remove.length-1;end>=0;){let start=end;while(start>0&&remove[start-1]===remove[start]-1)start--;sh.deleteRows(remove[start],end-start+1);end=start-1;}
  order.forEach(function(key){const rows=groups[key].rows;if(rows.length){rows.forEach(function(row){row[m.CourseId]=groups[key].courseId;});sh.getRange(sh.getLastRow()+1,1,rows.length,6).setValues(rows);}});
  CacheService.getScriptCache().remove("protectedQuestionBankMap:v1");return {success:true,banksRestored:order.length};
 }finally{lock.releaseLock();}
}

/** Полный ключ доступен только преподавателю своей дисциплины или администратору. */
function getQuestionBank_(data) {
  const courseId = String(data.courseId || ""), teacher = editor_(data, courseId);
  const bankId = String(data.bankId || ""), sh = questionBank_(), vals = sh.getDataRange().getValues(), m = headerMap_(sh);
  const rows = vals.slice(1).filter(function(row) {
    return sameCourseId_(row[m.CourseId], courseId) && (!bankId || String(row[m.BankId]) === bankId);
  }).map(function(row) {
    let question = {};
    try { question = JSON.parse(String(row[m.QuestionJSON] || "{}")); } catch (e) {}
    return {bankId:String(row[m.BankId]||""),questionId:String(row[m.QuestionId]||""),question:question,updatedAt:String(row[m.UpdatedAt]||""),updatedBy:String(row[m.UpdatedBy]||"")};
  });
  return {success:true,courseId:courseId,questions:rows,attachments:examFileList_(courseId,bankId)};
}


/** Replace one editable built-in exam bank, preserving a complete server-side backup. */
function saveQuestionBank_(data) {
  const courseId=normalizeCourseId_(data.courseId||"");
  const actor=editor_(data,courseId);
  const bankId=String(data.bankId||"").trim();
  if(["exam_primary","exam_extra","mdk_extra"].indexOf(bankId)<0)throw new Error("Можно редактировать только основной и дополнительный экзаменационные банки.");
  const incoming=Array.isArray(data.questions)?data.questions:[];
  if(!incoming.length||incoming.length>500)throw new Error("В банке должно быть от 1 до 500 вопросов.");
  const seen={},prepared=[];
  incoming.forEach(function(item,index){
    const question=item&&item.question&&typeof item.question==="object"?item.question:item;
    const questionId=String(item&&item.questionId||"").trim();
    if(!questionId||questionId.length>180)throw new Error("У задания №"+(index+1)+" отсутствует корректный ID.");
    if(seen[questionId])throw new Error("Повторяется ID задания: "+questionId);
    if(!question||typeof question!=="object"||Array.isArray(question))throw new Error("Некорректный объект задания №"+(index+1)+".");
    if(!String(question.q||question.question||"").trim())throw new Error("У задания №"+(index+1)+" нет формулировки.");
    const type=String(question.type||"mc").toLowerCase();
    const hasAny=function(keys){return keys.some(function(key){return question[key]!==undefined&&question[key]!==null;});};
    if(["mc","single","single_select","choice","multi","multiple","multiple_choice","num","numeric","number","order","ordering","match","matching","tf","true_false","text","short_text"].indexOf(type)<0)throw new Error("Неподдерживаемый тип задания №"+(index+1)+": "+type);
    if(["mc","single","single_select","choice"].indexOf(type)>=0){
      if(!Array.isArray(question.options)||question.options.length<2||!hasAny(["correct","correctAnswer","answer"]))throw new Error("В задании №"+(index+1)+" нужны варианты и правильный ответ.");
    }
    if(["multi","multiple","multiple_choice"].indexOf(type)>=0){
      const answer=question.correct!==undefined?question.correct:(question.correctAnswer!==undefined?question.correctAnswer:(question.answers!==undefined?question.answers:question.answer));
      if(!Array.isArray(question.options)||question.options.length<2||!Array.isArray(answer)||!answer.length)throw new Error("В задании с несколькими ответами №"+(index+1)+" проверьте варианты и массив правильных ответов.");
    }
    if(["num","numeric","number"].indexOf(type)>=0&&!hasAny(["answer","correct","correctAnswer"]))throw new Error("В числовом задании №"+(index+1)+" не указан правильный ответ.");
    if(["order","ordering"].indexOf(type)>=0){
      const expected=question.correctOrder||question.correct||question.answer||question.items;
      if(!Array.isArray(question.items)||!Array.isArray(expected)||!expected.length)throw new Error("В задании на порядок №"+(index+1)+" нужны items и правильная последовательность.");
    }
    if(["match","matching"].indexOf(type)>=0){
      const expected=question.correct!==undefined?question.correct:(question.correctAnswer!==undefined?question.correctAnswer:question.answer);
      if(!(Array.isArray(question.pairs)&&question.pairs.length)||!question.pairs.every(function(pair){return pair&&pair.left!==undefined&&pair.right!==undefined;})){
        if(!Array.isArray(expected)||!expected.length)throw new Error("В задании на соответствие №"+(index+1)+" не заданы пары или ответы.");
      }
    }
    if(["tf","true_false"].indexOf(type)>=0&&!hasAny(["correct","correctAnswer","answer"]))throw new Error("В задании «Верно/неверно» №"+(index+1)+" не указан правильный ответ.");
    if(["text","short_text"].indexOf(type)>=0&&!hasAny(["correct","correctAnswer","answer"]))throw new Error("В текстовом задании №"+(index+1)+" не указан эталонный ответ.");
    const serialized=JSON.stringify(question);
    if(!serialized||serialized.length>30000)throw new Error("Задание №"+(index+1)+" пустое или слишком большое.");
    seen[questionId]=true;
    prepared.push([courseId,bankId,questionId,serialized,new Date().toISOString(),actor.email]);
  });
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const sh=questionBank_(),values=sh.getDataRange().getValues(),m=headerMap_(sh);
    const retained=values.slice(1).filter(function(row){return !(sameCourseId_(row[m.CourseId],courseId)&&String(row[m.BankId])===bankId);});
    const previous=values.slice(1).filter(function(row){return sameCourseId_(row[m.CourseId],courseId)&&String(row[m.BankId])===bankId;});
    const backupId="exam-edit-"+Utilities.getUuid().replace(/-/g,""),now=new Date().toISOString();
    if(previous.length){
      const backup=ensureSheet_("QuestionBankBackup");
      const backupRows=previous.map(function(row){return [backupId,courseId,bankId,JSON.stringify(row),now,actor.email];});
      backup.getRange(backup.getLastRow()+1,1,backupRows.length,6).setValues(backupRows);
    }
    const header=values.length?values[0]:HEADERS.QuestionBank;
    const output=[header].concat(retained,prepared);
    sh.clearContents();
    sh.getRange(1,1,output.length,6).setValues(output);
    CacheService.getScriptCache().remove("protectedQuestionBankMap:v1");
    return {success:true,courseId:courseId,bankId:bankId,questionsSaved:prepared.length,previousQuestionsBackedUp:previous.length,backupId:backupId};
  }finally{lock.releaseLock();}
}


/* ---------- Server-delivered built-in tests ---------- */
function resolvedBuiltInBankIds_(courseId, bankIds) {
  if(bankIds.length && String(bankIds[0]).indexOf("self_")===0) {
    const first=builtInQuestions_(courseId,[bankIds[0]]);
    return first.length?[bankIds[0]]:bankIds.slice(1,2);
  }
  return bankIds;
}
function builtInQuestions_(courseId, bankIds) {
  const sh=questionBank_(), vals=sh.getDataRange().getValues(), m=headerMap_(sh), out=[], seen={};
  const wanted=(bankIds||[]).map(function(id){return String(id||"").trim();});
  const wantedCourse=String(courseId||"").trim();
  vals.slice(1).forEach(function(row) {
    const cid=String(row[m.CourseId]||"").trim(), bid=String(row[m.BankId]||"").trim();
    if(!sameCourseId_(row[m.CourseId], courseId)||wanted.indexOf(bid)===-1)return;
    let q={};try{q=JSON.parse(String(row[m.QuestionJSON]||"{}"));}catch(e){return;}
    const signature=String(q.type||"mc")+"|"+String(q.q||q.question||"");
    if(seen[signature])return;seen[signature]=true;
    out.push({bankId:bid,questionId:String(row[m.QuestionId]||""),questionIndex:out.length,question:q});
  });
  return out;
}
function sanitizeAssessmentQuestionForStudent_(question) {
  const safe = JSON.parse(JSON.stringify(question && typeof question === "object" ? question : {}));
  const privateKey = /^(?:correct|answer|expected|accepted|solution|explanation|rationale|grading|rubric|key|iscorrect|feedback)/i;
  function clean(value) {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) { value.forEach(clean); return; }
    Object.keys(value).forEach(function(key) {
      const normalized = String(key).toLowerCase();
      if (privateKey.test(normalized)) delete value[key];
      else clean(value[key]);
    });
  }
  clean(safe);
  return safe;
}

function safeBuiltInQuestion_(entry, optionMaps) {
  const q=sanitizeAssessmentQuestionForStudent_(entry.question),type=String(q.type||"mc").toLowerCase();
  ["correct","answer","correctAnswer","answers","explanation","solution","key","expectedAnswer","acceptedAnswers","correctOrder","answerIndex","correctIndex","correctOption","rationale","isCorrect"].forEach(function(k){delete q[k];});
  if((type==="tf"||type==="true_false")&&!Array.isArray(q.options))q.options=["Верно","Неверно"];
  if((type==="mc"||type==="single"||type==="single_select"||type==="choice"||type==="multi"||type==="multiple"||type==="multiple_choice"||type==="tf"||type==="true_false")&&Array.isArray(q.options)&&q.options.length>1){
    const order=shuffledServer_(q.options.map(function(_,i){return i;}));
    q.options=order.map(function(i){return q.options[i];});
    optionMaps[String(entry.questionIndex)]=order;
  }
  if(type==="order"||type==="ordering")q.items=shuffledServer_(q.items||[]);
  if(type==="match"||type==="matching"){
    const pairs=q.pairs||[],right=shuffledServer_(pairs.map(function(pair){return pair.right;}));
    q.options=right;q.pairs=pairs.map(function(pair){return {left:pair.left};});
  }
  return {bankId:entry.bankId,questionId:entry.questionId,questionIndex:entry.questionIndex,question:q};
}

function builtInScoringSnapshot_(question) {
  const source = question && typeof question === "object" ? question : {};
  const snapshot = {};
  ["type","correct","correctAnswers","correctAnswer","answers","answer","options","tolerance","tol","correctOrder","items","pairs"].forEach(function(key) {
    if (source[key] !== undefined) snapshot[key] = JSON.parse(JSON.stringify(source[key]));
  });
  return snapshot;
}

function getBuiltInTest_(data) {
  const user=auth_(data),courseId=String(data.courseId||""),testId=String(data.testId||"");
  const bankIds=Array.isArray(data.bankIds)?data.bankIds.map(String).slice(0,10):[];
  if(user.role!=="student"||!courseId||!testId||!bankIds.length||!hasCourseAccess_(user,courseId))throw new Error("Нет доступа к тесту.");
  const policy=settingValue_("testAttempts:"+user.email+":"+courseId+":"+testId);
  const limit=policy===""?1:1+Math.max(0,Number(policy)||0);
  const used=resultAttemptRows_().filter(function(row){return email_(row[0])===user.email&&String(row[3])===testId&&sameCourseId_(row[12]||courseId,courseId);}).length;
  if(used>=limit)throw new Error("Работа уже завершена ("+used+" из "+limit+"). Повторное прохождение закрыто. Если нужна дополнительная попытка, обратитесь к преподавателю.");
  const resolvedIds=resolvedBuiltInBankIds_(courseId,bankIds),entries=shuffledServer_(builtInQuestions_(courseId,resolvedIds));
  if(!entries.length){
    const sh=questionBank_(),vals=sh.getDataRange().getValues(),m=headerMap_(sh),available=[];
    vals.slice(1).forEach(function(row){
      if(sameCourseId_(row[m.CourseId],courseId)){
        const id=String(row[m.BankId]||"").trim();if(id&&available.indexOf(id)<0)available.push(id);
      }
    });
    return {success:false,notImported:true,courseId:courseId,testId:testId,requestedBankIds:bankIds,resolvedBankIds:resolvedIds,availableBankIds:available.slice(0,150),questions:[]};
  }
  const attemptId=Utilities.getUuid().replace(/-/g,""),optionMaps={};
  const questions=entries.map(function(entry){return safeBuiltInQuestion_(entry,optionMaps);});
  CacheService.getScriptCache().put("builtInAttempt:"+attemptId,JSON.stringify({email:user.email,courseId:courseId,testId:testId,bankIds:resolvedIds,questions:entries.map(function(entry){return {bankId:entry.bankId,question:builtInScoringSnapshot_(entry.question)};}),optionMaps:optionMaps}),3600);
  return {success:true,courseId:courseId,testId:testId,bankIds:resolvedIds,attemptId:attemptId,questions:questions};
}

function sameAnswer_(a,b) { return JSON.stringify(a)===JSON.stringify(b); }
function scoreBuiltInQuestion_(q,answer) {
  const type=String(q.type||q.kind||"mc").toLowerCase();
  let expected=Array.isArray(q.correctAnswers)?q.correctAnswers:(q.correct!==undefined?q.correct:(q.correctAnswer!==undefined?q.correctAnswer:(q.answers!==undefined?q.answers:q.answer)));
  if(type==="tf"||type==="true_false"){
    if(expected===undefined||expected===null)return false;
    let target;
    if(typeof expected==="boolean")target=expected?0:1;
    else if(typeof expected==="string"&&Array.isArray(q.options)&&q.options.indexOf(expected)>=0)target=q.options.indexOf(expected);
    else target=Number(expected);
    return Number(answer)===target;
  }
  if(type==="multi"||type==="multiple"||type==="multiple_choice"||(Array.isArray(expected)&&type!=="text"&&type!=="short_text")){
    if(!Array.isArray(answer)||!Array.isArray(expected))return false;
    if(expected.length&&typeof expected[0]==="string"&&q.options)expected=expected.map(function(value){const index=q.options.indexOf(value);return index<0?value:index;});
    return sameAnswer_(answer.map(String).sort(),expected.map(String).sort());
  }
  if(type==="text"||type==="short_text"){
    const textExpected=q.correctAnswer!==undefined?q.correctAnswer:(q.extra!==undefined?q.extra:expected);
    if(textExpected===undefined||textExpected===null)return false;
    const normalize=function(value){return String(value==null?"":value).normalize("NFKC").trim().replace(/\s+/g," ").toLocaleLowerCase("ru");};
    return normalize(answer)===normalize(textExpected);
  }
  if(type==="num"||type==="numeric"||type==="number"){
    expected=q.correctAnswer!==undefined?q.correctAnswer:(q.extra!==undefined?q.extra:expected);
    if(expected===undefined||expected===null)return false;
    const actualText=String(answer==null?"":answer).trim().replace(",", "."),targetText=String(expected).trim().replace(",", ".");
    if(!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(actualText)||!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(targetText))return false;
    const actual=Number(actualText),target=Number(targetText);
    if(!Number.isFinite(actual)||!Number.isFinite(target))return false;
    const toleranceRaw=q.tolerance!==undefined?q.tolerance:(q.tol!==undefined?q.tol:0.01),tolerance=Number(toleranceRaw);
    if(!Number.isFinite(tolerance)||tolerance<0)return false;
    return Math.abs(actual-target)<=tolerance;
  }
  if(type==="order"||type==="ordering"){
    expected=q.correctOrder||q.correct||q.answer||q.items||[];
    return Array.isArray(answer)&&Array.isArray(expected)&&expected.length===answer.length&&sameAnswer_(answer.map(String),expected.map(String));
  }
  if(type==="match"||type==="matching"){
    if(Array.isArray(q.pairs)&&q.pairs.length&&Array.isArray(answer))return answer.length===q.pairs.length&&q.pairs.every(function(pair,index){return String(answer[index])===String(pair.right);});
    return Array.isArray(answer)&&Array.isArray(expected)&&sameAnswer_(answer.map(String),expected.map(String));
  }
  if(expected===undefined||expected===null)return false;
  if(typeof expected==="string"&&Array.isArray(q.options)&&q.options.indexOf(expected)>=0)return Number(answer)===q.options.indexOf(expected);
  return String(answer)===String(expected);
}
function submitBuiltInTest_(data) {
  const user=auth_(data),courseId=String(data.courseId||""),testId=String(data.testId||"");
  const bankIds=Array.isArray(data.bankIds)?data.bankIds.map(String).slice(0,10):[];
  const answers=Array.isArray(data.answers)?data.answers:[];
  const attemptId=String(data.attemptId||"").trim();
  if(user.role!=="student"||!courseId||!testId||!bankIds.length||!attemptId||!hasCourseAccess_(user,courseId))throw new Error("Нет доступа к тесту или обновите страницу и начните попытку заново.");
  const cache=CacheService.getScriptCache(),attemptRaw=cache.get("builtInAttempt:"+attemptId);
  if(!attemptRaw)throw new Error("Попытка тестирования истекла. Обновите страницу и начните тест заново.");
  const attempt=JSON.parse(attemptRaw);
  if(attempt.email!==user.email||attempt.courseId!==courseId||attempt.testId!==testId)throw new Error("Попытка не принадлежит этой учётной записи или тесту.");
  const resolvedIds=resolvedBuiltInBankIds_(courseId,bankIds);
  if(JSON.stringify(attempt.bankIds)!==JSON.stringify(resolvedIds))throw new Error("Состав банка изменился. Обновите страницу и начните тест заново.");
  const entries=Array.isArray(attempt.questions)?attempt.questions:[];
  if(!entries.length||entries.some(function(entry){return !entry||!entry.question||resolvedIds.indexOf(String(entry.bankId||""))<0;}))throw new Error("Снимок экзаменационного варианта повреждён. Начните попытку заново.");
  if(answers.length!==entries.length)throw new Error("Количество ответов не совпадает с количеством вопросов.");
  const canonicalAnswers=entries.map(function(entry,index){
    const order=attempt.optionMaps&&attempt.optionMaps[String(index)];
    let answer=answers[index];
    if(Array.isArray(order)){
      if(Array.isArray(answer))answer=answer.map(function(value){const pos=Number(value);return Number.isInteger(pos)&&pos>=0&&pos<order.length?order[pos]:-1;});
      else{const pos=Number(answer);answer=Number.isInteger(pos)&&pos>=0&&pos<order.length?order[pos]:-1;}
    }
    return answer;
  });
  const rawScore=entries.reduce(function(total,entry,index){
    return total+(scoreBuiltInQuestion_(entry.question,canonicalAnswers[index])?1:0);
  },0);
  const rawPercent=Math.round(rawScore/entries.length*100),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    // Re-read the one-time token under the result lock. Parallel requests may
    // both have read it before either request acquired this lock.
    const lockedAttemptRaw=cache.get("builtInAttempt:"+attemptId);
    if(!lockedAttemptRaw)throw new Error("Эта попытка уже отправлена или истекла. Начните тест заново.");
    const lockedAttempt=JSON.parse(lockedAttemptRaw);
    if(lockedAttempt.email!==user.email||lockedAttempt.courseId!==courseId||lockedAttempt.testId!==testId||
       JSON.stringify(lockedAttempt.bankIds)!==JSON.stringify(resolvedIds)||!Array.isArray(lockedAttempt.questions)||
       lockedAttempt.questions.length!==entries.length) {
      throw new Error("Идентификатор попытки недействителен. Начните тест заново.");
    }
    const sh=results_(),rows=resultAttemptRows_();
    const prior=rows.filter(function(row){return email_(row[0])===user.email&&String(row[3])===testId&&sameCourseId_(row[12]||courseId,courseId);}).length;
    const raw=settingValue_("testAttempts:"+user.email+":"+courseId+":"+testId);
    const limit=raw===""?1:1+Math.max(0,Number(raw)||0);
    if(prior>=limit)throw new Error("Работа уже завершена ("+prior+" из "+limit+"). Повторное прохождение закрыто. Если нужна дополнительная попытка, обратитесь к преподавателю.");
    const attemptNo=prior+1,policy=proctorPenalty_(user.email,courseId,testId,attemptNo);
    const percent=Math.max(0,rawPercent-policy.penaltyPoints),grade=gradeFromPercent_(percent),score=rawScore; // Показываем фактически верные ответы; штраф влияет на процент и оценку, но не меняет счётчик правильных ответов.
    appendMappedRecord_(sh,{Email:user.email,Name:user.name,Group:user.group,TestId:testId,TestTitle:String(data.testTitle||testId),Grade:grade,Score:score,MaxScore:entries.length,Percent:percent,TimeSpent:Math.max(0,Number(data.timeSpent)||0),Attempts:attemptNo,FinishedAt:new Date().toISOString(),CourseId:courseId,Submission:JSON.stringify({answers:canonicalAnswers}).slice(0,10000),PenaltyPoints:policy.penaltyPoints,ViolationCount:policy.violationCount});
    appendAttemptAudit_({EventType:"attempt_submitted",ActorEmail:user.email,StudentEmail:user.email,StudentName:user.name,Group:user.group,CourseId:courseId,TestId:testId,TestTitle:String(data.testTitle||testId),AttemptNo:attemptNo,Grade:grade,Score:score,MaxScore:entries.length,Percent:percent});
    cache.remove("builtInAttempt:"+attemptId);
    return {success:true,score:score,rawScore:rawScore,maxScore:entries.length,percent:percent,rawPercent:rawPercent,grade:grade,attempts:attemptNo,penaltyPoints:policy.penaltyPoints,violationCount:policy.violationCount};
  }finally{lock.releaseLock();}
}

function shuffledServer_(items) {
  const a=items.slice();
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=a[i];a[i]=a[j];a[j]=t;}
  if(a.length>1&&a.every(function(value,index){return value===items[index];})){const first=a.shift();a.push(first);}
  return a;
}
function allFinalExamEntries_(courseId) {
  const sh=questionBank_(),vals=sh.getDataRange().getValues(),m=headerMap_(sh),out=[],seen={};
  vals.slice(1).forEach(function(row){
    if(!sameCourseId_(row[m.CourseId], courseId))return;
    const bid=String(row[m.BankId]||"").trim();
    if(!/^exam_(primary|extra)$/.test(bid)&&bid!=="mdk_extra"&&!/^topic_|^hard_|^self_/.test(bid))return;
    let q={};try{q=JSON.parse(String(row[m.QuestionJSON]||"{}"));}catch(e){return;}
    // Встроенные тесты допускают оба поля формулировки: q и question.
    // Итоговый экзамен должен читать те же записи, иначе банк есть, но экзамен считает его пустым.
    const prompt=String(q&&(q.q||q.question)||"").trim();
    if(!q||!prompt)return;
    if(!q.q)q.q=prompt;
    const sig=String(q.type||"mc")+"|"+prompt;if(seen[sig])return;seen[sig]=true;
    out.push({bankId:bid,questionId:String(row[m.QuestionId]||""),question:q});
  });return out;
}
function finalQuestionType_(question) {
  const type=String(question&&question.type||"mc").toLowerCase();
  if(type==="multi"||type==="multiple"||type==="multiple_choice")return "multi";
  if(type==="num"||type==="numeric"||type==="number")return "num";
  if(type==="order"||type==="ordering")return "order";
  if(type==="match"||type==="matching")return "match";
  if(type==="tf"||type==="true_false")return "tf";
  return "mc";
}
function safeFinalExamQuestion_(entry,index,optionMaps) {
  const q=sanitizeAssessmentQuestionForStudent_(entry.question),type=finalQuestionType_(q);
  q.type=type;
  ["correct","answer","correctAnswer","answers","explanation","solution","key","expectedAnswer","acceptedAnswers","correctOrder","answerIndex","correctIndex","correctOption","rationale","isCorrect"].forEach(function(k){delete q[k];});
  if(type==="order")q.items=shuffledServer_(q.items||[]);
  if(type==="tf"&&!Array.isArray(q.options))q.options=["Верно","Неверно"];
  if((type==="mc"||type==="multi"||type==="tf")&&Array.isArray(q.options)&&q.options.length>1){
    const order=shuffledServer_(q.options.map(function(_,i){return i;}));
    q.options=order.map(function(i){return q.options[i];});
    optionMaps[String(index)]=order;
  }
  if(type==="match"){const pairs=q.pairs||[],right=shuffledServer_(pairs.map(function(p){return p.right;}));q.options=right;q.pairs=pairs.map(function(p){return {left:p.left};});}
  return {questionId:entry.questionId,questionIndex:index,question:q};
}
function getFinalExam_(data) {
  const user=auth_(data),courseId=String(data.courseId||""),testId="__final__"+courseId;
  if(user.role!=="student"||!courseId||!hasCourseAccess_(user,courseId))throw new Error("Нет доступа к экзамену.");
  const rows=resultAttemptRows_(),prior=rows.filter(function(row){return email_(row[0])===user.email&&String(row[3])===testId&&sameCourseId_(row[12]||courseId,courseId);}).length;
  const raw=settingValue_("testAttempts:"+user.email+":"+courseId+":"+testId);
  const attemptLimit=raw===""?1:1+Math.max(0,Number(raw)||0);
  if(prior>=attemptLimit)throw new Error("Экзамен уже завершён. Повторное прохождение закрыто. Для дополнительной попытки обратитесь к преподавателю.");
  const bank=allFinalExamEntries_(courseId);if(!bank.length){
    const sh=questionBank_(),vals=sh.getDataRange().getValues(),m=headerMap_(sh),available=[];
    vals.slice(1).forEach(function(row){
      if(sameCourseId_(row[m.CourseId], courseId)){
        const id=String(row[m.BankId]||"").trim();if(id&&available.indexOf(id)<0)available.push(id);
      }
    });
    return {success:false,notImported:true,courseId:courseId,availableBankIds:available.slice(0,150),questions:[]};
  }
  const target=45;
  if(bank.length<target)throw new Error("Для экзамена требуется 45 уникальных заданий с автоматической проверкой; в защищённом банке найдено "+bank.length+".");
  let selected=[];
  [["multi",10],["order",7],["match",7],["num",5],["tf",2]].forEach(function(rule){
    selected=selected.concat(shuffledServer_(bank.filter(function(e){return finalQuestionType_(e.question)===rule[0]&&selected.indexOf(e)===-1;})).slice(0,rule[1]));
  });
  // Усложнённый состав: после заданий разных форматов добавляем материалы из hard_/self_ банков.
  const advanced=shuffledServer_(bank.filter(function(e){return /^(hard_|self_)/i.test(String(e.bankId||""))&&selected.indexOf(e)===-1;}));
  selected=selected.concat(advanced.slice(0,Math.max(0,target-selected.length)));
  const rest=shuffledServer_(bank.filter(function(e){return selected.indexOf(e)===-1;}));
  selected=shuffledServer_(selected.concat(rest.slice(0,Math.max(0,target-selected.length))));
  if(selected.length!==target)throw new Error("Не удалось сформировать полный вариант из 45 уникальных заданий.");
  const optionMaps={},examId=Utilities.getUuid(),safeQuestions=selected.map(function(entry,index){return safeFinalExamQuestion_(entry,index,optionMaps);});
  CacheService.getScriptCache().put("finalExam:"+examId,JSON.stringify({email:user.email,courseId:courseId,startedAt:Date.now(),durationSeconds:60*60,questions:selected.map(function(e){return e.question;}),optionMaps:optionMaps}),7200);
  return {success:true,examId:examId,questions:safeQuestions,attachments:examFileList_(courseId,"").filter(function(file){return ["exam_primary","exam_extra","mdk_extra"].indexOf(file.bankId)>=0;})};
}
function scoreFinalAnswer_(q,answer) {
  const type=finalQuestionType_(q||{});
  if(type==="tf"){
    const expected=q.correct!==undefined?q.correct:(q.correctAnswer!==undefined?q.correctAnswer:q.answer);
    if(expected===undefined||expected===null)return 0;
    let target;
    if(typeof expected==="boolean")target=expected?0:1;
    else if(typeof expected==="string"&&Array.isArray(q.options)&&q.options.indexOf(expected)>=0)target=q.options.indexOf(expected);
    else target=Number(expected);
    return Number(answer)===target?1:0;
  }
  if(type==="num"){
    const expected=q.answer!==undefined?q.answer:(q.correct!==undefined?q.correct:q.correctAnswer);
    const a=Number(String(answer).replace(",", ".")),b=Number(String(expected).replace(",", "."));
    const tolerance=Math.max(0,Number(q.tol!==undefined?q.tol:q.tolerance)||0.01);
    return isFinite(a)&&isFinite(b)&&Math.abs(a-b)<=tolerance?1:0;
  }
  if(type==="multi"){
    let expected=q.correct!==undefined?q.correct:(q.correctAnswer!==undefined?q.correctAnswer:(q.answers!==undefined?q.answers:q.answer));
    if(!Array.isArray(answer)||!Array.isArray(expected))return 0;
    if(expected.length&&typeof expected[0]==="string"&&q.options&&q.options.length)expected=expected.map(function(value){const index=q.options.indexOf(value);return index<0?value:index;});
    const a=answer.map(String).sort(),b=expected.map(String).sort();
    return a.length===b.length&&a.every(function(value,index){return value===b[index];})?1:0;
  }
  if(type==="order"){
    const expected=q.correctOrder||q.correct||q.answer||q.items||[];
    if(!Array.isArray(answer)||!Array.isArray(expected)||!expected.length)return 0;
    const right=answer.filter(function(value,index){return String(value)===String(expected[index]);}).length;
    return right/expected.length;
  }
  if(type==="match"){
    const pairs=q.pairs||[];
    if(Array.isArray(answer)&&pairs.length)return pairs.filter(function(pair,index){return String(answer[index])===String(pair.right);}).length/pairs.length;
    const expected=q.correct!==undefined?q.correct:(q.correctAnswer!==undefined?q.correctAnswer:q.answer);
    if(!Array.isArray(answer)||!Array.isArray(expected)||!expected.length)return 0;
    return answer.filter(function(value,index){return String(value)===String(expected[index]);}).length/expected.length;
  }
  const expected=q.correct!==undefined?q.correct:(q.correctAnswer!==undefined?q.correctAnswer:q.answer);
  if(typeof expected==="string"&&q.options&&q.options.indexOf(expected)>=0)return Number(answer)===q.options.indexOf(expected)?1:0;
  return Number(answer)===Number(expected)?1:0;
}
function submitFinalExam_(data) {
  const user=auth_(data),examId=String(data.examId||""),courseId=String(data.courseId||"");
  if(user.role!=="student"||!examId||!courseId||!hasCourseAccess_(user,courseId))throw new Error("Нет доступа к отправке экзамена.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const cache=CacheService.getScriptCache(),cacheKey="finalExam:"+examId,raw=cache.get(cacheKey);
    if(!raw)throw new Error("Время экзамена истекло или экзамен уже отправлен. Начните попытку заново.");
    const exam=JSON.parse(raw);
    if(exam.email!==user.email||exam.courseId!==courseId)throw new Error("Экзамен не принадлежит этой учётной записи.");
    if(!Number(exam.startedAt)||!Number(exam.durationSeconds))throw new Error("У серверной попытки отсутствуют данные таймера. Начните экзамен заново.");
    const elapsedSeconds=Math.max(0,Math.floor((Date.now()-Number(exam.startedAt))/1000));
    if(elapsedSeconds>Number(exam.durationSeconds)+300){cache.remove(cacheKey);throw new Error("Время экзамена истекло. Обратитесь к преподавателю.");}
    if(!Array.isArray(exam.questions)||!exam.questions.length)throw new Error("Экзаменационный вариант повреждён. Начните попытку заново.");
    const answers=Array.isArray(data.answers)?data.answers:[];
    if(answers.length!==exam.questions.length)throw new Error("Количество ответов не совпадает с количеством вопросов.");
    let points=0;
    exam.questions.forEach(function(q,i){
      let answer=answers[i];const order=exam.optionMaps&&exam.optionMaps[String(i)];
      if(Array.isArray(order)){
        if(Array.isArray(answer))answer=answer.map(function(value){const pos=Number(value);return Number.isInteger(pos)&&pos>=0&&pos<order.length?order[pos]:value;});
        else{const pos=Number(answer);if(Number.isInteger(pos)&&pos>=0&&pos<order.length)answer=order[pos];}
      }
      points+=scoreFinalAnswer_(q,answer);
    });
    const max=exam.questions.length,pct=Math.round(points/max*100),testId="__final__"+courseId,sh=results_(),rows=resultAttemptRows_();
    const prior=rows.filter(function(row){return email_(row[0])===user.email&&String(row[3])===testId&&sameCourseId_(row[12]||courseId,courseId);}).length;
    const limitRaw=settingValue_("testAttempts:"+user.email+":"+courseId+":"+testId);
    const attemptLimit=limitRaw===""?1:1+Math.max(0,Number(limitRaw)||0);
    if(prior>=attemptLimit)throw new Error("Экзамен уже завершён. Повторное прохождение закрыто. Для дополнительной попытки обратитесь к преподавателю.");
    const attemptNo=prior+1,policy=proctorPenalty_(user.email,courseId,testId,attemptNo),adjusted=Math.max(0,pct-policy.penaltyPoints),grade=gradeFromPercent_(adjusted);
    const writtenSubmission="";
    appendMappedRecord_(sh,{Email:user.email,Name:user.name,Group:user.group,TestId:testId,TestTitle:"Итоговый экзамен "+courseId,Grade:grade,Score:Math.round(points*100)/100,MaxScore:max,Percent:adjusted,TimeSpent:Math.min(elapsedSeconds,Number(exam.durationSeconds)),Attempts:attemptNo,FinishedAt:new Date().toISOString(),CourseId:courseId,Submission:writtenSubmission.slice(0,25000),PenaltyPoints:policy.penaltyPoints,ViolationCount:policy.violationCount});
    appendAttemptAudit_({EventType:"final_exam_submitted",ActorEmail:user.email,StudentEmail:user.email,StudentName:user.name,Group:user.group,CourseId:courseId,TestId:testId,TestTitle:"Итоговый экзамен "+courseId,AttemptNo:attemptNo,Grade:grade,Score:Math.round(points*100)/100,MaxScore:max,Percent:adjusted});
    cache.remove(cacheKey);
    return {success:true,score:Math.round(points*100)/100,maxScore:max,rawPercent:pct,percent:adjusted,grade:grade,penaltyPoints:policy.penaltyPoints,attempts:attemptNo};
  } finally { lock.releaseLock(); }
}

function getCustomTest_(data) {
  const user = auth_(data);
  if (user.role !== "student") throw new Error("Тест доступен только студенту.");
  const id = String(data.testId || data.id || "");
  const courseId = normalizeCourseId_(data.courseId || data.mdkId || "");
  if (!id || !courseId || !hasCourseAccess_(user, courseId)) throw new Error("Нет доступа к тесту.");
  const values = content_().getDataRange().getValues();
  let record = null;
  values.slice(1).forEach(function(row) {
    if (String(row[0]) === id && String(row[3]) === "test" && sameCourseId_(row[1], courseId)) {
      record = {id:id,courseId:courseId,topicId:String(row[2]||""),title:String(row[4]||""),payload:readCourseContentPayload_(row[0], row[5])};
    }
  });
  if (!record) throw new Error("Тест не найден в выбранной дисциплине.");
  if (!customContentIsOpen_(record.courseId, record.id, record.topicId, "test")) throw new Error("Этот тест закрыт преподавателем.");
  const attemptKey = "custom_" + id;
  const prior = resultAttemptRows_().filter(function(row) {
    return email_(row[0]) === user.email && String(row[3]) === attemptKey && sameCourseId_(row[12] || courseId, courseId);
  }).length;
  const scopedExtra = settingValue_("testAttempts:" + user.email + ":" + courseId + ":" + id);
  const extra = Number(scopedExtra !== "" ? scopedExtra : settingValue_("testAttempts:" + user.email + ":" + id)) || 0;
  if (prior >= 1 + Math.max(0, extra)) throw new Error("Попытки закончились. Обратитесь к преподавателю за дополнительной попыткой.");
  const questions = Array.isArray(record.payload.questions) ? record.payload.questions : [];
  if (!questions.length) throw new Error("В тесте пока нет вопросов.");
  questions.forEach(function(question, index) {
    const type = String(question && (question.type || question.kind) || "single").toLowerCase();
    if (type === "multi" || type === "multiple" || type === "multiple_choice") {
      const options = Array.isArray(question.options) ? question.options : [];
      const key = Array.isArray(question.correctAnswers) ? question.correctAnswers : [];
      if (options.length < 2 || key.length < 2 || key.some(function(value) {
        return !Number.isInteger(Number(value)) || Number(value) < 0 || Number(value) >= options.length;
      }) || new Set(key.map(Number)).size !== key.length) {
        throw new Error("В вопросе " + (index + 1) + " неверно задан ключ множественного выбора. Укажите минимум два разных правильных варианта.");
      }
    }
    if (type === "matching" || type === "match") {
      const pairs = Array.isArray(question.pairs) ? question.pairs : [];
      const left = pairs.map(function(pair){return String(pair && pair.left || "").trim();});
      const right = pairs.map(function(pair){return String(pair && pair.right || "").trim();});
      if (pairs.length < 2 || left.some(function(value){return !value;}) || right.some(function(value){return !value;}) || new Set(left).size !== left.length || new Set(right).size !== right.length) {
        throw new Error("В вопросе " + (index + 1) + " неверно заданы пары. Нужны минимум две пары с непустыми и уникальными частями.");
      }
    }
    if (type === "order" || type === "ordering") {
      const items = Array.isArray(question.items) ? question.items.map(function(value){return String(value).trim();}) : [];
      const expected = Array.isArray(question.correctOrder) ? question.correctOrder.map(String) : items;
      if (items.length < 2 || items.some(function(value){return !value;}) || new Set(items).size !== items.length || expected.length !== items.length || new Set(expected).size !== expected.length || expected.some(function(value){return items.indexOf(value)<0;})) {
        throw new Error("В вопросе " + (index + 1) + " неверно задана последовательность. Укажите минимум два уникальных элемента и правильный порядок.");
      }
    }
    if (type === "text" || type === "short_text") {
      const expected = String(question.correctAnswer !== undefined ? question.correctAnswer : question.extra || "").trim();
      if (!expected) throw new Error("В вопросе " + (index + 1) + " укажите эталонный текстовый ответ.");
    }
    if (type === "numeric" || type === "num" || type === "number") {
      const expected = String(question.correctAnswer !== undefined ? question.correctAnswer : question.extra || "").trim().replace(",", ".");
      const tolerance = Number(question.tolerance === undefined ? 0.01 : question.tolerance);
      if (!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(expected) || !Number.isFinite(Number(expected)) ||
          !Number.isFinite(tolerance) || tolerance < 0 || tolerance > 1000000000) {
        throw new Error("В вопросе " + (index + 1) + " укажите правильное число и допустимую погрешность от 0 до 1 000 000 000.");
      }
    }
  });
  const displayQuestions = hydrateTestQuestionImages_(questions);
  const optionMaps = {}, safeQuestions = displayQuestions.map(function(question, index) {
    const safe = sanitizeAssessmentQuestionForStudent_(question || {});
    const type = String(safe.type || safe.kind || "single").toLowerCase();
    if (type === "matching" || type === "match") {
      const pairs = Array.isArray(question.pairs) ? question.pairs : [];
      const options = pairs.map(function(pair){return String(pair.right || "");});
      const order = shuffledServer_(options.map(function(_, i) { return i; }));
      safe.options = order.map(function(i) { return options[i]; });
      safe.pairs = pairs.map(function(pair){return {left:String(pair.left || "")};});
      optionMaps[String(index)] = order;
    } else if (type === "order" || type === "ordering") {
      const items = Array.isArray(question.items) ? question.items.map(String) : [];
      if (items.length < 2 || items.some(function(item){return !item.trim();}) || new Set(items).size !== items.length) throw new Error("В вопросе " + (index + 1) + " неверно задана последовательность.");
      const order = shuffledServer_(items.map(function(_, i) { return i; }));
      safe.items = order.map(function(i) { return items[i]; });
      optionMaps[String(index)] = order;
    } else if (type === "numeric" || type === "num" || type === "number" || type === "text" || type === "short_text") {
      safe.options = [];
      if (type === "numeric" || type === "num" || type === "number" || type === "text" || type === "short_text") { delete safe.extra; delete safe.tolerance; }
    } else {
      const options = Array.isArray(safe.options) ? safe.options.slice() : [];
      if (options.length < 2) throw new Error("Вопрос " + (index + 1) + " не содержит минимум двух вариантов ответа.");
      const order = shuffledServer_(options.map(function(_, i) { return i; }));
      safe.options = order.map(function(i) { return options[i]; });
      optionMaps[String(index)] = order;
    }
    ["correct","answer","correctAnswer","answers","explanation","solution","key","rationale","answerIndex","correctIndex","correctOption","expectedAnswer","acceptedAnswers","correctOrder","isCorrect","imageRef"].forEach(function(key) { delete safe[key]; });
    return safe;
  });
  const attemptId = Utilities.getUuid().replace(/-/g, "");
  CacheService.getScriptCache().put("customTestAttempt:" + attemptId, JSON.stringify({
    email:user.email,courseId:courseId,testId:id,title:record.title,questions:questions,optionMaps:optionMaps
  }), 3600);
  return {success:true,attemptId:attemptId,courseId:courseId,testId:id,title:record.title,questions:safeQuestions};
}

function submitCustomTest_(data) {
  const user = auth_(data);
  if (user.role !== "student") throw new Error("Отправлять ответы могут только студенты.");
  const id = String(data.testId || data.id || "");
  const courseId = normalizeCourseId_(data.courseId || data.mdkId || "");
  const attemptId = String(data.attemptId || "").trim();
  const answers = Array.isArray(data.answers) ? data.answers : [];
  if (!id || !courseId || !attemptId || !hasCourseAccess_(user, courseId)) throw new Error("Нет доступа к тесту или обновите страницу.");
  const cache = CacheService.getScriptCache(), raw = cache.get("customTestAttempt:" + attemptId);
  if (!raw) throw new Error("Попытка тестирования истекла. Откройте тест заново.");
  const attempt = JSON.parse(raw);
  if (attempt.email !== user.email || attempt.courseId !== courseId || attempt.testId !== id) throw new Error("Попытка не принадлежит этой учётной записи.");
  const questions = Array.isArray(attempt.questions) ? attempt.questions : [];
  if (!questions.length || answers.length !== questions.length) throw new Error("Количество ответов не совпадает с количеством вопросов.");
  const canonicalAnswers = answers.map(function(value, index) {
    const order = attempt.optionMaps[String(index)] || [];
    const question = questions[index] || {};
    const type = String(question.type || question.kind || "single").toLowerCase();
    if (type === "numeric" || type === "num" || type === "number" || type === "text" || type === "short_text") return String(value == null ? "" : value).trim();
    if (Array.isArray(value)) {
      const mapped = value.map(function(item) {
        const displayed = Number(item);
        return Number.isInteger(displayed) && displayed >= 0 && displayed < order.length ? order[displayed] : -1;
      });
      if (!mapped.every(function(item) { return item >= 0; }) || new Set(mapped).size !== mapped.length) return [];
      if (type === "matching" || type === "match") {
        const originalOptions = Array.isArray(question.pairs) ? question.pairs.map(function(pair){return String(pair.right || "");}) : [];
        return mapped.map(function(originalIndex){return originalOptions[originalIndex] || "";});
      }
      if (type === "order" || type === "ordering") {
        const originalItems = Array.isArray(question.items) ? question.items.map(String) : [];
        return mapped.map(function(originalIndex){return originalItems[originalIndex] || "";});
      }
      return mapped.sort(function(a,b){return a-b;});
    }
    const displayed = Number(value);
    return Number.isInteger(displayed) && displayed >= 0 && displayed < order.length ? order[displayed] : -1;
  });
  let score = 0;
  questions.forEach(function(question, index) {
    // Reuse the common server-side scorer so legacy custom questions whose
    // correct answer is stored as option text (not only a numeric index) work.
    if (scoreBuiltInQuestion_(question || {}, canonicalAnswers[index])) score++;
  });
  const percent = Math.round(score / questions.length * 100);
  const attemptKey = "custom_" + id;
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  let attemptNo = 0, finalPercent = percent, finalGrade = gradeFromPercent_(percent), finalScore = score;
  try {
    // Re-read the one-time token under the result lock to prevent parallel replay.
    const lockedAttemptRaw = cache.get("customTestAttempt:" + attemptId);
    if (!lockedAttemptRaw) throw new Error("Эта попытка уже отправлена или истекла. Откройте тест заново.");
    const lockedAttempt = JSON.parse(lockedAttemptRaw);
    if (lockedAttempt.email !== user.email || lockedAttempt.courseId !== courseId || lockedAttempt.testId !== id) {
      throw new Error("Идентификатор попытки недействителен. Откройте тест заново.");
    }
    const resultSheet = results_(), rows = resultAttemptRows_();
    const prior = rows.filter(function(row) {
      return email_(row[0]) === user.email && String(row[3]) === attemptKey && sameCourseId_(row[12] || courseId, courseId);
    }).length;
    const scopedExtra = settingValue_("testAttempts:" + user.email + ":" + courseId + ":" + id);
    const extra = Number(scopedExtra !== "" ? scopedExtra : settingValue_("testAttempts:" + user.email + ":" + id)) || 0;
    const limit = 1 + Math.max(0, extra);
    if (prior >= limit) throw new Error("Попытки закончились (" + prior + " из " + limit + "). Обратитесь к преподавателю за дополнительной попыткой.");
    attemptNo = prior + 1;
    const policy = proctorPenalty_(user.email, courseId, attemptKey, attemptNo);
    finalPercent = Math.max(0, percent - policy.penaltyPoints);
    finalGrade = gradeFromPercent_(finalPercent);
    appendMappedRecord_(resultSheet, {
      Email:user.email,Name:user.name,Group:user.group,TestId:attemptKey,TestTitle:attempt.title || id,
      Grade:finalGrade,Score:score,MaxScore:questions.length,Percent:finalPercent,
      TimeSpent:Math.max(0,Number(data.timeSpent)||0),Attempts:attemptNo,FinishedAt:new Date().toISOString(),
      CourseId:courseId,Submission:JSON.stringify({answers:canonicalAnswers}).slice(0,10000),
      PenaltyPoints:policy.penaltyPoints,ViolationCount:policy.violationCount
    });
    appendAttemptAudit_({EventType:"attempt_submitted",ActorEmail:user.email,StudentEmail:user.email,StudentName:user.name,Group:user.group,CourseId:courseId,TestId:attemptKey,TestTitle:attempt.title||id,AttemptNo:attemptNo,Grade:finalGrade,Score:score,MaxScore:questions.length,Percent:finalPercent});
    // Consume before releasing the lock; a waiting duplicate re-reads null.
    cache.remove("customTestAttempt:" + attemptId);
  } finally { lock.releaseLock(); }
  const finalPolicy = proctorPenalty_(user.email, courseId, attemptKey, attemptNo);
  finalPercent = Math.max(0, percent - finalPolicy.penaltyPoints);
  finalGrade = gradeFromPercent_(finalPercent);
  return {success:true,score:score,maxScore:questions.length,percent:finalPercent,rawPercent:percent,grade:finalGrade,attempts:attemptNo,penaltyPoints:finalPolicy.penaltyPoints,violationCount:finalPolicy.violationCount};
}

function getGameAnswer_(data) {
  const user = auth_(data);
  const id = String(data.gameId || data.id || "");
  const ci = Number(data.categoryIndex), qi = Number(data.questionIndex);
  if (!id || !Number.isInteger(ci) || !Number.isInteger(qi) || ci < 0 || qi < 0) throw new Error("Некорректный запрос ответа.");
  const values = content_().getDataRange().getValues();
  let record = null;
  values.slice(1).forEach(function(row) { if (String(row[0]) === id && String(row[3]) === "game") record = {id:id,courseId:normalizeCourseId_(row[1]||""),topicId:String(row[2]||""),type:"game",payload:readCourseContentPayload_(row[0], row[5])}; });
  if (!record) throw new Error("Игра не найдена.");
  if (!hasCourseAccess_(user, record.courseId)) throw new Error("Нет доступа к этой дисциплине.");
  if (!customContentIsOpen_(record.courseId, record.id, record.topicId, record.type)) throw new Error("Эта игра закрыта преподавателем.");
  const cats = Array.isArray(record.payload.categories) ? record.payload.categories : [];
  const cat = cats[ci], q = cat && Array.isArray(cat.questions) ? cat.questions[qi] : null;
  if (!q) throw new Error("Вопрос не найден.");
  return {success:true, answer:String(q.a || q.answer || "")};
}

/* ---------- Private images used by teacher-created test questions ---------- */
function testImageFolder_() {
  const props = PropertiesService.getScriptProperties();
  const saved = props.getProperty("TEST_QUESTION_IMAGE_FOLDER_ID");
  if (saved) {
    try { return DriveApp.getFolderById(saved); } catch (e) { props.deleteProperty("TEST_QUESTION_IMAGE_FOLDER_ID"); }
  }
  const folder = DriveApp.createFolder("Portal test question images");
  props.setProperty("TEST_QUESTION_IMAGE_FOLDER_ID", folder.getId());
  return folder;
}
function uploadTestImage_(data) {
  const courseId = normalizeCourseId_(data.courseId || data.mdkId || "");
  const actor = editor_(data, courseId);
  const raw = String(data.dataUrl || "");
  const match = raw.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) throw new Error("Поддерживаются изображения JPG, PNG, WEBP и GIF.");
  if (match[2].length > 950000) throw new Error("Изображение слишком большое. Уменьшите его размер до 700 КБ.");
  const bytes = Utilities.base64Decode(match[2]);
  if (!bytes.length || bytes.length > 700000) throw new Error("Размер изображения превышает 700 КБ.");
  const mime = match[1].toLowerCase();
  const name = String(data.name || "question-image").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  const blob = Utilities.newBlob(bytes, mime, name);
  const folder = testImageFolder_();
  const file = folder.createFile(blob);
  file.setDescription("Изображение к вопросу теста. Дисциплина: " + courseId + ". Автор: " + actor.email);
  return {success:true,imageRef:"drive:" + file.getId(),name:file.getName(),size:bytes.length,mimeType:mime};
}
function testImageDataUri_(imageRef) {
  const match = String(imageRef || "").match(/^drive:([A-Za-z0-9_-]{10,})$/);
  if (!match) return "";
  try {
    const blob = DriveApp.getFileById(match[1]).getBlob();
    const mime = String(blob.getContentType() || "");
    if (!/^image\/(jpeg|png|webp|gif)$/i.test(mime)) return "";
    return "data:" + mime.toLowerCase() + ";base64," + Utilities.base64Encode(blob.getBytes());
  } catch (e) { return ""; }
}
function hydrateTestQuestionImages_(questions) {
  return (Array.isArray(questions) ? questions : []).map(function(question) {
    const safe = Object.assign({}, question || {});
    if (safe.imageRef) safe.imageData = testImageDataUri_(safe.imageRef);
    return safe;
  });
}


/** Admin-only, idempotent migration of English teacher companions to private CourseContent records. */
function importEnglishTeacherMaterials_(data) {
  const user = admin_(data);
  const materials = Array.isArray(data.materials) ? data.materials : [];
  if (!materials.length || materials.length > 50) throw new Error("Передайте от 1 до 50 материалов за один запрос.");
  const normalized = materials.map(function (item) {
    item = item || {};
    const courseId = String(item.courseId || "").trim();
    const topicId = String(item.topicId || "").trim();
    const courseNumber = Number(item.courseNumber || 0);
    const validCourse = Number.isInteger(courseNumber) && courseNumber >= 0 && courseNumber <= 5;
    const code = String(item.code || "").trim();
    const title = String(item.title || "").trim();
    const teacherContent = String(item.teacherContent || "").trim();
    const listeningId = String(item.listeningId || "").trim();
    const id = String(item.id || "").trim();
    if (["ENB", "ENT"].indexOf(courseId) === -1 || !topicId || !validCourse || !code || !teacherContent || !/^eng-teacher-[A-Za-z0-9._:-]{3,150}$/.test(id)) {
      throw new Error("Некорректная запись преподавательского материала: " + (code || "без кода"));
    }
    return { id:id, courseId:courseId, topicId:topicId, code:code, title:title || code, listeningId:listeningId, teacherContent:teacherContent };
  });
  const seenIds = {};
  normalized.forEach(function (item) {
    if (seenIds[item.id]) throw new Error("Повторяется ID преподавательского материала: " + item.id);
    seenIds[item.id] = true;
  });
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = content_();
    const values = sheet.getDataRange().getValues();
    const rowById = {};
    for (let i = 1; i < values.length; i++) rowById[String(values[i][0])] = i + 1;
    let inserted = 0, updated = 0;
    normalized.forEach(function (item) {
      const payload = { teacherOnly:true, sourceLectureCode:item.code, listeningId:item.listeningId, code:item.code, teacherContent:item.teacherContent };
      const row = [item.id,item.courseId,item.topicId,"lecture",item.title,JSON.stringify(payload),user.email,new Date().toISOString()];
      if (rowById[item.id]) { sheet.getRange(rowById[item.id],1,1,row.length).setValues([row]); updated++; }
      else { sheet.appendRow(row); rowById[item.id] = sheet.getLastRow(); inserted++; }
    });
    return { success:true, received:normalized.length, inserted:inserted, updated:updated };
  } finally { lock.releaseLock(); }
}

/**
 * Read-only diagnostic for missing additional lectures in discipline 07.01.
 * Run from the Apps Script editor and inspect the execution log.
 * Does not modify CourseContent or any access settings.
 */
function diagnose0701AdditionalLectures() {
  const values = content_().getDataRange().getValues();
  const rows = [];
  const counts = {};
  values.slice(1).forEach(function(row) {
    if (!row[0]) return;
    let normalizedCourseId = "";
    try { normalizedCourseId = normalizeCourseId_(row[1] || ""); }
    catch (e) { normalizedCourseId = "NORMALIZE_ERROR:" + String(e && e.message || e); }
    const rawCourseId = String(row[1] || "").trim();
    if (normalizedCourseId !== "07.01" && rawCourseId !== "07.01" && rawCourseId.indexOf("07.01") < 0) return;
    const type = String(row[3] || "");
    counts[type] = (counts[type] || 0) + 1;
    let payload = {};
    let payloadError = "";
    try { payload = readCourseContentPayload_(row[0], row[5]); }
    catch (e) { payloadError = String(e && e.message || e); }
    payload = payload && typeof payload === "object" ? payload : {};
    rows.push({
      id: String(row[0]),
      sheetCourseId: rawCourseId,
      normalizedCourseId: normalizedCourseId,
      sheetTopicId: String(row[2] || ""),
      sheetType: type,
      sheetTitle: String(row[4] || ""),
      payloadId: String(payload.id || ""),
      payloadMdkId: String(payload.mdkId || payload.courseId || ""),
      payloadTopicId: String(payload.topicId || ""),
      payloadType: String(payload.type || ""),
      payloadTitle: String(payload.title || ""),
      teacherOnly: payload.teacherOnly === true,
      hasTeacherContent: !!payload.teacherContent,
      isBuiltInOverride: payload.isBuiltInOverride === true,
      hidden: payload.hidden === true,
      hasTargetGroups: !!(payload.targetGroups && (Array.isArray(payload.targetGroups) ? payload.targetGroups.length : String(payload.targetGroups).trim())),
      contentLength: String(payload.content || "").length,
      payloadError: payloadError
    });
  });
  const result = { course: "07.01", totalRows: rows.length, countsByType: counts, rows: rows };
  const output = JSON.stringify(result, null, 2);
  Logger.log(output);
  console.log(output);
  return output;
}

// Run this once manually from the Apps Script editor as the deployment owner.
// It prompts for the Drive permission and verifies that the portal's private folder is available.
function authorizePortalDriveAccess() {
  const folder = courseFileFolder_();
  return "Доступ к Google Drive подтверждён. Папка: " + folder.getName();
}

function courseFileFolder_() {
  const props = PropertiesService.getScriptProperties();
  const saved = props.getProperty("COURSE_DOCUMENT_FOLDER_ID");
  let folder = null;
  if (saved) {
    try { folder = DriveApp.getFolderById(saved); }
    catch (e) { props.deleteProperty("COURSE_DOCUMENT_FOLDER_ID"); }
  }
  if (!folder) {
    folder = DriveApp.createFolder("Учебный портал — материалы курсов");
    props.setProperty("COURSE_DOCUMENT_FOLDER_ID", folder.getId());
  }
  folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  return folder;
}


function assertPortalPrivateFolder_(folder, parentFolder, descriptionPrefix) {
  if (!folder || folder.isTrashed()) throw new Error("Папка видео не найдена или удалена.");
  if (!parentFolder || parentFolder.getSharingAccess() !== DriveApp.Access.PRIVATE || folder.getSharingAccess() !== DriveApp.Access.PRIVATE) throw new Error("Хранилище видео должно быть закрыто для общего доступа.");
  let belongs = false, parents = folder.getParents();
  while (parents.hasNext()) if (parents.next().getId() === parentFolder.getId()) belongs = true;
  if (!belongs) throw new Error("Папка видео находится вне закрытого хранилища портала.");
  if (descriptionPrefix && String(folder.getDescription() || "").indexOf(descriptionPrefix) !== 0) throw new Error("Папка видео не принадлежит этой записи.");
  return folder;
}
function trashCourseVideoFolder_(folder) {
  if (!folder || folder.isTrashed()) return;
  const files = folder.getFiles();
  while (files.hasNext()) {
    const file = files.next();
    try { file.setTrashed(true); }
    catch (e) {
      const reason = String(e && e.message || e || "неизвестная ошибка")
        .replace(/[A-Za-z0-9_-]{20,}/g, "[скрыто]").slice(0, 160);
      throw new Error("Не удалось переместить видеофайл в корзину: " + reason);
    }
  }
  folder.setTrashed(true);
}
function withCourseVideoLock_(callback) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return callback(); }
  finally { lock.releaseLock(); }
}
function courseVideoSessionKey_(id) { return "COURSE_VIDEO_UPLOAD_" + String(id || ""); }
function courseVideoSession_(data, lockHeld) {
  const user = auth_(data), id = String(data.uploadId || "");
  if (!/^[a-f0-9-]{30,40}$/i.test(id)) throw new Error("Сеанс загрузки видео указан неверно.");
  const props = PropertiesService.getScriptProperties(), raw = props.getProperty(courseVideoSessionKey_(id));
  if (!raw) throw new Error("Сеанс загрузки видео истёк. Начните загрузку заново.");
  let session;
  try { session = JSON.parse(raw); } catch (e) { throw new Error("Данные сеанса загрузки повреждены."); }
  if (email_(session.ownerEmail || "") !== user.email) throw new Error("Этот сеанс загрузки принадлежит другому преподавателю.");
  if (Number(session.expiresAt || 0) < Date.now()) {
    const cleanup = function() {
      try {
        const owner = email_(session.ownerEmail || "");
        const folder = assertPortalPrivateFolder_(
          DriveApp.getFolderById(session.folderId),
          courseFileFolder_(),
          "PortalVideoUpload|" + owner + "|" + session.courseId + "|" + session.topicId + "|" + session.lectureId
        );
        trashCourseVideoFolder_(folder);
        props.deleteProperty(courseVideoSessionKey_(id));
      } catch (cleanupError) {
        // Keep metadata intact if ownership or private-storage validation fails.
      }
    };
    if (lockHeld) cleanup();
    else withCourseVideoLock_(cleanup);
    throw new Error("Время загрузки истекло. Начните загрузку заново.");
  }
  editor_(data, session.courseId);
  return { user: user, id: id, session: session };
}
function getCourseVideoUploadStatus_(data) {
  const loaded = courseVideoSession_(data), session = loaded.session;
  const folder = assertPortalPrivateFolder_(DriveApp.getFolderById(session.folderId), courseFileFolder_(), "PortalVideoUpload|" + loaded.user.email + "|" + session.courseId + "|" + session.topicId + "|" + session.lectureId);
  const files = folder.getFiles(), uploaded = [], expectedPrefix = "chunk-";
  while (files.hasNext()) {
    const file = files.next(), name = file.getName();
    if (!/^chunk-\d{5}\.bin$/.test(name)) continue;
    const index = Number(name.slice(expectedPrefix.length, expectedPrefix.length + 5));
    if (!Number.isInteger(index) || index < 0 || index >= session.chunkCount) continue;
    const expectedBytes = Math.min(session.chunkSize, session.size - index * session.chunkSize);
    if (file.getSize() === expectedBytes) uploaded.push(index);
  }
  uploaded.sort(function(a,b){ return a-b; });
  return { success: true, uploadId: loaded.id, fileName: session.fileName, size: session.size, mimeType: session.mimeType, chunkSize: session.chunkSize, chunkCount: session.chunkCount, uploadedChunks: uploaded, expiresAt: session.expiresAt };
}
function cleanupExpiredCourseVideoUploads_(ownerEmail, courseId) {
  return withCourseVideoLock_(function() {
  const requestedOwner = email_(ownerEmail || "");
  const requestedCourse = normalizeCourseId_(courseId || "");
  if (!requestedOwner || !requestedCourse) return;
  const props = PropertiesService.getScriptProperties();
  const all = props.getProperties();
  const now = Date.now();
  Object.keys(all).forEach(function(key) {
    if (key.indexOf("COURSE_VIDEO_UPLOAD_") !== 0) return;
    let session = {};
    try { session = JSON.parse(all[key] || "{}"); } catch (e) { return; }
    const expiresAt = Number(session.expiresAt || 0);
    if (email_(session.ownerEmail || "") !== requestedOwner || !sameCourseId_(session.courseId || "", requestedCourse)) return;
    if (!session.folderId || !expiresAt || expiresAt > now) return;
    try {
      const owner = email_(session.ownerEmail || "");
      const folder = assertPortalPrivateFolder_(
        DriveApp.getFolderById(session.folderId),
        courseFileFolder_(),
        "PortalVideoUpload|" + owner + "|" + session.courseId + "|" + session.topicId + "|" + session.lectureId
      );
      trashCourseVideoFolder_(folder);
      props.deleteProperty(key);
    } catch (cleanupError) {
      // Keep the session so a transient Drive failure can be retried on the next upload.
    }
  });
  });
}
function startCourseVideoUpload_(data) {
  const courseId = normalizeCourseId_(data.courseId || data.mdkId || ""), user = editor_(data, courseId);
  cleanupExpiredCourseVideoUploads_(user.email, courseId);
  const topicId = String(data.topicId || "").trim(), lectureId = String(data.lectureId || "").trim();
  const size = Number(data.size || 0), mime = String(data.mimeType || "").toLowerCase();
  const name = String(data.fileName || "").replace(/[\\/]/g, "_").slice(0, 120);
  const allowedMime = ["video/mp4", "video/webm", "video/quicktime"];
  if (!topicId || !lectureId) throw new Error("Сначала сохраните лекцию и выберите её.");
  if (!Number.isSafeInteger(size) || size < 1 || size > 150 * 1024 * 1024) throw new Error("Размер видео должен быть от 1 байта до 150 МБ.");
  if (allowedMime.indexOf(mime) < 0) throw new Error("Поддерживаются видео MP4, WEBM и MOV.");
  if (!/\.(mp4|webm|mov)$/i.test(name)) throw new Error("Файл должен иметь расширение MP4, WEBM или MOV.");
  const contentRows = content_().getDataRange().getValues();
  if (!contentRows.slice(1).some(function(row) { return String(row[0] || "") === lectureId && sameCourseId_(row[1] || "", courseId) && String(row[2] || "") === topicId && String(row[3] || "") === "lecture"; })) throw new Error("Выбранная лекция не найдена. Сначала сохраните её.");
  const uploadId = Utilities.getUuid(), chunkSize = 1024 * 1024, chunkCount = Math.ceil(size / chunkSize);
  const parent = courseFileFolder_(), folder = parent.createFolder("video-upload-" + uploadId);
  folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  folder.setDescription("PortalVideoUpload|" + user.email + "|" + courseId + "|" + topicId + "|" + lectureId);
  const session = { ownerEmail: user.email, courseId: courseId, topicId: topicId, lectureId: lectureId, size: size, mimeType: mime, fileName: name, chunkSize: chunkSize, chunkCount: chunkCount, folderId: folder.getId(), expiresAt: Date.now() + 6 * 60 * 60 * 1000 };
  PropertiesService.getScriptProperties().setProperty(courseVideoSessionKey_(uploadId), JSON.stringify(session));
  return { success: true, uploadId: uploadId, chunkSize: chunkSize, chunkCount: chunkCount, maxSize: 150 * 1024 * 1024 };
}
function uploadCourseVideoChunk_(data) {
  return withCourseVideoLock_(function() {
  const loaded = courseVideoSession_(data, true), session = loaded.session;
  const index = Number(data.index), encoded = String(data.chunkBase64 || "");
  if (!Number.isInteger(index) || index < 0 || index >= session.chunkCount) throw new Error("Номер части видео указан неверно.");
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length > Math.ceil(session.chunkSize * 4 / 3) + 8) throw new Error("Часть видео имеет неверный формат или слишком большой размер.");
  const bytes = Utilities.base64Decode(encoded), expected = Math.min(session.chunkSize, session.size - index * session.chunkSize);
  if (bytes.length !== expected) throw new Error("Размер части видео не совпадает с ожидаемым. Повторите загрузку этой части.");
  const folder = assertPortalPrivateFolder_(DriveApp.getFolderById(session.folderId), courseFileFolder_(), "PortalVideoUpload|" + loaded.user.email + "|" + session.courseId + "|" + session.topicId + "|" + session.lectureId);
  const fileName = "chunk-" + String(index).padStart(5, "0") + ".bin", old = folder.getFilesByName(fileName);
  while (old.hasNext()) old.next().setTrashed(true);
  folder.createFile(Utilities.newBlob(bytes, "application/octet-stream", fileName));
  return { success: true, index: index, receivedBytes: bytes.length };
  });
}
function finishCourseVideoUpload_(data) {
  return withCourseVideoLock_(function() {
  const loaded = courseVideoSession_(data, true), session = loaded.session;
  const folder = assertPortalPrivateFolder_(DriveApp.getFolderById(session.folderId), courseFileFolder_(), "PortalVideoUpload|" + loaded.user.email + "|" + session.courseId + "|" + session.topicId + "|" + session.lectureId);
  const files = folder.getFiles(), byName = {};
  while (files.hasNext()) { const file = files.next(); byName[file.getName()] = file; }
  let total = 0;
  for (let i = 0; i < session.chunkCount; i++) {
    const part = byName["chunk-" + String(i).padStart(5, "0") + ".bin"];
    if (!part) throw new Error("Не все части видео загружены. Не хватает части №" + (i + 1) + ".");
    const bytes = part.getBlob().getBytes(), expected = Math.min(session.chunkSize, session.size - i * session.chunkSize);
    if (bytes.length !== expected) throw new Error("Часть №" + (i + 1) + " повреждена. Повторите загрузку.");
    total += bytes.length;
    if (i === 0) {
      const sig = bytes.slice(0, 12).map(function(b) { return (b + 256) % 256; });
      const mp4 = sig.length >= 8 && String.fromCharCode.apply(null, sig.slice(4, 8)) === "ftyp";
      const webm = sig.length >= 4 && sig[0] === 26 && sig[1] === 69 && sig[2] === 223 && sig[3] === 163;
      if ((session.mimeType === "video/mp4" && !mp4) || (session.mimeType === "video/quicktime" && !mp4) || (session.mimeType === "video/webm" && !webm)) throw new Error("Содержимое видео не соответствует выбранному формату.");
    }
  }
  if (total !== session.size || Object.keys(byName).length !== session.chunkCount) throw new Error("Состав видео не прошёл итоговую проверку.");
  const prefix = "Учебное видео. Дисциплина: " + session.courseId + ". Тема: " + session.topicId + ".";
  folder.setDescription(prefix + " Лекция: " + session.lectureId + ". Автор: " + loaded.user.email);
  try {
    const saved = saveCustomContent_({
      token: data.token, mdkId: session.courseId, topicId: session.topicId, type: "file",
      title: session.fileName, fileRef: "coursevideo:" + folder.getId(), fileName: session.fileName,
      mimeType: session.mimeType, size: session.size, lectureId: session.lectureId,
      chunkCount: session.chunkCount, chunkSize: session.chunkSize, storageProvider: "portal"
    });
    PropertiesService.getScriptProperties().deleteProperty(courseVideoSessionKey_(loaded.id));
    return { success: true, id: saved.id, fileName: session.fileName, mimeType: session.mimeType, size: session.size, chunkCount: session.chunkCount };
  } catch (error) {
    try { trashCourseVideoFolder_(folder); } catch (cleanupError) {}
    PropertiesService.getScriptProperties().deleteProperty(courseVideoSessionKey_(loaded.id));
    throw error;
  }
  });
}
function getCourseVideoChunk_(data) {
  const user = auth_(data), itemId = String(data.itemId || ""), fileRef = String(data.fileRef || ""), index = Number(data.index);
  if (!itemId || !Number.isInteger(index) || index < 0) throw new Error("Не указаны параметры видеозапроса.");
  const rows = content_().getDataRange().getValues(); let record = null;
  for (let i = 1; i < rows.length; i++) if (String(rows[i][0] || "") === itemId && String(rows[i][3] || "") === "file") { record = rows[i]; break; }
  if (!record) throw new Error("Видеофайл не найден.");
  const courseId = normalizeCourseId_(record[1] || "");
  if (!hasCourseAccess_(user, courseId)) throw new Error("У вас нет доступа к этой дисциплине.");
  if (user.role === "student" && !customContentIsOpen_(courseId, itemId, String(record[2] || ""), "file")) throw new Error("Это видео пока закрыто преподавателем.");
  let payload = {}; try { payload = JSON.parse(record[5] || "{}"); } catch (e) {}
  if (String(payload.fileRef || "") !== fileRef || !/^coursevideo:[A-Za-z0-9_-]{10,}$/.test(fileRef)) throw new Error("Ссылка на видео не совпадает с записью материала.");
  if (index >= Number(payload.chunkCount || 0)) throw new Error("Запрошенная часть видео не существует.");
  const folder = assertPortalPrivateFolder_(DriveApp.getFolderById(fileRef.slice("coursevideo:".length)), courseFileFolder_(), "Учебное видео. Дисциплина: " + courseId + ". Тема: " + String(record[2] || "") + ".");
  const files = folder.getFilesByName("chunk-" + String(index).padStart(5, "0") + ".bin");
  if (!files.hasNext()) throw new Error("Часть видео не найдена.");
  const bytes = files.next().getBlob().getBytes(), expected = Math.min(Number(payload.chunkSize || 0), Number(payload.size || 0) - index * Number(payload.chunkSize || 0));
  if (!expected || bytes.length !== expected) throw new Error("Часть видео повреждена.");
  return { success: true, index: index, data: Utilities.base64Encode(bytes), mimeType: String(payload.mimeType || "video/mp4"), fileName: String(payload.fileName || "lecture-video"), size: bytes.length, totalSize: Number(payload.size || 0), chunkCount: Number(payload.chunkCount || 0) };
}

function uploadCourseFile_(data) {
  const courseId = normalizeCourseId_(data.courseId || data.mdkId || "");
  const actor = editor_(data, courseId);
  const topicId = String(data.topicId || "").trim();
  const title = String(data.title || "").trim().slice(0, 180);
  if (!topicId || !title) throw new Error("Выберите тему и укажите название файла.");
  const lectureId = String(data.lectureId || "").trim();
  if (lectureId) {
    const contentRows = content_().getDataRange().getValues();
    const lectureExists = contentRows.slice(1).some(function(row) {
      return String(row[0] || "") === lectureId && sameCourseId_(row[1] || "", courseId) && String(row[2] || "") === topicId && String(row[3] || "") === "lecture";
    });
    if (!lectureExists) throw new Error("Выбранная лекция не найдена в этой дисциплине и теме. Сначала сохраните лекцию.");
  }
  const raw = String(data.dataUrl || "");
  const match = raw.match(/^data:(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|application\/vnd\.ms-powerpoint|application\/vnd\.openxmlformats-officedocument\.presentationml\.presentation|application\/vnd\.oasis\.opendocument\.presentation|application\/zip|application\/x-zip-compressed|image\/jpeg|image\/png|image\/webp);base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) throw new Error("Поддерживаются PDF, DOC, DOCX, PPT, PPTX, ODP, ZIP и фото JPG, PNG, WEBP.");
  if (match[2].length > 4800000) throw new Error("Файл слишком большой. Максимальный размер — 3,5 МБ.");
  const bytes = Utilities.base64Decode(match[2]);
  if (!bytes.length || bytes.length > 3500000) throw new Error("Файл слишком большой. Максимальный размер — 3,5 МБ.");
  const rawMime = match[1].toLowerCase();
  const mime = rawMime === "application/x-zip-compressed" ? "application/zip" : rawMime;
  const signature = String.fromCharCode.apply(null, bytes.slice(0, 12));
  if (mime === "application/pdf" && signature.indexOf("%PDF-") !== 0) throw new Error("Содержимое файла не похоже на PDF.");
  if (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" && signature.slice(0, 4) !== "PK\u0003\u0004") throw new Error("Содержимое файла не похоже на DOCX.");
  if (mime === "application/msword" && signature.slice(0, 4) !== "\u00D0\u00CF\u0011\u00E0") throw new Error("Содержимое файла не похоже на DOC.");
  if (mime === "application/vnd.openxmlformats-officedocument.presentationml.presentation" && signature.slice(0, 2) !== "PK") throw new Error("Содержимое файла не похоже на PPTX.");
  if (mime === "application/vnd.oasis.opendocument.presentation" && signature.slice(0, 2) !== "PK") throw new Error("Содержимое файла не похоже на ODP.");
  if (mime === "application/vnd.ms-powerpoint" && signature.slice(0, 4) !== "\u00D0\u00CF\u0011\u00E0") throw new Error("Содержимое файла не похоже на PPT.");
  if (mime === "application/zip" && signature.slice(0, 2) !== "PK") throw new Error("Содержимое файла не похоже на ZIP-архив.");
  if (mime === "image/jpeg" && !(bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)) throw new Error("Содержимое файла не похоже на JPEG-фото.");
  if (mime === "image/png" && signature.slice(0, 4) !== "\u0089PNG") throw new Error("Содержимое файла не похоже на PNG-фото.");
  if (mime === "image/webp" && !(signature.slice(0, 4) === "RIFF" && signature.slice(8, 12) === "WEBP")) throw new Error("Содержимое файла не похоже на WEBP-фото.");
  const originalName = String(data.fileName || "material").replace(/[\\/]/g, "_").slice(0, 120);
  const extensionsByMime = {
    "application/pdf":["pdf"],"application/msword":["doc"],"application/vnd.openxmlformats-officedocument.wordprocessingml.document":["docx"],
    "application/vnd.ms-powerpoint":["ppt"],"application/vnd.openxmlformats-officedocument.presentationml.presentation":["pptx"],
    "application/vnd.oasis.opendocument.presentation":["odp"],"application/zip":["zip"],"image/jpeg":["jpg","jpeg"],"image/png":["png"],"image/webp":["webp"]
  };
  const allowedExtensions = extensionsByMime[mime] || [];
  const namedExtension = (originalName.match(/\.([^.]+)$/i) || [])[1];
  if (namedExtension && allowedExtensions.indexOf(namedExtension.toLowerCase()) < 0) throw new Error("Расширение имени файла не соответствует его формату.");
  const safeName = namedExtension ? originalName : originalName + "." + (allowedExtensions[0] || "bin");
  const storageProvider = String(data.storageProvider || "portal").toLowerCase();
  let fileRef = "", cloudStored = false, file = null;
  if (storageProvider === "portal") {
    const folder = courseFileFolder_();
    file = folder.createFile(Utilities.newBlob(bytes, mime, safeName));
    file.setDescription("Учебный материал. Дисциплина: " + courseId + ". Тема: " + topicId + ". Автор: " + actor.email);
    assertPortalPrivateFile_(file, folder, "Учебный материал. Дисциплина: " + courseId + ". Тема: " + topicId + ".");
    fileRef = "coursefile:" + file.getId();
  } else {
    teacherCloudProvider_(storageProvider);
    fileRef = teacherCloudUploadFile_(storageProvider, actor.email, bytes, mime, safeName);
    cloudStored = true;
  }
  try {
    const saved = saveCustomContent_({
      token: data.token, mdkId: courseId, topicId: topicId, type: "file", title: title,
      fileRef: fileRef, fileName: safeName, mimeType: mime, size: bytes.length, lectureId: lectureId,
      storageProvider: storageProvider, cloudOwnerEmail: cloudStored ? actor.email : ""
    });
    return { success: true, id: saved.id, fileRef: fileRef, fileName: safeName, mimeType: mime, size: bytes.length, storageProvider: storageProvider };
  } catch (error) {
    if (file) { try { file.setTrashed(true); } catch (cleanupError) {} }
    if (cloudStored) { try { teacherCloudDeleteFile_(storageProvider, actor.email, fileRef.split(":").slice(2).join(":")); } catch (cleanupError) {} }
    throw error;
  }
}

function getCourseFile_(data) {
  const user = auth_(data);
  const itemId = String(data.itemId || "");
  const fileRef = String(data.fileRef || "");
  if (!itemId) throw new Error("Не указан учебный файл.");
  const rows = content_().getDataRange().getValues();
  let record = null;
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || "") === itemId && String(rows[i][3] || "") === "file") { record = rows[i]; break; }
  }
  if (!record) throw new Error("Файл не найден.");
  const courseId = normalizeCourseId_(record[1] || "");
  if (!hasCourseAccess_(user, courseId)) throw new Error("У вас нет доступа к этой дисциплине.");
  if (user.role === "student" && !customContentIsOpen_(courseId, itemId, String(record[2] || ""), "file")) throw new Error("Этот материал пока закрыт преподавателем.");
  let payload = {};
  try { payload = JSON.parse(record[5] || "{}"); } catch (e) {}
  if (String(payload.fileRef || "") !== fileRef) throw new Error("Ссылка на файл не совпадает с записью материала.");
  if (/^coursevideo:/.test(fileRef)) throw new Error("Для видео используйте потоковую загрузку частями.");
  let blob;
  const portalMatch = fileRef.match(/^coursefile:([A-Za-z0-9_-]{10,})$/);
  const cloudMatch = fileRef.match(/^cloudfile:(google|yandex|onedrive|dropbox):(.+)$/);
  if (portalMatch) {
    const file = assertPortalPrivateFile_(DriveApp.getFileById(portalMatch[1]), courseFileFolder_(), "Учебный материал. Дисциплина: " + courseId + ". Тема: " + String(record[2] || "") + ".");
    blob = file.getBlob();
  } else if (cloudMatch) {
    const ownerEmail = email_(record[6] || "");
    if (!ownerEmail) throw new Error("Не удалось определить владельца облачного файла.");
    blob = teacherCloudDownloadFile_(cloudMatch[1], ownerEmail, cloudMatch[2]);
  } else throw new Error("Ссылка на учебный файл повреждена.");
  const bytes = blob.getBytes();
  if (bytes.length > 3500000) throw new Error("Файл превышает допустимый размер для защищённой загрузки.");
  const mime = String(blob.getContentType() || payload.mimeType || "");
  if (["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/zip"].indexOf(mime) < 0) throw new Error("Тип файла не поддерживается.");
  return { success: true, fileName: String(payload.fileName || blob.getName() || "material"), mimeType: mime, data: Utilities.base64Encode(bytes), size: bytes.length };
}

/* ---------- Portal webinars ---------- */
function webinars_(){return ensureSheet_("Webinars");}
function webinarAttendanceSheet_(){return ensureSheet_("WebinarAttendance");}
function webinarRows_(){
  const sh=webinars_(),values=sh.getDataRange().getValues(),map=headerMap_(sh),rows=[];
  for(let i=1;i<values.length;i++){
    const row=values[i],id=String(row[map.WebinarId]||"");if(!id)continue;
    rows.push({id:id,courseId:normalizeCourseId_(row[map.CourseId]||""),title:String(row[map.Title]||""),description:String(row[map.Description]||""),startsAt:String(row[map.StartsAt]||""),roomName:String(row[map.RoomName]||""),status:String(row[map.Status]||"draft"),createdBy:email_(row[map.CreatedBy]||""),createdAt:String(row[map.CreatedAt]||""),provider:String(row[map.Provider]||"jitsi"),joinUrl:String(row[map.JoinUrl]||"")});
  }
  return rows;
}
function getWebinars_(data){
  const user=auth_(data);
  const rows=webinarRows_().filter(function(w){
    if(user.role==="admin")return true;
    if(!hasCourseAccess_(user,w.courseId))return false;
    if(user.role==="student")return w.status==="published"||w.status==="live";
    return user.role==="teacher"&&(w.createdBy===user.email||hasCourseAccess_(user,w.courseId));
  });
  const attendance=webinarAttendanceSheet_(),values=attendance.getDataRange().getValues(),map=headerMap_(attendance),counts={};
  for(let i=1;i<values.length;i++){const id=String(values[i][map.WebinarId]||"");if(id)counts[id]=(counts[id]||0)+1;}
  rows.sort(function(a,b){return new Date(a.startsAt).getTime()-new Date(b.startsAt).getTime();});
  return {success:true,data:rows.map(function(w){w.participants=counts[w.id]||0;return w;})};
}
function createWebinar_(data){
  const courseId=normalizeCourseId_(data.courseId||"");
  const user=editor_(data,courseId);
  const title=String(data.title||"").trim().replace(/\s+/g," ");
  const startsAt=String(data.startsAt||"").trim();
  if(!courseId||!title)throw new Error("Укажите дисциплину и название вебинара.");
  if(title.length>120)throw new Error("Название вебинара слишком длинное.");
  const start=new Date(startsAt);
  if(!startsAt||isNaN(start.getTime()))throw new Error("Укажите корректную дату и время.");
  if(start.getTime()<Date.now()-86400000)throw new Error("Нельзя запланировать вебинар в прошлом.");
  const status=String(data.status||"draft")==="published"?"published":"draft";
  const provider=String(data.provider||"jitsi").toLowerCase();
  const allowedProviders=["jitsi","telemost","vk","mts","other"];
  if(allowedProviders.indexOf(provider)<0)throw new Error("Выбрана неизвестная площадка видеосвязи.");
  const joinUrl=String(data.joinUrl||"").trim();
  if(provider!=="jitsi"){
    if(!/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/[^\s]*)?$/i.test(joinUrl))throw new Error("Укажите полную ссылку HTTPS на созданную видеовстречу.");
    const host=(joinUrl.match(/^https:\/\/([^/:?#]+)/i)||[])[1]||"";
    const hostOk=provider==="telemost"?/(^|\.)telemost\.yandex\.(ru|com)$|(^|\.)telemost\.ru$/i.test(host):provider==="vk"?/(^|\.)(calls\.vk\.com|vk\.ru|vk\.com)$/i.test(host):provider==="mts"?/(^|\.)(mts-link\.ru|mts-link\.com|webinar\.ru)$/i.test(host):true;
    if(!hostOk)throw new Error("Домен ссылки не соответствует выбранной площадке. Проверьте ссылку или выберите «Другая площадка».");
  }
  const id=Utilities.getUuid(),room="portal-"+Utilities.getUuid().replace(/-/g,"");
  const sh=webinars_();
  sh.appendRow([id,courseId,title,String(data.description||"").slice(0,1000),start.toISOString(),room,status,user.email,new Date().toISOString(),provider,joinUrl]);
  return {success:true,id:id};
}
function webinarById_(id){
  const sh=webinars_(),values=sh.getDataRange().getValues(),map=headerMap_(sh);
  for(let i=1;i<values.length;i++)if(String(values[i][map.WebinarId]||"")===String(id||"")){
    const row=values[i];return {row:i+1,id:String(row[map.WebinarId]),courseId:normalizeCourseId_(row[map.CourseId]||""),title:String(row[map.Title]||""),description:String(row[map.Description]||""),startsAt:String(row[map.StartsAt]||""),roomName:String(row[map.RoomName]||""),status:String(row[map.Status]||"draft"),createdBy:email_(row[map.CreatedBy]||""),provider:String(row[map.Provider]||"jitsi"),joinUrl:String(row[map.JoinUrl]||"")};
  }
  return null;
}
function webinarJwt_(domain,room,user,isHost){
  const props=PropertiesService.getScriptProperties(),appId=String(props.getProperty("JITSI_APP_ID")||""),secret=String(props.getProperty("JITSI_APP_SECRET")||"");
  if(!appId||!secret)return "";
  const now=Math.floor(Date.now()/1000);
  const header=Utilities.base64EncodeWebSafe(JSON.stringify({alg:"HS256",typ:"JWT"})).replace(/=+$/g,"");
  const payload=Utilities.base64EncodeWebSafe(JSON.stringify({aud:"jitsi",iss:appId,sub:domain,room:room,iat:now,nbf:now-10,exp:now+7200,context:{user:{name:user.name||user.email,email:user.email,moderator:!!isHost}}})).replace(/=+$/g,"");
  const input=header+"."+payload;
  const signature=Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(input,secret)).replace(/=+$/g,"");
  return input+"."+signature;
}
function joinWebinar_(data){
  const user=auth_(data),w=webinarById_(data.webinarId);
  if(!w)throw new Error("Вебинар не найден.");
  if(w.status!=="published"&&w.status!=="live")throw new Error("Вебинар не опубликован, уже завершён или отменён.");
  if(!hasCourseAccess_(user,w.courseId))throw new Error("У вас нет доступа к этой дисциплине.");
  const isHost=user.role==="admin"||(user.role==="teacher"&&w.createdBy===user.email);
  if(user.role==="teacher"&&w.createdBy!==user.email&&!hasCourseAccess_(user,w.courseId))throw new Error("Нет прав ведущего.");
  if(w.provider&&w.provider!=="jitsi"){
    if(!w.joinUrl)throw new Error("Для этого вебинара не сохранена ссылка внешней площадки. Обратитесь к преподавателю.");
    const labels={telemost:"Яндекс Телемост",vk:"VK Звонки",mts:"МТС Линк",other:"Внешняя площадка"};
    return {success:true,id:w.id,title:w.title,provider:w.provider,providerLabel:labels[w.provider]||"Внешняя площадка",external:true,joinUrl:w.joinUrl,isHost:isHost,displayName:user.name||user.email};
  }
  const props=PropertiesService.getScriptProperties();
  const configuredDomain=String(props.getProperty("JITSI_DOMAIN")||"").replace(/^https?:\/\//,"").replace(/\/.*$/,"");
  const allowDemo=String(props.getProperty("JITSI_ALLOW_INSECURE_DEMO")||"").toLowerCase()==="true";
  const domain=configuredDomain||(allowDemo?"meet.jit.si":"");
  if(!domain)throw new Error("Видеосвязь не настроена: администратору нужно подключить Jitsi с JWT. Демонстрационный режим выключен.");
  const jwt=webinarJwt_(domain,w.roomName,user,isHost);
  if(!jwt&&!allowDemo)throw new Error("Защищённый вход не настроен: проверьте JITSI_APP_ID и JITSI_APP_SECRET. Публичный режим запрещён.");
  return {success:true,id:w.id,title:w.title,roomName:w.roomName,domain:domain,jwt:jwt||"",secure:!!jwt,isHost:isHost,displayName:user.name||user.email};
}
function getWebinarAttendance_(data){
  const user=auth_(data),w=webinarById_(data.webinarId);
  if(!w)throw new Error("Вебинар не найден.");
  if(!(user.role==="admin"||(user.role==="teacher"&&w.createdBy===user.email)))throw new Error("Просматривать посещаемость может только создатель вебинара или администратор.");
  const sh=webinarAttendanceSheet_(),values=sh.getDataRange().getValues(),map=headerMap_(sh),rows=[];
  for(let i=1;i<values.length;i++){
    const row=values[i];if(String(row[map.WebinarId]||"")!==w.id)continue;
    rows.push({name:String(row[map.Name]||"Участник"),firstJoinedAt:String(row[map.FirstJoinedAt]||""),lastLeftAt:String(row[map.LastLeftAt]||""),event:String(row[map.Event]||"")});
  }
  rows.sort(function(a,b){return new Date(a.firstJoinedAt||0).getTime()-new Date(b.firstJoinedAt||0).getTime();});
  return {success:true,data:rows};
}

function updateWebinarStatus_(data){
  const user=auth_(data),id=String(data.webinarId||""),next=String(data.status||"").toLowerCase();
  const w=webinarById_(id);
  if(!w)throw new Error("Вебинар не найден.");
  if(!(user.role==="admin"||(user.role==="teacher"&&w.createdBy===user.email)))throw new Error("Изменять состояние вебинара может только его создатель или администратор.");
  const allowed={draft:["published","cancelled"],published:["live","cancelled"],live:["completed","cancelled"]};
  if(!allowed[w.status]||allowed[w.status].indexOf(next)<0)throw new Error("Недопустимый переход состояния вебинара.");
  const sh=webinars_(),map=headerMap_(sh);
  sh.getRange(w.row,map.Status+1).setValue(next);
  return {success:true,id:w.id,status:next};
}

function webinarAttendance_(data){
  const user=auth_(data),w=webinarById_(data.webinarId);
  if(!w)throw new Error("Вебинар не найден.");
  if(!hasCourseAccess_(user,w.courseId))throw new Error("Нет доступа к вебинару.");
  const event=String(data.event||"").toLowerCase();
  if(event!=="join"&&event!=="leave")throw new Error("Неизвестное событие посещения.");
  if(event==="join"&&w.status!=="published"&&w.status!=="live")throw new Error("Регистрация входа доступна только для опубликованного или идущего вебинара.");
  // Serialize attendance upserts: simultaneous joins must not create duplicate rows.
  const lock=LockService.getScriptLock();
  lock.waitLock(10000);
  try{
    const sh=webinarAttendanceSheet_(),values=sh.getDataRange().getValues(),map=headerMap_(sh);let rowNo=0;
    for(let i=1;i<values.length;i++)if(String(values[i][map.WebinarId]||"")===w.id&&email_(values[i][map.Email])===user.email){rowNo=i+1;break;}
    const now=new Date().toISOString();
    if(rowNo){
      const row=sh.getRange(rowNo,1,1,sh.getLastColumn()).getValues()[0];
      row[map.Name]=user.name||user.email;row[map.Event]=event;row[map.UpdatedAt]=now;
      if(event==="leave")row[map.LastLeftAt]=now;
      if(event==="join"&&!row[map.FirstJoinedAt])row[map.FirstJoinedAt]=now;
      sh.getRange(rowNo,1,1,row.length).setValues([row]);
    }else{
      const row=new Array(sh.getLastColumn()).fill("");
      row[map.WebinarId]=w.id;row[map.Email]=user.email;row[map.Name]=user.name||user.email;row[map.Event]=event;
      row[map.FirstJoinedAt]=event==="join"?now:"";row[map.LastLeftAt]=event==="leave"?now:"";row[map.UpdatedAt]=now;sh.appendRow(row);
    }
    return {success:true};
  }finally{
    lock.releaseLock();
  }
}

function saveCustomContent_(data) {
  const courseId = String(data.mdkId || data.courseId || "");
  if (!courseId) throw new Error("Не указана дисциплина.");
  const id = String(data.id || Utilities.getUuid());
  const type = String(data.type || "");
  if (["topic", "lecture", "test", "flashcards", "file", "announcement", "game", "lessonplan"].indexOf(type) === -1) {
    throw new Error("Допустимые типы материалов: topic, lecture, test, flashcards, file, announcement, game, lessonplan.");
  }

  // Serialize the read/modify/write sequence: simultaneous saves with the same
  // ID must update one row rather than append duplicate records.
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    // Re-check the caller's current role and course permissions after acquiring
    // the lock, immediately before touching the content sheet.
    const user = editor_(data, courseId);
    const sheet = content_();
    const lastRow = sheet.getLastRow();
    let targetRow = 0;
    let previousPayload = "";
    if (lastRow > 1) {
      // Read only identity columns; never load every large lesson JSON to locate an ID.
      const identities = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
      for (let i = 0; i < identities.length; i++) {
        if (String(identities[i][0]) === id) {
          if (!sameCourseId_(identities[i][1], courseId) && user.role !== "admin") {
            throw new Error("Нельзя переносить материал между дисциплинами.");
          }
          targetRow = i + 2;
          previousPayload = String(sheet.getRange(targetRow, 6).getValue() || "");
          break;
        }
      }
    }

    if (type === "file") {
      const fileRef = String(data.fileRef || "");
      const fileMatch = fileRef.match(/^coursefile:([A-Za-z0-9_-]{10,})$/);
      const videoMatch = fileRef.match(/^coursevideo:([A-Za-z0-9_-]{10,})$/);
      const cloudMatch = fileRef.match(/^cloudfile:(google|yandex|onedrive|dropbox):(.+)$/);
      if (fileMatch) {
        assertPortalPrivateFile_(DriveApp.getFileById(fileMatch[1]), courseFileFolder_(), "Учебный материал. Дисциплина: " + normalizeCourseId_(courseId) + ". Тема: " + String(data.topicId || "") + ".");
      } else if (videoMatch) {
        assertPortalPrivateFolder_(DriveApp.getFolderById(videoMatch[1]), courseFileFolder_(), "Учебное видео. Дисциплина: " + normalizeCourseId_(courseId) + ". Тема: " + String(data.topicId || "") + ".");
      } else if (cloudMatch) {
        if (email_(data.cloudOwnerEmail || "") !== user.email) throw new Error("Владелец облачного файла не совпадает с автором материала.");
        teacherCloudProvider_(cloudMatch[1]);
        if (!PropertiesService.getScriptProperties().getProperty(teacherCloudTokenKey_(user.email, cloudMatch[1]))) throw new Error("Личное хранилище автора не подключено.");
      } else throw new Error("Для учебного файла допустима только защищённая ссылка портала или подключённого облака.");
    }

    const payload = Object.assign({}, data);
    ["token", "action", "id", "mdkId", "courseId", "topicId", "type", "title", "cloudOwnerEmail"].forEach(function (key) {
      delete payload[key];
    });

    const row = [
      id, courseId, String(data.topicId || ""), type, String(data.title || ""),
      "", user.email, new Date().toISOString()
    ];
    row[5] = writeCourseContentPayload_(id, JSON.stringify(payload));

    if (targetRow) sheet.getRange(targetRow, 1, 1, row.length).setValues([row]);
    else sheet.appendRow(row);

    // Commit the new manifest before cleaning the old immutable chunk version.
    // Cleanup uses batched clearContent() ranges (never repeated deleteRow calls).
    try {
      const previous = JSON.parse(previousPayload || "{}");
      const current = JSON.parse(row[5] || "{}");
      if (previous && previous.__portalChunked === 1 && previous.version !== current.version) {
        const cleared = deleteCourseContentChunks_(id, previous.version);
        console.log("Course content chunk cleanup: id=" + id + ", rows=" + cleared);
      }
    } catch (cleanupError) {
      // The new manifest is already committed. A cleanup failure must not turn a
      // successful lesson save into a timeout/error; orphaned versions are harmless.
      console.warn("Не удалось очистить старые части материала " + id + ": " + cleanupError);
    }
    return { success: true, id: id };
  } finally {
    lock.releaseLock();
  }
}

function deleteCustomContent_(data) {
  const courseId = String(data.courseId || data.mdkId || "");
  const id = String(data.id || "");
  if (!courseId || !id) throw new Error("Не указана дисциплина или материал.");
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const user = editor_(data, courseId);
    const sheet = content_();
    const values = sheet.getDataRange().getValues();
    let targetIndex = -1;
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][0] || "") === id && sameCourseId_(values[i][1] || "", courseId)) {
        targetIndex = i;
        break;
      }
    }
    if (targetIndex < 0) return { success: false, error: "Материал не найден в выбранной дисциплине." };

    const target = values[targetIndex];
    const targetType = String(target[3] || "");
    const topicId = String(target[2] || "");
    const rowsToDelete = [targetIndex];

    // A lecture owns every file row explicitly linked to its ID in the same course and topic.
    if (targetType === "lecture") {
      for (let i = 1; i < values.length; i++) {
        if (i === targetIndex || String(values[i][3] || "") !== "file") continue;
        if (!sameCourseId_(values[i][1] || "", courseId) || String(values[i][2] || "") !== topicId) continue;
        let attachment = {};
        try { attachment = JSON.parse(values[i][5] || "{}"); } catch (e) {}
        if (String(attachment.lectureId || "") === id) rowsToDelete.push(i);
      }
    }

    // Remove all linked stored files before deleting their sheet records.
    rowsToDelete.forEach(function(i) {
      const row = values[i];
      if (String(row[3] || "") !== "file") return;
      let payload = {};
      try { payload = readCourseContentPayload_(row[0], row[5]); } catch (e) {}
      const fileRef = String(payload.fileRef || "");
      const fileMatch = fileRef.match(/^coursefile:([A-Za-z0-9_-]{10,})$/);
      const videoMatch = fileRef.match(/^coursevideo:([A-Za-z0-9_-]{10,})$/);
      const cloudMatch = fileRef.match(/^cloudfile:(google|yandex|onedrive|dropbox):(.+)$/);
      if (fileMatch) {
        try {
          assertPortalPrivateFile_(DriveApp.getFileById(fileMatch[1]), courseFileFolder_(),
            "Учебный материал. Дисциплина: " + normalizeCourseId_(courseId) + ". Тема: " + String(row[2] || "") + ".").setTrashed(true);
        } catch (fileError) {
          throw new Error("Не удалось удалить прикреплённый файл из Google Drive. Запись материала сохранена; удаление лекции остановлено.");
        }
      } else if (videoMatch) {
        try {
          const folder = assertPortalPrivateFolder_(DriveApp.getFolderById(videoMatch[1]), courseFileFolder_(),
            "Учебное видео. Дисциплина: " + normalizeCourseId_(courseId) + ". Тема: " + String(row[2] || "") + ".");
          trashCourseVideoFolder_(folder);
        } catch (videoDeleteError) {
          const reason = String(videoDeleteError && videoDeleteError.message || videoDeleteError || "неизвестная ошибка")
            .replace(/[A-Za-z0-9_-]{20,}/g, "[скрыто]").slice(0, 180);
          throw new Error("Не удалось удалить видео из защищённого хранилища. Причина: " + reason +
            ". Запись материала сохранена; удаление лекции остановлено.");
        }
      } else if (cloudMatch) {
        try { teacherCloudDeleteFile_(cloudMatch[1], email_(values[i][6] || ""), cloudMatch[2]); }
        catch (fileError) {
          throw new Error("Не удалось удалить файл из личного облака. Запись материала сохранена; удаление лекции остановлено: " + String(fileError.message || fileError).slice(0, 180));
        }
      }
    });

    // Remove unfinished resumable uploads belonging to this exact lecture.
    if (targetType === "lecture") {
      const props = PropertiesService.getScriptProperties();
      const allProps = props.getProperties();
      Object.keys(allProps).forEach(function(key) {
        if (key.indexOf("COURSE_VIDEO_UPLOAD_") !== 0) return;
        let session = {};
        try { session = JSON.parse(allProps[key] || "{}"); } catch (e) { return; }
        if (!sameCourseId_(session.courseId || "", courseId) ||
            String(session.topicId || "") !== topicId ||
            String(session.lectureId || "") !== id ||
            (user.role !== "admin" && email_(session.ownerEmail || "") !== user.email)) return;
        if (session.folderId) {
          const folder = assertPortalPrivateFolder_(DriveApp.getFolderById(session.folderId), courseFileFolder_(),
            "PortalVideoUpload|" + email_(session.ownerEmail || "") + "|" + session.courseId + "|" + session.topicId + "|" + session.lectureId);
          trashCourseVideoFolder_(folder);
        }
        props.deleteProperty(key);
      });
    }

    // Delete rows from bottom to top so sheet row indexes remain valid.
    rowsToDelete.forEach(function(index) {
      let manifest = {};
      try { manifest = JSON.parse(String(values[index][5] || "{}")); } catch (e) {}
      if (manifest && manifest.__portalChunked === 1) {
        deleteCourseContentChunks_(String(values[index][0] || ""), String(manifest.version || ""));
      }
    });
    rowsToDelete.sort(function(a, b) { return b - a; }).forEach(function(index) { sheet.deleteRow(index + 1); });
    return { success: true, deletedCount: rowsToDelete.length, deletedAttachments: rowsToDelete.length - 1 };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Administrator: roles and course permissions ---------- */

function setTeacherCourses_(data) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    // Serialize permission changes with custom-content writes. Re-check the
    // administrator session after acquiring the same script-wide lock.
    admin_(data);
    const teacher = userByEmail_(data.email);
    if (!teacher) throw new Error("Пользователь не найден: " + email_(data.email));
    if (teacher.role !== "teacher") throw new Error("Дисциплины можно назначать только пользователю с ролью teacher.");
    const requested = Array.isArray(data.courses) ? data.courses : [];
    const courses = [];
    requested.forEach(function (id) {
      id = String(id);
      if (CFG.COURSES.indexOf(id) !== -1 && courses.indexOf(id) === -1) courses.push(id);
    });
    writeUserFields_(teacher, { Courses: courses.join(","), UpdatedAt: new Date().toISOString() });
    return { success: true, courses: courses };
  } finally {
    lock.releaseLock();
  }
}

function setUserRole_(data) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    // Role changes must use the same lock as content writes so a permission
    // update cannot race the editor authorization check.
    admin_(data);
    const target = userByEmail_(data.email);
    if (!target) throw new Error("Пользователь не найден: " + email_(data.email));
    const role = String(data.role || "").toLowerCase();
    if (["student", "teacher", "admin"].indexOf(role) === -1) {
      throw new Error("Роль должна быть student, teacher или admin.");
    }
    if (role === "student" && !normalizeGroupName_(target.group)) {
      throw new Error("Перед назначением роли student укажите учебную группу в таблице пользователей.");
    }
    if (target.role === "admin" && role !== "admin") {
      const all = users_().getDataRange().getValues();
      const map = headerMap_(users_());
      const admins = all.slice(1).filter(function (row) {
        return String(row[map.Role]).toLowerCase() === "admin";
      });
      if (admins.length <= 1) throw new Error("Нельзя снять права с последнего администратора.");
    }
    writeUserFields_(target, {
      Role: role,
      Courses: role === "admin" ? "*" : (role === "student" ? "" : target.courses),
      UpdatedAt: new Date().toISOString()
    });
    return { success: true, role: role };
  } finally {
    lock.releaseLock();
  }
}
/**
 * Ручное назначение администратора из редактора Apps Script.
 * Не является HTTP-действием и не может быть вызван обычным пользователем сайта.
 */
function promoteUserToAdmin(email) {
  const normalizedEmail = email_(email);
  if (!normalizedEmail || normalizedEmail.indexOf("@") < 1) {
    throw new Error("Укажите корректный email зарегистрированной учётной записи.");
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const user = userByEmail_(normalizedEmail);
    if (!user) {
      throw new Error("Учётная запись не найдена. Сначала зарегистрируйтесь на сайте под этим email.");
    }
    writeUserFields_(user, {
      Role: "admin",
      Courses: "*",
      UpdatedAt: new Date().toISOString()
    });
    Logger.log("Пользователь " + normalizedEmail + " назначен администратором.");
    return "Права администратора назначены: " + normalizedEmail;
  } finally {
    lock.releaseLock();
  }
}


/* ---------- Administrator: create and delete portal accounts ---------- */
function adminCreateUser_(data) {
  admin_(data);
  const email = email_(data.email), password = String(data.password || "");
  const name = String(data.name || "").trim(), group = normalizeGroupName_(data.group);
  const role = String(data.role || "student").toLowerCase();
  if (!email || email.indexOf("@") < 1) throw new Error("Укажите корректный email.");
  if (password.length < 8) throw new Error("Временный пароль должен содержать не менее 8 символов.");
  if (!name) throw new Error("Укажите имя пользователя.");
  if (role === "student" && !group) throw new Error("Укажите учебную группу студенту.");
  if (["student", "teacher", "admin"].indexOf(role) === -1) throw new Error("Недопустимая роль.");
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    if (userByEmail_(email)) throw new Error("Пользователь с таким email уже существует.");
    const salt = Utilities.getUuid() + Utilities.getUuid(), sheet = users_(), map = headerMap_(sheet);
    const row = new Array(sheet.getLastColumn()).fill("");
    const values = {Email:email,PasswordHash:passwordHash_(password,salt),Name:name,Group:group,Role:role,
      UpdatedAt:new Date().toISOString(),Courses:role==="admin"?"*":"",Payload:"",PasswordSalt:salt};
    Object.keys(values).forEach(function(key){if(map[key]!==undefined)row[map[key]]=values[key];});
    sheet.appendRow(row);
    return {success:true,email:email,role:role};
  } finally { lock.releaseLock(); }
}

function adminDeleteUser_(data) {
  const actor = admin_(data), targetEmail = email_(data.email);
  if (!targetEmail) throw new Error("Не указан email пользователя.");
  if (targetEmail === actor.email) throw new Error("Нельзя удалить собственную учётную запись администратора.");
  const target = userByEmail_(targetEmail);
  if (!target) throw new Error("Пользователь не найден.");
  if (target.role === "admin") {
    const sheet=users_(), values=sheet.getDataRange().getValues(), map=headerMap_(sheet);
    const count=values.slice(1).filter(function(row){return email_(row[map.Email])&&String(row[map.Role]).toLowerCase()==="admin";}).length;
    if(count<=1)throw new Error("Нельзя удалить последнего администратора.");
  }
  // История тестов не удаляется: удаляется только учётная запись из Users.
  users_().deleteRow(target.row);
  return {success:true,email:targetEmail,historyPreserved:true};
}

/* ---------- Student course access and teacher invitations ---------- */
function setStudentCourses_(data){const actor=auth_(data),target=userByEmail_(data.email);if(!target||target.role!=='student')throw new Error('Учащийся не найден.');if(actor.role!=='admin'&&actor.role!=='teacher')throw new Error('Недостаточно прав.');const requested=Array.isArray(data.courses)?data.courses.map(String):[];const allowed=actor.role==='admin'?CFG.COURSES:actor.courses.split(',').filter(Boolean);requested.forEach(id=>{if(allowed.indexOf(id)<0)throw new Error('Нельзя назначить дисциплину вне ваших полномочий: '+id);});let finalCourses=requested;if(actor.role==='teacher'){const other=target.courses.split(',').filter(Boolean).filter(id=>allowed.indexOf(id)<0);finalCourses=other.concat(requested.filter(id=>other.indexOf(id)<0));}writeUserFields_(target,{Courses:finalCourses.join(','),UpdatedAt:new Date().toISOString()});return {success:true,courses:finalCourses};}
function createInvite_(data){const actor=auth_(data);if(actor.role!=='admin'&&actor.role!=='teacher')throw new Error('Создавать приглашения могут только преподаватели и администраторы.');const requested=Array.isArray(data.courses)?data.courses.map(String):[];const allowed=actor.role==='admin'?CFG.COURSES:actor.courses.split(',').filter(Boolean);const courses=requested.filter((id,i)=>allowed.indexOf(id)>=0&&requested.indexOf(id)===i);if(!courses.length||courses.length!==requested.length)throw new Error('Выберите дисциплины только из доступных вам.');const days=Math.min(90,Math.max(1,Number(data.days)||30)),maxUses=Math.min(500,Math.max(1,Number(data.maxUses)||50)),code=Utilities.getUuid().replace(/-/g,'')+Utilities.getUuid().replace(/-/g,'');const now=new Date(),expires=new Date(now.getTime()+days*86400000);invites_().appendRow([code,courses.join(','),actor.email,now.toISOString(),expires.toISOString(),maxUses,0,true]);return {success:true,code:code,courses:courses,expiresAt:expires.toISOString(),maxUses:maxUses};}
function getInvites_(data){const actor=auth_(data);if(actor.role!=='admin'&&actor.role!=='teacher')throw new Error('Недостаточно прав.');const sh=invites_(),vals=sh.getDataRange().getValues(),m=headerMap_(sh);const invites=vals.slice(1).filter(r=>actor.role==='admin'||email_(r[m.CreatedBy])===actor.email).map(r=>({code:String(r[m.Code]),courses:String(r[m.Courses]),createdAt:r[m.CreatedAt],expiresAt:r[m.ExpiresAt],maxUses:Number(r[m.MaxUses]),uses:Number(r[m.Uses]),active:String(r[m.Active]).toLowerCase()!=='false'}));return {success:true,invites:invites};}
function deactivateInvite_(data){const actor=auth_(data);if(actor.role!=='admin'&&actor.role!=='teacher')throw new Error('Недостаточно прав.');const sh=invites_(),vals=sh.getDataRange().getValues(),m=headerMap_(sh);for(let i=1;i<vals.length;i++)if(String(vals[i][m.Code])===String(data.code||'')){if(actor.role!=='admin'&&email_(vals[i][m.CreatedBy])!==actor.email)throw new Error('Это приглашение создано другим преподавателем.');sh.getRange(i+1,m.Active+1).setValue(false);return {success:true};}throw new Error('Приглашение не найдено.');}

/* ---------- Account security: monthly credential changes and admin recovery ---------- */
function verifyPassword_(user, password) {
  return user.passwordSalt
    ? user.passwordHash === passwordHash_(password, user.passwordSalt)
    : user.passwordHash === legacyPasswordHash_(password);
}
function changeCredentials_(data) {
  const user = auth_(data), oldPassword = String(data.oldPassword || "");
  if (!verifyPassword_(user, oldPassword)) throw new Error("Текущий пароль указан неверно.");
  const newEmail = data.newEmail !== undefined ? email_(data.newEmail) : user.email;
  const newPassword = String(data.newPassword || "");
  const now = new Date(), lock = LockService.getScriptLock();
  if (newEmail && newEmail !== user.email && newEmail.indexOf("@") < 1) throw new Error("Укажите корректный новый логин (email).");
  if (newPassword && newPassword.length < 8) throw new Error("Новый пароль должен содержать не менее 8 символов.");
  if (newEmail === user.email && !newPassword) throw new Error("Укажите новый логин или новый пароль.");
  lock.waitLock(10000);
  try {
    const fresh = userByEmail_(user.email);
    if (newEmail !== user.email) {
      if (userByEmail_(newEmail)) throw new Error("Этот логин уже занят.");
      const lastLogin = fresh.loginChangedAt ? new Date(fresh.loginChangedAt).getTime() : 0;
      if (lastLogin && now.getTime() - lastLogin < 30 * 86400000) {
        const left = Math.ceil((30 * 86400000 - (now.getTime() - lastLogin)) / 86400000);
        throw new Error("Логин можно менять один раз в 30 дней. Осталось дней: " + left + ".");
      }
    }
    if (newPassword) {
      const lastPassword = fresh.passwordChangedAt ? new Date(fresh.passwordChangedAt).getTime() : 0;
      if (lastPassword && now.getTime() - lastPassword < 30 * 86400000) {
        const left = Math.ceil((30 * 86400000 - (now.getTime() - lastPassword)) / 86400000);
        throw new Error("Пароль можно менять один раз в 30 дней. Осталось дней: " + left + ".");
      }
    }
    const fields = {};
    if (newEmail !== user.email) fields.Email = newEmail;
    if (newEmail !== user.email) fields.LoginChangedAt = now.toISOString();
    if (newPassword) {
      const salt = Utilities.getUuid() + Utilities.getUuid();
      fields.PasswordSalt = salt;
      fields.PasswordHash = passwordHash_(newPassword, salt);
      fields.PasswordChangedAt = now.toISOString();
    }
    fields.UpdatedAt = now.toISOString();
    writeUserFields_(fresh, fields);
    if (newEmail !== user.email) {
      const sh = results_(), vals = sh.getDataRange().getValues(), m = headerMap_(sh);
      for (let i = 1; i < vals.length; i++) if (email_(vals[i][m.Email]) === user.email) sh.getRange(i + 1, m.Email + 1).setValue(newEmail);
      if (data.token) CacheService.getScriptCache().put(CFG.SESSION_PREFIX + String(data.token), newEmail, CFG.SESSION_TTL);
    }
    return { success: true, email: newEmail, loginChangedAt: fields.LoginChangedAt || fresh.loginChangedAt || "", passwordChangedAt: fields.PasswordChangedAt || fresh.passwordChangedAt || "" };
  } finally { lock.releaseLock(); }
}
function requestPasswordReset_(data) {
  const email = email_(data.email), note = String(data.note || "").slice(0, 500);
  if (!email || email.indexOf("@") < 1) throw new Error("Укажите email, указанный при регистрации.");
  const user = userByEmail_(email);
  // Не раскрываем наличие аккаунта: ответ одинаковый для существующего и неизвестного адреса.
  if (user) {
    const sh = passwordRequests_(), vals = sh.getDataRange().getValues(), m = headerMap_(sh);
    const recent = vals.slice(1).some(r => email_(r[m.Email]) === email && new Date(r[m.RequestedAt]).getTime() > Date.now() - 86400000 && String(r[m.Status]).toLowerCase() === "pending");
    if (!recent) sh.appendRow([Utilities.getUuid(), email, new Date().toISOString(), "pending", note, "", ""]);
  }
  return { success: true, message: "Если учётная запись существует, запрос отправлен администратору." };
}
function getPasswordRequests_(data) {
  admin_(data);
  const sh = passwordRequests_(), vals = sh.getDataRange().getValues(), m = headerMap_(sh);
  const requests = vals.slice(1).filter(r => String(r[m.Status]).toLowerCase() === "pending").map(r => ({
    id: String(r[m.Id]), email: String(r[m.Email]), requestedAt: r[m.RequestedAt], note: String(r[m.Note] || "")
  }));
  return { success: true, requests: requests };
}
function resolvePasswordReset_(data) {
  const actor = admin_(data), id = String(data.id || ""), password = String(data.temporaryPassword || "");
  if (password.length < 8) throw new Error("Временный пароль должен содержать не менее 8 символов.");
  const sh = passwordRequests_(), vals = sh.getDataRange().getValues(), m = headerMap_(sh);
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][m.Id]) !== id || String(vals[i][m.Status]).toLowerCase() !== "pending") continue;
    const user = userByEmail_(vals[i][m.Email]);
    if (!user) throw new Error("Пользователь с таким email больше не существует.");
    const salt = Utilities.getUuid() + Utilities.getUuid(), now = new Date().toISOString();
    writeUserFields_(user, { PasswordSalt: salt, PasswordHash: passwordHash_(password, salt), UpdatedAt: now });
    sh.getRange(i + 1, m.Status + 1).setValue("resolved");
    sh.getRange(i + 1, m.ResolvedAt + 1).setValue(now);
    sh.getRange(i + 1, m.ResolvedBy + 1).setValue(actor.email);
    return { success: true, email: user.email };
  }
  throw new Error("Запрос уже обработан или не найден.");
}

/* ---------- Role-based games visibility ---------- */
function getPortalSettings_(data) {
  auth_(data);
  const sh = settings_(), vals = sh.getDataRange().getValues(), m = headerMap_(sh);
  let gamesByRole = { student: true, teacher: false, admin: true };
  for (let i = 1; i < vals.length; i++) if (String(vals[i][m.Key]) === "gamesByRole") {
    try { gamesByRole = Object.assign(gamesByRole, JSON.parse(vals[i][m.Value] || "{}")); } catch (e) {}
  }
  return { success: true, gamesByRole: gamesByRole };
}
function setGamesAccess_(data) {
  const actor = admin_(data), incoming = data.gamesByRole || {};
  const value = {
    student: incoming.student === true,
    teacher: incoming.teacher === true,
    admin: incoming.admin === true
  };
  const sh = settings_(), vals = sh.getDataRange().getValues(), m = headerMap_(sh), now = new Date().toISOString();
  let row = 0;
  for (let i = 1; i < vals.length; i++) if (String(vals[i][m.Key]) === "gamesByRole") { row = i + 1; break; }
  const dataRow = ["gamesByRole", JSON.stringify(value), now, actor.email];
  if (row) sh.getRange(row, 1, 1, dataRow.length).setValues([dataRow]); else sh.appendRow(dataRow);
  return { success: true, gamesByRole: value };
}


/* ---------- Community feed and music library ---------- */
function socialWorks_(){return ensureSheet_("SocialWorks");}
function getMyWorks_(data){
  const user=auth_(data),sh=socialWorks_(),values=sh.getDataRange().getValues(),map=headerMap_(sh),items=[];
  for(let i=1;i<values.length;i++){const row=values[i];if(email_(row[map.OwnerEmail])!==user.email)continue;items.push({id:String(row[map.WorkId]||""),title:String(row[map.Title]||""),type:String(row[map.WorkType]||"story"),body:String(row[map.Body]||""),status:String(row[map.Status]||"draft"),createdAt:String(row[map.CreatedAt]||""),updatedAt:String(row[map.UpdatedAt]||""),publishedAt:String(row[map.PublishedAt]||"")});}
  items.sort(function(x,y){return String(y.updatedAt).localeCompare(String(x.updatedAt));});
  return {success:true,works:items};
}
function saveMyWork_(data){
  const user=auth_(data),id=String(data.id||"").trim(),title=String(data.title||"").trim(),type=String(data.type||"story"),body=String(data.body||""),status=String(data.status||"draft");
  const types=["story","poem","article","fanfic","essay","script","book","other"];
  if(!title||title.length>160)throw new Error("Название обязательно и не должно превышать 160 символов.");
  if(types.indexOf(type)<0)throw new Error("Неизвестный тип текста.");
  if(body.length>20000)throw new Error("Текст не должен превышать 20 000 символов за одну запись.");
  if(["draft","published"].indexOf(status)<0)throw new Error("Неизвестный статус публикации.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const sh=socialWorks_(),values=sh.getDataRange().getValues(),map=headerMap_(sh),now=new Date().toISOString();let rowNo=0,existing=null;
    if(id)for(let i=1;i<values.length;i++)if(String(values[i][map.WorkId]||"")===id&&email_(values[i][map.OwnerEmail])===user.email){rowNo=i+1;existing=values[i];break;}
    if(id&&!existing)throw new Error("Текст не найден или недоступен.");
    const workId=id||Utilities.getUuid(),created=existing?String(existing[map.CreatedAt]||now):now,publishedAt=status==="published"?(existing&&existing[map.PublishedAt]?String(existing[map.PublishedAt]):now):"";
    const record={WorkId:workId,OwnerEmail:user.email,Title:title,WorkType:type,Body:body,Status:status,CreatedAt:created,UpdatedAt:now,PublishedAt:publishedAt};
    if(rowNo)updateMappedRecord_(sh,rowNo,record);else appendMappedRecord_(sh,record);
    return {success:true,id:workId,updatedAt:now,status:status};
  }finally{lock.releaseLock();}
}
function deleteMyWork_(data){
  const user=auth_(data),id=String(data.id||""),sh=socialWorks_(),values=sh.getDataRange().getValues(),map=headerMap_(sh);
  for(let i=1;i<values.length;i++)if(String(values[i][map.WorkId]||"")===id&&email_(values[i][map.OwnerEmail])===user.email){sh.deleteRow(i+1);return {success:true};}
  throw new Error("Текст не найден или недоступен.");
}
function socialPosts_(){return ensureSheet_("SocialPosts");}
function socialComments_(){return ensureSheet_("SocialComments");}
function socialReactions_(){return ensureSheet_("SocialReactions");}
function musicTracks_(){return ensureSheet_("MusicTracks");}
function musicFavorites_(){return ensureSheet_("MusicFavorites");}
function musicPlaylists_(){return ensureSheet_("MusicPlaylists");}
function socialPostRow_(id){
  const sh=socialPosts_(),values=sh.getDataRange().getValues(),map=headerMap_(sh);
  for(let i=1;i<values.length;i++)if(String(values[i][map.PostId]||"")===String(id||""))return {sheet:sh,row:i+1,data:values[i],map:map};
  return null;
}
function getSocialFeed_(data){
  const user=auth_(data),postsSheet=socialPosts_(),commentsSheet=socialComments_(),reactionsSheet=socialReactions_();
  const pv=postsSheet.getDataRange().getValues(),pm=headerMap_(postsSheet),cv=commentsSheet.getDataRange().getValues(),cm=headerMap_(commentsSheet),rv=reactionsSheet.getDataRange().getValues(),rm=headerMap_(reactionsSheet);
  const commentsByPost={},reactionsByPost={};
  for(let i=1;i<cv.length;i++){
    const row=cv[i],id=String(row[cm.PostId]||"");if(!id||String(row[cm.Hidden]||"")==="true")continue;
    (commentsByPost[id]||(commentsByPost[id]=[])).push({id:String(row[cm.CommentId]||""),authorName:String(row[cm.AuthorName]||"Участник"),body:String(row[cm.Body]||""),createdAt:String(row[cm.CreatedAt]||""),isMine:email_(row[cm.AuthorEmail])===user.email});
  }
  for(let i=1;i<rv.length;i++){
    const row=rv[i],id=String(row[rm.PostId]||"");if(!id)continue;
    const reaction={email:email_(row[rm.Email]),type:String(row[rm.Reaction]||"like")};
    (reactionsByPost[id]||(reactionsByPost[id]=[])).push(reaction);
  }
  const posts=[];
  for(let i=1;i<pv.length;i++){
    const row=pv[i],id=String(row[pm.PostId]||"");
    if(!id||String(row[pm.Hidden]||"")==="true"||String(row[pm.Audience]||"all")!=="all")continue;
    const reactions=reactionsByPost[id]||[],counts={like:0,heart:0,laugh:0,wow:0};
    reactions.forEach(x=>{if(Object.prototype.hasOwnProperty.call(counts,x.type))counts[x.type]++;});
    const mine=reactions.find(x=>x.email===user.email);
    posts.push({id:id,authorName:String(row[pm.AuthorName]||"Участник"),role:String(row[pm.Role]||"student"),body:String(row[pm.Body]||""),createdAt:String(row[pm.CreatedAt]||""),updatedAt:String(row[pm.UpdatedAt]||""),pinned:String(row[pm.Pinned]||"") === "true",isMine:email_(row[pm.AuthorEmail])===user.email,canDelete:email_(row[pm.AuthorEmail])===user.email||user.role==="admin",reactions:counts,myReaction:mine?mine.type:"",comments:(commentsByPost[id]||[]).slice(-30)});
  }
  posts.sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime());
  return {success:true,posts:posts.slice(0,60)};
}
function createSocialPost_(data){
  const user=auth_(data),body=String(data.body||"").trim();
  if(!body)throw new Error("Напишите текст публикации.");
  if(body.length>5000)throw new Error("Публикация не должна превышать 5000 символов.");
  const id=Utilities.getUuid(),now=new Date().toISOString();
  socialPosts_().appendRow([id,user.email,user.name||user.email,user.role||"student","all",body,now,now,false,false]);
  return {success:true,id:id};
}
function addSocialComment_(data){
  const user=auth_(data),post=socialPostRow_(data.postId),body=String(data.body||"").trim();
  if(!post||String(post.data[post.map.Hidden]||"")==="true")throw new Error("Публикация не найдена.");
  if(!body)throw new Error("Введите комментарий.");
  if(body.length>1200)throw new Error("Комментарий слишком длинный (максимум 1200 символов).");
  socialComments_().appendRow([Utilities.getUuid(),String(data.postId),user.email,user.name||user.email,body,new Date().toISOString(),false]);
  return {success:true};
}
function toggleSocialReaction_(data){
  const user=auth_(data),post=socialPostRow_(data.postId),type=String(data.reaction||"like");
  if(!post||String(post.data[post.map.Hidden]||"")==="true")throw new Error("Публикация не найдена.");
  if(["like","heart","laugh","wow"].indexOf(type)<0)throw new Error("Неизвестная реакция.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const sh=socialReactions_(),values=sh.getDataRange().getValues(),map=headerMap_(sh);
    for(let i=1;i<values.length;i++)if(String(values[i][map.PostId])===String(data.postId)&&email_(values[i][map.Email])===user.email){
      if(String(values[i][map.Reaction])===type)sh.deleteRow(i+1);
      else sh.getRange(i+1,map.Reaction+1).setValue(type);
      return {success:true};
    }
    sh.appendRow([String(data.postId),user.email,type,new Date().toISOString(),new Date().toISOString()]);
    return {success:true};
  }finally{lock.releaseLock();}
}
function deleteSocialPost_(data){
  const user=auth_(data),post=socialPostRow_(data.postId);
  if(!post)throw new Error("Публикация не найдена.");
  if(email_(post.data[post.map.AuthorEmail])!==user.email&&user.role!=="admin")throw new Error("Удалить публикацию может только автор или администратор.");
  post.sheet.getRange(post.row,post.map.Hidden+1).setValue(true);
  return {success:true};
}
function getMusicLibrary_(data){
  const user=auth_(data),sh=musicTracks_(),values=sh.getDataRange().getValues(),map=headerMap_(sh),fv=musicFavorites_().getDataRange().getValues(),fm=headerMap_(musicFavorites_()),favorites={};
  for(let i=1;i<fv.length;i++)if(email_(fv[i][fm.Email])===user.email)favorites[String(fv[i][fm.TrackId])]=true;
  const tracks=[];
  for(let i=1;i<values.length;i++){
    const row=values[i];
    if(String(row[map.Active]||"")!=="true")continue;
    tracks.push({id:String(row[map.TrackId]||""),title:String(row[map.Title]||""),artist:String(row[map.Artist]||""),genre:String(row[map.Genre]||""),sourceName:String(row[map.SourceName]||""),sourceUrl:String(row[map.SourceUrl]||""),audioUrl:String(row[map.AudioUrl]||""),isFavorite:!!favorites[String(row[map.TrackId]||"")]});
  }
  tracks.sort((a,b)=>a.title.localeCompare(b.title,"ru"));
  const psh=musicPlaylists_(),pv=psh.getDataRange().getValues(),pm=headerMap_(psh),playlists=[];
  for(let i=1;i<pv.length;i++){
    const row=pv[i];
    if(email_(row[pm.OwnerEmail])!==user.email)continue;
    let ids=[];try{ids=JSON.parse(String(row[pm.TrackIdsJson]||"[]"));}catch(e){ids=[];}
    if(!Array.isArray(ids))ids=[];
    playlists.push({id:String(row[pm.PlaylistId]||""),title:String(row[pm.Title]||""),trackIds:ids.map(String),createdAt:String(row[pm.CreatedAt]||""),updatedAt:String(row[pm.UpdatedAt]||"")});
  }
  playlists.sort((a,b)=>a.title.localeCompare(b.title,"ru"));
  return {success:true,tracks:tracks,playlists:playlists,canAdd:user.role==="admin"||user.role==="teacher"};
}
function addMusicTrack_(data){
  const user=auth_(data);if(user.role!=="admin"&&user.role!=="teacher")throw new Error("Добавлять композиции могут преподаватели и администратор.");
  const title=String(data.title||"").trim(),artist=String(data.artist||"").trim(),url=String(data.sourceUrl||"").trim(),audioUrl=String(data.audioUrl||"").trim();
  if(!title||!artist||!/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/[^\s]*)?$/i.test(url))throw new Error("Укажите название, исполнителя и безопасную ссылку HTTPS.");
  if(title.length>120||artist.length>100)throw new Error("Название или имя исполнителя слишком длинное.");
  if(audioUrl&&(!/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/[^\s]*)?$/i.test(audioUrl)||!/\.(mp3|ogg|wav|m4a|aac|flac)(?:[?#].*)?$/i.test(audioUrl)))throw new Error("Прямая аудиоссылка должна вести по HTTPS на MP3, OGG, WAV, M4A, AAC или FLAC.");
  const sourceName=String(data.sourceName||"Внешний музыкальный сервис").trim().slice(0,60),genre=String(data.genre||"").trim().slice(0,50);
  const id=Utilities.getUuid();musicTracks_().appendRow([id,title,artist,genre,sourceName,url,user.email,new Date().toISOString(),true,audioUrl]);
  return {success:true,id:id};
}
function toggleMusicFavorite_(data){
  const user=auth_(data),id=String(data.trackId||""),tracks=musicTracks_().getDataRange().getValues(),tm=headerMap_(musicTracks_());
  if(!tracks.slice(1).some(row=>String(row[tm.TrackId])===id&&String(row[tm.Active])==="true"))throw new Error("Композиция не найдена.");
  const sh=musicFavorites_(),values=sh.getDataRange().getValues(),map=headerMap_(sh);
  for(let i=1;i<values.length;i++)if(email_(values[i][map.Email])===user.email&&String(values[i][map.TrackId])===id){sh.deleteRow(i+1);return {success:true,favorite:false};}
  sh.appendRow([user.email,id,new Date().toISOString()]);return {success:true,favorite:true};
}
function validateMusicPlaylistTrackIds_(raw){
  if(!Array.isArray(raw))throw new Error("Список композиций плейлиста указан неверно.");
  if(raw.length>100)throw new Error("В одном плейлисте может быть не более 100 композиций.");
  const ids=[],seen={};
  raw.forEach(function(value){
    const id=String(value||"").trim();
    if(!id||seen[id])return;
    seen[id]=true;ids.push(id);
  });
  const sh=musicTracks_(),values=sh.getDataRange().getValues(),map=headerMap_(sh),active={};
  for(let i=1;i<values.length;i++)if(String(values[i][map.Active]||"")==="true")active[String(values[i][map.TrackId]||"")]=true;
  ids.forEach(function(id){if(!active[id])throw new Error("В плейлисте есть недоступная композиция. Обновите список.");});
  return ids;
}
function musicPlaylistRow_(id,ownerEmail){
  const sh=musicPlaylists_(),values=sh.getDataRange().getValues(),map=headerMap_(sh);
  for(let i=1;i<values.length;i++){
    if(String(values[i][map.PlaylistId]||"")===String(id||"")&&email_(values[i][map.OwnerEmail])===email_(ownerEmail)){
      return {sheet:sh,row:i+1,data:values[i],map:map};
    }
  }
  return null;
}
function createMusicPlaylist_(data){
  const user=auth_(data),title=String(data.title||"").trim();
  if(!title)throw new Error("Укажите название плейлиста.");
  if(title.length>80)throw new Error("Название плейлиста не должно превышать 80 символов.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const id=Utilities.getUuid(),now=new Date().toISOString();
    musicPlaylists_().appendRow([id,user.email,title,"[]",now,now]);
    return {success:true,playlist:{id:id,title:title,trackIds:[],createdAt:now,updatedAt:now}};
  }finally{lock.releaseLock();}
}
function updateMusicPlaylist_(data){
  const user=auth_(data),id=String(data.playlistId||""),title=String(data.title||"").trim();
  if(!id)throw new Error("Не выбран плейлист.");
  if(!title||title.length>80)throw new Error("Название плейлиста должно содержать от 1 до 80 символов.");
  const ids=validateMusicPlaylistTrackIds_(data.trackIds||[]),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const item=musicPlaylistRow_(id,user.email);
    if(!item)throw new Error("Плейлист не найден или недоступен.");
    item.sheet.getRange(item.row,item.map.Title+1).setValue(title);
    item.sheet.getRange(item.row,item.map.TrackIdsJson+1).setValue(JSON.stringify(ids));
    item.sheet.getRange(item.row,item.map.UpdatedAt+1).setValue(new Date().toISOString());
    return {success:true,playlist:{id:id,title:title,trackIds:ids}};
  }finally{lock.releaseLock();}
}
function deleteMusicPlaylist_(data){
  const user=auth_(data),id=String(data.playlistId||""),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const item=musicPlaylistRow_(id,user.email);
    if(!item)throw new Error("Плейлист не найден или недоступен.");
    item.sheet.deleteRow(item.row);
    return {success:true};
  }finally{lock.releaseLock();}
}
function readPortalSetting_(key){
  const sh=settings_(),values=sh.getDataRange().getValues(),map=headerMap_(sh);
  for(let i=1;i<values.length;i++)if(String(values[i][map.Key])===String(key))return String(values[i][map.Value]||"");
  return "";
}
function writePortalSetting_(key,value,actor){
  const sh=settings_(),values=sh.getDataRange().getValues(),map=headerMap_(sh);let row=0;
  for(let i=1;i<values.length;i++)if(String(values[i][map.Key])===String(key)){row=i+1;break;}
  const dataRow=[key,String(value||""),new Date().toISOString(),actor.email];
  if(row)sh.getRange(row,1,1,dataRow.length).setValues([dataRow]);else sh.appendRow(dataRow);
}
/* ---------- Multiplayer Detective / Mafia rooms ---------- */
function gameRooms_() { return ensureSheet_(CFG.GAME_ROOMS); }
function gameActions_() { return ensureSheet_(CFG.GAME_ACTIONS); }
function gameRoomRow_(code) {
  const sh=gameRooms_(), values=sh.getDataRange().getValues(), target=String(code||"").trim().toUpperCase();
  for(let i=1;i<values.length;i++) if(String(values[i][0]||"").toUpperCase()===target) return {sheet:sh,row:i+1,code:target,hostEmail:email_(values[i][1]),state:values[i][2],expiresAt:values[i][4],status:values[i][5]};
  return null;
}
function parseGameState_(raw) { try { return typeof raw==="string" ? JSON.parse(raw||"{}") : (raw||{}); } catch(e) { throw new Error("Повреждено состояние игровой комнаты."); } }
function createGameRoom_(data) {
  const user=auth_(data), lock=LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh=gameRooms_(); let code="";
    for(let n=0;n<20;n++){ code=Array.from({length:6},()=> "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".charAt(Math.floor(Math.random()*32))).join(""); if(!gameRoomRow_(code)) break; code=""; }
    if(!code) throw new Error("Не удалось создать код комнаты.");
    const now=new Date(), expires=new Date(now.getTime()+4*60*60*1000);
    const state={game:String(data.game||"mafia"),maxPlayers:Math.max(2,Math.min(12,Number(data.maxPlayers)||12)),phase:"lobby",round:0,players:[],pendingNight:{},votes:{},privateMessages:{},log:[],winner:"",updatedAt:now.toISOString()};
    sh.appendRow([code,user.email,JSON.stringify(state),now.toISOString(),expires.toISOString(),"open"]);
    return {success:true,code:code,state:state,isHost:true};
  } finally { lock.releaseLock(); }
}
function publicGameState_(state, viewerEmail) { const safe=JSON.parse(JSON.stringify(state)); const viewer=email_(viewerEmail); const game=String(safe.game||""); const viewerPlayer=(safe.players||[]).find(p=>email_(p.email)===viewer); const viewerId=viewerPlayer?String(viewerPlayer.id||""):""; (safe.players||[]).forEach(p=>{const owner=email_(p.email); if(owner!==viewer) delete p.hand; delete p.role; delete p.roleLabel; delete p.email;}); delete safe.privateMessages; delete safe.pendingNight; if(game==="mafia") delete safe.votes; if(game==="bredo"){ const answers=safe.answers||{}; if(["vote","result","ended"].indexOf(String(safe.phase||""))===-1){ safe.answers={}; if(viewerId&&Object.prototype.hasOwnProperty.call(answers,viewerId)) safe.answers[viewerId]=answers[viewerId]; } const votes=safe.votes||{}; safe.votes={}; Object.keys(votes).forEach(id=>{safe.votes[id]=true;}); } return safe; }
function joinGameRoom_(data) {
  const user=auth_(data), code=String(data.code||"").trim().toUpperCase(), lock=LockService.getScriptLock();
  if(!/^[A-Z2-9]{6}$/.test(code)) throw new Error("Код комнаты должен содержать 6 символов.");
  lock.waitLock(10000);
  try { const room=gameRoomRow_(code); if(!room||room.status!=="open"||new Date(room.expiresAt).getTime()<Date.now()) throw new Error("Комната не найдена или истекла.");
    const state=parseGameState_(room.state); if(user.email===room.hostEmail) return {success:true,code:code,state:state,isHost:true,lastActionId:Math.max(0,gameActions_().getLastRow()-1)};
    state.players=state.players||[]; const existing=state.players.find(p=>email_(p.email)===user.email);
    if(existing){if(!existing.id)existing.id=Utilities.getUuid();room.sheet.getRange(room.row,3).setValue(JSON.stringify(state));return {success:true,code:code,state:publicGameState_(state,user.email),isHost:false,selfId:existing.id,privateRole:existing.role||"",privateMessage:(state.privateMessages||{})[user.email]||""};}
    if(state.phase!=="lobby") throw new Error("Игра уже началась. Новые участники больше не принимаются.");
    if(state.players.length>=Math.min(12,Number(state.maxPlayers)||12)) throw new Error("Комната заполнена (максимум "+Math.min(12,Number(state.maxPlayers)||12)+" игроков).");
    if(!existing) state.players.push({id:Utilities.getUuid(),email:user.email,name:String(user.name||data.name||"Игрок").slice(0,40),group:String(user.group||""),alive:true,joinedAt:new Date().toISOString()});
    room.sheet.getRange(room.row,3).setValue(JSON.stringify(state)); const joined=(state.players||[]).find(p=>email_(p.email)===user.email); return {success:true,code:code,state:publicGameState_(state,user.email),selfId:joined.id,privateRole:joined.role||"",privateMessage:(state.privateMessages||{})[user.email]||""};
  } finally { lock.releaseLock(); }
}
function getGameRoom_(data) {
  const user=auth_(data), room=gameRoomRow_(String(data.code||"").trim().toUpperCase());
  if(!room||new Date(room.expiresAt).getTime()<Date.now()) throw new Error("Комната не найдена или истекла.");
  const state=parseGameState_(room.state), isHost=user.email===room.hostEmail, player=(state.players||[]).find(p=>email_(p.email)===user.email);
  if(!isHost&&!player) throw new Error("Вы не состоите в этой комнате.");
  if(isHost) return {success:true,code:room.code,isHost:true,state:state};
  return {success:true,code:room.code,isHost:false,state:publicGameState_(state,user.email),selfId:player.id||"",privateRole:player.role||"",privateMessage:(state.privateMessages||{})[user.email]||""};
}
function updateGameRoom_(data) {
  const user=auth_(data), room=gameRoomRow_(String(data.code||"").trim().toUpperCase()); if(!room) throw new Error("Комната не найдена.");
  if(user.email!==room.hostEmail) throw new Error("Только ведущий может менять состояние игры.");
  const state=parseGameState_(data.state); if(JSON.stringify(state).length>45000) throw new Error("Состояние комнаты слишком большое.");
  state.updatedAt=new Date().toISOString(); room.sheet.getRange(room.row,3).setValue(JSON.stringify(state)); room.sheet.getRange(room.row,6).setValue(state.phase==="ended"?"closed":"open");
  return {success:true,updatedAt:state.updatedAt};
}
function sendGameAction_(data) {
  const user=auth_(data), code=String(data.code||"").trim().toUpperCase(), room=gameRoomRow_(code); if(!room||room.status!=="open") throw new Error("Комната закрыта или не найдена.");
  const state=parseGameState_(room.state), player=(state.players||[]).find(p=>email_(p.email)===user.email); if(!player||!player.alive) throw new Error("Вы не можете отправлять действия.");
  const type=String(data.type||""); const allowed=["night_kill","night_check","night_save","vote","bredo_answer","bredo_vote","bredo_next","durak_attack","durak_defend","durak_take","durak_done","chat","search","mark","theory","dossier"]; if(allowed.indexOf(type)<0) throw new Error("Неизвестное игровое действие."); if(type.indexOf("bredo_")===0&&String(state.game||"")!=="bredo") throw new Error("Действие не соответствует игре в комнате."); if(type.indexOf("durak_")===0&&String(state.game||"")!=="durak") throw new Error("Действие не соответствует игре в комнате."); if(["chat","search","mark","theory","dossier"].indexOf(type)>=0&&String(state.game||"")!=="detective-coop") throw new Error("Действие не соответствует игре в комнате.");
  const payload=data.payload||{}, target=String(payload.target||""); if(target&&!(state.players||[]).some(p=>(String(p.id||"")===target||email_(p.email)===email_(target))&&p.alive!==false)) throw new Error("Выбранная цель недоступна.");
  const lock=LockService.getScriptLock(); lock.waitLock(10000); try { const sh=gameActions_(), id=sh.getLastRow(); sh.appendRow([id,code,user.email,type,JSON.stringify(payload),new Date().toISOString()]); return {success:true,id:id}; } finally { lock.releaseLock(); }
}
function getGameActions_(data) {
  const user=auth_(data), code=String(data.code||"").trim().toUpperCase(), room=gameRoomRow_(code); if(!room) throw new Error("Комната не найдена.");
  const state=parseGameState_(room.state), isHost=user.email===room.hostEmail; if(!isHost) throw new Error("Историю действий видит только ведущий.");
  const after=Math.max(0,Number(data.after)||0), sheet=gameActions_(), last=sheet.getLastRow(), out=[];
  // Не перечитываем всю историю действий при каждом цикле опроса комнаты.
  // ID действия равен номеру строки, поэтому достаточно хвоста таблицы.
  if(last<2)return {success:true,actions:[]};
  const first=Math.max(2,last-499), values=sheet.getRange(first,1,last-first+1,6).getValues();
  for(let i=0;i<values.length;i++){const row=values[i],id=Number(row[0])||first+i;if(String(row[1]).toUpperCase()===code&&id>after){let payload={};try{payload=JSON.parse(row[4]||"{}");}catch(e){}out.push({id:id,email:email_(row[2]),type:String(row[3]),payload:payload,createdAt:row[5]});}}
  return {success:true,actions:out.slice(-100)};
}
function leaveGameRoom_(data) {
  const user=auth_(data), room=gameRoomRow_(String(data.code||"").trim().toUpperCase()); if(!room) return {success:true};
  const lock=LockService.getScriptLock(); lock.waitLock(10000);
  try {const state=parseGameState_(room.state);if(user.email===room.hostEmail){state.phase="ended";state.winner="Комната закрыта ведущим";room.sheet.getRange(room.row,6).setValue("closed");}else{state.players=(state.players||[]).filter(p=>email_(p.email)!==user.email);}room.sheet.getRange(room.row,3).setValue(JSON.stringify(state));return {success:true};}finally{lock.releaseLock();}
}
/* ---------- One-time import from the previous student-results spreadsheet ---------- */
const LEGACY_RESULTS_SOURCE_ID = "1lpNmnxr8TCaG-3-FpqUMU1wMAHQmk82jNlnSRDGASDQ";
const LEGACY_RESULTS_SOURCE_GID = 0;
function legacyNorm_(v) { return String(v == null ? "" : v).toLowerCase().replace(/ё/g,"е").replace(/[^a-zа-я0-9]+/g,""); }
function legacyNumber_(v) {
  if (typeof v === "number") return v;
  const s = String(v == null ? "" : v).replace(/\\s/g,"").replace(",",".").replace("%","");
  const m = s.match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : 0;
}
function legacyColumn_(headers, aliases) {
  const normalized = headers.map(legacyNorm_);
  const keys = aliases.map(legacyNorm_);
  for (let i = 0; i < keys.length; i++) {
    const at = normalized.indexOf(keys[i]);
    if (at >= 0) return at;
  }
  for (let i = 0; i < normalized.length; i++) {
    if (keys.some(key => key.length >= 4 && normalized[i].indexOf(key) >= 0)) return i;
  }
  return -1;
}
function legacyCourseId_(value, testId) {
  const s = legacyNorm_(value) + " " + legacyNorm_(testId);
  if (s.indexOf("материаловед") >= 0 || s.indexOf("mat") >= 0) return "MAT";
  if (s.indexOf("охрана") >= 0 || s.indexOf("безопасноститруда") >= 0) return "OT";
  if (s.indexOf("0701") >= 0 || s.indexOf("чпу") >= 0) return "07.01";
  if (s.indexOf("0401") >= 0 || s.indexOf("диагност") >= 0) return "04.01";
  if (s.indexOf("0201") >= 0 || s.indexOf("сборк") >= 0) return "02.01";
  if (s.indexOf("0202") >= 0 || s.indexOf("программирован") >= 0) return "02.02";
  if (s.indexOf("mastercam") >= 0 || s.indexOf("mcam") >= 0) return "MCAM";
  return "";
}
/**
 * Диагностика старой таблицы: показывает вкладки, gid и размеры,
 * не выводя персональные данные обучающихся.
 * Запустите вручную listLegacyResultsSheets().
 */
function listLegacyResultsSheets() {
  const ss = SpreadsheetApp.openById(LEGACY_RESULTS_SOURCE_ID);
  const report = ss.getSheets().map(function(sh) {
    return {
      name: sh.getName(),
      gid: sh.getSheetId(),
      lastRow: sh.getLastRow(),
      lastColumn: sh.getLastColumn()
    };
  });
  Logger.log(JSON.stringify({
    spreadsheet: ss.getName(),
    spreadsheetId: LEGACY_RESULTS_SOURCE_ID,
    sheets: report
  }, null, 2));
  return report;
}

function legacySourceSheet_() {
  const ss = SpreadsheetApp.openById(LEGACY_RESULTS_SOURCE_ID);
  const sh = ss.getSheets().filter(s => Number(s.getSheetId()) === LEGACY_RESULTS_SOURCE_GID)[0];
  if (!sh) throw new Error("Не найден лист старой таблицы с gid=" + LEGACY_RESULTS_SOURCE_GID + ". Проверьте ссылку и доступ Apps Script к таблице.");
  return sh;
}
function previewLegacyResultsImport() {
  const sh = legacySourceSheet_(), values = sh.getDataRange().getValues();
  const headerRow = values.slice(0, 10).findIndex(row => {
    const h = row.map(legacyNorm_);
    return h.some(x => ["email","почта","логин","фио","студент","группа","пользователь","обучающийся","учащийся","имя"].some(k => x.indexOf(k) >= 0)) &&
      h.some(x => ["оценка","grade","результат","балл","процент","тест","работа","задание","правильн"].some(k => x.indexOf(k) >= 0));
  });
  const report = {
    spreadsheetId: LEGACY_RESULTS_SOURCE_ID,
    sheet: sh.getName(),
    gid: sh.getSheetId(),
    headerRow: headerRow >= 0 ? headerRow + 1 : null,
    headers: headerRow >= 0 ? values[headerRow].map(String) : [],
    sampleRows: headerRow >= 0 ? values.slice(headerRow + 1, headerRow + 8) : values.slice(0, 12),
    detected: headerRow >= 0,
    hint: headerRow >= 0 ? "Проверьте заголовки и примеры, затем можно запускать импорт." : "Заголовки автоматически не распознаны. Пришлите сюда эти первые строки — сопоставлю столбцы."
  };
  Logger.log(JSON.stringify(report, null, 2));
  return report;
}
function importLegacyResultsFromSpreadsheet() {
  const sh = legacySourceSheet_(), values = sh.getDataRange().getValues();
  const headerRow = values.slice(0, 10).findIndex(row => {
    const h = row.map(legacyNorm_);
    return h.some(x => ["email","почта","логин","фио","студент","группа","пользователь","обучающийся","учащийся","имя"].some(k => x.indexOf(k) >= 0)) &&
      h.some(x => ["оценка","grade","результат","балл","процент","тест","работа","задание","правильн"].some(k => x.indexOf(k) >= 0));
  });
  if (headerRow < 0) throw new Error("Не найдены заголовки результатов. Сначала выполните previewLegacyResultsImport().");
  const h = values[headerRow];
  const col = {
    email: legacyColumn_(h, ["email","e-mail","электронная почта","адрес почты","почта","логин","email студента","почта студента"]),
    name: legacyColumn_(h, ["фио","фио студента","фио обучающегося","фамилия имя отчество","студент","учащийся","обучающийся","пользователь","имя пользователя","name"]),
    group: legacyColumn_(h, ["группа","group"]),
    testId: legacyColumn_(h, ["testid","id теста","код работы","id работы"]),
    title: legacyColumn_(h, ["название теста","название работы","тест","работа","наименование","testtitle"]),
    grade: legacyColumn_(h, ["оценка","оценка за тест","оценка за работу","итоговая оценка","результат","grade"]),
    score: legacyColumn_(h, ["баллы","набрано баллов","верных ответов","правильных ответов","количество баллов","score"]),
    max: legacyColumn_(h, ["максимум","всего вопросов","maxscore","максимальный балл"]),
    percent: legacyColumn_(h, ["процент","результат процентов","результат в процентах","успеваемость","percent"]),
    time: legacyColumn_(h, ["время","времявыполнения","timespent"]),
    attempts: legacyColumn_(h, ["попытки","количествопопыток","attempts"]),
    date: legacyColumn_(h, ["дата","датазавершения","завершено","finishedat","времяпрохождения"]),
    course: legacyColumn_(h, ["дисциплина","мдк","курс","courseid","предмет"])
  };
  if (col.email < 0 && col.name < 0) throw new Error("В таблице нет столбца с email или ФИО студента.");
  if (col.grade < 0 && col.score < 0 && col.percent < 0) throw new Error("В таблице не найден столбец с оценкой, баллами или процентом.");
  const users = users_().getDataRange().getValues(), um = headerMap_(users_());
  const studentRows = users.slice(1).filter(r => String(r[um.Role] || "").toLowerCase() === "student");
  const existing = results_().getDataRange().getValues();
  const seen = {};
  existing.slice(1).forEach(r => { seen[email_(r[0]) + "|" + String(r[3]) + "|" + String(r[11])] = true; });
  const rows = [], skipped = [];
  for (let i = headerRow + 1; i < values.length; i++) {
    const src = values[i];
    if (!src.some(v => String(v == null ? "" : v).trim())) continue;
    let email = col.email >= 0 ? email_(src[col.email]) : "";
    const name = col.name >= 0 ? String(src[col.name] || "").trim() : "";
    const group = col.group >= 0 ? normalizeGroupName_(src[col.group]) : "";
    let matched = null;
    if (email) matched = studentRows.find(r => email_(r[um.Email]) === email) || null;
    if (!matched && name) {
      const candidates = studentRows.filter(r => legacyNorm_(r[um.Name]) === legacyNorm_(name) && (!group || legacyNorm_(r[um.Group]) === legacyNorm_(group)));
      if (candidates.length === 1) matched = candidates[0];
    }
    if (matched) email = email_(matched[um.Email]);
    if (!email) { skipped.push("Строка " + (i + 1) + ": студент не сопоставлен по email/ФИО."); continue; }
    const title = col.title >= 0 ? String(src[col.title] || "").trim() : "";
    const originalId = col.testId >= 0 ? String(src[col.testId] || "").trim() : "";
    const testTitle = title || originalId || "Импортированный результат";
    const testId = originalId || ("legacy_" + legacyNorm_(testTitle) + "_" + (i + 1));
    const gradeRaw = col.grade >= 0 ? String(src[col.grade] || "").replace(",", ".") : "";
    const score = col.score >= 0 ? legacyNumber_(src[col.score]) : 0;
    const maxScore = col.max >= 0 ? legacyNumber_(src[col.max]) : 0;
    let grade = legacyNumber_(gradeRaw);
    let percent = col.percent >= 0 ? legacyNumber_(src[col.percent]) : (maxScore > 0 ? Math.round(score / maxScore * 100) : 0);
    // A single "Результат" column may contain either a grade (4/5) or a percent (82%).
    if (!percent && grade > 5 && grade <= 100) { percent = grade; grade = 0; }
    if (!percent && /%/.test(gradeRaw)) percent = legacyNumber_(gradeRaw);
    if (!grade || grade < 2 || grade > 5) grade = percent >= 90 ? 5 : percent >= 75 ? 4 : percent >= 60 ? 3 : 2;
    let finishedAt = "";
    if (col.date >= 0 && src[col.date]) {
      const d = src[col.date] instanceof Date ? src[col.date] : new Date(src[col.date]);
      finishedAt = isNaN(d.getTime()) ? String(src[col.date]) : d.toISOString();
    }
    const courseValue = col.course >= 0 ? src[col.course] : "";
    let courseId = legacyCourseId_(courseValue, originalId + " " + testTitle);
    if (!courseId && matched) {
      const enrolled = String(matched[um.Courses] || "").split(",").filter(Boolean);
      if (enrolled.length === 1) courseId = enrolled[0];
    }
    if (!courseId) courseId = "LEGACY";
    const key = email + "|" + testId + "|" + finishedAt;
    if (seen[key]) continue;
    seen[key] = true;
    rows.push([
      email, name || (matched ? matched[um.Name] : email), group || (matched ? matched[um.Group] : ""),
      testId, testTitle, grade, score, maxScore, percent,
      col.time >= 0 ? legacyNumber_(src[col.time]) : 0,
      col.attempts >= 0 ? (legacyNumber_(src[col.attempts]) || 1) : 1,
      finishedAt, courseId
    ]);
  }
  if (rows.length) results_().getRange(results_().getLastRow() + 1, 1, rows.length, HEADERS.Results.length).setValues(rows);
  const summary = { imported: rows.length, skipped: skipped.length, unknownCourse: rows.filter(r => r[12] === "LEGACY").length, skippedDetails: skipped.slice(0, 30) };
  Logger.log(JSON.stringify(summary, null, 2));
  return summary;
}

/* ---------- Schedule ---------- */

function getSchedule_(data) {
  auth_(data);
  const sheet = schedule_();
  const output = [];
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().forEach(function (row) {
      try {
        const item = JSON.parse(row[0]);
        if (item) output.push(item);
      } catch (error) {
        // Пропускаем повреждённую строку, не ломая выдачу всего расписания.
      }
    });
  }
  return { success: true, schedule: output };
}

function saveSchedule_(data) {
  admin_(data);
  let schedule;
  try {
    schedule = typeof data.schedule === "string" ? JSON.parse(data.schedule || "[]") : (data.schedule || []);
  } catch (error) {
    throw new Error("Расписание передано в некорректном JSON.");
  }
  if (!Array.isArray(schedule)) throw new Error("Расписание должно быть массивом.");

  const sheet = schedule_();
  sheet.clearContents();
  sheet.getRange(1, 1).setValue("Schedule");
  if (schedule.length) {
    const rows = schedule.map(function (item) { return [JSON.stringify(item)]; });
    sheet.getRange(2, 1, rows.length, 1).setValues(rows);
  }
  return { success: true, count: schedule.length };
}


/**
 * Защищённое хранилище семестровых контрольных по английскому языку.
 * Ключи ответов остаются на сервере; клиент получает только вопросы и варианты.
 */

/**
 * Structural guard for the planned five-year final-exam registry.
 * This validates the 10 course/semester slots and 150 variant identifiers;
 * task content and blueprint coverage require separate editorial validation.
 */

/** Validate one final-exam payload against the student renderer and server grader. */
function validateEnglishFinalVariantPayload_(payload, variantId) {
  const fail=function(message){throw new Error("Вариант "+variantId+": "+message);};
  if(!payload||typeof payload!=="object"||Array.isArray(payload)) fail("ожидается объект variantJSON.");
  const duration=Number(payload.time||payload.durationMinutes);
  if(!Number.isInteger(duration)||duration<15||duration>240) fail("время должно составлять от 15 до 240 минут.");
  if(!Array.isArray(payload.tasks)||payload.tasks.length<10||payload.tasks.length>60) {
    fail("необходимо от 10 до 60 заданий в массиве tasks.");
  }
  const seen={},stems={};
  let pointsTotal=0;
  payload.tasks.forEach(function(task,index){
    const id=String(task&&task.id||"").trim(),prompt=String(task&&task.prompt||"").trim();
    const type=String(task&&task.type||"").toLowerCase(),points=Number(task&&task.points);
    if(!id||seen[id]||!prompt||prompt.length>12000||!Number.isFinite(points)||points<=0||points>20) {
      fail("задание №"+(index+1)+" имеет пустой/повторный ID, формулировку или неверный балл.");
    }
    seen[id]=true;
    const stem=prompt.toLowerCase().replace(/\s+/g," ").trim();
    if(stems[stem]) fail("повторяется формулировка задания '"+id+"'.");
    stems[stem]=true;
    if(["single_choice","multiple_choice","ordering","short_text","written"].indexOf(type)<0) {
      fail("неподдерживаемый тип задания '"+type+"' (ID "+id+").");
    }
    if((type==="single_choice"||type==="multiple_choice"||type==="ordering")&&
       (!Array.isArray(task.options)||task.options.length<2||task.options.length>8)) {
      fail("задание "+id+" должно содержать от 2 до 8 вариантов/элементов.");
    }
    if(type==="single_choice") {
      if(!Number.isInteger(task.correctIndex)||task.correctIndex<0||task.correctIndex>=task.options.length) fail("неверный correctIndex в задании "+id+".");
    } else if(type==="multiple_choice") {
      if(!Array.isArray(task.correctIndices)||!task.correctIndices.length||
         task.correctIndices.some(function(v){return !Number.isInteger(v)||v<0||v>=task.options.length;})||
         new Set(task.correctIndices).size!==task.correctIndices.length) fail("неверный correctIndices в задании "+id+".");
    } else if(type==="ordering") {
      if(!Array.isArray(task.correctOrder)||task.correctOrder.length!==task.options.length||
         task.correctOrder.some(function(v){return task.options.map(String).indexOf(String(v))<0;})||
         new Set(task.correctOrder.map(String)).size!==task.options.length) fail("неверный correctOrder в задании "+id+".");
    } else if(type==="short_text") {
      if(!Array.isArray(task.acceptedAnswers)||!task.acceptedAnswers.length||
         task.acceptedAnswers.some(function(v){return !String(v==null?"":v).trim();})) fail("не заданы acceptedAnswers в задании "+id+".");
    } else if(type==="written") {
      if(!String(task.rubric||task.criteria||"").trim()) fail("для письменного задания "+id+" нужны критерии проверки.");
    }
    if(task.audioText!=null&&String(task.audioText).length>12000) fail("аудиотекст слишком длинный в задании "+id+".");
    pointsTotal+=points;
  });
  const maxScore=Number(payload.maxScore);
  if(!Number.isFinite(maxScore)||maxScore<=0||Math.abs(pointsTotal-maxScore)>0.001) {
    fail("maxScore должен совпадать с суммой баллов заданий ("+pointsTotal+").");
  }
  return {taskCount:payload.tasks.length,maxScore:pointsTotal,durationMinutes:duration};
}

function validateEnglishExamVariantRegistry_(exams) {
  if (!Array.isArray(exams) || exams.length !== 10) {
    throw new Error("Реестр итоговых экзаменов должен содержать ровно 10 записей — по одной на каждый курс и семестр.");
  }
  const seenSlots = {}, seenVariants = {};
  let variantCount = 0;
  exams.forEach(function(exam) {
    const courseNo = Number(exam && exam.courseNo);
    const semester = Number(exam && exam.semester);
    const expectedTrack = courseNo >= 3 ? "technical" : "basic";
    const expectedCourseId = courseNo >= 3 ? "ENT" : "ENB";
    const slotKey = "EN_C0" + courseNo + "_S" + semester;
    if (courseNo < 1 || courseNo > 5 || Math.floor(courseNo) !== courseNo ||
        (semester !== 1 && semester !== 2) ||
        String(exam.courseId || "").toUpperCase() !== expectedCourseId ||
        String(exam.track || "").toLowerCase() !== expectedTrack ||
        seenSlots[slotKey] || !Array.isArray(exam.variants) || exam.variants.length !== 15) {
      throw new Error("Каждый курс и семестр должен иметь одну запись с действующим ID дисциплины, правильным направлением и ровно 15 вариантами.");
    }
    seenSlots[slotKey] = true;
    exam.variants.forEach(function(variant) {
      const id = String(variant && variant.variantId || "").trim();
      const blueprintId = String(variant && variant.blueprintId || "").trim();
      if (!id || !blueprintId || seenVariants[id]) {
        throw new Error("Каждый из 150 вариантов должен иметь уникальный ID и ссылку на blueprint.");
      }
      seenVariants[id] = true;
      variantCount++;
    });
  });
  if (Object.keys(seenSlots).length !== 10 || variantCount !== 150) {
    throw new Error("Реестр должен покрывать все 10 семестров и содержать 150 уникальных вариантов.");
  }
  for (let courseNo = 1; courseNo <= 5; courseNo++) {
    for (let semester = 1; semester <= 2; semester++) {
      if (!seenSlots["EN_C0" + courseNo + "_S" + semester]) {
        throw new Error("В реестре отсутствует курс " + courseNo + ", семестр " + semester + ".");
      }
    }
  }
  return {examCount:10, variantCount:variantCount, basicSlots:4, technicalSlots:6};
}


/**
 * Импортирует полный реестр итоговых экзаменов в отдельные строки.
 * Каждая запись варианта хранится независимо; импорт не активирует неполный реестр.
 */
function importEnglishExamVariants_(data) {
  const actor = auth_(data);
  if (actor.role !== "admin") {
    throw new Error("Импорт итоговых экзаменов доступен только администратору после редакторского утверждения.");
  }
  const exams = data.exams;
  const summary = validateEnglishExamVariantRegistry_(exams);
  const records = [];
  exams.forEach(function(exam) {
    exam.variants.forEach(function(variant) {
      const payload = variant.variantJSON;
      if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        throw new Error("Для варианта " + variant.variantId + " требуется объект variantJSON с содержимым экзамена.");
      }
      if (!payload.sourceNotes || payload.sourceNotes.status !== "approved_for_import") {
        throw new Error("Вариант " + variant.variantId + " ещё не прошёл редакторское утверждение. Статус должен быть approved_for_import.");
      }
      validateEnglishFinalVariantPayload_(payload, String(variant.variantId));
      const approvedPayload = JSON.parse(JSON.stringify(payload));
      approvedPayload.sourceNotes = Object.assign({}, approvedPayload.sourceNotes, {
        approvedBy:actor.email, approvedAt:new Date().toISOString()
      });
      const variantJSON = JSON.stringify(approvedPayload);
      if (!variantJSON || variantJSON.length > 45000) {
        throw new Error("Содержимое варианта " + variant.variantId + " пустое или превышает безопасный лимит 45 000 символов.");
      }
      records.push({
        ExamId:"english_final_c" + Number(exam.courseNo) + "_s" + Number(exam.semester),
        CourseNo:Number(exam.courseNo),
        CourseId:String(exam.courseId).toUpperCase(),
        Track:String(exam.track).toLowerCase(),
        Semester:Number(exam.semester),
        VariantId:String(variant.variantId).trim(),
        BlueprintId:String(variant.blueprintId).trim(),
        VariantJSON:variantJSON,
        Active:"FALSE",
        UpdatedAt:new Date().toISOString(),
        UpdatedBy:actor.email
      });
    });
  });
  if (actor.role === "teacher") {
    const hasBasic = records.some(function(r) { return r.CourseId === "ENB"; });
    const hasTechnical = records.some(function(r) { return r.CourseId === "ENT"; });
    if ((hasBasic && !hasCourseAccess_(actor, "ENB") && !hasCourseAccess_(actor, "EN")) ||
        (hasTechnical && !hasCourseAccess_(actor, "ENT") && !hasCourseAccess_(actor, "EN"))) {
      throw new Error("Нет доступа ко всем направлениям, включённым в реестр итоговых экзаменов.");
    }
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = ensureSheet_("EnglishExamVariantsBank");
    const headers = HEADERS.EnglishExamVariantsBank;
    const oldLastRow = sh.getLastRow();
    const startRow = oldLastRow + 1;
    const matrix = records.map(function(record) {
      return headers.map(function(header) { return record[header] == null ? "" : record[header]; });
    });
    if (matrix.length) sh.getRange(startRow, 1, matrix.length, headers.length).setValues(matrix);
    SpreadsheetApp.flush();
    // Prepare new rows inactive, then switch under the same script lock used by exam start.
    const map = headerMap_(sh), activeCol = map.Active + 1;
    const previousActive = oldLastRow >= 2
      ? sh.getRange(2, activeCol, oldLastRow - 1, 1).getValues()
      : [];
    try {
      sh.getRange(startRow, activeCol, matrix.length, 1)
        .setValues(matrix.map(function() { return ["TRUE"]; }));
      SpreadsheetApp.flush();
      if (previousActive.length) {
        const disabledOld = previousActive.map(function() { return ["FALSE"]; });
        sh.getRange(2, activeCol, disabledOld.length, 1).setValues(disabledOld);
      }
      SpreadsheetApp.flush();
    } catch (activationError) {
      // Best-effort rollback prevents a failed replacement from leaving no active version.
      try {
        if (previousActive.length) sh.getRange(2, activeCol, previousActive.length, 1).setValues(previousActive);
        sh.getRange(startRow, activeCol, matrix.length, 1)
          .setValues(matrix.map(function() { return ["FALSE"]; }));
        SpreadsheetApp.flush();
      } catch (rollbackError) {
        throw new Error("Не удалось переключить реестр итоговых экзаменов; автоматический откат также завершился ошибкой: " + rollbackError.message);
      }
      throw activationError;
    }
    return {success:true, examCount:summary.examCount, variantCount:summary.variantCount,
      basicSlots:summary.basicSlots, technicalSlots:summary.technicalSlots,
      activeVariants:records.length, updatedAt:new Date().toISOString()};
  } finally {
    lock.releaseLock();
  }
}


/** Remove server-only grading material before any exam task reaches the browser. */
function sanitizeEnglishFinalExamTask_(value) {
  if (Array.isArray(value)) return value.map(sanitizeEnglishFinalExamTask_);
  if (!value || typeof value !== "object") return value;
  const clean = {};
  Object.keys(value).forEach(function(key) {
    // Normalize separators/case and reject whole families of private fields.
    // This also blocks schema variants such as correctAnswers, answer_key,
    // expected_answer and correct-index instead of relying on an exact-name list.
    const normalized = String(key).toLowerCase().replace(/[^a-z0-9]/g, "");
    if (/^(answer|correct|expected|accepted|modelanswer|solution|explanation|rationale|rubric|markscheme|marking|grading|teacher|keyanswer|keypoints|iscorrect)/.test(normalized)) return;
    clean[key] = sanitizeEnglishFinalExamTask_(value[key]);
  });
  return clean;
}

/**
 * Shuffle visible options once per assigned final-exam attempt. The stored map is
 * display-index -> canonical-index and remains private in AttemptJSON.
 */
function shuffleEnglishFinalExamTasks_(tasks) {
  const optionMaps = {};
  const displayTasks = tasks.map(function(task, index) {
    const copy = JSON.parse(JSON.stringify(task));
    const id = String(copy.id || copy.questionId || index);
    if (Array.isArray(copy.options)) {
      const order = copy.options.map(function(_, optionIndex) { return optionIndex; });
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
      }
      // A question with multiple options must not accidentally retain its source order.
      if (order.length > 1 && order.every(function(value, position) { return value === position; })) {
        const first = order[0]; order[0] = order[1]; order[1] = first;
      }
      optionMaps[id] = order;
      copy.options = order.map(function(originalIndex) { return task.options[originalIndex]; });
    }
    return copy;
  });
  return {tasks:displayTasks, optionMaps:optionMaps};
}

/** Rebuild the same visible option order when an in-progress attempt is resumed. */
function englishFinalExamDisplayTasks_(tasks, optionMaps) {
  return tasks.map(function(task, index) {
    const copy = JSON.parse(JSON.stringify(task));
    const id = String(copy.id || copy.questionId || index);
    const map = optionMaps && optionMaps[id];
    if (Array.isArray(copy.options) && Array.isArray(map) && map.length === copy.options.length) {
      copy.options = map.map(function(originalIndex) { return task.options[Number(originalIndex)]; });
    }
    return copy;
  });
}

/** Convert a student-facing shuffled option index back to its protected source index. */
function englishFinalExamCanonicalOptionIndex_(snapshot, taskId, displayIndex) {
  if (!Number.isInteger(displayIndex) || displayIndex < 0) return -1;
  const map = snapshot && snapshot.optionMaps && snapshot.optionMaps[taskId];
  if (!Array.isArray(map)) return displayIndex; // backward compatibility for older attempts
  const canonical = Number(map[displayIndex]);
  return Number.isInteger(canonical) && canonical >= 0 ? canonical : -1;
}

function englishFinalAttemptRow_(sheet, attemptId) {
  const last = sheet.getLastRow();
  if (last < 2) return null;
  const map = headerMap_(sheet);
  const idCol = map.AttemptId + 1;
  const found = sheet.getRange(2, idCol, last - 1, 1).createTextFinder(String(attemptId))
    .matchEntireCell(true).findNext();
  if (!found) return null;
  return {row:found.getRow(), values:sheet.getRange(found.getRow(),1,1,sheet.getLastColumn()).getValues()[0], map:map};
}

/**
 * Assign and persist a final exam before returning sanitized tasks.
 * Repeated start requests for the same student/course/semester resume the existing attempt.
 */
function startEnglishFinalExam_(data) {
  const user = auth_(data);
  const courseNo = Number(data.courseNo), semester = Number(data.semester);
  if (user.role !== "student" || !Number.isInteger(courseNo) || courseNo < 1 || courseNo > 5 ||
      (semester !== 1 && semester !== 2)) throw new Error("Нет доступа к итоговому экзамену.");
  const courseId = courseNo <= 2 ? "ENB" : "ENT";
  if (!hasCourseAccess_(user, courseId) && !hasCourseAccess_(user, "EN")) {
    throw new Error("Эта дисциплина не назначена вашему аккаунту.");
  }
  const examId = "english_final_c" + courseNo + "_s" + semester;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const attempts = ensureSheet_("EnglishExamAttempts"), am = headerMap_(attempts);
    const last = attempts.getLastRow();
    let usedAttempts = 0;
    if (last > 1) {
      const rows = attempts.getRange(2,1,last-1,attempts.getLastColumn()).getValues();
      for (let i=0;i<rows.length;i++) {
        if (email_(rows[i][am.StudentEmail]) !== user.email || String(rows[i][am.ExamId]) !== examId) continue;
        usedAttempts++;
        if (String(rows[i][am.Status]) === "in_progress") {
          const deadline = new Date(rows[i][am.DeadlineAt]).getTime();
          if (deadline > Date.now()) {
            const snapshot = JSON.parse(String(rows[i][am.AttemptJSON] || "{}"));
            const displayTasks = englishFinalExamDisplayTasks_(snapshot.tasks || [], snapshot.optionMaps || {});
            return {success:true,attemptId:String(rows[i][am.AttemptId]),examId:examId,
              variantId:String(rows[i][am.VariantId]),startedAt:rows[i][am.StartedAt],
              deadlineAt:rows[i][am.DeadlineAt],responses:(function(){try{return JSON.parse(String(rows[i][am.ResponsesJSON]||"{}"));}catch(e){return {};}})(),tasks:sanitizeEnglishFinalExamTask_(displayTasks)};
          }
          updateMappedRecord_(attempts,i+2,{Status:"expired",UpdatedAt:new Date().toISOString()});
        }
      }
    }
    const attemptSetting=settingValue_("testAttempts:"+user.email+":"+courseId+":"+examId);
    const attemptLimit=1+Math.max(0,Number(attemptSetting)||0);
    if(usedAttempts>=attemptLimit) {
      throw new Error("Лимит попыток итогового экзамена исчерпан ("+usedAttempts+" из "+attemptLimit+"). Запросите дополнительную попытку у преподавателя.");
    }
    const bank=ensureSheet_("EnglishExamVariantsBank"), bm=headerMap_(bank), bankLast=bank.getLastRow();
    if (bankLast < 2) throw new Error("Итоговые экзаменационные варианты ещё не импортированы.");
    const bankRows=bank.getRange(2,1,bankLast-1,bank.getLastColumn()).getValues().filter(function(row) {
      return String(row[bm.ExamId])===examId && String(row[bm.Active]).toUpperCase()==="TRUE";
    });
    if (!bankRows.length) throw new Error("Для этого курса и семестра нет активных вариантов.");
    const chosen=bankRows[Math.floor(Math.random()*bankRows.length)];
    let variant;
    try { variant=JSON.parse(String(chosen[bm.VariantJSON]||"{}")); }
    catch(e) { throw new Error("Не удалось прочитать сохранённый вариант экзамена."); }
    const tasks=variant.tasks || variant.questions;
    if (!Array.isArray(tasks) || !tasks.length) throw new Error("Вариант не содержит массива tasks или questions.");
    const duration=Math.max(15,Math.min(240,Number(variant.time || variant.durationMinutes) || 120));
    const now=new Date(), deadline=new Date(now.getTime()+duration*60000), attemptId=Utilities.getUuid().replace(/-/g,"");
    const randomized=shuffleEnglishFinalExamTasks_(tasks);
    const privateSnapshot={tasks:tasks,optionMaps:randomized.optionMaps,variantMeta:{title:String(variant.title||"Итоговый экзамен"),durationMinutes:duration}};
    appendMappedRecord_(attempts,{
      AttemptId:attemptId,StudentEmail:user.email,StudentName:user.name,Group:user.group,
      CourseId:courseId,ExamId:examId,VariantId:String(chosen[bm.VariantId]),Status:"in_progress",
      StartedAt:now.toISOString(),DeadlineAt:deadline.toISOString(),SubmittedAt:"",
      AttemptJSON:JSON.stringify(privateSnapshot),ResponsesJSON:"",ResultJSON:"",UpdatedAt:now.toISOString()
    });
    SpreadsheetApp.flush();
    appendAttemptAudit_({EventType:"final_exam_assigned",ActorEmail:user.email,StudentEmail:user.email,
      StudentName:user.name,Group:user.group,CourseId:courseId,TestId:examId,TestTitle:privateSnapshot.variantMeta.title});
    return {success:true,attemptId:attemptId,examId:examId,variantId:String(chosen[bm.VariantId]),
      startedAt:now.toISOString(),deadlineAt:deadline.toISOString(),
      tasks:sanitizeEnglishFinalExamTask_(randomized.tasks)};
  } finally { lock.releaseLock(); }
}

/** Resume is bound to the authenticated student; answer keys remain server-side. */
function resumeEnglishFinalExam_(data) {
  const user=auth_(data), attemptId=String(data.attemptId||"").trim();
  if (user.role!=="student" || !attemptId) throw new Error("Не удалось восстановить попытку экзамена.");
  const lock=LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet=ensureSheet_("EnglishExamAttempts"), found=englishFinalAttemptRow_(sheet,attemptId);
    if (!found) throw new Error("Попытка экзамена не найдена.");
    const row=found.values,m=found.map;
    if (email_(row[m.StudentEmail])!==user.email) throw new Error("Эта попытка не принадлежит текущему аккаунту.");
    if (String(row[m.Status])!=="in_progress") throw new Error("Эта попытка уже завершена или закрыта.");
    if (new Date(row[m.DeadlineAt]).getTime()<=Date.now()) {
      updateMappedRecord_(sheet,found.row,{Status:"expired",UpdatedAt:new Date().toISOString()});
      throw new Error("Время итогового экзамена истекло.");
    }
    const snapshot=JSON.parse(String(row[m.AttemptJSON]||"{}"));
    return {success:true,attemptId:attemptId,examId:String(row[m.ExamId]),variantId:String(row[m.VariantId]),
      startedAt:row[m.StartedAt],deadlineAt:row[m.DeadlineAt],
      tasks:sanitizeEnglishFinalExamTask_(englishFinalExamDisplayTasks_(snapshot.tasks||[],snapshot.optionMaps||{})),
      responses:(function(){try{return JSON.parse(String(row[m.ResponsesJSON]||"{}"));}catch(e){return {};}})()};
  } finally { lock.releaseLock(); }
}


/**
 * Persist student responses incrementally. The server never accepts a client score
 * or answer key, and only the authenticated owner may update an active attempt.
 */
function saveEnglishFinalExamResponses_(data) {
  const user=auth_(data), attemptId=String(data.attemptId||"").trim();
  const responses=data.responses;
  if(user.role!=="student" || !attemptId || !responses || typeof responses!=="object" || Array.isArray(responses)) {
    throw new Error("Некорректные данные для сохранения ответов.");
  }
  const serialized=JSON.stringify(responses);
  if(!serialized || serialized.length>45000) throw new Error("Ответы пусты или превышают допустимый размер.");
  const lock=LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet=ensureSheet_("EnglishExamAttempts"), found=englishFinalAttemptRow_(sheet,attemptId);
    if(!found) throw new Error("Попытка экзамена не найдена.");
    const row=found.values,m=found.map;
    if(email_(row[m.StudentEmail])!==user.email) throw new Error("Эта попытка не принадлежит текущему аккаунту.");
    if(String(row[m.Status])!=="in_progress") throw new Error("Ответы нельзя изменить: попытка уже закрыта.");
    if(new Date(row[m.DeadlineAt]).getTime()<=Date.now()) {
      updateMappedRecord_(sheet,found.row,{Status:"expired",UpdatedAt:new Date().toISOString()});
      throw new Error("Время итогового экзамена истекло.");
    }
    const snapshot=JSON.parse(String(row[m.AttemptJSON]||"{}"));
    const tasks=snapshot.tasks||[];
    const allowed={};
    tasks.forEach(function(task,index) {
      const id=String(task.id||task.questionId||index);
      allowed[id]=true;
    });
    Object.keys(responses).forEach(function(id) {
      if(!allowed[id]) throw new Error("Получен ответ на неизвестное задание: "+id);
    });
    const now=new Date().toISOString();
    updateMappedRecord_(sheet,found.row,{ResponsesJSON:serialized,UpdatedAt:now});
    SpreadsheetApp.flush();
    return {success:true,attemptId:attemptId,savedAt:now,responseCount:Object.keys(responses).length};
  } finally { lock.releaseLock(); }
}


/**
 * Submit an English final exam. Objective answers are graded only against the
 * private server snapshot. Free-response items are retained for teacher review.
 *
 * Supported task types:
 * single_choice: correctIndex (number), response number
 * multiple_choice: correctIndices (number[]), response number[]
 * ordering: correctOrder (array), response array
 * short_text: acceptedAnswers (string[]), response string (normalized exact match)
 * written: response string, manual teacher review
 */
function submitEnglishFinalExam_(data) {
  const user=auth_(data), attemptId=String(data.attemptId||"").trim();
  if(user.role!=="student" || !attemptId) throw new Error("Нет доступа к отправке итогового экзамена.");
  const lock=LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet=ensureSheet_("EnglishExamAttempts"), found=englishFinalAttemptRow_(sheet,attemptId);
    if(!found) throw new Error("Попытка экзамена не найдена.");
    const row=found.values,m=found.map;
    if(email_(row[m.StudentEmail])!==user.email) throw new Error("Эта попытка не принадлежит текущему аккаунту.");
    if(String(row[m.Status])!=="in_progress") {
      if(String(row[m.Status])==="submitted" || String(row[m.Status])==="pending_review") {
        const priorResult=JSON.parse(String(row[m.ResultJSON]||"{}"));
        if(String(row[m.Status])==="submitted" && priorResult.status==="graded") upsertEnglishFinalExamJournal_(row,m,priorResult,priorResult.gradedBy||"");
        return {success:true,alreadySubmitted:true,result:priorResult};
      }
      throw new Error("Эта попытка уже закрыта.");
    }
    const now=Date.now(), deadline=new Date(row[m.DeadlineAt]).getTime();
    if(now>deadline) {
      updateMappedRecord_(sheet,found.row,{Status:"expired",UpdatedAt:new Date(now).toISOString()});
      throw new Error("Время итогового экзамена истекло.");
    }
    const snapshot=JSON.parse(String(row[m.AttemptJSON]||"{}")), tasks=snapshot.tasks||[];
    let responses={};
    try { responses=JSON.parse(String(row[m.ResponsesJSON]||"{}")); } catch(e) { throw new Error("Не удалось прочитать сохранённые ответы."); }
    if(data.responses && typeof data.responses==="object" && !Array.isArray(data.responses)) {
      Object.keys(data.responses).forEach(function(id){responses[id]=data.responses[id];});
    }
    const taskIds={}, review=[];
    let score=0,maxScore=0;
    function norm(v){return String(v==null?"":v).trim().toLowerCase().replace(/\s+/g," ");}
    tasks.forEach(function(task,index) {
      const id=String(task.id||task.questionId||index);
      if(taskIds[id]) throw new Error("В варианте обнаружены повторяющиеся ID заданий.");
      taskIds[id]=true;
      const type=String(task.type||task.taskType||"single_choice").toLowerCase();
      const answer=responses[id];
      const points=Math.max(0,Number(task.points)||1);
      if(type==="written" || type==="writing" || type==="essay" || type==="free_response") {
        maxScore+=points;
        review.push({taskId:id,points:points,response:String(answer==null?"":answer).slice(0,10000)});
        return;
      }
      maxScore+=points;
      let correct=false;
      if(type==="single_choice") {
        const canonicalAnswer=englishFinalExamCanonicalOptionIndex_(snapshot,id,answer);
        correct=canonicalAnswer>=0 && Number.isInteger(Number(task.correctIndex)) && canonicalAnswer===Number(task.correctIndex);
      } else if(type==="multiple_choice") {
        const expected=task.correctIndices;
        const canonicalAnswers=Array.isArray(answer)?answer.map(function(v){return englishFinalExamCanonicalOptionIndex_(snapshot,id,v);}):[];
        correct=Array.isArray(answer)&&Array.isArray(expected)&&answer.length===expected.length&&
          canonicalAnswers.every(function(v){return Number.isInteger(v)&&v>=0;})&&
          canonicalAnswers.slice().sort(function(a,b){return a-b;}).every(function(v,i){return v===expected.map(Number).sort(function(a,b){return a-b;})[i];});
      } else if(type==="ordering") {
        correct=Array.isArray(answer)&&Array.isArray(task.correctOrder)&&answer.length===task.correctOrder.length&&
          answer.every(function(v,i){return String(v)===String(task.correctOrder[i]);});
      } else if(type==="short_text") {
        correct=Array.isArray(task.acceptedAnswers)&&task.acceptedAnswers.some(function(v){return norm(v)===norm(answer);});
      } else {
        throw new Error("Неподдерживаемый тип задания '"+type+"' (ID "+id+"). Отправка остановлена, оценка не выставлена.");
      }
      if(correct) score+=points;
    });
    Object.keys(responses).forEach(function(id){if(!taskIds[id]) throw new Error("Ответ содержит неизвестное задание: "+id);});
    const manualMax=review.reduce(function(sum,item){return sum+item.points;},0);
    const result={objectiveScore:score,objectiveMax:maxScore-manualMax,totalMax:maxScore,
      manualReview:review.length>0,manualItems:review.map(function(item){return {taskId:item.taskId,points:item.points};}),
      status:review.length?"pending_review":"graded",percent:review.length?null:(maxScore?Math.round(score/maxScore*100):0)};
    const status=review.length?"pending_review":"submitted";
    const timestamp=new Date().toISOString();
    updateMappedRecord_(sheet,found.row,{ResponsesJSON:JSON.stringify(responses),ResultJSON:JSON.stringify(result),
      Status:status,SubmittedAt:timestamp,UpdatedAt:timestamp});
    SpreadsheetApp.flush();
    if(status==="submitted") upsertEnglishFinalExamJournal_(row,m,result,"");
    appendAttemptAudit_({EventType:"final_exam_submitted",ActorEmail:user.email,StudentEmail:user.email,
      StudentName:user.name,Group:user.group,CourseId:String(row[m.CourseId]),TestId:String(row[m.ExamId]),
      TestTitle:"Итоговый экзамен",Score:score,MaxScore:maxScore});
    return {success:true,attemptId:attemptId,status:status,result:result};
  } finally { lock.releaseLock(); }
}



/** Idempotently publish a completed English final exam into the common student Results journal. */
function upsertEnglishFinalExamJournal_(attemptRow, attemptMap, result, reviewerEmail) {
  const email=email_(attemptRow[attemptMap.StudentEmail]),courseId=String(attemptRow[attemptMap.CourseId]||"");
  const testId=String(attemptRow[attemptMap.ExamId]||"");
  const courseNo=(testId.match(/_c(\d+)_s/)||[])[1]||"";
  const semester=(testId.match(/_s(\d+)$/)||[])[1]||"";
  const title="Итоговый экзамен по английскому · курс "+courseNo+", семестр "+semester;
  const score=Number(result.totalScore==null?result.objectiveScore:result.totalScore)||0;
  const maxScore=Number(result.totalMax==null?result.objectiveMax:result.totalMax)||0;
  const percent=maxScore?Math.max(0,Math.min(100,Math.round(score/maxScore*100))):0;
  const grade=gradeFromPercent_(percent),now=new Date().toISOString();
  const started=new Date(attemptRow[attemptMap.StartedAt]).getTime();
  const finished=new Date(attemptRow[attemptMap.SubmittedAt]||now).getTime();
  const record={Email:email,Name:String(attemptRow[attemptMap.StudentName]||""),Group:String(attemptRow[attemptMap.Group]||""),
    TestId:testId,TestTitle:title,Grade:grade,Score:score,MaxScore:maxScore,Percent:percent,
    TimeSpent:Number.isFinite(started)&&Number.isFinite(finished)?Math.max(0,Math.round((finished-started)/1000)):0,
    Attempts:1,FinishedAt:attemptRow[attemptMap.SubmittedAt]||now,CourseId:courseId,
    Submission:"Итоговый экзамен · вариант "+String(attemptRow[attemptMap.VariantId]||""),
    Feedback:Object.keys(result.manualGrades||{}).map(function(id){const item=result.manualGrades[id]||{};return "Задание "+id+": "+String(item.feedback||"");}).filter(Boolean).join("\n").slice(0,4000),
    ReviewedBy:reviewerEmail||"",ReviewedAt:reviewerEmail?now:""};
  const sh=results_(),last=sh.getLastRow();
  if(last>1){
    const rows=sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
    let existing=-1;
    rows.forEach(function(row,index){if(email_(row[0])===email&&String(row[3])===testId&&sameCourseId_(row[12]||courseId,courseId))existing=index+2;});
    if(existing>0){updateMappedRecord_(sh,existing,record);return;}
  }
  appendMappedRecord_(sh,record);
}

/** List pending written parts for the authenticated teacher's assigned courses. */
function getEnglishFinalExamReviews_(data) {
  const teacher=auth_(data);
  if(teacher.role!=="admin" && teacher.role!=="teacher") throw new Error("Просмотр письменных экзаменационных работ доступен преподавателю.");
  const sheet=ensureSheet_("EnglishExamAttempts"), last=sheet.getLastRow();
  if(last<2) return {success:true,items:[]};
  const map=headerMap_(sheet), rows=sheet.getRange(2,1,last-1,sheet.getLastColumn()).getValues(), items=[];
  rows.forEach(function(row,index) {
    if(String(row[map.Status])!=="pending_review") return;
    const courseId=String(row[map.CourseId]||"");
    if(teacher.role!=="admin" && !hasCourseAccess_(teacher,courseId)) return;
    let snapshot={},responses={},result={};
    try {snapshot=JSON.parse(String(row[map.AttemptJSON]||"{}"));} catch(e) {return;}
    try {responses=JSON.parse(String(row[map.ResponsesJSON]||"{}"));} catch(e) {responses={};}
    try {result=JSON.parse(String(row[map.ResultJSON]||"{}"));} catch(e) {result={};}
    const manualIds=(result.manualItems||[]).map(function(item){return String(item.taskId);});
    const tasks=[];(snapshot.tasks||[]).forEach(function(task,i){if(manualIds.indexOf(String(task.id||task.questionId||i))!==-1)tasks.push({task:task,index:i});});
    items.push({attemptId:String(row[map.AttemptId]),studentEmail:String(row[map.StudentEmail]),
      studentName:String(row[map.StudentName]||""),group:String(row[map.Group]||""),courseId:courseId,
      examId:String(row[map.ExamId]),variantId:String(row[map.VariantId]),submittedAt:row[map.SubmittedAt],
      tasks:tasks.map(function(entry){const task=entry.task,id=String(task.id||task.questionId||entry.index);return {id:id,prompt:task.prompt||task.question||task.q||task.text||"",type:task.type||task.taskType||"written",points:Number(task.points)||1,rubric:task.rubric||task.criteria||""};}),
      responses:responses,result:{objectiveScore:Number(result.objectiveScore)||0,objectiveMax:Number(result.objectiveMax)||0,totalMax:Number(result.totalMax)||0}});
  });
  return {success:true,items:items};
}

/** Grade written tasks once; final grade is calculated by the server. */
function gradeEnglishFinalExamWritten_(data) {
  const teacher=auth_(data), attemptId=String(data.attemptId||"").trim(), grades=data.grades;
  if((teacher.role!=="admin"&&teacher.role!=="teacher")||!attemptId||!grades||typeof grades!=="object"||Array.isArray(grades)) {
    throw new Error("Некорректные данные проверки письменной части.");
  }
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const sheet=ensureSheet_("EnglishExamAttempts"),found=englishFinalAttemptRow_(sheet,attemptId);
    if(!found) throw new Error("Экзаменационная попытка не найдена.");
    const row=found.values,m=found.map,courseId=String(row[m.CourseId]||"");
    if(teacher.role!=="admin"&&!hasCourseAccess_(teacher,courseId)) throw new Error("Нет доступа к проверке этой дисциплины.");
    if(String(row[m.Status])==="submitted") {
      const already=JSON.parse(String(row[m.ResultJSON]||"{}"));
      if(already.status==="graded" && already.manualGrades){upsertEnglishFinalExamJournal_(row,m,already,already.gradedBy||teacher.email);return {success:true,attemptId:attemptId,result:already,alreadyGraded:true};}
      throw new Error("Эта работа уже проверена или не ожидает проверки.");
    }
    if(String(row[m.Status])!=="pending_review") throw new Error("Эта работа уже проверена или не ожидает проверки.");
    const snapshot=JSON.parse(String(row[m.AttemptJSON]||"{}")),result=JSON.parse(String(row[m.ResultJSON]||"{}"));
    const manualItems=result.manualItems||[],known={};
    manualItems.forEach(function(item){known[String(item.taskId)]=Number(item.points)||0;});
    const gradeIds=Object.keys(grades);
    if(gradeIds.length!==manualItems.length||gradeIds.some(function(id){return known[id]===undefined;})) {
      throw new Error("Нужно выставить баллы по каждому письменному заданию этой работы.");
    }
    let manualScore=0;
    const details={};
    gradeIds.forEach(function(id) {
      const entry=grades[id],score=Number(entry&&typeof entry==="object"?entry.score:entry);
      if(!Number.isFinite(score)||score<0||score>known[id]) throw new Error("Недопустимое количество баллов за задание "+id+".");
      manualScore+=score;
      details[id]={score:score,feedback:String(entry&&entry.feedback||"").slice(0,3000)};
    });
    const objectiveScore=Number(result.objectiveScore)||0,totalMax=Number(result.totalMax)||0;
    const totalScore=objectiveScore+manualScore,percent=totalMax?Math.round(totalScore/totalMax*100):0;
    const finalResult={objectiveScore:objectiveScore,objectiveMax:Number(result.objectiveMax)||0,
      manualScore:manualScore,manualMax:manualItems.reduce(function(sum,item){return sum+(Number(item.points)||0);},0),
      totalScore:totalScore,totalMax:totalMax,percent:percent,grade:gradeFromPercent_(percent),
      manualReview:false,manualGrades:details,status:"graded",gradedAt:new Date().toISOString(),gradedBy:teacher.email};
    const timestamp=new Date().toISOString();
    updateMappedRecord_(sheet,found.row,{Status:"submitted",ResultJSON:JSON.stringify(finalResult),UpdatedAt:timestamp});
    SpreadsheetApp.flush();
    upsertEnglishFinalExamJournal_(row,m,finalResult,teacher.email);
    appendAttemptAudit_({EventType:"final_exam_written_graded",ActorEmail:teacher.email,StudentEmail:String(row[m.StudentEmail]),
      StudentName:String(row[m.StudentName]||""),Group:String(row[m.Group]||""),CourseId:courseId,
      TestId:String(row[m.ExamId]),TestTitle:"Итоговый экзамен",Score:totalScore,MaxScore:totalMax,Grade:finalResult.grade});
    return {success:true,attemptId:attemptId,result:finalResult};
  } finally {lock.releaseLock();}
}

function englishSemesterBank_() { return ensureSheet_("EnglishSemesterBank"); }

function validateEnglishSemesterTests_(tests, track) {
  const normalizedTrack = String(track || "").toLowerCase();
  if (["basic", "technical"].indexOf(normalizedTrack) < 0) {
    throw new Error("Не указано направление семестровых контрольных.");
  }
  const expectedCount = normalizedTrack === "basic" ? 4 : 6;
  if (!Array.isArray(tests) || tests.length !== expectedCount) {
    throw new Error("Для направления " + (normalizedTrack === "basic" ? "Basic" : "Technical") +
      " требуется ровно " + expectedCount + " семестровых контрольных.");
  }
  const prefix = normalizedTrack === "basic" ? "b_" : "t_";
  const firstYear = normalizedTrack === "basic" ? 1 : 3;
  const seenIds = {};
  const seenQuestions = {};
  let questionCount = 0;
  tests.forEach(function(test, index) {
    const expectedYear = firstYear + Math.floor(index / 2);
    const expectedSemester = index % 2 + 1;
    const duration = Number(test && test.time == null ? 45 : test && test.time);
    if (!test || !test.id || String(test.id).indexOf(prefix) !== 0 ||
        seenIds[String(test.id)] || Number(test.year) !== expectedYear ||
        Number(test.semester) !== expectedSemester ||
        !Array.isArray(test.questions) || test.questions.length !== 20 ||
        !Number.isInteger(duration) || duration < 1 || duration > 180) {
      throw new Error("Контрольная №" + (index + 1) + " должна соответствовать своему курсу/семестру и содержать ровно 20 вопросов с уникальным ID.");
    }
    seenIds[String(test.id)] = true;
    test.questions.forEach(function(q, qi) {
      const questionText = String(q && q.q || "").trim();
      if (!q || !questionText || !Array.isArray(q.options) || q.options.length < 2) {
        throw new Error("Некорректный вопрос " + (qi + 1) + " в контрольной №" + (index + 1) + ".");
      }
      const questionKey = questionText.toLowerCase().replace(/\s+/g, " ").trim();
      if (seenQuestions[questionKey]) {
        throw new Error("Повторяющийся вопрос " + (qi + 1) + " в контрольной №" + (index + 1) + ".");
      }
      seenQuestions[questionKey] = true;
      const optionKeys = q.options.map(function(option) { return String(option == null ? "" : option).trim().toLowerCase(); });
      if (optionKeys.some(function(option) { return !option; }) ||
          optionKeys.some(function(option, optionIndex) { return optionKeys.indexOf(option) !== optionIndex; })) {
        throw new Error("Пустые или повторяющиеся варианты ответа в вопросе " + (qi + 1) + " контрольной №" + (index + 1) + ".");
      }
      const correct = Number(q.correct);
      if (!Number.isInteger(correct) || correct < 0 || correct >= q.options.length) {
        throw new Error("Некорректный ключ ответа в контрольной №" + (index + 1) + ", вопрос " + (qi + 1) + ".");
      }
      questionCount++;
    });
  });
  return questionCount;
}

function englishSemesterBankFingerprint_(tests) {
  return JSON.stringify((tests || []).map(function(test) {
    return {
      year: Number(test.year),
      semester: Number(test.semester),
      questions: (test.questions || []).map(function(question) {
        return {
          q: String(question.q || "").trim().toLowerCase().replace(/\s+/g, " "),
          options: (question.options || []).map(function(option) {
            return String(option == null ? "" : option).trim().toLowerCase();
          })
        };
      })
    };
  }));
}

function englishSemesterBankOverlap_(leftTests, rightTests) {
  const known = {};
  (leftTests || []).forEach(function(test) {
    (test.questions || []).forEach(function(question) {
      const stem = String(question.q || "").toLowerCase().replace(/\s+/g, " ").trim();
      if (stem.split(" ").length >= 6) known[stem] = true;
    });
  });
  const overlaps = [];
  (rightTests || []).forEach(function(test) {
    (test.questions || []).forEach(function(question) {
      const stem = String(question.q || "").toLowerCase().replace(/\s+/g, " ").trim();
      if (stem.split(" ").length >= 6 && known[stem]) overlaps.push(stem);
    });
  });
  return overlaps;
}

function importEnglishSemesterTests_(data) {
  const actor = auth_(data);
  if (actor.role !== "admin" && actor.role !== "teacher") throw new Error("Импорт доступен только преподавателю.");
  const track = String(data.track || "").toLowerCase();
  if (["basic", "technical"].indexOf(track) < 0) throw new Error("Неизвестное направление английского языка.");
  if (actor.role === "teacher" && !hasCourseAccess_(actor, track === "basic" ? "ENB" : "ENT") && !hasCourseAccess_(actor, "EN")) {
    throw new Error("Нет доступа к импорту этого направления.");
  }
  const tests = data.tests;
  const questionCount = validateEnglishSemesterTests_(tests, track);
  const json = JSON.stringify(tests);
  if (json.length > 450000) throw new Error("Размер набора превышает 450 КБ.");
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = englishSemesterBank_();
    const values = sh.getDataRange().getValues(), map = headerMap_(sh);
    const otherTrack = track === "basic" ? "technical" : "basic";
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][map.Track] || "") !== otherTrack ||
          String(values[i][map.Active] || "").toUpperCase() !== "TRUE") continue;
      const otherTests = JSON.parse(String(values[i][map.TestsJSON] || "[]"));
      if (englishSemesterBankFingerprint_(tests) === englishSemesterBankFingerprint_(otherTests)) {
        throw new Error("Наборы Basic и Technical совпадают. Для Technical требуется самостоятельный комплект вопросов.");
      }
      const overlaps = englishSemesterBankOverlap_(tests, otherTests);
      if (overlaps.length) {
        throw new Error("В наборах Basic и Technical обнаружены одинаковые содержательные вопросы (" + overlaps.length + "). Уберите повторы до импорта.");
      }
    }
    let rowNo = 0;
    for (let i = 1; i < values.length; i++) if (String(values[i][map.Track] || "") === track) { rowNo = i + 1; break; }
    const record = {Track:track, TestsJSON:json, Active:"TRUE", UpdatedAt:new Date().toISOString(), UpdatedBy:actor.email};
    if (rowNo) updateMappedRecord_(sh, rowNo, record); else appendMappedRecord_(sh, record);
    return {success:true, track:track, tests:tests.length, questions:questionCount, bytes:json.length, updatedAt:record.UpdatedAt};
  } finally { lock.releaseLock(); }
}

function sanitizeEnglishSemesterTests_(tests) {
  // The student catalogue is an explicit public projection, not a recursive
  // copy of teacher-authored bank metadata. Never forward unknown test fields.
  return (tests || []).map(function(test) {
    const safe = {
      id:String(test && test.id || ""),
      title:String(test && test.title || ""),
      subtitle:String(test && test.subtitle || ""),
      year:Number(test && test.year) || 0,
      semester:Number(test && test.semester) || 0,
      time:Math.max(1, Number(test && test.time) || 45),
      questions:(test && Array.isArray(test.questions) ? test.questions : []).map(function(question) {
        return {
          q:String(question && question.q || ""),
          options:question && Array.isArray(question.options) ? question.options.map(function(option) {
            return String(option == null ? "" : option);
          }) : []
        };
      })
    };
    return safe;
  });
}

/**
 * Возвращает детерминированный порядок исходных индексов вариантов ответа
 * для конкретного студента, контрольной, попытки и вопроса.
 * Ключ не передаётся клиенту; сервер повторно вычисляет тот же порядок при проверке.
 */
function englishSemesterOptionOrder_(email, testId, attemptNo, questionIndex, optionCount) {
  const seedText = [String(email || "").toLowerCase(), String(testId || ""),
    String(attemptNo || 1), String(questionIndex || 0)].join("|");
  let seed = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    seed ^= seedText.charCodeAt(i);
    seed = Math.imul(seed, 16777619) >>> 0;
  }
  if (!seed) seed = 0x6d2b79f5;
  function nextRandom() {
    seed ^= seed << 13; seed >>>= 0;
    seed ^= seed >>> 17; seed >>>= 0;
    seed ^= seed << 5; seed >>>= 0;
    return seed / 4294967296;
  }
  const order = Array.from({length:Math.max(0, Number(optionCount) || 0)}, function(_, index) { return index; });
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom() * (i + 1));
    const value = order[i]; order[i] = order[j]; order[j] = value;
  }
  if (order.length > 1 && order.every(function(value, index) { return value === index; })) order.push(order.shift());
  return order;
}

function getEnglishSemesterTests_(data) {
  const user = auth_(data), track = String(data.track || "").toLowerCase();
  if (["student","teacher","admin"].indexOf(user.role) < 0 || ["basic","technical"].indexOf(track) < 0) {
    throw new Error("Нет доступа к семестровым контрольным.");
  }
  const courseId = track === "basic" ? "ENB" : "ENT";
  if (!hasCourseAccess_(user, courseId) && !hasCourseAccess_(user, "EN")) {
    throw new Error("Эта дисциплина не назначена вашему аккаунту.");
  }
  const sh = englishSemesterBank_(), values = sh.getDataRange().getValues(), map = headerMap_(sh);
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][map.Track] || "") !== track || String(values[i][map.Active] || "").toUpperCase() !== "TRUE") continue;
    const tests = JSON.parse(String(values[i][map.TestsJSON] || "[]"));
    const questionCount = (tests || []).reduce(function(sum, test) { return sum + ((test.questions || []).length); }, 0);
    const safeTests = sanitizeEnglishSemesterTests_(tests);
    if (user.role === "student") {
      const rows = resultAttemptRows_();
      safeTests.forEach(function(safeTest) {
        const testKey = "english_semester_" + track + "_" + String(safeTest.id || "");
        const prior = rows.filter(function(row) {
          return email_(row[0]) === user.email && String(row[3] || "") === testKey &&
            sameCourseId_(row[12] || courseId, courseId);
        }).length;
        const attemptNo = prior + 1;
        safeTest.attemptNo = attemptNo;
        safeTest.questions.forEach(function(question, questionIndex) {
          const originalOptions = question.options.slice();
          const order = englishSemesterOptionOrder_(user.email, safeTest.id, attemptNo, questionIndex, originalOptions.length);
          question.options = order.map(function(originalIndex) { return originalOptions[originalIndex]; });
        });
      });
    }
    return {success:true, track:track, tests:safeTests, testCount:tests.length, questionCount:questionCount};
  }
  return {success:false, error:"Семестровые контрольные ещё не импортированы преподавателем."};
}


function englishSemesterAttemptCacheKey_(email, testKey, attemptNo) {
  const raw = String(email || "").toLowerCase() + "|" + String(testKey || "") + "|" + String(attemptNo || "");
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw);
  return "englishSemesterAttempt:" + Utilities.base64EncodeWebSafe(digest).replace(/=+$/g, "");
}

/**
 * Создаёт серверную попытку в момент нажатия «Открыть контрольную»,
 * а не при загрузке каталога. Повторный запрос возвращает ту же активную попытку.
 */
function startEnglishSemesterTest_(data) {
  const user = auth_(data), track = String(data.track || "").toLowerCase();
  const testId = String(data.testId || "").trim();
  if (user.role !== "student" || ["basic", "technical"].indexOf(track) < 0 || !testId) {
    throw new Error("Нет доступа к запуску семестровой контрольной.");
  }
  const courseId = track === "basic" ? "ENB" : "ENT";
  if (!hasCourseAccess_(user, courseId) && !hasCourseAccess_(user, "EN")) {
    throw new Error("Эта дисциплина не назначена вашему аккаунту.");
  }
  const sh = englishSemesterBank_(), values = sh.getDataRange().getValues(), map = headerMap_(sh);
  let tests = null;
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][map.Track] || "") === track &&
        String(values[i][map.Active] || "").toUpperCase() === "TRUE") {
      tests = JSON.parse(String(values[i][map.TestsJSON] || "[]"));
      break;
    }
  }
  const test = (tests || []).filter(function(item) { return String(item.id || "") === testId; })[0];
  if (!test || !Array.isArray(test.questions) || test.questions.length !== 20) {
    throw new Error("Контрольная не найдена или имеет неверный формат.");
  }
  const testKey = "english_semester_" + track + "_" + testId;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const rows = resultAttemptRows_();
    const prior = rows.filter(function(row) {
      return email_(row[0]) === user.email && String(row[3] || "") === testKey &&
        sameCourseId_(row[12] || courseId, courseId);
    }).length;
    const raw = settingValue_("testAttempts:" + user.email + ":" + courseId + ":" + testKey);
    const limit = raw === "" ? 1 : 1 + Math.max(0, Number(raw) || 0);
    if (prior >= limit) throw new Error("Контрольная уже завершена. Для повторного прохождения обратитесь к преподавателю.");
    const attemptNo = prior + 1;
    if (Number(data.attemptNo) !== attemptNo || !Number.isInteger(Number(data.attemptNo))) {
      throw new Error("Номер попытки изменился. Обновите список контрольных.");
    }
    const attemptKey = englishSemesterAttemptCacheKey_(user.email, testKey, attemptNo);
    const cache = CacheService.getScriptCache();
    let attempt = null;
    const rawAttempt = cache.get(attemptKey);
    if (rawAttempt) {
      try { attempt = JSON.parse(rawAttempt); } catch (e) { attempt = null; }
    }
    if (attempt && attempt.status === "expired") {
      throw new Error("Время контрольной истекло. Обратитесь к преподавателю для новой попытки.");
    }
    if (attempt && Number(attempt.startedAt)) {
      const elapsed = Math.max(0, Math.floor((Date.now() - Number(attempt.startedAt)) / 1000));
      const allowed = Math.max(1, Number(test.time) || 45) * 60;
      if (elapsed > allowed + 300) {
        attempt.status = "expired";
        cache.put(attemptKey, JSON.stringify(attempt), 21600);
        throw new Error("Время контрольной истекло. Обратитесь к преподавателю для новой попытки.");
      }
    }
    if (!attempt || !attempt.attemptId || !Number(attempt.startedAt)) {
      attempt = {attemptId:Utilities.getUuid().replace(/-/g, ""), startedAt:Date.now()};
      cache.put(attemptKey, JSON.stringify(attempt), 21600);
    }
    return {success:true, attemptId:attempt.attemptId, attemptNo:attemptNo,
      startedAt:attempt.startedAt, timeLimit:Math.max(1, Number(test.time) || 45) * 60};
  } finally {
    lock.releaseLock();
  }
}

/**
 * Серверная проверка семестровой контрольной. Правильные ответы читаются
 * только из закрытого EnglishSemesterBank; клиент передаёт лишь индексы ответов.
 */
function submitEnglishSemesterTest_(data) {
  const user = auth_(data);
  const track = String(data.track || "").toLowerCase();
  const testId = String(data.testId || "").trim();
  const answers = Array.isArray(data.answers) ? data.answers : [];
  if (user.role !== "student" || ["basic", "technical"].indexOf(track) < 0 || !testId) {
    throw new Error("Нет доступа к семестровой контрольной.");
  }
  const courseId = track === "basic" ? "ENB" : "ENT";
  if (!hasCourseAccess_(user, courseId) && !hasCourseAccess_(user, "EN")) {
    throw new Error("Эта дисциплина не назначена вашему аккаунту.");
  }
  const sh = englishSemesterBank_(), values = sh.getDataRange().getValues(), map = headerMap_(sh);
  let tests = null;
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][map.Track] || "") === track &&
        String(values[i][map.Active] || "").toUpperCase() === "TRUE") {
      tests = JSON.parse(String(values[i][map.TestsJSON] || "[]"));
      break;
    }
  }
  if (!tests) throw new Error("Семестровые контрольные ещё не импортированы.");
  const test = tests.filter(function(item) { return String(item.id || "") === testId; })[0];
  if (!test || !Array.isArray(test.questions) || test.questions.length !== 20) {
    throw new Error("Контрольная не найдена или имеет неверный формат.");
  }
  if (answers.length !== test.questions.length) {
    throw new Error("Количество ответов не совпадает с количеством вопросов.");
  }
  const testKey = "english_semester_" + track + "_" + testId;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const results = results_(), rows = resultAttemptRows_();
    const prior = rows.filter(function(row) {
      return email_(row[0]) === user.email && String(row[3] || "") === testKey &&
        sameCourseId_(row[12] || courseId, courseId);
    }).length;
    const raw = settingValue_("testAttempts:" + user.email + ":" + courseId + ":" + testKey);
    const limit = raw === "" ? 1 : 1 + Math.max(0, Number(raw) || 0);
    if (prior >= limit) {
      throw new Error("Контрольная уже завершена. Для повторного прохождения обратитесь к преподавателю.");
    }
    const attemptNo = prior + 1;
    const requestedAttemptNo = Number(data.attemptNo);
    if (!Number.isInteger(requestedAttemptNo) || requestedAttemptNo !== attemptNo) {
      throw new Error("Номер попытки изменился. Обновите список контрольных и откройте работу заново.");
    }
    const attemptId = String(data.attemptId || "").trim();
    const attemptKey = englishSemesterAttemptCacheKey_(user.email, testKey, attemptNo);
    const attemptCache = CacheService.getScriptCache();
    const attemptRaw = attemptCache.get(attemptKey);
    if (!attemptId || !attemptRaw) throw new Error("Серверная попытка не найдена или истекла. Обновите список контрольных.");
    let serverAttempt;
    try { serverAttempt = JSON.parse(attemptRaw); } catch (e) { throw new Error("Не удалось проверить серверную попытку."); }
    if (serverAttempt.attemptId !== attemptId || !Number(serverAttempt.startedAt)) {
      throw new Error("Эта попытка не принадлежит текущей контрольной. Откройте работу заново.");
    }
    const elapsedSeconds = Math.max(0, Math.floor((Date.now() - Number(serverAttempt.startedAt)) / 1000));
    const allowedSeconds = Math.max(1, Number(test.time) || 45) * 60;
    if (elapsedSeconds > allowedSeconds + 300) {
      serverAttempt.status = "expired";
      attemptCache.put(attemptKey, JSON.stringify(serverAttempt), 21600);
      throw new Error("Время контрольной истекло. Обратитесь к преподавателю для новой попытки.");
    }
    const canonicalAnswers = answers.map(function(answer, index) {
      const optionCount = (test.questions[index].options || []).length;
      if (!Number.isInteger(answer) || answer < 0 || answer >= optionCount) return -1;
      const order = englishSemesterOptionOrder_(user.email, testId, attemptNo, index, optionCount);
      return Number.isInteger(order[answer]) ? order[answer] : -1;
    });
    const score = test.questions.reduce(function(total, question, index) {
      return total + (canonicalAnswers[index] === Number(question.correct) ? 1 : 0);
    }, 0);
    const policy = proctorPenalty_(user.email, courseId, testKey, attemptNo);
    const rawPercent = Math.round(score / test.questions.length * 100);
    const percent = Math.max(0, rawPercent - policy.penaltyPoints);
    const grade = gradeFromPercent_(percent);
    const title = String(test.title || "Контрольная работа") + " — " + String(test.subtitle || track.toUpperCase());
    appendMappedRecord_(results, {
      Email:user.email, Name:user.name, Group:user.group, TestId:testKey, TestTitle:title,
      Grade:grade, Score:score, MaxScore:test.questions.length, Percent:percent,
      TimeSpent:Math.min(elapsedSeconds, allowedSeconds), Attempts:attemptNo,
      FinishedAt:new Date().toISOString(), CourseId:courseId,
      Submission:JSON.stringify({answers:canonicalAnswers}).slice(0,10000),
      PenaltyPoints:policy.penaltyPoints, ViolationCount:policy.violationCount
    });
    attemptCache.remove(attemptKey);
    appendAttemptAudit_({
      EventType:"attempt_submitted", ActorEmail:user.email, StudentEmail:user.email,
      StudentName:user.name, Group:user.group, CourseId:courseId, TestId:testKey,
      TestTitle:title, AttemptNo:attemptNo, Grade:grade, Score:score,
      MaxScore:test.questions.length, Percent:percent
    });
    return {
      success:true, testId:testKey, score:score, maxScore:test.questions.length,
      percent:percent, rawPercent:rawPercent, grade:grade, attempts:attemptNo,
      penaltyPoints:policy.penaltyPoints, violationCount:policy.violationCount
    };
  } finally {
    lock.releaseLock();
  }
}


/* ---------- Teacher-owned cloud storage connections ---------- */
function teacherCloudProviders_() {
  return {
    google: { name: "Google Drive", clientId: "GOOGLE_OAUTH_CLIENT_ID", clientSecret: "GOOGLE_OAUTH_CLIENT_SECRET", auth: "https://accounts.google.com/o/oauth2/v2/auth", token: "https://oauth2.googleapis.com/token", scope: "openid email https://www.googleapis.com/auth/drive.file" },
    yandex: { name: "Яндекс Диск", clientId: "YANDEX_OAUTH_CLIENT_ID", clientSecret: "YANDEX_OAUTH_CLIENT_SECRET", auth: "https://oauth.yandex.ru/authorize", token: "https://oauth.yandex.ru/token", scope: "cloud_api:disk.app_folder" },
    onedrive: { name: "OneDrive", clientId: "ONEDRIVE_OAUTH_CLIENT_ID", clientSecret: "ONEDRIVE_OAUTH_CLIENT_SECRET", auth: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize", token: "https://login.microsoftonline.com/common/oauth2/v2.0/token", scope: "offline_access User.Read Files.ReadWrite.AppFolder" },
    dropbox: { name: "Dropbox", clientId: "DROPBOX_OAUTH_CLIENT_ID", clientSecret: "DROPBOX_OAUTH_CLIENT_SECRET", auth: "https://www.dropbox.com/oauth2/authorize", token: "https://api.dropboxapi.com/oauth2/token", scope: "account_info.read files.content.read files.content.write" }
  };
}
function teacherCloudProvider_(value) {
  const key = String(value || "").toLowerCase();
  const providers = teacherCloudProviders_();
  if (!providers[key]) throw new Error("Неизвестное облачное хранилище.");
  return { key: key, config: providers[key] };
}
function teacherCloudTokenKey_(email, provider) {
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, email_(email) + "|" + provider, Utilities.Charset.UTF_8);
  return "TEACHER_CLOUD_TOKEN_" + bytesToHex_(digest);
}
function teacherCloudRedirectUri_() {
  const url = ScriptApp.getService().getUrl();
  if (!url) throw new Error("Сначала разверните Apps Script как веб-приложение.");
  // doGet dispatches OAuth callbacks by this action; providers must use this exact URI.
  return url + (url.indexOf("?") >= 0 ? "&" : "?") + "action=cloudOAuthCallback";
}
function teacherCloudApiError_(response, providerName) {
  const code = response.getResponseCode(), body = response.getContentText() || "";
  if (code < 200 || code >= 300) {
    let detail = body;
    try { const parsed = JSON.parse(body); detail = parsed.error_description || parsed.error && (parsed.error.message || parsed.error) || parsed.message || body; } catch (e) {}
    throw new Error(providerName + ": " + String(detail || ("HTTP " + code)).slice(0, 260));
  }
  return response;
}
function teacherCloudAccessToken_(email, providerKey) {
  const provider = teacherCloudProvider_(providerKey), cfg = provider.config, props = PropertiesService.getScriptProperties();
  const key = teacherCloudTokenKey_(email, provider.key), lock = LockService.getUserLock();
  lock.waitLock(10000);
  try {
    let token = null;
    try { token = JSON.parse(props.getProperty(key) || "null"); } catch (e) {}
    if (!token || !token.accessToken) throw new Error("Личное хранилище " + cfg.name + " не подключено. Подключите его в разделе «Мои хранилища».");
    if (Number(token.expiresAt || 0) > Date.now() + 120000) return String(token.accessToken);
    if (!token.refreshToken) throw new Error("Срок доступа к " + cfg.name + " истёк. Отключите и подключите хранилище заново.");
    const payload = { grant_type: "refresh_token", refresh_token: token.refreshToken, client_id: props.getProperty(cfg.clientId), client_secret: props.getProperty(cfg.clientSecret) };
    const response = UrlFetchApp.fetch(cfg.token, { method: "post", payload: payload, muteHttpExceptions: true });
    const body = JSON.parse(response.getContentText() || "{}");
    if (response.getResponseCode() < 200 || response.getResponseCode() >= 300 || !body.access_token) {
      throw new Error("Не удалось обновить доступ к " + cfg.name + ". Переподключите хранилище. " + String(body.error_description || body.error || response.getResponseCode()).slice(0, 180));
    }
    token.accessToken = String(body.access_token);
    token.refreshToken = String(body.refresh_token || token.refreshToken);
    token.tokenType = String(body.token_type || token.tokenType || "Bearer");
    token.expiresAt = Date.now() + Math.max(60, Number(body.expires_in || 3600)) * 1000;
    token.refreshedAt = new Date().toISOString();
    props.setProperty(key, JSON.stringify(token));
    return token.accessToken;
  } finally { lock.releaseLock(); }
}
function teacherCloudFetch_(providerKey, ownerEmail, url, options) {
  const provider = teacherCloudProvider_(providerKey), token = teacherCloudAccessToken_(ownerEmail, provider.key);
  const request = Object.assign({}, options || {});
  request.headers = Object.assign({}, request.headers || {}, { Authorization: "Bearer " + token });
  request.muteHttpExceptions = true;
  return teacherCloudApiError_(UrlFetchApp.fetch(url, request), provider.config.name);
}
function teacherCloudGoogleFolder_(ownerEmail) {
  const props = PropertiesService.getScriptProperties();
  const key = teacherCloudTokenKey_(ownerEmail, "google") + "_FOLDER";
  let folderId = String(props.getProperty(key) || "");
  if (folderId) {
    try {
      const check = teacherCloudFetch_("google", ownerEmail, "https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(folderId) + "?fields=id,mimeType,trashed", { method: "get" });
      const meta = JSON.parse(check.getContentText() || "{}");
      if (meta.id === folderId && meta.mimeType === "application/vnd.google-apps.folder" && !meta.trashed) return folderId;
    } catch (e) {}
    props.deleteProperty(key);
  }
  const created = teacherCloudFetch_("google", ownerEmail, "https://www.googleapis.com/drive/v3/files", {
    method: "post", contentType: "application/json",
    payload: JSON.stringify({ name: "Учебный портал", mimeType: "application/vnd.google-apps.folder" })
  });
  const folder = JSON.parse(created.getContentText() || "{}");
  if (!folder.id) throw new Error("Google Drive не создал папку «Учебный портал».");
  props.setProperty(key, String(folder.id));
  return String(folder.id);
}
function teacherCloudUploadFile_(providerKey, ownerEmail, bytes, mime, originalName) {
  const provider = teacherCloudProvider_(providerKey), key = provider.key;
  const ext = (String(originalName || "").match(/\.(pdf|doc|docx)$/i) || [])[0] || "";
  const readableName = String(originalName || "material").replace(/[\\/]/g, "_").replace(/[^\w.\-а-яА-ЯёЁ ]/g, "_").replace(/\s+/g, "_").slice(0, 72) || "material";
  const remoteName = "portal_" + Utilities.getUuid().replace(/-/g, "").slice(0, 10) + "_" + readableName;
  let remoteKey = "";
  if (key === "google") {
    const folderId = teacherCloudGoogleFolder_(ownerEmail);
    const created = teacherCloudFetch_(key, ownerEmail, "https://www.googleapis.com/drive/v3/files", {
      method: "post", contentType: "application/json",
      payload: JSON.stringify({ name: remoteName, mimeType: mime, parents: [folderId] })
    });
    const meta = JSON.parse(created.getContentText() || "{}");
    if (!meta.id) throw new Error("Google Drive не вернул идентификатор файла.");
    remoteKey = String(meta.id);
    try {
      teacherCloudFetch_(key, ownerEmail, "https://www.googleapis.com/upload/drive/v3/files/" + encodeURIComponent(remoteKey) + "?uploadType=media", {
        method: "patch", contentType: mime, payload: bytes
      });
    } catch (uploadError) {
      try { teacherCloudFetch_(key, ownerEmail, "https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(remoteKey), { method: "delete" }); } catch (cleanupError) {}
      throw uploadError;
    }
  } else if (key === "yandex") {
    remoteKey = "app:/" + remoteName;
    const link = teacherCloudFetch_(key, ownerEmail, "https://cloud-api.yandex.net/v1/disk/resources/upload?path=" + encodeURIComponent(remoteKey) + "&overwrite=false", { method: "get" });
    const href = String((JSON.parse(link.getContentText() || "{}")).href || "");
    if (!href) throw new Error("Яндекс Диск не выдал адрес загрузки файла.");
    teacherCloudApiError_(UrlFetchApp.fetch(href, { method: "put", payload: bytes, contentType: mime, muteHttpExceptions: true }), "Яндекс Диск");
  } else if (key === "onedrive") {
    const url = "https://graph.microsoft.com/v1.0/me/drive/special/approot:/" + encodeURIComponent(remoteName) + ":/content";
    const response = teacherCloudFetch_(key, ownerEmail, url, { method: "put", contentType: mime, payload: bytes });
    const item = JSON.parse(response.getContentText() || "{}");
    if (!item.id) throw new Error("OneDrive не вернул идентификатор файла.");
    remoteKey = String(item.id);
  } else if (key === "dropbox") {
    remoteKey = "/" + remoteName;
    const arg = JSON.stringify({ path: remoteKey, mode: "add", autorename: true, mute: true }).replace(/[\u007f-\uffff]/g, function(ch) { return "\\u" + ("0000" + ch.charCodeAt(0).toString(16)).slice(-4); });
    const response = teacherCloudFetch_(key, ownerEmail, "https://content.dropboxapi.com/2/files/upload", {
      method: "post", contentType: "application/octet-stream",
      headers: { "Dropbox-API-Arg": arg }, payload: bytes
    });
    const item = JSON.parse(response.getContentText() || "{}");
    remoteKey = String(item.path_display || item.path_lower || remoteKey);
  }
  if (!remoteKey) throw new Error("Облачный провайдер не подтвердил сохранение файла.");
  return "cloudfile:" + key + ":" + encodeURIComponent(remoteKey);
}
function teacherCloudDownloadFile_(providerKey, ownerEmail, encodedKey) {
  const key = teacherCloudProvider_(providerKey).key, remoteKey = decodeURIComponent(String(encodedKey || ""));
  if (!remoteKey) throw new Error("Не указан файл в облачном хранилище.");
  if (key === "google") return teacherCloudFetch_(key, ownerEmail, "https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(remoteKey) + "?alt=media", { method: "get" }).getBlob();
  if (key === "onedrive") return teacherCloudFetch_(key, ownerEmail, "https://graph.microsoft.com/v1.0/me/drive/items/" + encodeURIComponent(remoteKey) + "/content", { method: "get" }).getBlob();
  if (key === "yandex") {
    const link = teacherCloudFetch_(key, ownerEmail, "https://cloud-api.yandex.net/v1/disk/resources/download?path=" + encodeURIComponent(remoteKey), { method: "get" });
    const href = String((JSON.parse(link.getContentText() || "{}")).href || "");
    if (!href) throw new Error("Яндекс Диск не выдал адрес скачивания файла.");
    return teacherCloudApiError_(UrlFetchApp.fetch(href, { method: "get", muteHttpExceptions: true }), "Яндекс Диск").getBlob();
  }
  if (key === "dropbox") {
    const arg = JSON.stringify({ path: remoteKey }).replace(/[\u007f-\uffff]/g, function(ch) { return "\\u" + ("0000" + ch.charCodeAt(0).toString(16)).slice(-4); });
    return teacherCloudFetch_(key, ownerEmail, "https://content.dropboxapi.com/2/files/download", { method: "post", headers: { "Dropbox-API-Arg": arg } }).getBlob();
  }
  throw new Error("Неизвестный провайдер файла.");
}
function teacherCloudDeleteFile_(providerKey, ownerEmail, encodedKey) {
  const key = teacherCloudProvider_(providerKey).key, remoteKey = decodeURIComponent(String(encodedKey || ""));
  if (key === "google") return teacherCloudFetch_(key, ownerEmail, "https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(remoteKey), { method: "delete" });
  if (key === "onedrive") return teacherCloudFetch_(key, ownerEmail, "https://graph.microsoft.com/v1.0/me/drive/items/" + encodeURIComponent(remoteKey), { method: "delete" });
  if (key === "yandex") return teacherCloudFetch_(key, ownerEmail, "https://cloud-api.yandex.net/v1/disk/resources?path=" + encodeURIComponent(remoteKey), { method: "delete" });
  if (key === "dropbox") return teacherCloudFetch_(key, ownerEmail, "https://api.dropboxapi.com/2/files/delete_v2", { method: "post", contentType: "application/json", payload: JSON.stringify({ path: remoteKey }) });
}


/** Copy the signed-in student's submitted answer and attachments to their own connected app folder. */
function copyAssignmentAttachmentsToPersonalCloud_(data) {
  const student = auth_(data);
  if (student.role !== "student") throw new Error("Личную копию работы может сохранять только обучающийся.");
  const assignmentId = String(data.assignmentId || "").trim();
  const attachmentIds = Array.isArray(data.attachmentIds) ? data.attachmentIds.map(String).filter(Boolean) : [];
  if (!assignmentId || attachmentIds.length > 5 || new Set(attachmentIds).size !== attachmentIds.length) {
    throw new Error("Можно скопировать не более 5 вложений за один раз.");
  }
  const provider = teacherCloudProvider_(data.provider);
  const props = PropertiesService.getScriptProperties();
  const tokenRaw = props.getProperty(teacherCloudTokenKey_(student.email, provider.key));
  let token = null;
  try { token = tokenRaw ? JSON.parse(tokenRaw) : null; } catch (e) {}
  if (!token || !token.refreshToken) throw new Error("Выбранное облако не подключено к вашей учётной записи.");
  teacherCloudAccessToken_(student.email, provider.key);

  const assignments = assignments_(), assignmentRows = assignments.getDataRange().getValues(), ah = headerMap_(assignments);
  const assignment = assignmentRows.slice(1).find(function(row) { return String(row[ah.Id] || "") === assignmentId; });
  if (!assignment) throw new Error("Задание не найдено.");
  const courseId = String(assignment[ah.CourseId] || ""), targetType = String(assignment[ah.TargetType] || ""), targetValue = String(assignment[ah.TargetValue] || "");
  const eligible = (targetType === "individual" && email_(targetValue) === student.email) ||
    (targetType === "group" && normalizeGroupName_(targetValue) === normalizeGroupName_(student.group));
  if (!hasCourseAccess_(student, courseId) || !eligible) throw new Error("У вас нет доступа к этой отправленной работе.");

  const submissions = assignmentSubmissions_(), submissionRows = submissions.getDataRange().getValues(), sh = headerMap_(submissions);
  const submissionIndex = submissionRows.slice(1).findIndex(function(row) {
    return String(row[sh.AssignmentId] || "") === assignmentId && email_(row[sh.StudentEmail] || "") === student.email;
  });
  if (submissionIndex < 0) throw new Error("Сначала отправьте работу преподавателю.");
  const submission = submissionRows[submissionIndex + 1];
  const submissionId = String(submission[sh.Id] || "");
  let submittedAttachments = [];
  try { submittedAttachments = JSON.parse(String(submission[sh.AttachmentsJSON] || "[]")); } catch (e) {}
  const submittedIds = new Set((Array.isArray(submittedAttachments) ? submittedAttachments : []).map(function(item) { return String(item && item.id || ""); }));
  const answerText = String(submission[sh.Answer] || "");
  if (!answerText.trim() && !attachmentIds.length) throw new Error("В отправленной работе нет текста или вложений для копирования.");
  if (attachmentIds.some(function(fileId) { return !submittedIds.has(fileId); })) {
    throw new Error("Можно копировать только файлы, приложенные к вашей последней отправленной работе.");
  }

  const saved = [], failed = [];
  if (answerText.trim()) {
    try {
      const title = String(assignment[ah.Title] || "Задание").replace(/[\\/:*?"<>|]/g, "_").slice(0, 60);
      const answerName = "Ответ_" + title + ".txt";
      const answerBlob = Utilities.newBlob("Задание: " + String(assignment[ah.Title] || "") + "\nТема: " + String(assignment[ah.Topic] || "") + "\nДата отправки: " + String(submission[sh.SubmittedAt] || "") + "\n\nОтвет обучающегося:\n" + answerText, "text/plain", answerName);
      teacherCloudUploadFile_(provider.key, student.email, answerBlob.getBytes(), "text/plain", answerName);
      saved.push({ id: "answer", fileName: answerName });
    } catch (error) {
      failed.push({ id: "answer", error: String(error && error.message ? error.message : error).slice(0, 240) });
    }
  }

  const fileSheet = assignmentFiles_(), fileRows = fileSheet.getDataRange().getValues(), fh = headerMap_(fileSheet);
  attachmentIds.forEach(function(fileId) {
    try {
      const fileIndex = fileRows.slice(1).findIndex(function(row) { return String(row[fh.Id] || "") === fileId; });
      if (fileIndex < 0) throw new Error("Вложение не найдено.");
      const row = fileRows[fileIndex + 1];
      if (email_(row[fh.StudentEmail] || "") !== student.email ||
          String(row[fh.AssignmentId] || "") !== assignmentId ||
          String(row[fh.SubmissionId] || "") !== submissionId ||
          String(row[fh.Status] || "") !== "attached") {
        throw new Error("Нет доступа к этому вложению или оно не относится к последней отправке.");
      }
      const file = DriveApp.getFileById(String(row[fh.DriveFileId] || ""));
      const blob = file.getBlob(), bytes = blob.getBytes();
      if (!bytes.length || bytes.length > 3000000) throw new Error("Размер вложения превышает 3 МБ.");
      const mime = String(blob.getContentType() || row[fh.MimeType] || "").toLowerCase();
      if (mime !== String(row[fh.MimeType] || "").toLowerCase()) throw new Error("Тип файла не совпадает с записью вложения.");
      const fileName = String(row[fh.FileName] || file.getName() || "assignment-file").slice(0, 100);
      teacherCloudUploadFile_(provider.key, student.email, bytes, mime, fileName);
      saved.push({ id: fileId, fileName: fileName });
    } catch (error) {
      failed.push({ id: fileId, error: String(error && error.message ? error.message : error).slice(0, 240) });
    }
  });
  return { success: true, provider: provider.key, saved: saved, failed: failed };
}

function getPersonalCloudFiles_(data) {
  const user = auth_(data);
  if (["teacher", "admin", "student"].indexOf(user.role) < 0) throw new Error("Личные файлы доступны только вошедшим пользователям.");
  const provider = teacherCloudProvider_(data.provider), key = provider.key;
  const items = [];
  if (key === "google") {
    const folderId = String(PropertiesService.getScriptProperties().getProperty(teacherCloudTokenKey_(user.email, "google") + "_FOLDER") || "");
    if (!folderId) return { success: true, provider: key, files: [], truncated: false };
    const q = "'" + folderId.replace(/'/g, "\\'") + "' in parents and trashed = false";
    const response = teacherCloudFetch_(key, user.email, "https://www.googleapis.com/drive/v3/files?q=" + encodeURIComponent(q) + "&pageSize=100&orderBy=modifiedTime%20desc&fields=files(id,name,mimeType,size,modifiedTime)", { method: "get" });
    const parsed = JSON.parse(response.getContentText() || "{}");
    (parsed.files || []).forEach(function(file) {
      if (!file || !file.id) return;
      items.push({ id: String(file.id), name: String(file.name || "Без названия"), mimeType: String(file.mimeType || ""), size: Number(file.size || 0), modifiedAt: String(file.modifiedTime || "") });
    });
  } else if (key === "yandex") {
    const url = "https://cloud-api.yandex.net/v1/disk/resources?path=" + encodeURIComponent("app:/") + "&limit=100&sort=-modified";
    const parsed = JSON.parse(teacherCloudFetch_(key, user.email, url, { method: "get" }).getContentText() || "{}");
    const embedded = parsed._embedded || {};
    (embedded.items || []).forEach(function(file) {
      if (!file || file.type !== "file" || !file.path) return;
      items.push({ id: String(file.path), name: String(file.name || "Без названия"), mimeType: String(file.mime_type || ""), size: Number(file.size || 0), modifiedAt: String(file.modified || "") });
    });
  } else if (key === "onedrive") {
    const parsed = JSON.parse(teacherCloudFetch_(key, user.email, "https://graph.microsoft.com/v1.0/me/drive/special/approot/children?$top=100&$select=id,name,size,file,lastModifiedDateTime", { method: "get" }).getContentText() || "{}");
    (parsed.value || []).forEach(function(file) {
      if (!file || !file.id || !file.file) return;
      items.push({ id: String(file.id), name: String(file.name || "Без названия"), mimeType: String(file.file.mimeType || ""), size: Number(file.size || 0), modifiedAt: String(file.lastModifiedDateTime || "") });
    });
  } else if (key === "dropbox") {
    const arg = JSON.stringify({ path: "", recursive: false, include_deleted: false, limit: 100 });
    const parsed = JSON.parse(teacherCloudFetch_(key, user.email, "https://api.dropboxapi.com/2/files/list_folder", { method: "post", contentType: "application/json", payload: arg }).getContentText() || "{}");
    (parsed.entries || []).forEach(function(file) {
      if (!file || file[".tag"] !== "file" || !file.id) return;
      items.push({ id: String(file.path_lower || file.path_display || ""), name: String(file.name || "Без названия"), mimeType: "", size: Number(file.size || 0), modifiedAt: String(file.server_modified || "") });
    });
  }
  items.sort(function(a, b) { return String(b.modifiedAt).localeCompare(String(a.modifiedAt)); });
  return { success: true, provider: key, files: items, truncated: items.length >= 100 };
}

/** Download a personal cloud file only after checking ownership in the app folder. */
function downloadPersonalCloudFile_(data) {
  const user = auth_(data);
  if (["teacher", "admin", "student"].indexOf(user.role) < 0) throw new Error("Личные файлы доступны только вошедшим пользователям.");
  const provider = teacherCloudProvider_(data.provider), key = provider.key;
  const requestedId = String(data.fileId || "");
  if (!requestedId || requestedId.length > 2048) throw new Error("Не выбран файл для скачивания.");
  const listing = getPersonalCloudFiles_({ token: data.token, sessionToken: data.sessionToken, authToken: data.authToken, provider: key });
  const file = (listing.files || []).filter(function(item) { return item.id === requestedId; })[0];
  if (!file) throw new Error("Файл не найден в личной папке приложения. Обновите список файлов.");
  if (Number(file.size || 0) > 2 * 1024 * 1024) throw new Error("Размер файла превышает безопасный лимит 2 МБ.");
  const blob = teacherCloudDownloadFile_(key, user.email, encodeURIComponent(requestedId));
  const bytes = blob.getBytes();
  if (bytes.length > 2 * 1024 * 1024) throw new Error("Размер файла превышает безопасный лимит 2 МБ.");
  const mime = String(blob.getContentType() || file.mimeType || "application/octet-stream").slice(0, 120);
  return { success: true, fileName: String(file.name || "download").slice(0, 180), mimeType: mime, size: bytes.length, contentBase64: Utilities.base64Encode(bytes) };
}
function getTeacherCloudStorage_(data) {
  const user = auth_(data), isTeacher = ["teacher", "admin"].indexOf(user.role) >= 0;
  if (!isTeacher && user.role !== "student") throw new Error("Личные хранилища доступны только вошедшим пользователям.");
  const props = PropertiesService.getScriptProperties(), providers = teacherCloudProviders_(), result = {};
  Object.keys(providers).forEach(function(key) {
    const cfg = providers[key], id = String(props.getProperty(cfg.clientId) || ""), secret = String(props.getProperty(cfg.clientSecret) || "");
    const raw = props.getProperty(teacherCloudTokenKey_(user.email, key));
    let token = null;
    try { token = raw ? JSON.parse(raw) : null; } catch (e) {}
    const clientIdFormatOk = key !== "google" || !id || /\.apps\.googleusercontent\.com$/i.test(id);
    result[key] = { name: cfg.name, configured: !!(id && secret && clientIdFormatOk), clientIdFormatOk: clientIdFormatOk,
      configurationMessage: key === "google" && id && !clientIdFormatOk ? "Google Client ID должен оканчиваться на .apps.googleusercontent.com." : "",
      connected: !!(token && token.refreshToken), expiresAt: token && token.expiresAt ? token.expiresAt : null };
  });
  let backups = [];
  if (isTeacher) {
    const backupSheet = ensureSheet_("TeacherCloudBackups");
    const backupRows = backupSheet.getDataRange().getValues().slice(1).filter(function(row) { return email_(row[1] || "") === user.email; });
    backupRows.sort(function(a, b) { return String(b[5] || "").localeCompare(String(a[5] || "")); });
    backups = backupRows.slice(0, 12).map(function(row) {
      return { id: String(row[0] || ""), provider: String(row[2] || ""), fileName: String(row[4] || ""), createdAt: String(row[5] || ""), itemCount: Number(row[6] || 0), courseCount: Number(row[7] || 0) };
    });
  }
  return { success: true, role: user.role, providers: result, backups: backups };
}
function teacherBackupAttachment_(row, payload, courseId) {
  const fileRef = String(payload.fileRef || "");
  let blob = null;
  const portalMatch = fileRef.match(/^coursefile:([A-Za-z0-9_-]{10,})$/);
  const cloudMatch = fileRef.match(/^cloudfile:(google|yandex|onedrive|dropbox):(.+)$/);
  if (portalMatch) {
    const file = assertPortalPrivateFile_(DriveApp.getFileById(portalMatch[1]), courseFileFolder_(), "Учебный материал. Дисциплина: " + courseId + ". Тема: " + String(row[2] || "") + ".");
    blob = file.getBlob();
  } else if (cloudMatch) {
    const ownerEmail = email_(row[6] || "");
    if (!ownerEmail) throw new Error("Не удалось определить владельца облачного вложения для резервной копии.");
    blob = teacherCloudDownloadFile_(cloudMatch[1], ownerEmail, cloudMatch[2]);
  } else throw new Error("Не удалось включить вложение в резервную копию: ссылка повреждена.");
  const bytes = blob.getBytes();
  if (!bytes.length || bytes.length > 3500000) throw new Error("Вложение превышает допустимый размер 3,5 МБ или пустое.");
  let mime = String(blob.getContentType() || "").toLowerCase();
  const allowedMimes = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/zip"];
  if (allowedMimes.indexOf(mime) < 0) mime = String(payload.mimeType || "").toLowerCase();
  if (allowedMimes.indexOf(mime) < 0) throw new Error("Тип вложения не поддерживается для резервной копии.");
  const signature = String.fromCharCode.apply(null, bytes.slice(0, 8));
  if (mime === "application/pdf" && signature.indexOf("%PDF-") !== 0) throw new Error("Вложение не прошло проверку формата PDF.");
   if (mime === "application/zip" && signature.slice(0, 2) !== "PK") throw new Error("Вложение не прошло проверку формата ZIP.");
  if (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" && signature.slice(0, 4) !== "PK\u0003\u0004") throw new Error("Вложение не прошло проверку формата DOCX.");
  if (mime === "application/msword" && signature.slice(0, 4) !== "\u00D0\u00CF\u0011\u00E0") throw new Error("Вложение не прошло проверку формата DOC.");
  return {
    fileName: String(payload.fileName || blob.getName() || "material"),
    mimeType: mime, size: bytes.length,
    lectureId: String(payload.lectureId || ""),
    contentBase64: Utilities.base64Encode(bytes)
  };
}

function backupTeacherMaterials_(data) {
  const user = auth_(data);
  if (["teacher", "admin"].indexOf(user.role) === -1) throw new Error("Резервное копирование доступно только преподавателям.");
  const provider = teacherCloudProvider_(data.provider);
  const tokenKey = teacherCloudTokenKey_(user.email, provider.key);
  if (!PropertiesService.getScriptProperties().getProperty(tokenKey)) throw new Error("Сначала подключите выбранное облачное хранилище.");
  teacherCloudAccessToken_(user.email, provider.key);
  const rows = content_().getDataRange().getValues(), materials = [], courses = {};
  let attachmentCount = 0, attachmentBytes = 0;
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i], owner = email_(row[6] || ""), courseId = normalizeCourseId_(row[1] || "");
    if (owner !== user.email || !courseId || !hasCourseAccess_(user, courseId)) continue;
    let payload = {};
    try { payload = readCourseContentPayload_(row[0], row[5]); } catch (e) {}
    if (String(row[3] || "") === "file") {
      const attachment = teacherBackupAttachment_(row, payload, courseId);
      attachmentBytes += attachment.size;
      if (attachmentBytes > 8000000) throw new Error("Общий объём вложений превышает 8 МБ. Создайте резервные копии отдельно для каждой дисциплины.");
      attachmentCount++;
      payload = attachment;
    }
    materials.push({
      id: String(row[0] || ""), courseId: courseId, topicId: String(row[2] || ""),
      type: String(row[3] || ""), title: String(row[4] || ""),
      payload: payload, updatedAt: String(row[7] || "")
    });
    courses[courseId] = true;
  }
  const createdAt = new Date().toISOString();
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd-HHmmss");
  const fileName = "portal-materials-backup-" + stamp + ".json";
  const backup = {
    format: "mdk0401-teacher-materials-backup", formatVersion: 1,
    createdAt: createdAt, ownerEmail: user.email, provider: provider.key,
    courseIds: Object.keys(courses).sort(), itemCount: materials.length, attachmentCount: attachmentCount, attachmentBytes: attachmentBytes,
    notes: ["Самодостаточная копия авторских записей CourseContent и бинарных вложений PDF, DOC, DOCX и ZIP.", "Данные студентов, оценки, попытки и личные сведения не включены.", "Восстановление из архива выполняется отдельно; автоматическая синхронизация не включена."],
    materials: materials
  };
  const json = JSON.stringify(backup, null, 2);
  const blob = Utilities.newBlob(json, "application/json", fileName);
  if (blob.getBytes().length > 12000000) throw new Error("Резервная копия превышает 12 МБ. Разделите материалы по дисциплинам и повторите попытку.");
  const fileRef = teacherCloudUploadFile_(provider.key, user.email, blob.getBytes(), "application/json", fileName);
  const sheet = ensureSheet_("TeacherCloudBackups");
  const id = Utilities.getUuid();
  sheet.appendRow([id, user.email, provider.key, fileRef, fileName, createdAt, materials.length, Object.keys(courses).length, 1]);
  return { success: true, backupId: id, provider: provider.key, fileName: fileName, createdAt: createdAt, itemCount: materials.length, courseCount: Object.keys(courses).length, attachmentCount: attachmentCount, attachmentBytes: attachmentBytes, size: blob.getBytes().length };
}

function teacherLoadBackupForRestore_(data) {
  const user = auth_(data);
  if (["teacher", "admin"].indexOf(user.role) === -1) throw new Error("Восстановление доступно только преподавателям.");
  const backupId = String(data.backupId || "");
  if (!backupId) throw new Error("Не выбрана резервная копия.");
  const sheet = ensureSheet_("TeacherCloudBackups"), rows = sheet.getDataRange().getValues();
  let record = null;
  for (let i = 1; i < rows.length; i++) if (String(rows[i][0] || "") === backupId) { record = rows[i]; break; }
  if (!record || email_(record[1] || "") !== user.email) throw new Error("Резервная копия не найдена или принадлежит другому пользователю.");
  const provider = teacherCloudProvider_(record[2]);
  if (!PropertiesService.getScriptProperties().getProperty(teacherCloudTokenKey_(user.email, provider.key))) throw new Error("Подключите облако, в котором хранится выбранная копия.");
  const match = String(record[3] || "").match(/^cloudfile:(google|yandex|onedrive|dropbox):(.+)$/);
  if (!match || match[1] !== provider.key) throw new Error("Ссылка на резервную копию повреждена.");
  const blob = teacherCloudDownloadFile_(provider.key, user.email, match[2]), bytes = blob.getBytes();
  if (!bytes.length || bytes.length > 12000000) throw new Error("Размер резервной копии недопустим.");
  let backup;
  try { backup = JSON.parse(blob.getDataAsString("UTF-8")); } catch (e) { throw new Error("Файл не является корректной JSON-копией портала."); }
  if (!backup || backup.format !== "mdk0401-teacher-materials-backup" || Number(backup.formatVersion) !== 1) throw new Error("Формат или версия резервной копии не поддерживается.");
  if (email_(backup.ownerEmail || "") !== user.email) throw new Error("Владелец внутри архива не совпадает с текущим пользователем.");
  if (!Array.isArray(backup.materials) || backup.materials.length > 1500) throw new Error("Состав резервной копии повреждён или превышает допустимое количество материалов.");
  const seen = {}, courseSet = {}, allowedTypes = ["topic", "lecture", "test", "flashcards", "file", "announcement", "game"];
  let attachmentCount = 0, attachmentBytes = 0;
  backup.materials.forEach(function(item) {
    if (!item || !item.id || seen[String(item.id)] || !item.courseId || allowedTypes.indexOf(String(item.type)) < 0) throw new Error("В архиве обнаружена повреждённая или повторяющаяся запись материала.");
    seen[String(item.id)] = true;
    const courseId = normalizeCourseId_(item.courseId);
    if (!courseId || !hasCourseAccess_(user, courseId)) throw new Error("Нет прав на восстановление дисциплины " + String(item.courseId) + ". Восстановление всей копии отменено.");
    courseSet[courseId] = true;
    if (typeof item.title !== "string" || item.title.length > 180 || !item.payload || typeof item.payload !== "object" || Array.isArray(item.payload)) throw new Error("В архиве обнаружены некорректные поля материала.");
    if (String(item.type) === "file") {
      const p = item.payload, mime = String(p.mimeType || "").toLowerCase(), encoded = String(p.contentBase64 || "");
      const allowed = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/zip"];
      if (allowed.indexOf(mime) < 0 || !encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) throw new Error("В архиве обнаружено вложение неподдерживаемого формата.");
      const fileBytes = Utilities.base64Decode(encoded);
      if (!fileBytes.length || fileBytes.length > 3500000 || Number(p.size) !== fileBytes.length) throw new Error("Размер вложения в архиве не прошёл проверку.");
      const signature = String.fromCharCode.apply(null, fileBytes.slice(0, 8));
      if ((mime === "application/pdf" && signature.indexOf("%PDF-") !== 0) ||
          (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" && signature.slice(0, 4) !== "PK\u0003\u0004") ||
          (mime === "application/msword" && signature.slice(0, 4) !== "\u00D0\u00CF\u0011\u00E0") ||
           (mime === "application/zip" && signature.slice(0, 2) !== "PK")) throw new Error("Содержимое вложения не соответствует заявленному формату.");
      attachmentCount++; attachmentBytes += fileBytes.length;
      if (attachmentBytes > 8000000) throw new Error("Общий объём вложений в архиве превышает 8 МБ.");
      if (!String(p.fileName || "").trim() || String(p.fileName).length > 140) throw new Error("В архиве указано некорректное имя вложения.");
    }
  });
  return { user: user, backup: backup, backupId: backupId, fileName: String(record[4] || "backup.json"), courseIds: Object.keys(courseSet).sort(), attachmentCount: attachmentCount, attachmentBytes: attachmentBytes };
}
function previewTeacherRestore_(data) {
  const loaded = teacherLoadBackupForRestore_(data), backup = loaded.backup;
  return { success: true, backupId: loaded.backupId, fileName: loaded.fileName, createdAt: String(backup.createdAt || ""), itemCount: backup.materials.length, courseIds: loaded.courseIds, attachmentCount: loaded.attachmentCount, attachmentBytes: loaded.attachmentBytes, mode: "new-ids" };
}
function restoreTeacherMaterials_(data) {
  const loaded = teacherLoadBackupForRestore_(data), backup = loaded.backup, user = loaded.user;
  const idMap = {}, createdIds = [], createdFiles = [];
  backup.materials.forEach(function(item) { idMap[String(item.id)] = Utilities.getUuid(); });
  try {
    backup.materials.forEach(function(item) {
      const courseId = normalizeCourseId_(item.courseId), payload = Object.assign({}, item.payload);
      if (String(item.type) === "file") {
        const bytes = Utilities.base64Decode(String(payload.contentBase64 || ""));
        const mime = String(payload.mimeType || "").toLowerCase();
        const name = String(payload.fileName || "material").replace(/[\\/]/g, "_").slice(0, 120);
        const ext = mime === "application/pdf" ? ".pdf" : mime === "application/msword" ? ".doc" : mime === "application/zip" ? ".zip" : ".docx";
        const suffix = (name.match(/\.(pdf|doc|docx|zip)$/i) || [])[0];
        if (suffix && suffix.toLowerCase() !== ext) throw new Error("Расширение вложения не соответствует его формату: " + name);
        const safeName = suffix ? name : name + ext;
        const file = courseFileFolder_().createFile(Utilities.newBlob(bytes, mime, safeName));
        file.setDescription("Учебный материал. Дисциплина: " + courseId + ". Тема: " + String(item.topicId || "") + ". Автор: " + user.email);
        createdFiles.push(file.getId());
        assertPortalPrivateFile_(file, courseFileFolder_(), "Учебный материал. Дисциплина: " + courseId + ". Тема: " + String(item.topicId || "") + ".");
        delete payload.contentBase64;
        payload.fileRef = "coursefile:" + file.getId();
        payload.fileName = safeName; payload.mimeType = mime; payload.size = bytes.length; payload.storageProvider = "portal";
        if (payload.lectureId && idMap[String(payload.lectureId)]) payload.lectureId = idMap[String(payload.lectureId)];
      }
      const saveData = Object.assign({}, payload, {
        token: data.token, id: idMap[String(item.id)], mdkId: courseId,
        topicId: String(item.topicId), type: String(item.type), title: String(item.title || "").slice(0, 180)
      });
      saveCustomContent_(saveData);
      createdIds.push(saveData.id);
    });
    return { success: true, restoredCount: createdIds.length, attachmentCount: loaded.attachmentCount, courseIds: loaded.courseIds };
  } catch (error) {
    try {
      const sheet = content_(), values = sheet.getDataRange().getValues(), indexes = [];
      for (let i = 1; i < values.length; i++) if (createdIds.indexOf(String(values[i][0] || "")) >= 0) indexes.push(i + 1);
      indexes.sort(function(a, b) { return b - a; }).forEach(function(row) { sheet.deleteRow(row); });
    } catch (cleanupRowsError) {}
    createdFiles.forEach(function(id) { try { DriveApp.getFileById(id).setTrashed(true); } catch (cleanupFileError) {} });
    throw new Error("Восстановление отменено; созданные записи и файлы очищены. Причина: " + String(error && error.message || error).slice(0, 220));
  }
}

function beginTeacherCloudOAuth_(data) {
  const user = auth_(data);
  if (["teacher", "admin", "student"].indexOf(user.role) === -1) throw new Error("Подключать личные хранилища могут только вошедшие пользователи.");
  const provider = teacherCloudProvider_(data.provider), cfg = provider.config, props = PropertiesService.getScriptProperties();
  const clientId = String(props.getProperty(cfg.clientId) || ""), clientSecret = String(props.getProperty(cfg.clientSecret) || "");
  if (!clientId || !clientSecret) throw new Error("Для " + cfg.name + " ещё не настроены OAuth Client ID и Client Secret администратором портала.");
  const state = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
  const redirectUri = teacherCloudRedirectUri_();
  props.setProperty("TEACHER_CLOUD_STATE_" + state, JSON.stringify({ email: email_(user.email), provider: provider.key, expiresAt: Date.now() + 10 * 60 * 1000 }));
  const params = { client_id: clientId, redirect_uri: redirectUri, response_type: "code", state: state };
  if (provider.key === "google") { params.scope = cfg.scope; params.access_type = "offline"; params.prompt = "consent"; }
  if (provider.key === "yandex") params.scope = cfg.scope;
  if (provider.key === "onedrive") { params.scope = cfg.scope; params.response_mode = "query"; }
  if (provider.key === "dropbox") { params.token_access_type = "offline"; params.scope = cfg.scope; }
  const query = Object.keys(params).map(function(k) { return encodeURIComponent(k) + "=" + encodeURIComponent(params[k]); }).join("&");
  return { success: true, url: cfg.auth + "?" + query };
}
function handleTeacherCloudOAuthCallback_(params) {
  let providerKey = "";
  try {
    const props = PropertiesService.getScriptProperties();
    const state = String(params.state || ""), stateKey = "TEACHER_CLOUD_STATE_" + state, rawState = state ? props.getProperty(stateKey) : "";
    if (!rawState) throw new Error("Сеанс подключения истёк или уже использован. Вернитесь в портал и повторите подключение.");
    props.deleteProperty(stateKey);
    const savedState = JSON.parse(rawState);
    // Provider identity is bound to the one-time server-side state, never trusted from the callback URL.
    providerKey = String(savedState.provider || "").toLowerCase();
    const provider = teacherCloudProvider_(providerKey), cfg = provider.config;
    if (savedState.provider !== providerKey || Number(savedState.expiresAt) < Date.now()) throw new Error("Проверка безопасности подключения не пройдена. Начните заново.");
    if (params.error) throw new Error("Провайдер отклонил подключение: " + String(params.error_description || params.error).slice(0, 240));
    const code = String(params.code || "");
    if (!code) throw new Error("Провайдер не вернул код авторизации.");
    const payload = { code: code, client_id: props.getProperty(cfg.clientId), client_secret: props.getProperty(cfg.clientSecret), redirect_uri: teacherCloudRedirectUri_(), grant_type: "authorization_code" };
    const response = UrlFetchApp.fetch(cfg.token, { method: "post", payload: payload, muteHttpExceptions: true });
    const body = JSON.parse(response.getContentText() || "{}");
    if (response.getResponseCode() < 200 || response.getResponseCode() >= 300 || !body.access_token) { const oauthError = String(body.error || ""); if (providerKey === "google" && (oauthError === "invalid_client" || response.getResponseCode() === 401)) throw new Error("Google не нашёл OAuth Client ID (401 invalid_client). Администратору нужно проверить GOOGLE_OAUTH_CLIENT_ID: это Client ID типа «Веб-приложение» из Google Cloud Console, а не адрес почты, API key или Client Secret. Проверьте, что OAuth-клиент существует и не удалён."); throw new Error("Не удалось получить токен " + cfg.name + ": " + String(body.error_description || body.error || response.getResponseCode()).slice(0, 240)); }
    const previousRaw = props.getProperty(teacherCloudTokenKey_(savedState.email, providerKey));
    let previous = {}; try { previous = previousRaw ? JSON.parse(previousRaw) : {}; } catch (e) {}
    const refreshToken = String(body.refresh_token || previous.refreshToken || "");
    if (!refreshToken) throw new Error("Провайдер не выдал долгосрочный токен. Проверьте настройки доступа приложения и повторите подключение.");
    const token = { accessToken: body.access_token, refreshToken: refreshToken, tokenType: String(body.token_type || "Bearer"), scope: String(body.scope || cfg.scope), expiresAt: Date.now() + Math.max(60, Number(body.expires_in || 3600)) * 1000, connectedAt: new Date().toISOString() };
    props.setProperty(teacherCloudTokenKey_(savedState.email, providerKey), JSON.stringify(token));
    return teacherCloudOAuthPage_(true, cfg.name + " успешно подключён.");
  } catch (error) {
    console.error("Teacher cloud OAuth callback: " + (error && error.stack ? error.stack : error));
    return teacherCloudOAuthPage_(false, String(error && error.message || error));
  }
}
function teacherCloudOAuthPage_(success, message) {
  const color = success ? "#16834a" : "#b54708";
  const safe = String(message || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const html = '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Подключение хранилища</title><body style="font:16px system-ui;background:#101827;color:#f3f5f8;padding:32px"><main style="max-width:560px;margin:8vh auto;padding:28px;border:1px solid #43516a;border-radius:16px"><h2 style="color:' + color + '">' + (success ? "Хранилище подключено" : "Не удалось подключить хранилище") + '</h2><p>' + safe + '</p><p>Можно закрыть это окно и вернуться в учебный портал.</p><a style="color:#8bb8ff" href="https://annashirockix-cmyk.github.io/mdk0401/#/teacher-storage">Вернуться в портал</a><script>setTimeout(function(){try{window.close()}catch(e){}},1800);</script></main></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle("Подключение облачного хранилища");
}
function disconnectTeacherCloudStorage_(data) {
  const user = auth_(data);
  if (["teacher", "admin", "student"].indexOf(user.role) === -1) throw new Error("Отключать личные хранилища могут только вошедшие пользователи.");
  const provider = teacherCloudProvider_(data.provider);
  const rows = content_().getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (email_(rows[i][6] || "") !== user.email || String(rows[i][3] || "") !== "file") continue;
    let payload = {}; try { payload = JSON.parse(rows[i][5] || "{}"); } catch (e) {}
    if (String(payload.fileRef || "").indexOf("cloudfile:" + provider.key + ":") === 0) throw new Error("Сначала удалите или перенесите все учебные файлы, сохранённые в этом облаке. Иначе студенты потеряют к ним доступ.");
  }
  PropertiesService.getScriptProperties().deleteProperty(teacherCloudTokenKey_(user.email, provider.key));
  return { success: true };
}

/**
 * Безопасная диагностика OAuth и базовых разрешений учебного портала.
 * Запускается владельцем проекта вручную из редактора Apps Script.
 * Ничего не изменяет и никогда не выводит Client Secret или токены.
 */
function diagnoseCloudOAuthSetup() {
  const props = PropertiesService.getScriptProperties();
  const clientId = String(props.getProperty("GOOGLE_OAUTH_CLIENT_ID") || "").trim();
  const clientSecret = String(props.getProperty("GOOGLE_OAUTH_CLIENT_SECRET") || "").trim();
  const isPlaceholder = function(value) {
    return !value || /действительн|соответствующ|вставьте|укажите|пример|placeholder|your[_ -]|client secret/i.test(value);
  };
  const deploymentUrl = String(ScriptApp.getService().getUrl() || "");
  const redirectUri = deploymentUrl
    ? deploymentUrl + (deploymentUrl.indexOf("?") >= 0 ? "&" : "?") + "action=cloudOAuthCallback"
    : "";
  const report = {
    title: "Диагностика облачных хранилищ учебного портала",
    checkedAt: new Date().toISOString(),
    scriptId: ScriptApp.getScriptId(),
    deploymentUrl: deploymentUrl || "Веб-приложение ещё не развёрнуто",
    googleOAuth: {
      clientIdPresent: !!clientId && !isPlaceholder(clientId),
      clientIdFormatValid: !!clientId && !isPlaceholder(clientId) && /\.apps\.googleusercontent\.com$/i.test(clientId),
      clientSecretPresent: !!clientSecret && !isPlaceholder(clientSecret),
      readyForOAuthAttempt: !!clientId && !isPlaceholder(clientId) && /\.apps\.googleusercontent\.com$/i.test(clientId) && !!clientSecret && !isPlaceholder(clientSecret)
    },
    redirectUri: redirectUri || "Недоступен: сначала разверните веб-приложение",
    googleDriveAccess: { ok: false, detail: "" },
    portalSpreadsheetAccess: { ok: false, detail: "" },
    cloudProject: "Статус проекта GCP нельзя надёжно определить из среды выполнения Apps Script. Проверьте «Настройки проекта»: сейчас в интерфейсе указан проект «по умолчанию»."
  };

  try {
    const root = DriveApp.getRootFolder();
    report.googleDriveAccess = { ok: true, detail: "DriveApp доступен; корневая папка: " + root.getName() };
  } catch (error) {
    report.googleDriveAccess = { ok: false, detail: String(error && error.message || error) };
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(CFG.SPREADSHEET_ID);
    report.portalSpreadsheetAccess = { ok: true, detail: "Таблица доступна: " + spreadsheet.getName() };
  } catch (error) {
    report.portalSpreadsheetAccess = { ok: false, detail: String(error && error.message || error) };
  }

  const lines = [
    report.title,
    "Время проверки: " + report.checkedAt,
    "Script ID: " + report.scriptId,
    "URL развертывания: " + report.deploymentUrl,
    "GOOGLE_OAUTH_CLIENT_ID: " + (report.googleOAuth.clientIdFormatValid ? "формат корректен" : report.googleOAuth.clientIdPresent ? "значение есть, но формат не похож на Client ID Google" : "не задано или оставлен текст-пояснение"),
    "GOOGLE_OAUTH_CLIENT_SECRET: " + (report.googleOAuth.clientSecretPresent ? "значение задано (сам секрет скрыт)" : "не задано или оставлен текст-пояснение"),
    "OAuth готов к пробному подключению: " + (report.googleOAuth.readyForOAuthAttempt ? "да" : "нет"),
    "Redirect URI: " + (report.redirectUri || "недоступен"),
    "Google Drive: " + (report.googleDriveAccess.ok ? "OK — " : "ОШИБКА — ") + report.googleDriveAccess.detail,
    "Таблица портала: " + (report.portalSpreadsheetAccess.ok ? "OK — " : "ОШИБКА — ") + report.portalSpreadsheetAccess.detail,
    report.cloudProject
  ];
  Logger.log(lines.join("\n"));
  console.log(JSON.stringify(report, null, 2));
  return report;
}
