import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { VOICE_KEY, VOICE_OPTIONS, ttsVoicePreference, resolveSpeakLang, entrySpeakLang } from "../../src/lib/ui/voice.js";

// Spec §4.5 ★ giọng đọc mặc định. Bảng ca dùng chung với iOS (TTSVoiceTests.swift).
const { voice } = JSON.parse(readFileSync(new URL("../../../design/phase2-cases.json", import.meta.url), "utf8"));

test("khoá lưu + 2 lựa chọn khớp bảng chung", () => {
  assert.equal(VOICE_KEY, voice.storageKey);
  assert.deepEqual(VOICE_OPTIONS, voice.options);
});

test("ttsVoicePreference: mặc định US, giá trị lạ → US", () => {
  for (const c of voice.preference) assert.equal(ttsVoicePreference(c.raw), c.pref, JSON.stringify(c));
});

test("resolveSpeakLang: 'en' theo tuỳ chọn, giọng ghi rõ thì giữ", () => {
  for (const c of voice.resolve) assert.equal(resolveSpeakLang(c.lang, c.pref), c.out, JSON.stringify(c));
});

test("entrySpeakLang: từ EN→VI đọc tiếng Anh theo giọng mặc định, VI→EN đọc tiếng Việt", () => {
  assert.equal(entrySpeakLang({ direction: "EN→VI" }), "en");
  assert.equal(entrySpeakLang({ direction: "VI→EN" }), "vi-VN");
  assert.equal(entrySpeakLang(null), "vi-VN");
});

test("speak() dùng resolveSpeakLang với tuỳ chọn trong localStorage", () => {
  const src = readFileSync(new URL("../../src/lib/ui/speak.js", import.meta.url), "utf8");
  assert.match(src, /resolveSpeakLang\(/);
  assert.match(src, /storedVoice\(\)/);
});

test("nút phát tiếng Anh ở UI v2 dùng 'en' (theo giọng mặc định), trừ nút US/UK ghi rõ", () => {
  const files = ["v2/translate/TranslatePanel.js", "v2/vocab/WordRow.js", "v2/vocab/WordDetailSheet.js"];
  for (const f of files) {
    const src = readFileSync(new URL(`../../src/components/${f}`, import.meta.url), "utf8");
    assert.doesNotMatch(src, /"en-US"/, `${f} không còn ghim cứng en-US`);
    assert.doesNotMatch(src, /speakLangOf/, `${f} dùng entrySpeakLang thay speakLangOf (luôn en-US)`);
    assert.match(src, /from "@\/lib\/ui\/speak"/, `${f} phát qua lib/ui/speak (có giọng mặc định)`);
  }
});
