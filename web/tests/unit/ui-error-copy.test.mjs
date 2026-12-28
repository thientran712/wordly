import test from "node:test";
import assert from "node:assert/strict";
import { errorPageCopy, NOT_FOUND_COPY } from "../../src/lib/ui/error-copy.js";

test("errorPageCopy: lỗi chung → thông điệp tiếng Việt, không lộ message gốc", () => {
  const c = errorPageCopy(new Error("TypeError: cannot read properties of undefined"), { online: true });
  assert.equal(c.title, "Đã có lỗi xảy ra");
  assert.match(c.body, /thử lại/i);
  assert.doesNotMatch(JSON.stringify(c), /TypeError|undefined/);
  assert.equal(c.code, null);
});

test("errorPageCopy: có digest → hiện mã lỗi để gửi hỗ trợ", () => {
  const e = Object.assign(new Error("An error occurred in the Server Components render"), { digest: "123456789" });
  assert.equal(errorPageCopy(e, { online: true }).code, "123456789");
});

test("errorPageCopy: mất mạng → báo không có kết nối", () => {
  const c = errorPageCopy(new Error("Failed to fetch"), { online: false });
  assert.equal(c.title, "Không có kết nối mạng");
});

test("errorPageCopy: lỗi tải chunk (vừa có bản mới) → bảo tải lại trang", () => {
  const e = Object.assign(new Error("Loading chunk 123 failed."), { name: "ChunkLoadError" });
  const c = errorPageCopy(e, { online: true });
  assert.equal(c.title, "Wordly vừa được cập nhật");
  assert.equal(c.reload, true);
});

test("errorPageCopy: giá trị ném ra không phải Error vẫn chạy", () => {
  assert.equal(errorPageCopy("chuỗi", { online: true }).title, "Đã có lỗi xảy ra");
  assert.equal(errorPageCopy(undefined, {}).title, "Đã có lỗi xảy ra");
});

test("NOT_FOUND_COPY tiếng Việt", () => {
  assert.equal(NOT_FOUND_COPY.title, "Không tìm thấy trang");
});
