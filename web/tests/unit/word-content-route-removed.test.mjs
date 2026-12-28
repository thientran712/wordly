// NFR A4 (rà soát 28/12/2026): POST /api/ai/word-content nhận word/pos/skill_level
// tuỳ ý từ client → đưa vào prompt Groq → ghi đè word_ai_content (bảng DÙNG CHUNG)
// cho bất kỳ word_id, không rate limit. Web lẫn iOS đều không gọi route này
// (caller web đã xoá ở e1198ee; iOS chưa từng gọi) → xoá hẳn thay vì vá.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = fileURLToPath(new URL("../../src/", import.meta.url));

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(js|mjs|jsx)$/.test(f)) out.push(p);
  }
  return out;
}

test("route /api/ai/word-content đã bị xoá", () => {
  assert.equal(existsSync(join(SRC, "app/api/ai/word-content")), false);
});

test("không file nào trong src ghi (upsert/insert/update) bảng dùng chung word_ai_content", () => {
  const writers = walk(SRC).filter((p) =>
    /from\(\s*["']word_ai_content["']\s*\)\s*\.\s*(upsert|insert|update|delete)/.test(readFileSync(p, "utf8")));
  assert.deepEqual(writers, []);
});
