// Logic thuần của Luyện nói tự do (/speak) — dùng chung cho giao diện cũ và Cozy (lát G).

export const SPEAK_MODES = [
  { key: "topics", label: "IELTS Speaking" },
  { key: "interview", label: "Phỏng vấn" },
  { key: "deepTalk", label: "Deep Talk" },
];

// One framework per IELTS Speaking part — each targets that part's distinct
// answer shape (short factual Part 1 vs. 1-2min cue-card Part 2 vs.
// analytical-discussion Part 3), auto-highlighted by the landed question's
// category, mirroring how FRAMEWORKS/openFramework work in InterviewMode.
export const IELTS_FRAMEWORKS = [
  { id: "pee", category: "part1", label: "PEE", steps: ["Point — Trả lời thẳng câu hỏi", "Extend — Thêm 1 câu lý do/giải thích", "Example — Ví dụ cá nhân cụ thể"] },
  { id: "area", category: "part2", label: "AREA", steps: ["Answer — Trả lời thẳng ý chính (ai/gì/khi nào/ở đâu)", "Reason — Vì sao/bối cảnh xảy ra", "Example — Chi tiết hoặc kỷ niệm cụ thể", "Add-on — Cảm nghĩ/ảnh hưởng lâu dài"] },
  { id: "oreo", category: "part3", label: "OREO", steps: ["Opinion — Nêu quan điểm rõ ràng", "Reason — Lý do cho quan điểm đó", "Example — Ví dụ minh hoạ (nên mang tính xã hội)", "Opinion — Chốt lại quan điểm"] },
];

export const INTERVIEW_FRAMEWORKS = [
  { id: "star", label: "STAR", steps: ["Situation — Bối cảnh sự việc", "Task — Vai trò của bạn là gì?", "Action — Bạn đã làm gì?", "Result — Kết quả ra sao?"] },
  { id: "prep", label: "PREP", steps: ["Point — Nêu luận điểm chính", "Reason — Vì sao điều đó đúng?", "Example — Đưa ví dụ cụ thể", "Point — Nhắc lại luận điểm"] },
  { id: "ppf", label: "PPF", steps: ["Past — Trước đây bạn ở đâu?", "Present — Hiện tại bạn đang ở đâu?", "Future — Bạn sẽ đi đến đâu?"] },
  { id: "mece", label: "MECE", steps: ["Mutually Exclusive — Không chồng chéo", "Collectively Exhaustive — Không bỏ sót", "Chia câu trả lời thành các nhóm rõ ràng", "Ưu tiên và tóm tắt lại"] },
];

// Once an item has been spun, it's fully removed from the wheel (not just
// deprioritized) until the user deletes it from history. If everything
// eligible has already been spun, fall back to the full pool rather than
// leaving the wheel empty.
export function excludeSpun(pool, excludedIds) {
  if (excludedIds.size === 0) return pool;
  const remaining = pool.filter((item) => !excludedIds.has(item.id));
  return remaining.length > 0 ? remaining : pool;
}

export const TIMER_MIN = 30;
export const TIMER_MAX = 300;

/** ±delta giây; giảm thì cắt phần còn lại, tăng khi đang chạy giữ phần còn lại. */
export function adjustTimer({ total, remaining, running }, delta) {
  const next = Math.max(TIMER_MIN, Math.min(TIMER_MAX, total + delta));
  return { total: next, remaining: delta < 0 ? Math.min(remaining, next) : running ? remaining : next };
}

export function formatClock(s) {
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

export function timerStatus({ running, finished }) {
  return finished ? "Hết giờ!" : running ? "Đang luyện nói" : "Sẵn sàng";
}

export function ieltsTimerSeconds(landed) {
  return landed?.category === "part2" ? 120 : 60;
}

/** Framework gợi ý cho câu vừa quay: IELTS theo Part, Phỏng vấn theo câu, Deep Talk không có. */
export function recommendedFramework(mode, landed) {
  if (mode === "topics") return IELTS_FRAMEWORKS.find((f) => f.category === landed?.category)?.id;
  if (mode === "interview") return landed?.framework;
  return undefined;
}

// Nhóm câu cho chip lọc bản Cozy — cùng mã với FilterBar v1, nhãn không emoji (icon Cozy là sprite).
// all = nhãn chip "tất cả" (null = chế độ không có "tất cả").
export const SPEAK_CATEGORIES = {
  topics: {
    all: "Ngẫu nhiên",
    options: [
      { code: "part1", label: "Part 1 · Câu hỏi ngắn" },
      { code: "part2", label: "Part 2 · Cue card" },
      { code: "part3", label: "Part 3 · Thảo luận" },
    ],
  },
  interview: {
    all: null,
    options: [
      { code: "behavioral", label: "Top 50 Behavioral" },
      { code: "consulting", label: "Top 50 Consulting" },
    ],
  },
  deepTalk: {
    all: "Mọi chủ đề",
    options: [
      { code: "self", label: "Bản thân" },
      { code: "relationships", label: "Mối quan hệ" },
      { code: "purpose", label: "Mục tiêu sống" },
      { code: "fears", label: "Nỗi sợ" },
      { code: "philosophy", label: "Triết lý sống" },
    ],
  },
};

/** Lựa chọn cho FilterChips: value là chuỗi, "all" = không lọc (category null). */
export function speakChipOptions(mode) {
  const c = SPEAK_CATEGORIES[mode];
  const opts = c.options.map((o) => ({ value: o.code, label: o.label }));
  return c.all ? [{ value: "all", label: c.all }, ...opts] : opts;
}
