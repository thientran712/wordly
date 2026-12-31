// Mục tiêu Hành trình (spec §4.1, §7.1). Logic thuần, bảng ca chung với iOS: design/phase2-cases.json.
// `learning_goal` cũ vẫn giữ (kho từ theo kỳ thi dùng); `journey_goal` là cột mới.

export const JOURNEY_GOALS = ["study", "work", "travel", "daily"];

export const COMFORT_LEVELS = [
  { key: "beginner", label: "Mới bắt đầu", skill: "A2" },
  { key: "some", label: "Nói được chút", skill: "B1" },
  { key: "confident", label: "Khá tự tin", skill: "B2" },
];

const FROM_LEARNING_GOAL = { business: "work", travel: "travel", toeic: "study", ielts: "study" };

export function inferJourneyGoal(learningGoal) {
  return FROM_LEARNING_GOAL[String(learningGoal ?? "").toLowerCase()] ?? "daily";
}

const COMFORT_BY_SKILL = { A1: "beginner", A2: "beginner", B1: "some", B2: "confident", C1: "confident", C2: "confident" };

export function comfortFromSkill(skill) {
  return COMFORT_BY_SKILL[skill] ?? null;
}

/** Giá trị chọn sẵn khi mở màn Chọn mục tiêu. `guessed` = hiện câu "Mình đoán bạn học để…". */
export function goalChoice(profile) {
  const comfort = comfortFromSkill(profile?.skill_level ?? null);
  if (JOURNEY_GOALS.includes(profile?.journey_goal)) {
    return { picked: profile.journey_goal, guessed: false, comfort };
  }
  if (profile?.learning_goal) {
    return { picked: inferJourneyGoal(profile.learning_goal), guessed: true, comfort };
  }
  return { picked: null, guessed: false, comfort };
}

/** skill_level cần ghi khi bấm "Bắt đầu"; null = không ghi (không đổi mức thì không ghi đè, vd. C1 giữ C1). */
export function skillToSave(currentSkill, comfort) {
  const level = COMFORT_LEVELS.find((l) => l.key === comfort);
  if (!level) return null;
  if (comfortFromSkill(currentSkill) === comfort) return null;
  return level.skill;
}

/** Có phải đưa người dùng qua màn Chọn mục tiêu không (hồ sơ chưa tải được → không chặn). */
export function goalGateNeeded(profile) {
  if (!profile) return false;
  return !JOURNEY_GOALS.includes(profile.journey_goal);
}

const SKILL_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const LEARNING_GOALS = ["daily", "toeic", "ielts", "business", "travel"];
const ALLOWED_FIELDS = ["name", "skill_level", "learning_goal", "timezone", "journey_goal"];

/** Validate body của PUT /api/profile → { updates } | { error }. Luật cũ giữ nguyên, thêm journey_goal. */
export function validateProfileUpdate(body) {
  const updates = {};
  for (const key of ALLOWED_FIELDS) {
    if (body?.[key] !== undefined) updates[key] = body[key];
  }
  if (Object.keys(updates).length === 0) return { error: "No fields to update" };
  if (updates.skill_level && !SKILL_LEVELS.includes(updates.skill_level)) return { error: "Invalid skill level" };
  if (updates.learning_goal && !LEARNING_GOALS.includes(updates.learning_goal)) return { error: "Invalid goal" };
  if ("journey_goal" in updates && !JOURNEY_GOALS.includes(updates.journey_goal)) return { error: "Invalid journey goal" };
  return { updates };
}
