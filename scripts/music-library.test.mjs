import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (name) => fs.readFileSync(new URL("../" + name, import.meta.url), "utf8");
const backend = read("Code.gs");
const api = read("api.js");
const ui = read("music-library.js");
const social = read("social-community.js");
const html = read("index.html");
const worker = read("service-worker.js");

test("music tracks support a separate authorized direct-audio URL without changing source links", () => {
  assert.match(backend, /MusicTracks: \["TrackId", "Title", "Artist", "Genre", "SourceName", "SourceUrl", "AddedBy", "AddedAt", "Active", "AudioUrl"\]/);
  assert.match(backend, /audioUrl:String\(row\[map\.AudioUrl\]\|\|""\)/);
  assert.match(backend, /Прямая аудиоссылка должна вести по HTTPS на MP3, OGG, WAV, M4A, AAC или FLAC/);
  assert.match(backend, /musicTracks_\(\)\.appendRow\(\[id,title,artist,genre,sourceName,url,user\.email,new Date\(\)\.toISOString\(\),true,audioUrl\]\)/);
});

test("music playlists are stored per account and server checks ownership and track availability", () => {
  assert.match(backend, /MusicPlaylists: \["PlaylistId", "OwnerEmail", "Title", "TrackIdsJson", "CreatedAt", "UpdatedAt"\]/);
  ["createMusicPlaylist_", "updateMusicPlaylist_", "deleteMusicPlaylist_"].forEach((name) => assert.ok(backend.includes("function " + name + "(data)")));
  assert.match(backend, /musicPlaylistRow_\(id,user\.email\)/);
  assert.match(backend, /В плейлисте есть недоступная композиция/);
  assert.match(backend, /В одном плейлисте может быть не более 100 композиций/);
  ["createmusicplaylist", "updatemusicplaylist", "deletemusicplaylist"].forEach((action) => assert.ok(backend.includes('case "' + action + '"')));
  ["createMusicPlaylist", "updateMusicPlaylist", "deleteMusicPlaylist"].forEach((method) => assert.ok(api.includes(method + ":function")));
});

test("music library provides search, favorites, playlist controls and a native playback queue", () => {
  for (const phrase of ["musicSearch", "musicFilter", "musicTargetPlaylist", "musicPlaylistForm", "musicAudio", "musicPrevious", "musicNext", "data-play", "data-fav", "data-add", "audio.onended", "audio.play()"]) {
    assert.ok(ui.includes(phrase), "missing music feature: " + phrase);
  }
  assert.match(ui, /toLocaleLowerCase\("ru-RU"\)/);
  assert.match(ui, /window\.API\.toggleMusicFavorite/);
  assert.match(ui, /window\.API\.createMusicPlaylist/);
  assert.match(ui, /window\.API\.updateMusicPlaylist/);
  assert.match(ui, /window\.API\.deleteMusicPlaylist/);
  assert.match(ui, /window\.API\.getMusicLibrary/);
  assert.match(social, /if\(window\.renderMusicLibraryPage\)return window\.renderMusicLibraryPage\(\)/);
  assert.match(html, /music-library\.js\?v=2/);
  assert.match(worker, /portal-cache-v\d+/);
  assert.match(worker, /\.\/music-library\.js/);
});



test("music library keeps the shared social navigation visible above search and playlists", () => {
  assert.match(ui, /window\.renderSocialHubNav\?window\.renderSocialHubNav\(\):''/);
  assert.match(ui, /Музыкальная библиотека/);
  assert.match(html, /music-library\.js\?v=2/);
});
