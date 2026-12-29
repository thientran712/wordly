// Giới hạn kích thước đầu vào cho route gọi AI / ghi DB theo lô — tránh một
// request gửi mảng khổng lồ đốt token Groq hoặc chèn hàng nghìn dòng.

// Tiêu đề phiên luyện nói chỉ cần câu mở đầu: web gửi ≤ 3 tin, iOS 2 tin.
export const TITLE_MAX_MESSAGES = 6;
export const TITLE_MAX_CHARS_PER_MESSAGE = 1000;
// Quá ngưỡng này là client lạ/lạm dụng → từ chối hẳn thay vì cắt.
const TITLE_REJECT_ABOVE = 20;

/** @returns {{ transcript: string } | { error: string }} */
export function titleTranscript(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return { error: "Missing messages" };
  if (messages.length > TITLE_REJECT_ABOVE) return { error: "Too many messages" };
  const transcript = messages
    .slice(0, TITLE_MAX_MESSAGES)
    .map((m) => {
      const role = typeof m?.role === "string" ? m.role.slice(0, 10) : "user";
      const content = String(m?.content ?? "").slice(0, TITLE_MAX_CHARS_PER_MESSAGE);
      return `${role}: ${content}`;
    })
    .join("\n");
  return { transcript };
}
