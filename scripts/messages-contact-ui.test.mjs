import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const messages = readFileSync(new URL("../messages.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("../messages.css", import.meta.url), "utf8");
const index = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const groupStyles = readFileSync(new URL("../group-chats.css", import.meta.url), "utf8");
const serviceWorker = readFileSync(new URL("../service-worker.js", import.meta.url), "utf8");

test("personal message contacts render initials and accessible identity", () => {
  assert.match(messages, /function contactInitials\(value\)/);
  assert.match(messages, /class="messages-contact-avatar"/);
  assert.match(messages, /aria-label=/);
  assert.match(messages, /esc\(c\.name\)/);
  assert.match(messages, /Непрочитанных сообщений/);
});

test("contact cards have responsive avatar and keyboard focus styling", () => {
  assert.match(styles, /\.messages-contact-avatar/);
  assert.match(styles, /\.messages-contact:focus-visible/);
  assert.match(styles, /@media\(max-width:700px\)/);
});

test("the browser receives refreshed message UI assets", () => {
  assert.match(index, /messages\.css\?v=4/);
  assert.match(index, /messages\.js\?v=7/);
});

test("conversation bubbles and composer have responsive accessible styling", () => {
  assert.match(styles, /\.messages-bubble\.mine/);
  assert.match(styles, /\.messages-compose textarea:focus-visible/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(groupStyles, /\.gc-reaction\[aria-pressed="true"\]/);
  assert.match(groupStyles, /\.gc-compose textarea:focus-visible/);
});

test("updated chat styles are versioned and cached", () => {
  assert.match(index, /group-chats\.css\?v=7/);
  assert.match(index, /service-worker\\.js\\?v=519/);
  assert.match(serviceWorker, /portal-cache-v535/);
  assert.match(serviceWorker, /\.\/messages\.css/);
  assert.match(serviceWorker, /\.\/group-chats\.css/);
});
