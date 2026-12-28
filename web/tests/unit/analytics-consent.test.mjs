import test from "node:test";
import assert from "node:assert/strict";
import {
  CONSENT_STORAGE_KEY,
  CONSENT_VERSION,
  parseConsent,
  serializeConsent,
  shouldLoadAnalytics,
  shouldShowBanner,
  gaInitScript,
  gaCookiesToClear,
} from "../../src/lib/privacy/analytics-consent.js";

// Luật 91/2025/QH15 (rà soát NFR 28/12/2026): Google Analytics chỉ được nạp
// SAU khi người dùng bấm "Đồng ý" — mặc định không nạp, không đặt cookie _ga.

test("khoá lưu có tên riêng, phiên bản là số", () => {
  assert.equal(typeof CONSENT_STORAGE_KEY, "string");
  assert.ok(CONSENT_STORAGE_KEY.length > 0);
  assert.equal(typeof CONSENT_VERSION, "number");
});

test("serialize rồi parse giữ nguyên lựa chọn", () => {
  for (const choice of ["granted", "denied"]) {
    const raw = serializeConsent(choice, new Date("2026-12-29T00:00:00Z"));
    assert.equal(parseConsent(raw), choice);
    assert.equal(JSON.parse(raw).v, CONSENT_VERSION);
    assert.equal(JSON.parse(raw).at, "2026-12-29T00:00:00.000Z");
  }
});

test("serialize từ chối lựa chọn lạ", () => {
  assert.throws(() => serializeConsent("yes"));
});

test("parse: chưa chọn / hỏng / sai phiên bản / lựa chọn lạ → null (hỏi lại)", () => {
  assert.equal(parseConsent(null), null);
  assert.equal(parseConsent(undefined), null);
  assert.equal(parseConsent(""), null);
  assert.equal(parseConsent("{không phải json"), null);
  assert.equal(parseConsent("granted"), null);
  assert.equal(parseConsent("null"), null);
  assert.equal(parseConsent(JSON.stringify({ v: CONSENT_VERSION + 1, choice: "granted" })), null);
  assert.equal(parseConsent(JSON.stringify({ choice: "granted" })), null);
  assert.equal(parseConsent(JSON.stringify({ v: CONSENT_VERSION, choice: "maybe" })), null);
});

const GA = "G-ABC123XYZ";

test("chỉ nạp GA khi có mã GA hợp lệ VÀ đã đồng ý", () => {
  assert.equal(shouldLoadAnalytics({ gaId: GA, consent: "granted" }), true);
  assert.equal(shouldLoadAnalytics({ gaId: GA, consent: "denied" }), false);
  assert.equal(shouldLoadAnalytics({ gaId: GA, consent: null }), false);
  assert.equal(shouldLoadAnalytics({ gaId: undefined, consent: "granted" }), false);
  assert.equal(shouldLoadAnalytics({ gaId: "", consent: "granted" }), false);
  // Mã lạ (có thể chèn JS vào script init) → không nạp
  assert.equal(shouldLoadAnalytics({ gaId: "G-1');alert(1)//", consent: "granted" }), false);
});

test("banner chỉ hiện khi có GA và chưa chọn", () => {
  assert.equal(shouldShowBanner({ gaId: GA, consent: null }), true);
  assert.equal(shouldShowBanner({ gaId: GA, consent: "granted" }), false);
  assert.equal(shouldShowBanner({ gaId: GA, consent: "denied" }), false);
  assert.equal(shouldShowBanner({ gaId: undefined, consent: null }), false);
});

test("script init: consent mặc định denied cho quảng cáo, cấp analytics, rồi config", () => {
  const s = gaInitScript(GA);
  assert.match(s, /gtag\('consent','default'/);
  assert.match(s, /ad_storage:'denied'/);
  assert.match(s, /ad_user_data:'denied'/);
  assert.match(s, /ad_personalization:'denied'/);
  assert.match(s, /analytics_storage:'granted'/);
  assert.ok(s.indexOf("'consent'") < s.indexOf("'config'"), "consent phải trước config");
  assert.match(s, /gtag\('config','G-ABC123XYZ'\)/);
  assert.throws(() => gaInitScript("G-1');alert(1)//"));
});

test("cookie cần xoá khi từ chối: chỉ _ga, _ga_*, _gid, _gat*", () => {
  const jar = "wordly-theme=dark; _ga=GA1.1.1; _ga_ABC123=GS1; _gid=GA1.2; _gat_x=1; sb-access=tok; foo_ga=1";
  assert.deepEqual(gaCookiesToClear(jar).sort(), ["_ga", "_ga_ABC123", "_gat_x", "_gid"]);
  assert.deepEqual(gaCookiesToClear(""), []);
  assert.deepEqual(gaCookiesToClear(undefined), []);
});
