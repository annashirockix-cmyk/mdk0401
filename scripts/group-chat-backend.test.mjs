import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../Code.gs", import.meta.url), "utf8");

test("group chat sheets are declared and initialized additively", () => {
  for (const name of ["ChatConversations", "ChatMembers", "ChatMessages"]) {
    assert.match(source, new RegExp(name + ": \\["));
    assert.match(source, new RegExp('"' + name + '"'));
  }
  assert.match(source, /Messages: \["Id", "CourseId", "SenderEmail", "RecipientEmail", "Body", "CreatedAt", "ReadAt"\]/);
});

test("all group chat endpoints are routed", () => {
  for (const action of ["createchatconversation", "getchatconversations", "getchatmessages", "searchchatmessages", "sendchatmessage", "editchatmessage", "deletechatmessage", "addchatmember", "removechatmember", "leavechatconversation", "markchatread", "updatechatconversation", "archivechatconversation"]) {
    assert.match(source, new RegExp('case "' + action + '"'));
  }
});

test("every conversation read and write is guarded by authenticated active membership", () => {
  assert.match(source, /function chatRequireAccess_\(data, conversationId\)[\s\S]*?auth_\(data\)[\s\S]*?chatFindMember_\(conversationId,user\.email\)[\s\S]*?Status[\s\S]*?hasCourseAccess_\(user,courseId\)/);
  for (const fn of ["getChatMessages_", "searchChatMessages_", "sendChatMessage_", "editChatMessage_", "deleteChatMessage_", "addChatMember_", "removeChatMember_", "leaveChatConversation_", "markChatRead_", "updateChatConversation_", "archiveChatConversation_"]) {
    const start = source.indexOf("function " + fn + "(");
    assert.notEqual(start, -1, fn + " exists");
    const end = source.indexOf("\nfunction ", start + 10);
    const body = source.slice(start, end < 0 ? source.length : end);
    assert.match(body, /chatRequireAccess_\(data,/ , fn + " requires membership");
  }
});

test("channel posting, message length, idempotency, replies and soft deletion are enforced", () => {
  assert.match(source, /type==="channel" && role!=="owner" && role!=="admin"/);
  assert.match(source, /body\.length>4000/);
  assert.match(source, /ClientNonce/);
  assert.match(source, /duplicate:true/);
  assert.match(source, /validReply/);
  assert.match(source, /DeletedAt:new Date\(\)\.toISOString\(\)/);
  assert.match(source, /String\(deleted\[i\]\[0\]\|\|""\)\) continue/);
});

test("chat notifications do not include private message content", () => {
  assert.match(source, /"Новое сообщение","Откройте чат, чтобы прочитать новое сообщение\."/);
  assert.doesNotMatch(source, /createNotification_\(member\.email,"chat","Новое сообщение",body/);
});

test("existing one-to-one messaging API remains intact", () => {
  assert.match(source, /function getMessages_\(data\)/);
  assert.match(source, /function sendMessage_\(data\)/);
  assert.match(source, /case "getmessages": result = getMessages_\(data\)/);
  assert.match(source, /case "sendmessage": result = sendMessage_\(data\)/);
});

test("chat member listing is membership-gated and exposes email only to managers", () => {
  assert.match(source, /case "getchatmembers": result = getChatMembers_\(data\)/);
  const start = source.indexOf("function getChatMembers_(data)");
  assert.notEqual(start, -1);
  const end = source.indexOf("\nfunction ", start + 10);
  const body = source.slice(start, end < 0 ? source.length : end);
  assert.match(body, /chatRequireAccess_\(data,id\)/);
  assert.match(body, /canManage=role==="owner"\|\|role==="admin"/);
  assert.match(body, /email:canManage\?entry\.email:""/);
  assert.match(body, /profile\.name/);
});


test("conversation list calculates unread messages per member without exposing message content", () => {
  const start = source.indexOf("function getChatConversations_(data)");
  const end = source.indexOf("\nfunction getChatMembers_", start);
  const body = source.slice(start, end);
  assert.match(body, /LastReadAt/);
  assert.match(body, /unreadByConversation/);
  assert.match(body, /messageTimes\[i\]\[0\].*>String\(readByConversation\[conversationId\]/);
  assert.match(body, /messageSenders\[i\]\[0\]\)===user\.email/);
  assert.match(body, /unreadCount:unreadByConversation\[entry\.id\]\|\|0/);
  assert.doesNotMatch(body, /messageBodies|Body\]/);
});


test("chat message search is membership-gated and limited to the selected conversation", () => {
  const start = source.indexOf("function searchChatMessages_(data)");
  const end = source.indexOf("\nfunction sendChatMessage_", start);
  const body = source.slice(start, end);
  assert.match(body, /chatRequireAccess_\(data,id\)/);
  assert.match(body, /String\(conversations\[i\]\[0\]\|\|""\)!==id/);
  assert.match(body, /String\(deleted\[i\]\[0\]\|\|""\)/);
  assert.match(body, /matches\.slice\(0,30\)/);
  assert.match(body, /query\.length<2/);
});
