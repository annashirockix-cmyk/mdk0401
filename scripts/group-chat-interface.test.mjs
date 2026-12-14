import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const page = read("group-chats.js");
const api = read("api.js");
const app = read("app.js");
const html = read("index.html");
const css = read("group-chats.css");

test("group chats have a dedicated route, navigation entry and loaded assets", () => {
  assert.match(app, /page === "group-chats"[\s\S]{0,150}renderGroupChatsPage/);
  assert.match(html, /href="#\/group-chats"/);
  assert.ok(html.includes("group-chats.js?v=13"));
  assert.ok(html.includes("group-chats.css?v=6"));
});

test("group chat UI calls the server API methods for conversation lifecycle", () => {
  for (const method of ["createChatConversation","getChatConversations","getChatMessages","sendChatMessage","editChatMessage","deleteChatMessage","addChatMember","leaveChatConversation","markChatRead","archiveChatConversation"]) {
    assert.match(api, new RegExp(method + ":"));
    assert.ok(page.includes("API." + method), "UI uses " + method);
  }
});

test("group chat UI supports list, creation, history, replies and management controls", () => {
  for (const fragment of ["gcCreateGroup","gcCreateChannel","gcRefresh","gcOlder","data-reply","data-edit","data-delete","gcMembers","gcLeave","gcArchive"]) {
    assert.ok(page.includes(fragment), "UI includes " + fragment);
  }
  assert.match(page, /maxlength="4000"/);
  assert.match(page, /var nonce=/);
  assert.match(css, /@media\(max-width:700px\)/);
});

test("legacy one-to-one messages route and API remain separate", () => {
  assert.match(app, /page === "messages"[\s\S]{0,150}renderMessagesPage/);
  assert.match(api, /getMessages:function\(courseId,contactEmail\)/);
  assert.match(api, /sendMessage:function\(courseId,recipientEmail,body\)/);
});

test("channel members cannot see management controls or compose messages", () => {
  assert.match(page, /var canManage=active\.role==="owner"\|\|active\.role==="admin"/);
  assert.match(page, /canManage\?'<button class="btn ghost" id="gcMembers"/);
  assert.match(page, /setComposer\(active\.type!=="channel"\|\|canManage\)/);
  assert.match(page, /var membersButton=\$\("gcMembers"\);if\(membersButton\)membersButton\.onclick=addMember/);
});

test("group chat participants panel uses the authorized member API and removal control", () => {
  assert.match(api, /getChatMembers:function\(conversationId\)/);
  assert.match(page, /gcShowMembers/);
  assert.match(page, /gcMembersPanel/);
  assert.match(page, /API\.getChatMembers\(active\.conversationId\)/);
  assert.match(page, /API\.removeChatMember\(active\.conversationId,b\.dataset\.removeMember\)/);
  assert.match(page, /r\.canManage&&m\.role!=="owner"/);
});


test("chat owners and administrators can edit conversation title and description", () => {
  assert.match(page, /id="gcEditDetails"/);
  assert.match(page, /editDetailsButton\.onclick=editChatDetails/);
  assert.match(page, /API\.updateChatConversation\(active\.conversationId,title,description\.trim\(\)\)/);
  assert.match(api, /updateChatConversation:function\(conversationId,title,description\)/);
});


test("group chat list displays last message preview and unread count", () => {
  assert.match(page, /c\.lastMessagePreview/);
  assert.match(page, /c\.unreadCount/);
  assert.match(page, /gc-unread-badge/);
  assert.match(css, /\.gc-chat-preview/);
  assert.match(css, /\.gc-unread-badge/);
});


test("group chat interface supports searching and clearing search results", () => {
  assert.match(api, /searchChatMessages:function\(conversationId,query\)/);
  assert.match(page, /id="gcSearchInput"/);
  assert.match(page, /API\.searchChatMessages\(active\.conversationId,query\)/);
  assert.match(page, /id="gcSearchClear"/);
  assert.match(css, /\.gc-search-bar/);
});


test("group chat list can be filtered by conversation title, course, type and latest message preview", () => {
  assert.match(page, /id="gcListSearch"/);
  assert.match(page, /Поиск по чатам и каналам/);
  assert.match(page, /toLocaleLowerCase\("ru-RU"\)/);
  assert.match(page, /c\.lastMessagePreview/);
  assert.match(page, /По вашему запросу чаты не найдены/);
});


test("group chat list can show only conversations with unread messages", () => {
  assert.match(page, /id="gcListFilter"/);
  assert.match(page, /value="unread">С непрочитанными/);
  assert.match(page, /mode==="unread"&&!\(Number\(c\.unreadCount\)>0\)/);
  assert.match(page, /\$\("gcListFilter"\)\.addEventListener\("change",renderList\)/);
  assert.match(css, /\.gc-list-filter/);
});

test("group chat list and history expose accessible retry actions after load failures", () => {
  assert.match(page, /data-retry-chat-list/);
  assert.match(page, /data-retry-chat-thread/);
  assert.match(page, /role="alert"/);
  assert.match(page, /Повторить загрузку/);
  assert.match(read("social-design.css"), /\.sc-error/);
});
