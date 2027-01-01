import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  SPEAK_MODES, IELTS_FRAMEWORKS, INTERVIEW_FRAMEWORKS,
  SPEAK_CATEGORIES, speakChipOptions, excludeSpun, adjustTimer, formatClock, timerStatus, ieltsTimerSeconds, recommendedFramework,
} from "../../src/lib/spinner/spin.js";

// Plan Phase 2 lát G: /speak Cozy. Logic vòng quay tách khỏi trang để v1 và v2 dùng chung.
const root = new URL("../../src/", import.meta.url);
const src = (p) => readFileSync(new URL(p, root), "utf8");

test("3 chế độ Luyện nói đúng thứ tự + nhãn", () => {
  assert.deepEqual(SPEAK_MODES.map((m) => [m.key, m.label]), [
    ["topics", "IELTS Speaking"], ["interview", "Phỏng vấn"], ["deepTalk", "Deep Talk"],
  ]);
});

test("excludeSpun: bỏ mục đã quay; hết sạch thì quay lại cả bộ", () => {
  const pool = [{ id: 1 }, { id: 2 }, { id: 3 }];
  assert.equal(excludeSpun(pool, new Set()), pool);
  assert.deepEqual(excludeSpun(pool, new Set([2])).map((i) => i.id), [1, 3]);
  assert.equal(excludeSpun(pool, new Set([1, 2, 3])), pool);
});

test("adjustTimer: ±30 giây, kẹp 30–300; giảm thì cắt phần còn lại, tăng khi đang chạy giữ nguyên", () => {
  assert.deepEqual(adjustTimer({ total: 60, remaining: 60, running: false }, 30), { total: 90, remaining: 90 });
  assert.deepEqual(adjustTimer({ total: 60, remaining: 40, running: true }, 30), { total: 90, remaining: 40 });
  assert.deepEqual(adjustTimer({ total: 60, remaining: 50, running: false }, -30), { total: 30, remaining: 30 });
  assert.deepEqual(adjustTimer({ total: 60, remaining: 20, running: false }, -30), { total: 30, remaining: 20 });
  assert.deepEqual(adjustTimer({ total: 30, remaining: 30, running: false }, -30), { total: 30, remaining: 30 });
  assert.deepEqual(adjustTimer({ total: 300, remaining: 300, running: false }, 30), { total: 300, remaining: 300 });
});

test("formatClock: m:ss", () => {
  assert.equal(formatClock(0), "0:00");
  assert.equal(formatClock(65), "1:05");
  assert.equal(formatClock(120), "2:00");
});

test("timerStatus: Hết giờ! / Đang luyện nói / Sẵn sàng", () => {
  assert.equal(timerStatus({ running: false, finished: true }), "Hết giờ!");
  assert.equal(timerStatus({ running: true, finished: false }), "Đang luyện nói");
  assert.equal(timerStatus({ running: false, finished: false }), "Sẵn sàng");
});

test("IELTS: Part 2 hẹn 2 phút, còn lại 1 phút; framework gợi ý theo Part", () => {
  assert.equal(ieltsTimerSeconds({ category: "part2" }), 120);
  assert.equal(ieltsTimerSeconds({ category: "part1" }), 60);
  assert.equal(ieltsTimerSeconds(null), 60);
  assert.equal(recommendedFramework("topics", { category: "part3" }), "oreo");
  assert.equal(recommendedFramework("topics", { category: "part1" }), "pee");
  assert.equal(recommendedFramework("topics", null), undefined);
  assert.equal(recommendedFramework("interview", { framework: "star" }), "star");
  assert.equal(recommendedFramework("deepTalk", { framework: "star" }), undefined);
  assert.deepEqual(IELTS_FRAMEWORKS.map((f) => f.id), ["pee", "area", "oreo"]);
  assert.deepEqual(INTERVIEW_FRAMEWORKS.map((f) => f.id), ["star", "prep", "ppf", "mece"]);
});

test("/speak chọn giao diện theo cờ UI_V2 (server component), vẫn công khai cho khách", () => {
  const page = src("app/(learner)/speak/page.js");
  assert.doesNotMatch(page, /^"use client"/m);
  assert.match(page, /currentUiVersion\(\)/);
  assert.match(page, /SpeakScreen/);
  assert.match(page, /SpeakV1/);
  assert.match(src("middleware.js"), /startsWith\("\/speak"\)/);
});

test("chip nhóm câu (Cozy): cùng mã với bộ lọc cũ, nhãn không emoji; Phỏng vấn không có 'tất cả'", () => {
  const { TOPIC_CATEGORIES, INTERVIEW_CATEGORIES, DEEP_TALK_CATEGORIES } = {
    TOPIC_CATEGORIES: ["part1", "part2", "part3"],
    INTERVIEW_CATEGORIES: ["behavioral", "consulting"],
    DEEP_TALK_CATEGORIES: ["self", "relationships", "purpose", "fears", "philosophy"],
  };
  assert.deepEqual(SPEAK_CATEGORIES.topics.options.map((c) => c.code), TOPIC_CATEGORIES);
  assert.deepEqual(SPEAK_CATEGORIES.interview.options.map((c) => c.code), INTERVIEW_CATEGORIES);
  assert.deepEqual(SPEAK_CATEGORIES.deepTalk.options.map((c) => c.code), DEEP_TALK_CATEGORIES);
  // mã trên khớp bộ lọc v1 (FilterBar)
  const fb = src("components/spinner/FilterBar.js");
  for (const code of [...TOPIC_CATEGORIES, ...INTERVIEW_CATEGORIES, ...DEEP_TALK_CATEGORIES]) assert.match(fb, new RegExp(`code: "${code}"`));
  for (const m of Object.values(SPEAK_CATEGORIES)) {
    for (const o of m.options) assert.doesNotMatch(o.label, /\p{Extended_Pictographic}/u, o.label);
  }
  // FilterChips cần value chuỗi: null (tất cả) ↔ "all"
  const topics = speakChipOptions("topics");
  assert.equal(topics[0].value, "all");
  assert.equal(topics[0].label, "Ngẫu nhiên");
  assert.equal(topics.length, 4);
  const interview = speakChipOptions("interview");
  assert.deepEqual(interview.map((o) => o.value), ["behavioral", "consulting"]);
});
