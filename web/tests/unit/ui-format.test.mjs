import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { formatNumber, formatVnd } from "../../src/lib/ui/format.js";
import { formatVnd as proFormatVnd, formatDateVn } from "../../src/lib/billing/pro-ui.js";

test("formatNumber: kiểu Việt Nam — dấu chấm hàng nghìn, bất kể locale máy", () => {
  assert.equal(formatNumber(10000), "10.000");
  assert.equal(formatNumber(1234567), "1.234.567");
  assert.equal(formatNumber(999), "999");
  assert.equal(formatNumber(0), "0");
  assert.equal(formatNumber(-2500), "-2.500");
  assert.equal(formatNumber(null), "0");
  assert.equal(formatNumber("8000"), "8.000");
});

test("formatVnd: một helper cho cả app, làm tròn đồng", () => {
  assert.equal(formatVnd(249000), "249.000đ");
  assert.equal(formatVnd(20749.6), "20.750đ");
  assert.equal(proFormatVnd, formatVnd, "pro-ui dùng lại helper chung");
});

test("formatDateVn dùng locale vi-VN (không en-GB)", () => {
  assert.equal(formatDateVn("2027-12-03T18:00:00Z"), "04/12/2027");
  const src = readFileSync(new URL("../../src/lib/billing/pro-ui.js", import.meta.url), "utf8");
  assert.doesNotMatch(src, /en-GB/);
});

test("component web không dùng toLocaleString() không locale, không ghi giá cứng", () => {
  const files = [
    "../../src/components/home/InlineTranslate.js",
    "../../src/components/pro/PaywallModal.js",
  ];
  for (const f of files) {
    const src = readFileSync(new URL(f, import.meta.url), "utf8");
    assert.doesNotMatch(src, /toLocaleString\(\)/, f);
    assert.doesNotMatch(src, /\d{2,3}\.000 ?(đ|₫)/, `${f}: giá cứng — lấy từ cấu hình`);
  }
});
