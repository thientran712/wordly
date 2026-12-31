import test from "node:test";
import assert from "node:assert/strict";
import { uiVersion, parseUiFlag, isV2Only, V2_ONLY_PATHS } from "../../src/lib/ui/ui-version.js";

// Plan Phase 2 Q1: UI_V2 = off (mặc định) / test (chỉ email trong UI_V2_TEST_USERS) / all.
// Khách chỉ thấy giao diện mới khi `all`.

test("parseUiFlag: mặc định off, giá trị lạ cũng off", () => {
  assert.equal(parseUiFlag(undefined), "off");
  assert.equal(parseUiFlag(""), "off");
  assert.equal(parseUiFlag("1"), "off");
  assert.equal(parseUiFlag("yes"), "off");
  assert.equal(parseUiFlag("test"), "test");
  assert.equal(parseUiFlag(" ALL "), "all");
  assert.equal(parseUiFlag("Off"), "off");
});

test("off → luôn v1, kể cả email thử", () => {
  const env = { UI_V2: "off", UI_V2_TEST_USERS: "a@x.com" };
  assert.equal(uiVersion({ env, email: "a@x.com" }), "v1");
  assert.equal(uiVersion({ env: {}, email: "a@x.com" }), "v1");
});

test("test → chỉ email trong danh sách, không phân biệt hoa thường/khoảng trắng", () => {
  const env = { UI_V2: "test", UI_V2_TEST_USERS: " A@x.com , b@y.vn,," };
  assert.equal(uiVersion({ env, email: "a@X.com" }), "v2");
  assert.equal(uiVersion({ env, email: " b@y.vn " }), "v2");
  assert.equal(uiVersion({ env, email: "c@z.com" }), "v1");
  assert.equal(uiVersion({ env, email: null }), "v1", "khách");
  assert.equal(uiVersion({ env, email: "" }), "v1");
});

test("test mà danh sách rỗng → không ai thấy v2 (chuỗi rỗng không khớp email rỗng)", () => {
  assert.equal(uiVersion({ env: { UI_V2: "test" }, email: "" }), "v1");
  assert.equal(uiVersion({ env: { UI_V2: "test", UI_V2_TEST_USERS: "" }, email: "a@x.com" }), "v1");
});

test("all → mọi người, kể cả khách", () => {
  const env = { UI_V2: "all" };
  assert.equal(uiVersion({ env, email: "a@x.com" }), "v2");
  assert.equal(uiVersion({ env, email: null }), "v2");
});

test("trang chỉ có ở v2: /journey, /arena (khớp chính xác hoặc trang con)", () => {
  assert.deepEqual([...V2_ONLY_PATHS].sort(), ["/arena", "/journey"]);
  assert.equal(isV2Only("/journey"), true);
  assert.equal(isV2Only("/journey/abc"), true);
  assert.equal(isV2Only("/arena"), true);
  assert.equal(isV2Only("/journeyx"), false);
  assert.equal(isV2Only("/"), false);
  assert.equal(isV2Only("/speak"), false);
});
