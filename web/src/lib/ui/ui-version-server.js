import { headers } from "next/headers";
import { userFromHeaders } from "@/lib/auth/user-identity";
import { uiVersion } from "@/lib/ui/ui-version";

// Đọc cờ UI_V2 theo từng request. Bắt buộc động: lúc build Docker không có env runtime
// (UI_V2 chỉ có trong env container), dựng tĩnh sẽ "đóng băng" trang ở v1.
// Danh tính lấy từ header middleware đã xác thực (x-user-*, middleware xoá header giả mạo).
export async function currentUiContext() {
  const user = userFromHeaders(await headers());
  return { version: uiVersion({ email: user?.email ?? null }), signedIn: Boolean(user) };
}

export async function currentUiVersion() {
  return (await currentUiContext()).version;
}
