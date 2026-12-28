// Nội dung /api/health — deploy blue/green (infra/vps/web/swap.sh) chỉ chuyển
// nginx sang container mới khi nó trả đúng commit vừa build.
export function healthPayload(env = process.env) {
  return { ok: true, sha: env.GIT_SHA || "unknown" };
}

// /api/health?deep=1 — thêm một truy vấn nhẹ vào DB (bảng dùng chung `words`,
// limit 1) có timeout ngắn. swap.sh/watchdog/uptime ngoài dùng bản này để
// không chuyển nginx sang container không nối được DB. Không trả chi tiết lỗi
// ra ngoài (endpoint công khai) — chỉ log.
export async function deepHealth(client, env = process.env, { timeoutMs = 3_000 } = {}) {
  const base = healthPayload(env);
  try {
    const { error } = await client.from("words").select("id").limit(1).abortSignal(AbortSignal.timeout(timeoutMs));
    if (error) throw new Error(error.message);
    return { ...base, db: "ok" };
  } catch (e) {
    console.error("[health] DB:", e?.message || e);
    return { ...base, ok: false, db: "error" };
  }
}
