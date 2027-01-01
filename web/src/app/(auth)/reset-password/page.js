// /reset-password — đặt mật khẩu mới từ link email cũ (logic ở components/auth/useResetPassword).
import ResetPasswordV1 from "@/components/auth/ResetPasswordV1";
import ResetPasswordCozy from "@/components/v2/auth/ResetPasswordCozy";
import { currentUiVersion } from "@/lib/ui/ui-version-server";

export default async function ResetPasswordPage() {
  return (await currentUiVersion()) === "v2" ? <ResetPasswordCozy /> : <ResetPasswordV1 />;
}
