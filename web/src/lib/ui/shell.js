// Vỏ UI Cozy (spec §4.0): trang nào có thanh tab, tab nào đang chọn, khách bấm tab thì làm gì.
import { ROUTES, tabForPath } from "../routes.js";

// Trang tự có khung riêng: đăng nhập/đăng ký (màn toàn trang), Alex (đang ẩn, có header riêng).
const NO_NAV = new Set([
  ROUTES.login, ROUTES.signup, ROUTES.forgotPassword, ROUTES.resetPassword, ROUTES.mobileOnly,
]);
const NO_NAV_PREFIXES = [ROUTES.practice];

export function shellChrome(path) {
  if (NO_NAV.has(path) || NO_NAV_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) {
    return { nav: false, active: null };
  }
  return { nav: true, active: tabForPath(path) };
}

/** "navigate" | "invite" (khách bấm tab cần tài khoản → sheet mời đăng nhập, không văng sang /login). */
export function tabAction(tabKey, signedIn) {
  if (signedIn || tabKey === "translate") return "navigate";
  return "invite";
}
