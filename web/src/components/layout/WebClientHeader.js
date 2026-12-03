"use client";
import { installWebClientHeader } from "@/lib/web-client";

// Chạy ngay khi bundle client nạp — trước mọi useEffect gọi API.
if (typeof window !== "undefined") installWebClientHeader(window);

export default function WebClientHeader() {
  return null;
}
