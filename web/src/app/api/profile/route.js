import { createClient } from "@/lib/supabase/server";
import { getUserFast } from "@/lib/auth/get-user-fast";
import { CURRENT_TERMS_VERSION } from "@/lib/legal/terms";
import { dbErrorResponse } from "@/lib/security/db-error";
import { validateProfileUpdate } from "@/lib/profile/journey-goal";

export async function GET() {
  const user = await getUserFast();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();

  // maybeSingle: thiếu dòng profiles (vd. trigger tạo hồ sơ từng bị mất khi
  // chuyển sang self-host) thì trả profile null, không 500 cả màn Cá nhân.
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    return dbErrorResponse(error, "GET /api/profile");
  }

  return Response.json({
    profile: data,
    email: user.email,
    auth_provider: user.provider || 'email',
    // Phiên bản điều khoản cần đồng ý — app so với profile.terms_version
    terms_current_version: CURRENT_TERMS_VERSION,
  });
}

export async function PUT(request) {
  const user = await getUserFast();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const body = await request.json();
  
  // Whitelist + validate ở lib/profile/journey-goal.js (test được, gồm journey_goal của UI Cozy).
  const checked = validateProfileUpdate(body);
  if (checked.error) {
    return Response.json({ error: checked.error }, { status: 400 });
  }
  const { updates } = checked;

  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", user.id)
    .select()
    .single();

  if (error) {
    console.error("[profile PUT] Supabase error:", error);
    return Response.json({ error: "Failed to update profile" }, { status: 500 });
  }

  return Response.json({ success: true, profile: data });
}
