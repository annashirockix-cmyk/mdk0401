import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const messages = readFileSync(new URL("../messages.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("../messages.css", import.meta.url), "utf8");
const index = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("personal message contacts render initials and accessible identity", () => {
  assert.match(messages, /function contactInitials\(value\)/);
  assert.match(messages, /class="messages-contact-avatar"/);
  assert.match(messages, /aria-label=/);
  assert.match(messages, /esc\\(c\\.name\\)/);
  assert.match(messages, /Непрочитанных сообщений/);
});

test("contact cards have responsive avatar and keyboard focus styling", () => {
  assert.match(styles, /\.messages-contact-avatar/);
  assert.match(styles, /\.messages-contact:focus-visible/);
  assert.match(styles, /@media\(max-width:700px\)/);
});

test("the browser receives refreshed message UI assets", () => {
  assert.match(index, /messages\.css\?v=3/);
  assert.match(index, /messages\.js\?v=7/);
});
