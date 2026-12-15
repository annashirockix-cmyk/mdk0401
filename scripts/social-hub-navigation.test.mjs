import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (name) => fs.readFileSync(new URL("../" + name, import.meta.url), "utf8");
const social = read("social-community.js");
const group = read("group-chats.js");

test("social pages share a VK and Telegram-style top navigation with active route state", () => {
  assert.match(social, /window\.renderSocialHubNav=renderSocialHubNav/);
  assert.match(social, /aria-label="Навигация по социальной части"/);
  for (const route of ["feed", "group-chats", "messages", "music", "moments", "my-texts"]) {
    assert.ok(social.includes('["' + route + '"'), "missing social destination " + route);
  }
  assert.match(social, /aria-current="page"/);
  assert.match(social, /overflow-x:auto/);
  assert.match(social, /renderSocialHubNav\(\)/);
});

test("group chat list and message thread are integrated into the same social navigation", () => {
  assert.match(group, /window\.renderSocialHubNav\?window\.renderSocialHubNav\(\)/);
  assert.match(group, /messages-sidebar/);
  assert.match(group, /messages-thread/);
  assert.match(group, /Создать канал/);
  assert.match(group, /Создать групповой чат/);
});


test("social feed and personal messages expose retry controls after load failures", () => {
 const feed = read("social-community.js");
 const messages = read("messages.js");
 const html = read("index.html");
 assert.match(feed, /data-retry-feed/);
 assert.match(feed, /role="alert"/);
 assert.match(messages, /data-retry-contacts/);
 assert.match(messages, /data-retry-thread/);
 assert.match(messages, /role="alert"/);
 assert.ok(messages.includes('function setStatus(s){var node=$("messagesStatus");if(node)node.textContent=s||"";}'));
 assert.ok(group.includes('function status(t){var node=$("gcStatus");if(node)node.textContent=t||"";}'));
 assert.ok(html.includes("social-community.js?v=11"));
 assert.ok(html.includes("messages.js?v=7"));
 assert.ok(read("social-design.css").includes(".sc-error"));
});


test("private profile cabinet is reachable from shared social navigation without inventing public presence", () => {
  const app = read("app.js");
  const styles = read("social-design.css");
  assert.ok(social.includes('["profile","👤","Профиль"]'));
  assert.match(app, /window\.renderSocialHubNav\) app\.appendChild/);
  assert.match(app, /profile-social-hero/);
  assert.match(app, /profile-social-card/);
  assert.match(app, /#\/account/);
  assert.match(styles, /\.profile-cover/);
  assert.doesNotMatch(app, /data-online|onlineStatus|В сети/);
});


test("social feed search filters loaded posts by author, publication text and comments without changing the API", () => {
  assert.match(social, /id="scFeedSearch"/);
  assert.match(social, /loadedPosts\.filter/);
  assert.match(social, /p\.authorName,p\.body,comments/);
  assert.match(social, /Поиск выполняется по публикациям, которые сейчас загружены в ленту/);
  assert.match(social, /API\.getSocialFeed\(\)/);
  assert.doesNotMatch(social, /searchSocialFeed|searchFeedPosts/);
  assert.ok(read("index.html").includes("social-community.js?v=11"));
  assert.ok(read("service-worker.js").includes("portal-cache-v533"));
});
