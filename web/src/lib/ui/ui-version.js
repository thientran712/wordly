// Cờ giao diện mới UI Cozy (plan Phase 2 Q1, spec §8): chạy song song UI cũ tới hết Phase 2.
// UI_V2 = off (mặc định) | test (chỉ email trong UI_V2_TEST_USERS, cách nhau bằng dấu phẩy) | all.
// Khách (chưa đăng nhập) chỉ thấy v2 khi `all`.

const FLAGS = new Set(["off", "test", "all"]);

export function parseUiFlag(raw) {
  const v = String(raw ?? "").trim().toLowerCase();
  return FLAGS.has(v) ? v : "off";
}

const norm = (s) => String(s ?? "").trim().toLowerCase();

/** "v1" | "v2" cho một người dùng (email null = khách). */
export function uiVersion({ env = process.env, email = null } = {}) {
  const flag = parseUiFlag(env.UI_V2);
  if (flag === "all") return "v2";
  if (flag === "off") return "v1";
  const me = norm(email);
  if (!me) return "v1";
  const list = String(env.UI_V2_TEST_USERS ?? "").split(",").map(norm).filter(Boolean);
  return list.includes(me) ? "v2" : "v1";
}

/** Trang hoàn toàn mới, chỉ tồn tại ở v2 (v1 trả 404). */
export const V2_ONLY_PATHS = new Set(["/journey", "/arena"]);

export function isV2Only(path) {
  for (const p of V2_ONLY_PATHS) if (path === p || path.startsWith(`${p}/`)) return true;
  return false;
}
