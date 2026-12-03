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
