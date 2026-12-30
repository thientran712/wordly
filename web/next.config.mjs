import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";
import { devEnvGuardError } from "./src/lib/env/dev-env-guard.mjs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  // Chứng chỉ gốc Apple đọc bằng fs lúc chạy (lib/billing/apple-verifier.js) —
  // tracing không tự thấy file .cer nên phải khai, không thì bản standalone
  // thiếu chứng chỉ và mọi giao dịch đều bị từ chối.
  outputFileTracingIncludes: {
    "/api/billing/*": ["./src/lib/billing/certs/*.cer"],
  },
  // Đường dẫn cũ gộp vào trang 5 mục (spec 2026-12-03 §3) — link cũ không 404
  async redirects() {
    return [
      { source: "/quiz", destination: "/review?tab=quiz", permanent: false },
      { source: "/journal", destination: "/review?tab=journal", permanent: false },
      { source: "/vocabulary-chat", destination: "/vocabulary?tab=new", permanent: false },
      // Email nhắc học đã bỏ — trang cài đặt email cũ về trang Cá nhân
      { source: "/profile/email", destination: "/profile", permanent: false },
    ];
  },
  // Sprite icon Cozy (spec 2026-12-28 §3.6): component gọi kèm ?v=<hash nội
  // dung> (icon-names.js) nên đổi icon là đổi URL → cache vĩnh viễn an toàn.
  async headers() {
    return [
      {
        source: "/icons/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  // Không mở CORS cho /api/*: iOS là client native (không áp CORS), web cùng
  // origin. Cần gọi từ origin khác thì liệt kê origin cụ thể, không dùng "*".
};

// Next nạp .env* TRƯỚC khi gọi hàm này (dev: .env.development.local ưu tiên
// hơn .env.local) → kiểm được URL Supabase thật sự dùng. Chỉ chặn dev server;
// build/start (production) không bị ảnh hưởng.
export default function config(phase) {
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    const err = devEnvGuardError(process.env);
    if (err) {
      console.error(`\n${err}\n`);
      process.exit(1);
    }
  }
  return nextConfig;
}
