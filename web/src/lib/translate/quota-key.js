// quota_key: UUID cho MỖI LẦN SOẠN (như app iOS). Dịch trực tiếp khi gõ gửi
// nhiều request cho một câu; server tính tối đa 1 lượt mỗi key mỗi ngày.
// Đổi key khi người dùng xoá ô hoặc đổi chiều dịch (bắt đầu câu mới).
export function createQuotaKeySession(uuid = () => crypto.randomUUID()) {
  let key = null;
  return {
    current() {
      if (!key) key = uuid();
      return key;
    },
    reset() {
      key = null;
    },
  };
}
