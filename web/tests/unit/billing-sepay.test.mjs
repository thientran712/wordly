import test from "node:test";
import assert from "node:assert/strict";
import { parseSepay, REF_PREFIX, newRefCode, extractRefCodes, apikeyMatches } from "../../src/lib/billing/sepay.js";

const sample = {
  id: 92704, gateway: "VietinBank", transactionDate: "2026-12-03 14:02:37", accountNumber: "0123456789",
  code: null, content: "WDL7KQ3MZ9P chuyen tien", transferType: "in", transferAmount: 249000,
  accumulated: 19077000, subAccount: null, referenceCode: "MBVCB.3278907687", description: "",
};

test("parseSepay: payload SePay chuẩn", () => {
  const t = parseSepay(sample);
  assert.equal(t.id, 92704);
  assert.equal(t.amount, 249000);
  assert.equal(t.direction, "in");
  assert.equal(t.accountNumber, "0123456789");
  assert.equal(t.content, "WDL7KQ3MZ9P chuyen tien");
  assert.equal(t.transactedAt.toISOString(), "2026-12-03T07:02:37.000Z", "giờ VN (UTC+7)");
});

test("parseSepay: id dạng chuỗi số vẫn nhận", () => {
  assert.equal(parseSepay({ ...sample, id: "92704" }).id, 92704);
});

test("parseSepay: thiếu / sai trường → null", () => {
  assert.equal(parseSepay(null), null);
  assert.equal(parseSepay({ ...sample, transferAmount: 0 }), null);
  assert.equal(parseSepay({ ...sample, transferAmount: 12.5 }), null);
  assert.equal(parseSepay({ ...sample, transferType: "x" }), null);
  assert.equal(parseSepay({ ...sample, transactionDate: "2026-02-30 10:00:00" }), null);
  assert.equal(parseSepay({ ...sample, transactionDate: "2026-12-03 25:00:00" }), null);
  assert.equal(parseSepay({ ...sample, id: "abc" }), null);
});

test("parseSepay: nội dung null → chuỗi rỗng", () => {
  assert.equal(parseSepay({ ...sample, content: null }).content, "");
});

test("newRefCode: WDL + 8 ký tự không 0/1/I/O", () => {
  assert.equal(REF_PREFIX, "WDL");
  for (let i = 0; i < 50; i++) assert.match(newRefCode(), /^WDL[2-9A-HJ-NP-Z]{8}$/);
  assert.equal(newRefCode(() => new Uint8Array(8)), "WDL22222222");
});

test("extractRefCodes: ngân hàng đổi hoa/thường, chèn dấu cách", () => {
  assert.deepEqual(extractRefCodes("wdl 7kq3 mz9p chuyen tien"), ["WDL7KQ3MZ9P"]);
  assert.deepEqual(extractRefCodes("IBFT WDL7KQ3MZ9P-WDL7KQ3MZ9P"), ["WDL7KQ3MZ9P"]);
  assert.deepEqual(extractRefCodes("hoc phi CLSABCDEFGH"), []);
  assert.deepEqual(extractRefCodes(""), []);
});

test("apikeyMatches: đúng khoá, tiền tố không phân biệt hoa thường", () => {
  const k = "a".repeat(64);
  assert.equal(apikeyMatches(`Apikey ${k}`, k), true);
  assert.equal(apikeyMatches(`apikey ${k}`, k), true);
  assert.equal(apikeyMatches(`Apikey ${k}x`, k), false);
  assert.equal(apikeyMatches(`Bearer ${k}`, k), false);
  assert.equal(apikeyMatches(null, k), false);
  assert.equal(apikeyMatches("Apikey ", ""), false, "chưa cấu hình khoá → luôn từ chối");
  assert.equal(apikeyMatches(`Apikey ${k}`, undefined), false);
});
