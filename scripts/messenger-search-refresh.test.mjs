import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync(new URL("../messages.js", import.meta.url), "utf8");
const styles = fs.readFileSync(new URL("../messages.css", import.meta.url), "utf8");

test("messenger exposes accessible contact search and refresh controls", () => {
  assert.match(source, /id="messagesSearch"/);
  assert.match(source, /for="messagesSearch"/);
  assert.match(source, /id="messagesRefresh"/);
  assert.match(source, /aria-label="Обновить список собеседников"/);
  assert.match(source, /messagesRefreshThread/);
});

test("contact search filters locally by name, group and localized role without exposing email", () => {
  assert.match(source, /searchQuery\.trim\(\)\.toLocaleLowerCase\("ru-RU"\)/);
  assert.match(source, /\[c\.name,c\.group,c\.role===/);
  assert.match(source, /По вашему запросу ничего не найдено/);
  assert.match(source, /esc\(c\.name\)/);
  assert.match(source, /data-email=/);
});

test("refresh controls reload the existing authorized contact and thread APIs", () => {
  assert.match(source, /loadContacts\(active\)/);
  assert.match(source, /threadRefresh\.onclick=function\(\)\{loadThread\(\);\}/);
  assert.match(source, /window\.API\.getMessageContacts\(select\.value\)/);
  assert.match(source, /window\.API\.getMessages\(select\.value,active\)/);
  assert.match(source, /return \{success:false,error:e\.message\}/);
  assert.match(source, /result&&result\.success===false\?result\.error/);
});

test("search and refresh controls remain responsive on narrow screens", () => {
  assert.match(styles, /\.messages-sidebar-head/);
  assert.match(styles, /\.messages-search/);
  assert.match(styles, /@media\(max-width:700px\)/);
});

test("personal messages share the social hub navigation", () => {
  assert.match(messages, /window\.renderSocialHubNav\?window\.renderSocialHubNav\(\)/);
});
