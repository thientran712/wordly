import { test } from "node:test";
import assert from "node:assert/strict";
import { isUsableDictionaryResponse } from "../../src/lib/ai/dictionary-parse.js";

const wrap = (content) => ({ choices: [{ message: { content } }] });

test("JSON đúng dạng từ điển → dùng được", () => {
  assert.equal(isUsableDictionaryResponse(wrap('{"phonetic_us":"/a/","meanings":[{"pos":"noun","defs":[]}]}')), true);
});
test("từ không có thật (meanings rỗng) vẫn là phản hồi hợp lệ", () => {
  assert.equal(isUsableDictionaryResponse(wrap('{"phonetic_us":"","phonetic_uk":"","meanings":[]}')), true);
});
test("JSON hỏng như sự cố 24/12 (\"example\":oon ...) → không dùng được", () => {
  assert.equal(isUsableDictionaryResponse(wrap('{"meanings":[{"defs":[{"example":oon "x"}]}]}')), false);
});
test("JSON hợp lệ nhưng thiếu mảng meanings → không dùng được", () => {
  assert.equal(isUsableDictionaryResponse(wrap('{"phonetic_us":"/a/"}')), false);
});
test("rỗng / thiếu choices → không dùng được", () => {
  assert.equal(isUsableDictionaryResponse(wrap("")), false);
  assert.equal(isUsableDictionaryResponse({}), false);
  assert.equal(isUsableDictionaryResponse(null), false);
});
