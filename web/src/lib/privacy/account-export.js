// Xuất toàn bộ dữ liệu cá nhân của người gọi (GET /api/account/export) —
// quyền truy cập/nhận bản sao dữ liệu (Luật BVDLCN 91/2025/QH15, NĐ 13/2023).
// Đọc bằng client NGƯỜI DÙNG (RLS) → chỉ lấy được hàng của chính mình; lọc
// thêm theo user_id cho chắc. Bảng không có policy SELECT cho người dùng nằm
// ở EXPORT_EXCLUDED kèm lý do.

/** { table, userColumn, keys } — keys: cột sắp xếp duy nhất để lật trang. */
export const EXPORT_TABLES = [
  { table: "profiles", userColumn: "id", keys: ["id"] },
  { table: "translate_history", userColumn: "user_id", keys: ["id"] },
  { table: "journal_entries", userColumn: "user_id", keys: ["id"] },
  { table: "review_logs", userColumn: "user_id", keys: ["id"] },
  { table: "user_progress", userColumn: "user_id", keys: ["id"] },
  { table: "practice_sessions", userColumn: "user_id", keys: ["id"] },
  { table: "quiz_attempts", userColumn: "user_id", keys: ["id"] },
  { table: "dictionary_lookups", userColumn: "user_id", keys: ["user_id", "word_key"] },
  { table: "spinner_history", userColumn: "user_id", keys: ["id"] },
  { table: "spinner_preferences", userColumn: "user_id", keys: ["user_id"] },
  { table: "word_source_settings", userColumn: "user_id", keys: ["user_id"] },
  { table: "suggestion_log", userColumn: "user_id", keys: ["id"] },
  { table: "widget_schedule", userColumn: "user_id", keys: ["id"] },
  { table: "push_preferences", userColumn: "user_id", keys: ["user_id"] },
  { table: "push_slots", userColumn: "user_id", keys: ["id"] },
  { table: "push_devices", userColumn: "user_id", keys: ["id"] },
  { table: "email_preferences", userColumn: "user_id", keys: ["user_id"] },
  { table: "email_slots", userColumn: "user_id", keys: ["id"] },
  { table: "email_log", userColumn: "user_id", keys: ["id"] },
  { table: "entitlements", userColumn: "user_id", keys: ["user_id"] },
  { table: "web_pro", userColumn: "user_id", keys: ["user_id"] },
  { table: "web_pro_orders", userColumn: "user_id", keys: ["id"] },
  { table: "usage_daily", userColumn: "user_id", keys: ["user_id", "day", "kind"] },
  { table: "translate_quota_keys", userColumn: "user_id", keys: ["user_id", "day", "quota_key"] },
];

/** Bảng có user_id nhưng KHÔNG xuất — lý do. */
export const EXPORT_EXCLUDED = {
  app_activity_daily: "thống kê nội bộ theo ngày, người dùng không có quyền đọc (chỉ service role)",
  push_log: "nhật ký gửi thông báo nội bộ, người dùng không có quyền đọc (chỉ service role)",
  web_pro_reminders: "nhật ký đã gửi nhắc gia hạn, người dùng không có quyền đọc (chỉ service role)",
};

export const EXPORT_RATE_LIMIT = { limit: 3, windowMs: 3_600_000 };

async function readAll(supabase, { table, userColumn, keys }, userId, pageSize) {
  const rows = [];
  for (let from = 0; ; from += pageSize) {
    let q = supabase.from(table).select("*").eq(userColumn, userId);
    for (const k of keys) q = q.order(k);
    const { data, error } = await q.range(from, from + pageSize - 1);
    if (error) throw new Error(error.message);
    const page = data || [];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

/**
 * Gom dữ liệu của người dùng. Bảng lỗi → ghi vào `errors` (người dùng vẫn
 * nhận phần còn lại và biết phần nào thiếu), không làm hỏng cả bản xuất.
 */
export async function buildAccountExport(supabase, user, { now = new Date(), pageSize = 1000 } = {}) {
  const tables = {};
  const errors = {};
  await Promise.all(EXPORT_TABLES.map(async (spec) => {
    try {
      tables[spec.table] = await readAll(supabase, spec, user.id, pageSize);
    } catch (e) {
      errors[spec.table] = e.message;
    }
  }));
  const ordered = Object.fromEntries(EXPORT_TABLES.filter((t) => t.table in tables).map((t) => [t.table, tables[t.table]]));
  return {
    exported_at: now.toISOString(),
    user: { id: user.id, ...(user.email ? { email: user.email } : {}) },
    tables: ordered,
    errors,
  };
}

export function exportFilename(now = new Date()) {
  return `wordly-data-${now.toISOString().slice(0, 10)}.json`;
}
