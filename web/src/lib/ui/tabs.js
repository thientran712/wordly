/** Tab trên URL (?tab=) hợp lệ thì dùng, không thì về mặc định. */
export function pickTab(value, tabs, fallback) {
  return typeof value === "string" && tabs.some((t) => t.key === value) ? value : fallback;
}
