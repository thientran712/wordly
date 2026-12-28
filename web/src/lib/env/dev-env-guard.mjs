// Chốt chặn `next dev`: máy dev chỉ được nói chuyện với Supabase LOCAL.
//
// Vì sao: web/.env.local từng chứa khoá production (kể cả service role) nên
// `npm run dev` mặc định ghi thẳng vào dữ liệu người dùng thật. Gắn ở
// next.config.mjs (phase dev server) → dev từ chối khởi động nếu URL không
// phải local. Cố ý cần production (hiếm) → ALLOW_PROD_IN_DEV=1.
//
// File này được next.config.mjs import trực tiếp (không qua bundler) nên chỉ
// dùng JS thuần, không alias `@/`.

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]", "::1"]);

export function isLocalSupabaseUrl(url) {
  if (!url) return false;
  let host;
  try {
    host = new URL(url).hostname;
  } catch {
    return false;
  }
  return LOCAL_HOSTS.has(host) || host.endsWith(".local");
}

function hostOf(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return "không đọc được";
  }
}

/** Trả thông báo lỗi nếu phải chặn, null nếu cho chạy. */
export function devEnvGuardError(env) {
  if (env.ALLOW_PROD_IN_DEV === "1") return null;
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  if (isLocalSupabaseUrl(url)) return null;

  const where = url
    ? `NEXT_PUBLIC_SUPABASE_URL đang trỏ tới ${hostOf(url)} — KHÔNG phải Supabase local.`
    : "Thiếu NEXT_PUBLIC_SUPABASE_URL — không biết dev đang trỏ database nào.";
  return [
    `[wordly] Từ chối chạy next dev: ${where}`,
    "  Dev trên máy chỉ được dùng Supabase local (dữ liệu người dùng thật nằm ở production).",
    "  Cách sửa: `npx supabase start` rồi đặt URL http://127.0.0.1:54321 trong web/.env.development.local",
    "  (hoặc chạy web/scripts/dev-local.sh). Khoá production để ở web/.env.production.local.",
    "  Cố ý chạy dev với production: ALLOW_PROD_IN_DEV=1 npm run dev",
  ].join("\n");
}
