// Màn Tôi (spec §4.5). Trước phase 5/6, IdCard chỉ có tên, CEFR, mục tiêu.
// Bảng ca chung với iOS: design/phase2-cases.json › me.
import { JOURNEY_GOALS, COMFORT_LEVELS, comfortFromSkill, inferJourneyGoal } from "./journey-goal.js";
import { cefrFromLevel } from "../ui/translate-view.js";

export const JOURNEY_GOAL_LABELS = {
  study: "Đi học, thi cử",
  work: "Phỏng vấn & đi làm",
  travel: "Du lịch",
  daily: "Giao tiếp hằng ngày",
};

/** Mục tiêu đang dùng: đã chọn, hoặc suy từ learning_goal (giống màn Chọn mục tiêu). */
function currentGoal(profile) {
  return JOURNEY_GOALS.includes(profile?.journey_goal) ? profile.journey_goal : inferJourneyGoal(profile?.learning_goal);
}

export function idCard(profile, email) {
  const name = typeof profile?.name === "string" ? profile.name.trim() : "";
  const from = name || (typeof email === "string" ? email.trim() : "");
  return {
    name: name || "Thêm tên của bạn",
    named: Boolean(name),
    initial: from ? from.charAt(0).toLocaleUpperCase("vi") : "?",
    cefr: cefrFromLevel(profile?.skill_level),
    goal: currentGoal(profile),
  };
}

/** Dòng phụ của mục "Mục tiêu": "Phỏng vấn & đi làm · Nói được chút". */
export function goalSummary(profile) {
  const goal = JOURNEY_GOAL_LABELS[currentGoal(profile)];
  const comfort = COMFORT_LEVELS.find((l) => l.key === comfortFromSkill(profile?.skill_level ?? null));
  return comfort ? `${goal} · ${comfort.label}` : goal;
}
