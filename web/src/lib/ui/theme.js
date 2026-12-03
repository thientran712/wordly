"use client";

// Giao diện Sáng/Tối dùng chung cho nút ở menu (AppSidebar) và trang Cá nhân.
// Một nguồn: localStorage "wordly-theme" (cùng khoá với iOS @AppStorage) +
// thuộc tính data-theme trên <html>. Đổi ở chỗ này thì chỗ kia đổi theo nhờ
// sự kiện THEME_EVENT (useSyncExternalStore) — không giữ hai state lệch nhau.
import { useSyncExternalStore } from "react";

const KEY = "wordly-theme";
const THEME_EVENT = "wordly:theme";
// Trình duyệt chặn localStorage (chế độ riêng tư) → vẫn đổi được trong phiên này.
let memory = null;

function getTheme() {
  try {
    return localStorage.getItem(KEY) || memory || "dark";
  } catch {
    return memory || "dark";
  }
}

function subscribe(cb) {
  window.addEventListener(THEME_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(THEME_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function setTheme(next) {
  memory = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Không ghi được — chỉ không nhớ cho lần sau.
  }
  document.documentElement.setAttribute("data-theme", next);
  window.dispatchEvent(new Event(THEME_EVENT));
}

/** "dark" | "light". Server luôn "dark" để HTML server và client khớp nhau khi hydrate. */
export function useTheme() {
  return useSyncExternalStore(subscribe, getTheme, () => "dark");
}
