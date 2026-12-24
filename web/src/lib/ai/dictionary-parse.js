// Kiểm tra phản hồi AI của /api/dictionary có dùng được không.
//
// Tách khỏi route để test được. Dùng làm `validate` của callAI: model trả
// HTTP 200 nhưng JSON hỏng thì thử model kế tiếp thay vì trả 502 cho người
// dùng (sự cố 24/12/2026, gemini-flash-lite-latest).
//
// "Hợp lệ" = parse được và có mảng `meanings`. Mảng rỗng vẫn hợp lệ: đó là
// cách prompt báo "không phải từ thật".
export function isUsableDictionaryResponse(data) {
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) return false;
  try {
    return Array.isArray(JSON.parse(content)?.meanings);
  } catch {
    return false;
  }
}
