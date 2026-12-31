// Mọi đường dẫn trang web ở một chỗ (spec §4.0, §9-D8). Phase 2 giữ nguyên URL hiện có;
// sau này đổi tên chỉ sửa ở đây + thêm redirect. Component v2 không được viết cứng "/…".

export const ROUTES = {
  translate: "/",
  journey: "/journey",
  review: "/review",
  arena: "/arena",
  me: "/profile",
  vocabulary: "/vocabulary",
  speak: "/speak",
  practice: "/practice",
  pro: "/pro",
  proCheckout: (id) => `/pro/checkout/${encodeURIComponent(id)}`,
  reminders: "/profile/reminders",
  wordSource: "/profile/word-source",
  login: "/login",
  signup: "/signup",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  privacy: "/privacy",
  terms: "/terms",
  support: "/support",
  mobileOnly: "/mobile-only",
};

export const TABS = [
  { key: "translate", href: ROUTES.translate, label: "Dịch", icon: "k-translate" },
  { key: "journey", href: ROUTES.journey, label: "Hành trình", icon: "k-path" },
  { key: "review", href: ROUTES.review, label: "Ôn tập", icon: "k-inbox" },
  { key: "arena", href: ROUTES.arena, label: "Thi đấu", icon: "k-duel" },
  { key: "me", href: ROUTES.me, label: "Tôi", icon: "k-user" },
];

// Trang con → tab (để tô tab đang chọn). Không thuộc tab nào → null.
const TAB_PREFIXES = [
  ["journey", [ROUTES.journey, ROUTES.speak, ROUTES.practice]],
  ["review", [ROUTES.review, ROUTES.vocabulary]],
  ["arena", [ROUTES.arena]],
  ["me", [ROUTES.me, ROUTES.pro]],
];

export function tabForPath(path) {
  if (path === ROUTES.translate) return "translate";
  for (const [key, prefixes] of TAB_PREFIXES) {
    if (prefixes.some((p) => path === p || path.startsWith(`${p}/`))) return key;
  }
  return null;
}
