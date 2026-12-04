import test from "node:test";
import assert from "node:assert/strict";
import { WEB_CLIENT_HEADER, isOwnApi, installWebClientHeader } from "../../src/lib/web-client.js";

const O = "https://app.wordly.test";

test("isOwnApi: chỉ /api/* cùng origin", () => {
  assert.equal(isOwnApi("/api/translate", O), true);
  assert.equal(isOwnApi(`${O}/api/tts`, O), true);
  assert.equal(isOwnApi("https://api.datamuse.com/words?sp=a*", O), false);
  assert.equal(isOwnApi("https://x.supabase.co/rest/v1/words", O), false);
  assert.equal(isOwnApi("/privacy", O), false);
  assert.equal(isOwnApi(new URL(`${O}/api/quiz`), O), true);
});

function fakeWin() {
  const calls = [];
  return { calls, location: { origin: O }, fetch: async (input, init) => { calls.push({ input, init }); return { ok: true }; } };
}
const header = (init) => new Headers(init?.headers).get(WEB_CLIENT_HEADER);

test("installWebClientHeader: gắn header vào /api, giữ header cũ", async () => {
  assert.equal(WEB_CLIENT_HEADER, "X-Wordly-Client");
  const w = fakeWin();
  installWebClientHeader(w);
  await w.fetch("/api/translate", { method: "POST", headers: { "Content-Type": "application/json" } });
  await w.fetch("/api/tts", { headers: new Headers({ Accept: "audio/mpeg" }) });
  await w.fetch("/api/profile");
  assert.equal(header(w.calls[0].init), "web");
  assert.equal(new Headers(w.calls[0].init.headers).get("content-type"), "application/json");
  assert.equal(w.calls[0].init.method, "POST");
  assert.equal(new Headers(w.calls[1].init.headers).get("accept"), "audio/mpeg");
  assert.equal(header(w.calls[2].init), "web");
});

test("installWebClientHeader: request ra ngoài không bị gắn (tránh CORS preflight)", async () => {
  const w = fakeWin();
  installWebClientHeader(w);
  await w.fetch("https://api.datamuse.com/words?sp=de*");
  assert.equal(header(w.calls[0].init), null);
});

test("installWebClientHeader: gọi 2 lần không bọc 2 lớp", async () => {
  const w = fakeWin();
  installWebClientHeader(w);
  const once = w.fetch;
  installWebClientHeader(w);
  assert.equal(w.fetch, once);
});

test("layout render WebClientHeader", async () => {
  const { readFileSync } = await import("node:fs");
  const layout = readFileSync(new URL("../../src/app/layout.js", import.meta.url), "utf8");
  assert.match(layout, /import WebClientHeader from "@\/components\/layout\/WebClientHeader"/);
  assert.match(layout, /<WebClientHeader \/>/);
});

import { LIMIT_EVENT } from "../../src/lib/web-client.js";

test("402 từ /api → phát sự kiện wordly:limit với body server", async () => {
  assert.equal(LIMIT_EVENT, "wordly:limit");
  const events = [];
  const w = {
    location: { origin: O },
    fetch: async () => new Response(JSON.stringify({ error: "Hết lượt", code: "limit_image", limit: 1 }), { status: 402 }),
    dispatchEvent: (e) => events.push(e),
  };
  installWebClientHeader(w);
  const res = await w.fetch("/api/translate/image", { method: "POST" });
  assert.equal(res.status, 402);
  assert.equal(await res.json().then((b) => b.code), "limit_image", "trang vẫn đọc được body");
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(events.length, 1);
  assert.equal(events[0].type, "wordly:limit");
  assert.deepEqual(events[0].detail, { error: "Hết lượt", code: "limit_image", limit: 1 });
});

test("không phải 402 hoặc request ngoài → không phát sự kiện", async () => {
  const events = [];
  const w = { location: { origin: O }, fetch: async () => new Response("{}", { status: 402 }), dispatchEvent: (e) => events.push(e) };
  installWebClientHeader(w);
  await w.fetch("https://api.datamuse.com/x");
  const w2 = { location: { origin: O }, fetch: async () => new Response("{}", { status: 200 }), dispatchEvent: (e) => events.push(e) };
  installWebClientHeader(w2);
  await w2.fetch("/api/translate");
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(events.length, 0);
});
