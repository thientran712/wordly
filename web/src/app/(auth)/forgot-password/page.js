// /forgot-password — quên mật khẩu bằng mã 6 số (logic ở components/auth/useForgotPassword).
import ForgotPasswordV1 from "@/components/auth/ForgotPasswordV1";
import ForgotPasswordCozy from "@/components/v2/auth/ForgotPasswordCozy";
import { currentUiVersion } from "@/lib/ui/ui-version-server";

export default async function ForgotPasswordPage() {
  return (await currentUiVersion()) === "v2" ? <ForgotPasswordCozy /> : <ForgotPasswordV1 />;
}
