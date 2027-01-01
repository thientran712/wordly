import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { PRO_BENEFITS, paywallBenefits, compareRows, proCardText } from "../../src/lib/billing/pro-view.js";
import { FREE_LIMITS, PRO_LIMITS } from "../../src/lib/billing/plan.js";

// Lát E Phase 2 (spec §5.2–5.4): paywall Cozy, bảng so sánh, thẻ Pro ở Tôi (web).

test("5 lợi ích giữ nguyên câu chữ trang /pro cũ", () => {
  assert.deepEqual(PRO_BENEFITS.map((b) => b.text), [
    "Lưu từ không giới hạn",
    "Dịch câu, ảnh, giọng nói không giới hạn",
    "Tra từ điển chi tiết không giới hạn",
    "Tối đa 10 khung giờ nhắc ôn mỗi ngày",
    "Không quảng cáo trên app iPhone",
  ]);
});

test("paywallBenefits: dòng của mã vừa chạm lên đầu, còn lại giữ thứ tự", () => {
  const first = (code) => paywallBenefits(code)[0].text;
  assert.equal(first("limit_saved_words"), "Lưu từ không giới hạn");
  assert.equal(first("limit_image"), "Dịch câu, ảnh, giọng nói không giới hạn");
  assert.equal(first("limit_voice"), "Dịch câu, ảnh, giọng nói không giới hạn");
  assert.equal(first("limit_advanced_translate"), "Dịch câu, ảnh, giọng nói không giới hạn");
  assert.equal(first("limit_dictionary"), "Tra từ điển chi tiết không giới hạn");
  assert.equal(first("limit_push_slots"), "Tối đa 10 khung giờ nhắc ôn mỗi ngày");
  assert.deepEqual(paywallBenefits("la"), PRO_BENEFITS);
  assert.equal(paywallBenefits("limit_dictionary").length, 5);
});

test("compareRows: số Free/Pro lấy từ hạn mức thật (FREE_LIMITS/PRO_LIMITS)", () => {
  const rows = Object.fromEntries(compareRows().map((r) => [r.label, [r.free, r.pro]]));
  assert.deepEqual(rows["Lưu từ"], [`${FREE_LIMITS.saved_words} từ`, "Không giới hạn"]);
  assert.deepEqual(rows["Dịch câu mỗi ngày"], [`${FREE_LIMITS.advanced_translate} câu`, "Không giới hạn"]);
  assert.deepEqual(rows["Tra từ mới mỗi ngày"], [`${FREE_LIMITS.dictionary} từ`, "Không giới hạn"]);
  assert.deepEqual(rows["Dịch bằng ảnh"], [`${FREE_LIMITS.image} lần/ngày`, "Không giới hạn"]);
  assert.deepEqual(rows["Dịch bằng giọng nói"], [`${FREE_LIMITS.voice} lần/ngày`, "Không giới hạn"]);
  assert.deepEqual(rows["Khung giờ nhắc ôn"], [String(FREE_LIMITS.push_slots), String(PRO_LIMITS.push_slots)]);
  assert.deepEqual(rows["Quảng cáo trên app iPhone"], ["Có", "Không"]);
});

test("compareRows khớp bảng ca chung với iOS (phase2-cases › proCompare, bỏ dòng chỉ-iOS)", () => {
  const cases = JSON.parse(readFileSync(new URL("../../../design/phase2-cases.json", import.meta.url), "utf8"));
  const want = cases.proCompare.rows.filter((r) => !r.ios).map(({ label, free, pro }) => ({ label, free, pro }));
  assert.deepEqual(compareRows(), want);
});

test("proCardText: chữ + nút của thẻ Pro theo 5 trạng thái", () => {
  assert.deepEqual(proCardText({ kind: "free" }), { line: "Dịch ảnh, giọng nói không giới hạn", action: "upgrade" });
  assert.deepEqual(proCardText({ kind: "pro", until: "05/03/2027", source: "app_store" }),
    { line: "Đang dùng Pro đến 05/03/2027", note: "Gói App Store · quản lý trong app iPhone", action: null });
  assert.deepEqual(proCardText({ kind: "pro", until: "05/02/2027", source: "web" }),
    { line: "Đang dùng Pro đến 05/02/2027", note: "Mua trên web, không tự gia hạn", action: "renew" });
  assert.deepEqual(proCardText({ kind: "pro", until: null, source: "gift" }), { line: "Đang dùng Pro", note: "Quà tặng từ Wordly", action: null });
  assert.deepEqual(proCardText({ kind: "expiring", until: "28/01/2027", daysLeft: 2, source: "web" }),
    { line: "Đang dùng Pro đến 28/01/2027", warn: "Hết hạn sau 2 ngày (28/01) — gói web không tự gia hạn", action: "renew" });
  assert.deepEqual(proCardText({ kind: "grace", until: "02/02/2027", source: "app_store" }),
    { line: "Apple chưa trừ được tiền gia hạn. Bạn vẫn dùng Pro tới 02/02", note: "Cập nhật thanh toán trong app iPhone", action: null });
  assert.deepEqual(proCardText({ kind: "expired", on: "20/01/2027", source: null }),
    { line: "Pro đã hết hạn 20/01. Dữ liệu của bạn vẫn còn nguyên", action: "renew" });
});
