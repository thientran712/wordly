// Lỗi DB/nhà cung cấp → phản hồi chung cho client. error.message của
// Postgres/PostgREST lộ tên bảng, cột, ràng buộc; của Groq/DeepL lộ chi tiết
// nhà cung cấp. Log server đủ để điều tra; client chỉ nhận câu tiếng Việt.
// Giữ hợp đồng iOS: trường `error` (APIClient.swift đọc obj["error"]) + mã HTTP.
export const DB_ERROR_MESSAGE = "Có lỗi máy chủ, vui lòng thử lại sau.";

export function dbErrorResponse(err, ctx, { status = 500, message = DB_ERROR_MESSAGE } = {}) {
  const detail = err && typeof err === "object"
    ? [err.code, err.message, err.details, err.hint].filter(Boolean).join(" | ")
    : String(err);
  console.error(`[api] ${ctx}: ${detail}`);
  return Response.json({ error: message }, { status });
}
