// Thứ tự màn sau khi mở app / đăng nhập (spec §4.1). Logic thuần, bảng ca chung với iOS:
// design/phase2-cases.json › onboarding (Onboarding.screen bên Swift) và › webGate (chỉ web).
import { goalGateNeeded } from "../profile/journey-goal.js";
import { skipsTermsGate, termsAction } from "../legal/terms-gate.js";

/**
 * @param {{ forceUpdate?: boolean, loading?: boolean, signedIn?: boolean, introSeen?: boolean,
 *           terms?: "checking" | "prompt" | "ok", goalNeeded?: boolean, setupNeeded?: boolean }} s
 * @returns {"forceUpdate" | "splash" | "intro" | "auth" | "terms" | "goal" | "setup" | "main"}
 */
export function onboardingScreen(s) {
  if (s.forceUpdate) return "forceUpdate";
  if (s.loading) return "splash";
  if (!s.signedIn) return s.introSeen ? "auth" : "intro";
  if (s.terms === "checking") return "splash";
  if (s.terms === "prompt") return "terms";
  if (s.goalNeeded) return "goal";
  if (s.setupNeeded) return "setup";
  return "main";
}

/**
 * Web: phản hồi GET /api/profile (null = khách / lỗi mạng) + trang đang xem → cổng cần hiện.
 * Web không có bắt cập nhật, giới thiệu, SetupFlow; khách vẫn xem được Dịch nên không chặn.
 * @returns {"none" | "terms" | "goal"}
 */
export function webGateStep(response, path) {
  if (!response || skipsTermsGate(path)) return "none";
  const screen = onboardingScreen({
    signedIn: true,
    introSeen: true,
    terms: termsAction(response) === "prompt" ? "prompt" : "ok",
    goalNeeded: goalGateNeeded(response.profile ?? null),
  });
  return screen === "terms" || screen === "goal" ? screen : "none";
}
