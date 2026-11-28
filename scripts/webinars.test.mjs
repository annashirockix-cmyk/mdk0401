import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const api=readFileSync(new URL("../api.js",import.meta.url),"utf8");
const gs=readFileSync(new URL("../Code.gs",import.meta.url),"utf8");
const js=readFileSync(new URL("../webinars.js",import.meta.url),"utf8");
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const sw=readFileSync(new URL("../service-worker.js",import.meta.url),"utf8");

test("webinar API routes are exposed through the authenticated API client",()=>{
 for(const action of ["getWebinars","createWebinar","joinWebinar","webinarAttendance","updateWebinarStatus"])assert.ok(api.includes(action));
 for(const route of ['case "getwebinars"','case "createwebinar"','case "joinwebinar"','case "webinarattendance"','case "updatewebinarstatus"'])assert.ok(gs.includes(route));
});

test("webinar records use dedicated schedule and attendance sheets",()=>{
 assert.match(gs,/Webinars: \["WebinarId", "CourseId", "Title", "Description", "StartsAt", "RoomName", "Status", "CreatedBy", "CreatedAt", "Provider", "JoinUrl"\]/);
 assert.match(gs,/WebinarAttendance: \["WebinarId", "Email", "Name", "Event", "FirstJoinedAt", "LastLeftAt", "UpdatedAt"\]/);
});

test("server authorizes webinar creation and course-scoped joining",()=>{
 assert.match(gs,/function createWebinar_\(data\)[\s\S]*?editor_\(data,courseId\)/);
 assert.match(gs,/function joinWebinar_\(data\)[\s\S]*?auth_\(data\)[\s\S]*?hasCourseAccess_\(user,w\.courseId\)/);
 assert.match(gs,/function webinarAttendance_\(data\)[\s\S]*?hasCourseAccess_\(user,w\.courseId\)/);
});

test("only webinar creator or admin receives moderator privileges",()=>{
 assert.ok(gs.includes('const isHost=user.role==="admin"||(user.role==="teacher"&&w.createdBy===user.email);'));
});

test("Jitsi rooms can be secured with server-signed JWT tokens",()=>{
 assert.match(gs,/JITSI_APP_ID/);
 assert.match(gs,/JITSI_APP_SECRET/);
 assert.match(gs,/computeHmacSha256Signature/);
 assert.match(gs,/moderator:!!isHost/);
 assert.match(gs,/secure:!!jwt/);
});

test("webinar page provides host scheduling, student join and embedded room controls",()=>{
 for(const feature of ["Создать вебинар","Войти в вебинар","JitsiMeetExternalAPI","participantJoined","participantLeft","desktop","chat","raisehand"])assert.ok(js.includes(feature));
 assert.ok(html.includes('href="#/webinars"'));
 assert.match(html,/webinars\.js/);
 assert.match(html,/webinars\.css/);
 assert.match(sw,/\.\/webinars\.js/);
 assert.match(sw,/\.\/webinars\.css/);
});

 
test("webinar UI does not promise recording without a configured recording service",()=>{
 assert.ok(js.includes("webinar-record-note"));
 assert.ok(js.includes("требуется настройка сервера записи"));
 assert.ok(!js.includes("startRecording"));
 assert.ok(!js.includes('"recording"'));
});


test("webinar lifecycle changes are restricted to creator/admin and valid transitions",()=>{
 assert.match(gs,/function updateWebinarStatus_\(data\)[\s\S]*?user\.role==="admin"[\s\S]*?w\.createdBy===user\.email/);
 assert.match(gs,/draft:\["published","cancelled"\],published:\["live","cancelled"\],live:\["completed","cancelled"\]/);
 assert.ok(js.includes("data-status=\"published\""));
 assert.ok(js.includes("data-status=\"live\""));
 assert.ok(js.includes("data-status=\"completed\""));
 assert.ok(api.includes("updateWebinarStatus"));
});


test("completed and cancelled webinars cannot be joined through direct API calls",()=>{
 assert.match(gs,/function joinWebinar_\(data\)[\s\S]*?w\.status!=="published"&&w\.status!=="live"/);
 assert.match(gs,/event==="join"&&w\.status!=="published"&&w\.status!=="live"/);
});

test("insecure public Jitsi demo is opt-in and disabled by default",()=>{
 assert.match(gs,/JITSI_ALLOW_INSECURE_DEMO/);
 assert.match(gs,/if\(!domain\)throw new Error\([\s\S]*?Демонстрационный режим выключен/);
 assert.match(gs,/if\(!jwt&&!allowDemo\)throw new Error\([\s\S]*?Публичный режим запрещён/);
});

 
test("attendance report is returned only to webinar creator or admin",()=>{
 assert.ok(api.includes("getWebinarAttendance"));
 assert.ok(gs.includes('case "getwebinarattendance"'));
 assert.match(gs,/function getWebinarAttendance_\(data\)[\s\S]*?user\.role==="admin"[\s\S]*?w\.createdBy===user\.email/);
 assert.match(gs,/rows\.push\(\{name:String\(row\[map\.Name\]/);
 assert.ok(js.includes("data-attendance"));
});

test("webinar lifecycle controls are shown only to the webinar owner/admin",()=>{
 assert.match(js,/function canManageWebinar\(w\)[\s\S]*?staff\.role==="admin"[\s\S]*?w\.createdBy/);
});


test("concurrent webinar attendance upserts are serialized to prevent duplicate participants",()=>{
 const start=gs.indexOf("function webinarAttendance_");
 const end=gs.indexOf("function saveCustomContent_",start);
 const handler=gs.slice(start,end);
 assert.ok(handler.includes("LockService.getScriptLock()"));
 assert.ok(handler.includes("lock.waitLock(10000)"));
 assert.ok(handler.includes("lock.releaseLock()"));
 assert.ok(handler.includes("finally"));
});

test("webinars support external video platforms through validated HTTPS invitation links",()=>{
 assert.match(gs,/Provider", "JoinUrl/);
 assert.match(gs,/allowedProviders=\["jitsi","telemost","vk","mts","other"\]/);
 assert.match(gs,/https:\\\/\\\//);
 assert.match(gs,/external:true,joinUrl:w\.joinUrl/);
 for(const name of ["Яндекс Телемост","VK Звонки","МТС Линк","Другая площадка"])assert.ok(js.includes(name));
 assert.ok(js.includes("webinarJoinUrl"));
 assert.ok(js.includes("target=\"_blank\""));
});
