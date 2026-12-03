// Gom cấu hình + deps billing cho một request của route người dùng.
// Chỉ tạo client DB khi BILLING_ENFORCE bật và có người dùng — tắt chặn thì
// route chạy y như hôm nay, không thêm truy vấn nào.
import { createClient } from "@/lib/supabase/server";
import { createSharedClient } from "@/lib/supabase/shared";
import { billingConfig } from "./enforce.js";
import { createBillingDeps } from "./store.js";
import { effectiveBuild } from "./plan.js";

export async function billingForRequest(request, user) {
  const config = billingConfig(process.env, user?.id);
  // App từ build có paywall gửi số build mọi request (spec §8); website gửi
  // X-Wordly-Client: web thay cho số build (spec 2026-12-03 §1)
  const build = effectiveBuild(request.headers.get("x-wordly-build"), request.headers.get("x-wordly-client"));
  const deps = config.enforced && user
    ? createBillingDeps({ supabase: await createClient(), sharedSupabase: createSharedClient(), userId: user.id })
    : null;
  return { config, build, deps };
}
