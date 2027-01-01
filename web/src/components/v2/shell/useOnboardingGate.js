"use client";

// Cổng sau đăng nhập trên web (lát F, spec §4.1): Điều khoản (nếu lên bản mới) → Chọn mục tiêu.
// Quyết định ở webGateStep (lib/ui/onboarding.js, bảng ca chung). Logic gọi API giữ như TermsGate cũ:
// chưa ghi đồng ý lần nào → tự ghi; lỗi mạng → không chặn.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { skipsTermsGate, termsAction } from "@/lib/legal/terms-gate";
import { webGateStep } from "@/lib/ui/onboarding";
import { ROUTES } from "@/lib/routes";

function postConsent(version) {
  return fetch("/api/consent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ version }),
  }).then((r) => {
    if (!r.ok) throw new Error(`consent ${r.status}`);
  });
}

export default function useOnboardingGate(pathname) {
  const router = useRouter();
  const skip = skipsTermsGate(pathname);
  const [response, setResponse] = useState(null);
  const [declined, setDeclined] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  // Kiểm lại khi rời trang đăng nhập/pháp lý (vừa đăng nhập, hoặc đọc xong /terms)
  useEffect(() => {
    if (skip) return undefined;
    let cancelled = false;
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : null)) // 401 = khách
      .then((data) => {
        if (cancelled) return;
        if (data && termsAction(data) === "silent_accept") postConsent(data.terms_current_version).catch(() => {});
        setResponse(data);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [skip]);

  const step = webGateStep(response, pathname);

  const accept = async () => {
    setIsSaving(true);
    setError(null);
    try {
      await postConsent(response.terms_current_version);
      // Đã đồng ý → cổng tính lại (còn thiếu mục tiêu thì sang màn mục tiêu)
      setResponse((r) => ({ ...r, profile: { ...r.profile, terms_version: r.terms_current_version } }));
      setDeclined(false);
    } catch {
      setError("Không lưu được, kiểm tra mạng rồi thử lại.");
    } finally {
      setIsSaving(false);
    }
  };

  const signOut = async () => {
    setIsSaving(true);
    await createClient().auth.signOut().catch(() => {});
    setResponse(null);
    setDeclined(false);
    setIsSaving(false);
    router.push(ROUTES.login);
    router.refresh();
  };

  const goalSaved = (profile) => {
    setResponse((r) => ({ ...r, profile: { ...r.profile, ...profile } }));
    router.push(ROUTES.translate);
    router.refresh();
  };

  return {
    step, profile: response?.profile ?? null, declined, isSaving, error,
    accept, signOut, decline: () => setDeclined(true), undoDecline: () => setDeclined(false), goalSaved,
    openTerms: () => router.push(ROUTES.terms),
  };
}
