import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Plan Phase 2 lát G: Kho từ, Câu hay, /speak, đổi mật khẩu / xoá tài khoản trong v2 vẽ lại bằng
// Cozy — không mượn component v1 (Plus Jakarta, màu electric, lucide). Logic dùng chung qua hook.
const root = fileURLToPath(new URL("../../src/", import.meta.url));
const walk = (d) => readdirSync(d).flatMap((n) => {
  const f = join(d, n);
  return statSync(f).isDirectory() ? walk(f) : f.endsWith(".js") ? [f] : [];
});
const code = (s) => s.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
const read = (p) => code(readFileSync(join(root, p), "utf8"));

const V1_IMPORTS = [
  /from "lucide-react"/,
  /components\/ui\/(Button|Modal|Card|Badge|Input|ListState|Dropdown|BackButton)"/,
  /components\/vocabulary\/(NewWords|NewWordDetail)"/,
  /components\/review\/Journal"/,
  /components\/profile\/(ChangePasswordModal|DeleteAccountModal)"/,
  /components\/spinner\/(ReelSpinner|TimerModal|FilterBar|VocabSuggestions|SpeakV1)"/,
];
const V1_TOKENS = /var\(--(electric|surface-elevated|surface|ink|ink-soft|line|card-bg|hover-bg|input-bg)\)/;

test("component v2 không import component/màu của giao diện cũ", () => {
  for (const f of walk(join(root, "components/v2"))) {
    const s = code(readFileSync(f, "utf8"));
    for (const re of V1_IMPORTS) assert.doesNotMatch(s, re, `${f} còn dùng ${re}`);
    assert.doesNotMatch(s, V1_TOKENS, `${f} còn dùng biến màu v1`);
  }
});

test("Kho từ + Câu hay Cozy dùng hook chung, không chép gọi API", () => {
  const nb = read("components/v2/vocab/NotebookScreen.js");
  assert.match(nb, /WordBank/);
  assert.match(nb, /Phrases/);
  const bank = read("components/v2/vocab/WordBank.js") + read("components/v2/vocab/BankWordSheet.js");
  assert.match(bank, /useNewWords\(/);
  assert.match(bank, /useNewWordDetail\(/);
  assert.doesNotMatch(bank, /\/api\/words|\/api\/translate-history/);
  const phrases = read("components/v2/vocab/Phrases.js");
  assert.match(phrases, /useJournal\(/);
  assert.doesNotMatch(phrases, /\/api\/journal/);
});

test("đổi mật khẩu / xoá tài khoản Cozy là BottomSheet (Esc + nút Đóng có nhãn), dùng hook chung", () => {
  const me = read("components/v2/me/MeScreen.js");
  assert.match(me, /PasswordSheet/);
  assert.match(me, /DeleteAccountSheet/);
  const pw = read("components/v2/me/PasswordSheet.js");
  const del = read("components/v2/me/DeleteAccountSheet.js");
  for (const s of [pw, del]) assert.match(s, /<BottomSheet/);
  assert.match(pw, /useChangePassword\(/);
  assert.match(del, /useDeleteAccount\(/);
  assert.doesNotMatch(pw + del, /updateUser|\/api\/account/);
  // v1 vẫn dùng hộp thoại cũ
  const v1 = read("components/profile/ProfileHubV1.js");
  assert.match(v1, /ChangePasswordModal/);
  assert.match(v1, /DeleteAccountModal/);
});

test("/speak Cozy dùng logic chung (useSpinMode, useReelSpinner, useSpeakTimer)", () => {
  const dir = join(root, "components/v2/speak");
  assert.ok(existsSync(dir), "thiếu components/v2/speak");
  const all = walk(dir).map((f) => code(readFileSync(f, "utf8"))).join("\n");
  assert.match(all, /useSpinMode\(/);
  assert.match(all, /useReelSpinner\(/);
  assert.match(all, /useSpeakTimer\(/);
  assert.doesNotMatch(all, /\/api\/spinner/);
});
