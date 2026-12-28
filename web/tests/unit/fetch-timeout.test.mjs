// Mọi fetch ra dịch vụ ngoài phải có timeout (rà soát NFR 28/12/2026, mục C4).
//
// Vì sao: fetch của Node KHÔNG tự hết hạn. Một nhà cung cấp treo (DeepL,
// Google, Groq, FCM, Resend, JWKS, Apple) giữ request — và cả lượt cron —
// tới khi socket đứt, container web 512 MB dồn request treo. Gemini dịch
// câu là chỗ duy nhất có timeout trước đây.
import { test, describe, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TIMEOUTS, withTimeout } from "../../src/lib/net/fetch-timeout.js";
import { callAI, transcribeAudio, MODELS } from "../../src/lib/ai/ai-models.js";
import { sendFcmMessage } from "../../src/lib/push/fcm-client.js";
import { createGoogleTokenProvider } from "../../src/lib/push/google-access-token.js";
import { renewalSenders } from "../../src/lib/billing/renewal-senders.js";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const okAI = () => new Response(JSON.stringify({ choices: [{ message: { content: "{}" } }] }), { status: 200 });

// fetch giả tôn trọng signal như fetch thật: treo tới khi bị huỷ.
// Timer của AbortSignal.timeout() là unref (không giữ event loop) — fetch thật
// giữ loop bằng socket, fetch giả thì không → Node 22 kết thúc test giữa chừng
// ("Promise resolution is still pending"). Giữ loop bằng một timer ref tới khi abort.
const hangUntilAborted = (signal) => new Promise((_, reject) => {
  const keepAlive = setTimeout(() => {}, 10_000);
  signal.addEventListener("abort", () => { clearTimeout(keepAlive); reject(signal.reason); }, { once: true });
});

describe("withTimeout", () => {
  test("hết hạn → abort với TimeoutError", async () => {
    const s = withTimeout(20);
    assert.equal(s.aborted, false);
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(s.aborted, true);
    assert.equal(s.reason.name, "TimeoutError");
  });

  test("gộp với signal của caller: caller huỷ → abort ngay (AbortError)", () => {
    const ctl = new AbortController();
    const s = withTimeout(10_000, ctl.signal);
    ctl.abort();
    assert.equal(s.aborted, true);
    assert.equal(s.reason.name, "AbortError");
  });

  test("giá trị theo loại: AI dài hơn API thường, JWKS ngắn nhất", () => {
    assert.ok(TIMEOUTS.ai.quality > TIMEOUTS.ai.fast);
    assert.ok(TIMEOUTS.ai.fast >= TIMEOUTS.external);
    assert.ok(TIMEOUTS.jwks <= TIMEOUTS.external);
    for (const role of Object.keys(MODELS)) {
      if (role === "transcribe") continue;
      assert.ok(TIMEOUTS.ai[role] > 0, `thiếu timeout cho vai trò AI ${role}`);
    }
    assert.ok(TIMEOUTS.transcribe > 0);
  });
});

describe("callAI có timeout mặc định mỗi lượt", () => {
  test("không truyền signal vẫn gửi kèm signal", async () => {
    process.env.GEMINI_API_KEY = "k"; process.env.GROQ_API_KEY = "k";
    let seen;
    globalThis.fetch = async (url, init) => { seen = init.signal; return okAI(); };
    await callAI("fast", { messages: [] });
    assert.ok(seen instanceof AbortSignal);
  });

  test("model treo quá timeout → thử bậc kế (không treo cả request)", async () => {
    process.env.GEMINI_API_KEY = "k"; process.env.GROQ_API_KEY = "k";
    let n = 0;
    globalThis.fetch = async (url, init) => { n++; return n === 1 ? hangUntilAborted(init.signal) : okAI(); };
    const { model } = await callAI("fast", { messages: [] }, { timeoutMs: 30 });
    assert.equal(model, MODELS.fast[1].model);
  });

  test("signal của caller đã hết hạn → dừng ngay, không thử model khác", async () => {
    process.env.GEMINI_API_KEY = "k"; process.env.GROQ_API_KEY = "k";
    let n = 0;
    globalThis.fetch = async (url, init) => { n++; return hangUntilAborted(init.signal); };
    await assert.rejects(callAI("fast", { messages: [] }, { signal: AbortSignal.timeout(20) }), (e) => e.name === "TimeoutError");
    assert.equal(n, 1);
  });

  test("transcribeAudio gửi kèm signal", async () => {
    process.env.GROQ_API_KEY = "k";
    let seen;
    globalThis.fetch = async (url, init) => { seen = init.signal; return new Response(JSON.stringify({ text: "hi" }), { status: 200 }); };
    await transcribeAudio(new Blob(["x"]));
    assert.ok(seen instanceof AbortSignal);
  });
});

describe("push / email / token gửi kèm signal", () => {
  test("FCM", async () => {
    let seen;
    await sendFcmMessage({ projectId: "p", accessToken: "a", message: {}, fetchImpl: async (u, init) => { seen = init.signal; return { ok: true, status: 200 }; } });
    assert.ok(seen instanceof AbortSignal);
  });

  test("FCM treo → NETWORK (không throw, không treo lượt cron)", async () => {
    const r = await sendFcmMessage({ projectId: "p", accessToken: "a", message: {}, timeoutMs: 20, fetchImpl: async (u, init) => hangUntilAborted(init.signal) });
    assert.equal(r.ok, false);
    assert.equal(r.code, "NETWORK");
  });

  test("Google OAuth token cho FCM", async () => {
    const { generateKeyPairSync } = await import("node:crypto");
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const sa = { client_email: "x@y.iam.gserviceaccount.com", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) };
    let seen;
    const p = createGoogleTokenProvider({ serviceAccount: sa, fetchImpl: async (u, init) => { seen = init.signal; return { ok: true, status: 200, json: async () => ({ access_token: "AT" }) }; } });
    await p.get();
    assert.ok(seen instanceof AbortSignal);
  });

  test("Resend nhắc gia hạn", async () => {
    let seen;
    const { sendEmail } = renewalSenders({ env: { RESEND_API_KEY: "k" }, fetchImpl: async (u, init) => { seen = init.signal; return { ok: true }; } });
    await sendEmail({ to: "a@b.c", subject: "s", text: "t", html: "h" });
    assert.ok(seen instanceof AbortSignal);
  });
});

// Các chỗ còn lại gọi fetch global trong route/module khó tiêm → kiểm nguồn:
// mọi lời gọi fetch( trong file phải có withTimeout( tương ứng.
describe("nguồn: fetch ra ngoài trong route/lib đều có timeout", () => {
  const files = [
    "src/app/api/tts/route.js",              // Google OAuth + TTS
    "src/lib/admin/daily-report-send.js",     // Resend báo cáo sáng
    "src/lib/translate/engines.js",           // DeepL
    "src/lib/auth/jwks-cache.js",             // JWKS Supabase
    "src/lib/auth/apple-revoke.js",           // Apple token + revoke
    "src/lib/ai/ai-models.js",                // Gemini / Groq
  ];
  for (const f of files) {
    test(f, () => {
      const src = readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
      const fetches = (src.match(/\bfetch(Impl)?\(/g) || []).length;
      const guarded = (src.match(/withTimeout\(/g) || []).length;
      assert.ok(fetches > 0, "không tìm thấy fetch — cập nhật danh sách");
      assert.ok(guarded >= fetches, `${f}: ${fetches} fetch nhưng chỉ ${guarded} withTimeout`);
    });
  }

  test("R2 (S3 client) và Gmail SMTP có timeout kết nối", () => {
    const r2 = readFileSync(new URL("../../src/lib/storage/r2-client.js", import.meta.url), "utf8");
    assert.match(r2, /requestTimeout/);
    const mail = readFileSync(new URL("../../src/lib/email/send-email.js", import.meta.url), "utf8");
    assert.match(mail, /socketTimeout/);
    assert.match(mail, /connectionTimeout/);
  });
});
