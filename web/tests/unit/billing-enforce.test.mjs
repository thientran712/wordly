import test from "node:test";
import assert from "node:assert/strict";
import {
  billingConfig, withAdvancedQuota, withDictionaryQuota, checkPushSlotAllowed, resolveSaveLimit, saveLimitResponse,
} from "../../src/lib/billing/enforce.js";

const NOW = new Date("2026-10-16T05:00:00Z");
const ON = { enforced: true, minBuild: 21 };
const OFF = { enforced: false, minBuild: 21 };
const USER = { id: "u1" };
const PRO_ENT = { source: "app_store", expires_at: "2026-11-16T00:00:00Z" };
const EXPIRED_ENT = { source: "app_store", expires_at: "2026-10-01T00:00:00Z" };

// Deps giả ghi lại mọi lời gọi — để khẳng định "Pro thì không gọi hàm hạn mức".
function fakeDeps({ entitlement = null, usage = {}, reserveResult = { allowed: true, charged: true, charge_id: "c1" }, capAllowed = true, saved = 0, enabledSlots = 0, fail = {} } = {}) {
  const calls = [];
  const rec = (name, ...args) => { calls.push([name, ...args]); if (fail[name]) throw new Error(`${name} hỏng`); };
  return {
    calls,
    names: () => calls.map((c) => c[0]),
    getEntitlement: async () => { rec("getEntitlement"); return entitlement; },
    usageToday: async (key, qk) => { rec("usageToday", key, qk); return { advanced_translate: 0, dictionary: 0, image: 0, voice: 0, known_word: false, ...usage }; },
    reserve: async (kind, limit, key, qk) => { rec("reserve", kind, limit, key, qk); return reserveResult; },
    refund: async (id) => { rec("refund", id); return true; },
    bumpProCap: async (kind, cap, qk) => { rec("bumpProCap", kind, cap, qk); return { allowed: capAllowed }; },
    countSaved: async () => { rec("countSaved"); return saved; },
    countEnabledSlots: async () => { rec("countEnabledSlots"); return enabledSlots; },
  };
}
const ok = (body = { translated: "x" }) => async () => Response.json(body);
const fail502 = async () => Response.json({ error: "AI lỗi" }, { status: 502 });
const runSpy = (fn = ok()) => { const f = async (...a) => { f.n++; f.args = a; return fn(...a); }; f.n = 0; return f; };

test("billingConfig đọc env", () => {
  assert.deepEqual(billingConfig({}), { enforced: false, minBuild: 0 });
  assert.deepEqual(billingConfig({ BILLING_ENFORCE: "1", APP_MIN_BUILD: "21" }), { enforced: true, minBuild: 21 });
});

// ── Dịch nâng cao ────────────────────────────────────────────────────────────
test("advanced: tắt chặn → chạy y như cũ, không đụng DB billing", async () => {
  const deps = fakeDeps();
  const run = runSpy();
  const res = await withAdvancedQuota({ config: OFF, user: null, build: null, kind: "sentence", deps, now: NOW }, run);
  assert.equal(res.status, 200);
  assert.equal(run.n, 1);
  assert.deepEqual(deps.calls, []);
});

test("advanced: build cũ / thiếu header → 426, không gọi AI", async () => {
  for (const build of [null, "20"]) {
    const deps = fakeDeps();
    const run = runSpy();
    const res = await withAdvancedQuota({ config: ON, user: USER, build, kind: "image", deps, now: NOW }, run);
    assert.equal(res.status, 426);
    assert.deepEqual(await res.json(), { error: "Phiên bản Wordly này đã cũ, hãy cập nhật trên App Store để tiếp tục.", code: "update_required" });
    assert.equal(run.n, 0);
  }
});

test("advanced: khách khi đang chặn → 401, không gọi AI", async () => {
  const run = runSpy();
  const res = await withAdvancedQuota({ config: ON, user: null, build: "21", kind: "sentence", deps: fakeDeps(), now: NOW }, run);
  assert.equal(res.status, 401);
  assert.equal(run.n, 0);
});

test("advanced miễn phí: còn lượt → GIỮ lượt nguyên tử TRƯỚC khi gọi AI, thành công thì giữ luôn", async () => {
  const deps = fakeDeps();
  let reservedBeforeRun = false;
  const run = runSpy(async () => { reservedBeforeRun = deps.names().includes("reserve"); return Response.json({ translated: "x" }); });
  const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "sentence", deps, now: NOW }, run);
  assert.equal(res.status, 200);
  assert.equal(run.n, 1);
  assert.ok(reservedBeforeRun, "phải giữ lượt trước khi gọi AI (request song song không vượt hạn mức)");
  assert.deepEqual(deps.calls.find((c) => c[0] === "reserve"), ["reserve", "advanced_translate", 5, undefined, undefined]);
  assert.ok(!deps.names().includes("refund"));
  assert.ok(!deps.names().includes("usageToday"), "không cần đọc trước — hàm giữ lượt tự kiểm");
});

test("advanced miễn phí: giữ lượt bị từ chối (hết lượt) → 402, không gọi AI, không hoàn", async () => {
  const deps = fakeDeps({ reserveResult: { allowed: false, used: 5 } });
  const run = runSpy();
  const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "sentence", deps, now: NOW }, run);
  assert.equal(res.status, 402);
  const body = await res.json();
  assert.equal(body.code, "limit_advanced_translate");
  assert.equal(body.limit, 5);
  assert.equal(run.n, 0);
  assert.ok(!deps.names().includes("refund"));
});

test("advanced miễn phí: AI lỗi (5xx/4xx) → hoàn lượt đã giữ", async () => {
  for (const status of [502, 422, 504]) {
    const deps = fakeDeps();
    const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "image", deps, now: NOW },
      async () => Response.json({ error: "x" }, { status }));
    assert.equal(res.status, status);
    assert.deepEqual(deps.calls.find((c) => c[0] === "refund"), ["refund", "c1"], `status ${status}`);
  }
});

test("advanced miễn phí: AI throw → hoàn lượt, lỗi đi tiếp", async () => {
  const deps = fakeDeps();
  await assert.rejects(withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "image", deps, now: NOW },
    async () => { throw new Error("timeout"); }));
  assert.deepEqual(deps.calls.find((c) => c[0] === "refund"), ["refund", "c1"]);
});

test("advanced miễn phí: lượt không bị trừ (key đã trừ, charge_id null) → AI lỗi không gọi hoàn", async () => {
  const deps = fakeDeps({ reserveResult: { allowed: true, charged: false, charge_id: null } });
  await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "sentence", deps, now: NOW }, fail502);
  assert.ok(!deps.names().includes("refund"));
});

test("advanced miễn phí: hoàn lượt lỗi → vẫn trả phản hồi gốc", async () => {
  const deps = fakeDeps({ fail: { refund: true } });
  const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "sentence", deps, now: NOW }, fail502);
  assert.equal(res.status, 502);
});

test("advanced Pro: không gọi hàm hạn mức nào (usageToday/reserve), chỉ trần chống lạm dụng", async () => {
  const deps = fakeDeps({ entitlement: PRO_ENT, usage: { advanced_translate: 99 } });
  const run = runSpy();
  const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "image", deps, now: NOW }, run);
  assert.equal(res.status, 200);
  assert.equal(run.n, 1);
  assert.deepEqual(deps.names(), ["getEntitlement", "bumpProCap"]);
  assert.deepEqual(deps.calls[1], ["bumpProCap", "image", 30, undefined]);
});

test("advanced Pro: chạm trần chống lạm dụng → 402 với trần của loại đó", async () => {
  const deps = fakeDeps({ entitlement: PRO_ENT, capAllowed: false });
  const run = runSpy();
  const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "sentence", deps, now: NOW }, run);
  assert.equal(res.status, 402);
  const body = await res.json();
  assert.equal(body.code, "limit_advanced_translate");
  assert.equal(body.limit, 200);
  assert.equal(run.n, 0);
});

test("advanced: Pro đã hết hạn → về miễn phí", async () => {
  const deps = fakeDeps({ entitlement: EXPIRED_ENT, reserveResult: { allowed: false } });
  const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "sentence", deps, now: NOW }, runSpy());
  assert.equal(res.status, 402);
});

// NFR C8 (28/12/2026): đường tốn tiền AI ĐÓNG khi DB billing lỗi — trước đây
// cho qua nên DB lỗi = AI không giới hạn.
test("advanced: giữ lượt lỗi (DB billing) → 503 thân thiện, KHÔNG gọi AI", async () => {
  const deps = fakeDeps({ fail: { reserve: true } });
  const run = runSpy();
  const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "sentence", deps, now: NOW }, run);
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.code, "billing_unavailable");
  assert.match(body.error, /thử lại/);
  assert.equal(run.n, 0);
});

test("advanced: đọc quyền Pro lỗi → 503, KHÔNG gọi AI", async () => {
  const deps = fakeDeps({ fail: { getEntitlement: true } });
  const run = runSpy();
  const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "image", deps, now: NOW }, run);
  assert.equal(res.status, 503);
  assert.equal(run.n, 0);
});

test("advanced Pro: trần chống lạm dụng lỗi → vẫn cho (đã xác nhận Pro trả tiền; rate limit thô vẫn chặn)", async () => {
  const deps = fakeDeps({ entitlement: PRO_ENT, fail: { bumpProCap: true } });
  const run = runSpy();
  const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "sentence", deps, now: NOW }, run);
  assert.equal(res.status, 200);
  assert.equal(run.n, 1);
});

// ── Tra từ ───────────────────────────────────────────────────────────────────
const dictOk = (detail = { word: "x" }) => runSpy(async () => Response.json({ detail }));

test("dictionary: tắt chặn → như cũ", async () => {
  const deps = fakeDeps();
  const run = dictOk();
  const res = await withDictionaryQuota({ config: OFF, user: USER, build: null, wordKey: "x", deps, now: NOW }, run);
  assert.equal(res.status, 200);
  assert.deepEqual(deps.calls, []);
  assert.deepEqual(run.args, [{ cacheOnly: false }]);
});

test("dictionary: từ đã biết → miễn phí, không trừ, không cần header mới (widget app cũ vẫn chạy)", async () => {
  const deps = fakeDeps({ usage: { known_word: true, dictionary: 5 } });
  const run = dictOk();
  const res = await withDictionaryQuota({ config: ON, user: USER, build: null, wordKey: "resilient", deps, now: NOW }, run);
  assert.equal(res.status, 200);
  assert.equal(run.n, 1);
  assert.ok(!deps.names().includes("reserve"));
});

test("dictionary: từ mới + build cũ → 426", async () => {
  const run = dictOk();
  const res = await withDictionaryQuota({ config: ON, user: USER, build: null, wordKey: "new", deps: fakeDeps(), now: NOW }, run);
  assert.equal(res.status, 426);
  assert.equal(run.n, 0);
});

test("dictionary: từ mới còn lượt → giữ lượt TRƯỚC khi tra, ra nghĩa thì giữ luôn", async () => {
  const deps = fakeDeps({ usage: { dictionary: 2 } });
  let reservedBeforeRun = false;
  const run = runSpy(async () => { reservedBeforeRun = deps.names().includes("reserve"); return Response.json({ detail: { word: "new" } }); });
  const res = await withDictionaryQuota({ config: ON, user: USER, build: "21", wordKey: "new", deps, now: NOW }, run);
  assert.equal(res.status, 200);
  assert.ok(reservedBeforeRun);
  assert.deepEqual(deps.calls.find((c) => c[0] === "reserve"), ["reserve", "dictionary", 5, "new", undefined]);
  assert.ok(!deps.names().includes("refund"));
});

test("dictionary: từ mới hết lượt → 402 limit_dictionary, không gọi AI", async () => {
  const run = dictOk();
  const res = await withDictionaryQuota({ config: ON, user: USER, build: "21", wordKey: "new", deps: fakeDeps({ reserveResult: { allowed: false } }), now: NOW }, run);
  assert.equal(res.status, 402);
  assert.deepEqual(await res.json().then((b) => [b.code, b.limit]), ["limit_dictionary", 5]);
  assert.equal(run.n, 0);
});

test("dictionary: không ra nghĩa (detail null) hoặc lỗi → hoàn lượt đã giữ", async () => {
  for (const run of [dictOk(null), runSpy(fail502)]) {
    const deps = fakeDeps();
    await withDictionaryQuota({ config: ON, user: USER, build: "21", wordKey: "zzz", deps, now: NOW }, run);
    assert.deepEqual(deps.calls.find((c) => c[0] === "refund"), ["refund", "c1"]);
  }
});

test("dictionary: DB billing lỗi → chỉ trả từ cache (không gọi AI); cache không có → 503", async () => {
  for (const fail of [{ getEntitlement: true }, { usageToday: true }, { reserve: true }]) {
    const hit = dictOk({ word: "cached" });
    const res = await withDictionaryQuota({ config: ON, user: USER, build: "21", wordKey: "cached", deps: fakeDeps({ fail }), now: NOW }, hit);
    assert.equal(res.status, 200, JSON.stringify(fail));
    assert.deepEqual(hit.args, [{ cacheOnly: true }]);
    const miss = dictOk(null);
    const res2 = await withDictionaryQuota({ config: ON, user: USER, build: "21", wordKey: "new", deps: fakeDeps({ fail }), now: NOW }, miss);
    assert.equal(res2.status, 503, JSON.stringify(fail));
    assert.equal((await res2.json()).code, "billing_unavailable");
    assert.deepEqual(miss.args, [{ cacheOnly: true }]);
  }
});

test("dictionary: Pro → không gọi hàm hạn mức", async () => {
  const deps = fakeDeps({ entitlement: PRO_ENT });
  const res = await withDictionaryQuota({ config: ON, user: USER, build: "21", wordKey: "new", deps, now: NOW }, dictOk());
  assert.equal(res.status, 200);
  assert.deepEqual(deps.names(), ["getEntitlement"]);
});

test("dictionary: purpose=widget từ mới → chỉ cache, không tính, không 426", async () => {
  const deps = fakeDeps({ usage: { dictionary: 5 } });
  const run = dictOk();
  const res = await withDictionaryQuota({ config: ON, user: USER, build: null, wordKey: "new", purpose: "widget", deps, now: NOW }, run);
  assert.equal(res.status, 200);
  assert.deepEqual(run.args, [{ cacheOnly: true }]);
  assert.ok(!deps.names().includes("reserve"));
});

test("dictionary: khách khi đang chặn → chỉ cache", async () => {
  const deps = fakeDeps();
  const run = dictOk();
  await withDictionaryQuota({ config: ON, user: null, build: "21", wordKey: "new", deps, now: NOW }, run);
  assert.deepEqual(run.args, [{ cacheOnly: true }]);
  assert.deepEqual(deps.calls, []);
});

// ── Khung giờ nhắc ───────────────────────────────────────────────────────────
test("push slot: miễn phí đã có 1 khung bật → 402 limit_push_slots; 0 → cho", async () => {
  const res = await checkPushSlotAllowed({ config: ON, user: USER, build: "21", deps: fakeDeps({ enabledSlots: 1 }), now: NOW });
  assert.equal(res.status, 402);
  assert.deepEqual(await res.json().then((b) => [b.code, b.limit]), ["limit_push_slots", 1]);
  assert.equal(await checkPushSlotAllowed({ config: ON, user: USER, build: "21", deps: fakeDeps({ enabledSlots: 0 }), now: NOW }), null);
});

test("push slot: Pro tới 10; tắt chặn → không đụng gì; build cũ → 426", async () => {
  assert.equal(await checkPushSlotAllowed({ config: ON, user: USER, build: "21", deps: fakeDeps({ entitlement: PRO_ENT, enabledSlots: 5 }), now: NOW }), null);
  const full = await checkPushSlotAllowed({ config: ON, user: USER, build: "21", deps: fakeDeps({ entitlement: PRO_ENT, enabledSlots: 10 }), now: NOW });
  assert.equal(full.status, 402);
  const off = fakeDeps({ enabledSlots: 5 });
  assert.equal(await checkPushSlotAllowed({ config: OFF, user: USER, build: null, deps: off, now: NOW }), null);
  assert.deepEqual(off.calls, []);
  assert.equal((await checkPushSlotAllowed({ config: ON, user: USER, build: "3", deps: fakeDeps(), now: NOW })).status, 426);
});

test("app huỷ request (signal aborted) trước khi xong → hoàn lượt", async () => {
  const ac = new AbortController();
  const deps = fakeDeps();
  const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "sentence", deps, now: NOW, signal: ac.signal },
    async () => { ac.abort(); return Response.json({ translated: "x" }); });
  assert.equal(res.status, 200);
  assert.ok(deps.names().includes("refund"));
  const d2 = fakeDeps();
  const ac2 = new AbortController();
  await withDictionaryQuota({ config: ON, user: USER, build: "21", wordKey: "new", deps: d2, now: NOW, signal: ac2.signal },
    async () => { ac2.abort(); return Response.json({ detail: { word: "new" } }); });
  assert.ok(d2.names().includes("refund"));
});

// ── quota_key: một câu đang soạn (dịch trực tiếp khi gõ/nói) = một lượt ──────
const KEY = "3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b";

test("quota_key: chuyển xuống hàm giữ lượt (câu / giọng nói)", async () => {
  for (const [kind, counter, limit] of [["sentence", "advanced_translate", 5], ["voice", "voice", 1]]) {
    const deps = fakeDeps();
    await withAdvancedQuota({ config: ON, user: USER, build: "21", kind, quotaKey: KEY, deps, now: NOW }, runSpy());
    assert.deepEqual(deps.calls.find((c) => c[0] === "reserve"), ["reserve", counter, limit, undefined, KEY]);
  }
});

test("quota_key: ảnh luôn tính theo request (bỏ key)", async () => {
  const deps = fakeDeps();
  await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "image", quotaKey: KEY, deps, now: NOW }, runSpy());
  assert.deepEqual(deps.calls.find((c) => c[0] === "reserve"), ["reserve", "image", 1, undefined, undefined]);
});

test("quota_key sai định dạng → coi như không có key (tính theo request)", async () => {
  const deps = fakeDeps();
  await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "sentence", quotaKey: "not-a-uuid", deps, now: NOW }, runSpy());
  assert.deepEqual(deps.calls.find((c) => c[0] === "reserve"), ["reserve", "advanced_translate", 5, undefined, undefined]);
});

test("quota_key: đã hết lượt nhưng key đã trừ hôm nay → vẫn dịch (không 402 giữa câu)", async () => {
  const deps = fakeDeps({ reserveResult: { allowed: true, charged: false, charge_id: null } });
  const run = runSpy();
  const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "sentence", quotaKey: KEY, deps, now: NOW }, run);
  assert.equal(res.status, 200);
  assert.equal(run.n, 1);
});

test("quota_key: đã hết lượt + key mới → 402, không gọi AI", async () => {
  const deps = fakeDeps({ reserveResult: { allowed: false } });
  const run = runSpy();
  const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "sentence", quotaKey: KEY, deps, now: NOW }, run);
  assert.equal(res.status, 402);
  assert.equal(run.n, 0);
});

test("quota_key Pro: trần chống lạm dụng cũng gộp theo key (không gọi hàm hạn mức)", async () => {
  const deps = fakeDeps({ entitlement: PRO_ENT });
  await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "sentence", quotaKey: KEY, deps, now: NOW }, runSpy());
  assert.deepEqual(deps.calls, [["getEntitlement"], ["bumpProCap", "sentence", 200, KEY]]);
});

test("billingConfig: tài khoản test được bật chặn theo userId", () => {
  const A = "11111111-1111-4111-8111-111111111111";
  assert.equal(billingConfig({ BILLING_ENFORCE_TEST_USERS: A }, A).enforced, true);
  assert.equal(billingConfig({ BILLING_ENFORCE_TEST_USERS: A }).enforced, false);
});

// ── Ảnh / giọng nói: free 1 lượt/ngày MỖI LOẠI, tách khỏi 5 lượt câu dài (chủ dự án chốt 11/11/2026)
test("ảnh/giọng nói miễn phí: lượt đầu trong ngày → dịch rồi trừ vào bộ đếm riêng", async () => {
  for (const kind of ["image", "voice"]) {
    const deps = fakeDeps();
    const run = runSpy();
    const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind, deps, now: NOW }, run);
    assert.equal(res.status, 200, `${kind}: bộ đếm riêng`);
    assert.equal(run.n, 1);
    assert.deepEqual(deps.calls.find((c) => c[0] === "reserve"), ["reserve", kind, 1, undefined, undefined]);
  }
});

test("ảnh/giọng nói miễn phí: lượt 2 trong ngày → 402 mã riêng, không gọi AI, không trừ", async () => {
  for (const kind of ["image", "voice"]) {
    const deps = fakeDeps({ reserveResult: { allowed: false } });
    const run = runSpy();
    const res = await withAdvancedQuota({ config: ON, user: USER, build: "25", kind, deps, now: NOW }, run);
    assert.equal(res.status, 402);
    const body = await res.json();
    assert.equal(body.code, `limit_${kind}`);
    assert.equal(body.limit, 1);
    assert.equal(run.n, 0);
    assert.ok(!deps.names().includes("refund"));
  }
});

test("giọng nói: cùng một câu đang nói (key đã trừ) → không chặn giữa câu", async () => {
  const deps = fakeDeps({ reserveResult: { allowed: true, charged: false, charge_id: null } });
  const run = runSpy();
  const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "voice", quotaKey: KEY, deps, now: NOW }, run);
  assert.equal(res.status, 200);
  assert.equal(run.n, 1);
});

test("câu dài không tính vào lượt ảnh/giọng nói", async () => {
  const deps = fakeDeps();
  const res = await withAdvancedQuota({ config: ON, user: USER, build: "21", kind: "sentence", deps, now: NOW }, runSpy());
  assert.equal(res.status, 200);
  assert.deepEqual(deps.calls.find((c) => c[0] === "reserve"), ["reserve", "advanced_translate", 5, undefined, undefined]);
});

test("app cũ (< build 25) không biết mã limit_image/limit_voice → vẫn nhận mã cũ để mở paywall", async () => {
  for (const [build, kind, code] of [["22", "image", "limit_advanced_translate"], ["24", "voice", "limit_advanced_translate"],
    ["25", "image", "limit_image"], ["25", "voice", "limit_voice"]]) {
    const deps = fakeDeps({ reserveResult: { allowed: false } });
    const res = await withAdvancedQuota({ config: { enforced: true, minBuild: 21 }, user: USER, build, kind, deps, now: NOW }, runSpy());
    assert.equal(res.status, 402);
    const body = await res.json();
    assert.equal(body.code, code, `build ${build} ${kind}`);
    assert.equal(body.limit, 1);
    assert.match(body.error, kind === "image" ? /ảnh/ : /giọng nói/, "câu báo vẫn nói đúng loại");
  }
});

// ── Lưu từ: giới hạn kiểm NGUYÊN TỬ trong hàm SQL (NFR C8, 28/12/2026) ─────
// Route chỉ quyết GIỚI HẠN nào áp (null = không giới hạn), hàm SQL
// save_translation / restore_translations khoá theo người rồi mới đếm + ghi.
test("resolveSaveLimit: tắt chặn / khách → không giới hạn, không đụng DB", async () => {
  const deps = fakeDeps();
  assert.deepEqual(await resolveSaveLimit({ config: OFF, user: USER, build: null, deps, now: NOW }), { limit: null });
  assert.deepEqual(await resolveSaveLimit({ config: ON, user: null, build: "21", deps, now: NOW }), { limit: null });
  assert.deepEqual(deps.calls, []);
});

test("resolveSaveLimit: miễn phí → 30, Pro → không giới hạn, build cũ → 426", async () => {
  assert.deepEqual(await resolveSaveLimit({ config: ON, user: USER, build: "21", deps: fakeDeps(), now: NOW }), { limit: 30 });
  const pro = fakeDeps({ entitlement: PRO_ENT });
  assert.deepEqual(await resolveSaveLimit({ config: ON, user: USER, build: "21", deps: pro, now: NOW }), { limit: null });
  assert.ok(!pro.names().includes("countSaved"), "không đếm ở JS nữa");
  const old = await resolveSaveLimit({ config: ON, user: USER, build: null, deps: fakeDeps(), now: NOW });
  assert.equal(old.blocked.status, 426);
});

test("resolveSaveLimit: đọc quyền Pro lỗi → không giới hạn (đường rẻ, không tốn tiền AI → giữ mở)", async () => {
  assert.deepEqual(await resolveSaveLimit({ config: ON, user: USER, build: "21", deps: fakeDeps({ fail: { getEntitlement: true } }), now: NOW }), { limit: null });
});

test("saveLimitResponse: 402 limit_saved_words như cũ (hợp đồng iOS)", async () => {
  const res = saveLimitResponse(30);
  assert.equal(res.status, 402);
  assert.deepEqual(await res.json().then((b) => [b.code, b.limit]), ["limit_saved_words", 30]);
});
