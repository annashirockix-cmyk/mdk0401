import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../Code.gs", import.meta.url), "utf8");
const start = source.indexOf("/* ---------- Private group chats and channels ---------- */");
const end = source.indexOf("/* ---------- In-app notifications ---------- */", start);
assert.ok(start >= 0 && end > start, "group chat backend section exists");
const backend = source.slice(start, end);

function makeHarness() {
  class Sheet {
    constructor(headers) { this.rows = [headers.slice()]; }
    getLastRow() { return this.rows.length; }
    getLastColumn() { return this.rows[0].length; }
    getDataRange() { return this.getRange(1, 1, this.rows.length, this.rows[0].length); }
    getRange(row, col, numRows = 1, numCols = 1) {
      const self = this;
      return {
        getValues() {
          return Array.from({length:numRows}, (_, r) =>
            Array.from({length:numCols}, (_, c) => (self.rows[row - 1 + r] || [])[col - 1 + c] ?? ""));
        },
        setValues(values) {
          values.forEach((line, r) => {
            while (self.rows.length <= row - 1 + r) self.rows.push(new Array(self.getLastColumn()).fill(""));
            line.forEach((value, c) => { self.rows[row - 1 + r][col - 1 + c] = value; });
          });
        },
        setValue(value) {
          while (self.rows.length < row) self.rows.push(new Array(self.getLastColumn()).fill(""));
          self.rows[row - 1][col - 1] = value;
        }
      };
    }
    appendRow(row) { this.rows.push(row.slice()); }
  }
  const headers = {
    ChatConversations:["ConversationId","Type","Title","Description","CourseId","CreatedBy","CreatedAt","UpdatedAt","LastMessageAt","LastMessagePreview","Status","JoinPolicy"],
    ChatMembers:["ConversationId","MemberEmail","Role","AddedBy","AddedAt","LastReadAt","MutedAt","Status"],
    ChatMessages:["MessageId","ConversationId","SenderEmail","Body","CreatedAt","EditedAt","DeletedAt","ReplyToMessageId","ClientNonce"],
    ChatAttachments:["Id","ConversationId","MessageId","UploadedBy","DriveFileId","FileName","MimeType","Size","Status","CreatedAt"],
    SavedMessages:["Id","OwnerEmail","Body","CreatedAt","UpdatedAt","Kind","ConversationId","MessageId","SenderEmail","ChatTitle","MessageCreatedAt","AttachmentSummary"]
  };
  const sheets = Object.fromEntries(Object.entries(headers).map(([name, cols]) => [name, new Sheet(cols)]));
  const users = {
    a:{email:"a@example.test",name:"Alice",role:"student",courses:"C1"},
    b:{email:"b@example.test",name:"Bob",role:"student",courses:"C1"},
    c:{email:"c@example.test",name:"Carol",role:"student",courses:"C2"},
    t:{email:"t@example.test",name:"Teacher",role:"teacher",courses:"C1"},
    admin:{email:"admin@example.test",name:"Admin",role:"admin",courses:""}
  };
  const notifications = [];
  let uuid = 0;
  const sandbox = {
    Date, JSON, Math, String, Number, Object, Array, Set, Error,
    Utilities:{getUuid:()=> "id-"+String(++uuid).padStart(4,"0")},
    LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
    auth_:data=>{const user=users[data.token];if(!user)throw new Error("auth");return user;},
    hasCourseAccess_:(user,course)=>user.role==="admin" || String(user.courses||"").split(",").includes(course),
    userByEmail_:email=>Object.values(users).find(u=>u.email===email) || null,
    email_:value=>String(value||"").trim().toLowerCase(),
    ensureSheet_:name=>sheets[name],
    chatConversations_:()=>sheets.ChatConversations,
    chatMembers_:()=>sheets.ChatMembers,
    chatMessages_:()=>sheets.ChatMessages,
    savedMessages_:()=>sheets.SavedMessages,
    headerMap_:sheet=>Object.fromEntries(sheet.getRange(1,1,1,sheet.getLastColumn()).getValues()[0].map((h,i)=>[h,i])),
    appendMappedRecord_:(sheet,record)=>{
      const map=sandbox.headerMap_(sheet), row=new Array(sheet.getLastColumn()).fill("");
      Object.entries(record).forEach(([key,value])=>{if(map[key]!==undefined)row[map[key]]=value;});
      sheet.appendRow(row);
    },
    updateMappedRecord_:(sheet,rowNumber,record)=>{
      const map=sandbox.headerMap_(sheet), row=sheet.getRange(rowNumber,1,1,sheet.getLastColumn()).getValues()[0];
      Object.entries(record).forEach(([key,value])=>{if(map[key]!==undefined)row[map[key]]=value;});
      sheet.getRange(rowNumber,1,1,row.length).setValues([row]);
    },
    createNotification_:(email,type,title,message,courseId,relatedId)=>notifications.push({email,type,title,message,courseId,relatedId})
  };
  vm.runInNewContext(backend, sandbox);
  return {api:sandbox,sheets,users,notifications};
}
const auth = token => ({token});

test("non-members cannot discover or read a private conversation", () => {
  const h=makeHarness(), created=h.api.createChatConversation_({...auth("a"),type:"group",title:"C1 group",courseId:"C1"});
  assert.throws(()=>h.api.getChatMessages_({...auth("c"),conversationId:created.conversationId}),/не найден или недоступен/);
  assert.equal(h.api.getChatConversations_(auth("c")).conversations.length,0);
});

test("membership, idempotent sends and private notification text are enforced", () => {
  const h=makeHarness(), created=h.api.createChatConversation_({...auth("a"),title:"Study group",courseId:"C1"});
  h.api.addChatMember_({...auth("a"),conversationId:created.conversationId,memberEmail:"b@example.test"});
  const payload={...auth("b"),conversationId:created.conversationId,body:"Secret discussion",clientNonce:"nonce-1"};
  const first=h.api.sendChatMessage_(payload), replay=h.api.sendChatMessage_(payload);
  assert.equal(first.id,replay.id);
  assert.equal(replay.duplicate,true);
  assert.equal(h.sheets.ChatMessages.getLastRow(),2);
  assert.ok(h.notifications.every(n=>!n.message.includes("Secret discussion")));
  assert.ok(h.notifications.some(n=>n.message==="Откройте чат, чтобы прочитать новое сообщение."));
});

test("channels are teacher-created and member posting is denied", () => {
  const h=makeHarness();
  assert.throws(()=>h.api.createChatConversation_({...auth("a"),type:"channel",title:"News",courseId:"C1"}),/только преподаватели/);
  const channel=h.api.createChatConversation_({...auth("t"),type:"channel",title:"News",courseId:"C1"});
  h.api.addChatMember_({...auth("t"),conversationId:channel.conversationId,memberEmail:"b@example.test"});
  assert.throws(()=>h.api.sendChatMessage_({...auth("b"),conversationId:channel.conversationId,body:"Hello",clientNonce:"n1"}),/только администраторы/);
  assert.equal(h.api.sendChatMessage_({...auth("t"),conversationId:channel.conversationId,body:"Official post",clientNonce:"n2"}).success,true);
});

test("message pages are bounded and soft-deleted messages disappear", () => {
  const h=makeHarness(), chat=h.api.createChatConversation_({...auth("a"),title:"Pagination",courseId:"C1"}).conversationId;
  h.api.addChatMember_({...auth("a"),conversationId:chat,memberEmail:"b@example.test"});
  const ids=[];
  for(let i=1;i<=4;i++)ids.push(h.api.sendChatMessage_({...auth("a"),conversationId:chat,body:"Message "+i,clientNonce:"n"+i}).id);
  const first=h.api.getChatMessages_({...auth("b"),conversationId:chat,limit:2});
  const second=h.api.getChatMessages_({...auth("b"),conversationId:chat,limit:2,before:first.nextCursor});
  assert.equal(first.messages.length,2);
  assert.equal(second.messages.length,2);
  assert.equal(new Set([...first.messages,...second.messages].map(m=>m.id)).size,4);
  h.api.deleteChatMessage_({...auth("a"),conversationId:chat,messageId:ids[0]});
  const visible=h.api.getChatMessages_({...auth("b"),conversationId:chat,limit:50}).messages;
  assert.ok(!visible.some(m=>m.id===ids[0]));
});

test("course access revocation immediately blocks existing members", () => {
  const h=makeHarness(), chat=h.api.createChatConversation_({...auth("a"),title:"Course group",courseId:"C1"}).conversationId;
  h.api.addChatMember_({...auth("a"),conversationId:chat,memberEmail:"b@example.test"});
  h.users.b.courses="C2";
  assert.throws(()=>h.api.getChatMessages_({...auth("b"),conversationId:chat}),/не найден или недоступен/);
});
