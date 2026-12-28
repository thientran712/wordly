"use client";

// Cửa đồng ý Điều khoản trên web — bản web của iOS TermsGate/TermsConsentView.
// Đã đăng nhập: chưa ghi đồng ý → tự ghi (đăng nhập là đồng ý); Điều khoản lên
// bản mới → hộp chặn, phải đồng ý mới dùng tiếp. Khách / trang đăng nhập / trang
// pháp lý: không làm gì. Lỗi mạng → cho dùng (không khoá người dùng vì mạng).
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CircleUserRound, BookOpen, BellRing, Hand } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import LegalSentence from "@/components/auth/LegalSentence";
import { createClient } from "@/lib/supabase/client";
import { TERMS_POINTS, skipsTermsGate, termsAction } from "@/lib/legal/terms-gate";

const ICONS = [CircleUserRound, BookOpen, BellRing, Hand];

function postConsent(version) {
  return fetch("/api/consent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ version }),
  }).then((r) => {
    if (!r.ok) throw new Error(`consent ${r.status}`);
  });
}

export default function TermsGate() {
  const pathname = usePathname();
  const router = useRouter();
  const skip = skipsTermsGate(pathname);
  const [ask, setAsk] = useState(null); // { version, step: "terms" | "decline" }
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  // Kiểm lại khi rời trang đăng nhập/pháp lý (vừa đăng nhập, hoặc đọc xong /terms)
  useEffect(() => {
    if (skip) return;
    let cancelled = false;
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : null)) // 401 = khách
      .then((data) => {
        if (cancelled || !data) return;
        const action = termsAction(data);
        if (action === "silent_accept") postConsent(data.terms_current_version).catch(() => {});
        else if (action === "prompt") setAsk({ version: data.terms_current_version, step: "terms" });
        else setAsk(null);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [skip]);

  if (skip || !ask) return null;

  const accept = async () => {
    setIsSaving(true);
    setError(null);
    try {
      await postConsent(ask.version);
      setAsk(null);
    } catch {
      setError("Không lưu được, kiểm tra mạng rồi thử lại.");
    } finally {
      setIsSaving(false);
    }
  };

  const signOut = async () => {
    setIsSaving(true);
    await createClient().auth.signOut().catch(() => {});
    setAsk(null);
    setIsSaving(false);
    router.push("/login");
    router.refresh();
  };

  if (ask.step === "decline") {
    return (
      <Modal>
        <h2 className="text-xl font-extrabold mb-2" style={{ color: "var(--ink)" }}>Không đồng ý thì chưa dùng được Wordly</h2>
        <p className="text-sm mb-5" style={{ color: "var(--ink-soft)" }}>
          Đăng xuất thì dữ liệu vẫn giữ, lần sau đồng ý là dùng tiếp.
        </p>
        <Link href="/terms" className="block">
          <Button size="lg" fullWidth>Xem lại điều khoản</Button>
        </Link>
        <Button variant="secondary" fullWidth className="mt-2" onClick={signOut} disabled={isSaving}>Đăng xuất</Button>
        <Button variant="ghost" fullWidth className="mt-1" onClick={() => setAsk({ ...ask, step: "terms" })} disabled={isSaving}>
          Quay lại
        </Button>
      </Modal>
    );
  }

  return (
    <Modal>
      <h2 className="text-2xl font-extrabold mb-2 text-center" style={{ color: "var(--ink)" }}>Wordly cập nhật Điều khoản</h2>
      <p className="text-sm mb-4" style={{ color: "var(--ink-soft)" }}>
        Điều khoản sử dụng và Chính sách quyền riêng tư vừa được cập nhật. Đọc và đồng ý để dùng tiếp:
      </p>
      <Card as="ul" className="grid gap-3 mb-4">
        {TERMS_POINTS.map((p, i) => {
          const Icon = ICONS[i];
          return (
            <li key={p.title} className="flex gap-3 items-start">
              <Icon size={18} className="shrink-0 mt-0.5" style={{ color: "var(--electric-text)" }} />
              <div>
                <div className="text-sm font-bold" style={{ color: "var(--ink)" }}>{p.title}</div>
                <div className="text-xs" style={{ color: "var(--ink-soft)" }}>{p.detail}</div>
              </div>
            </li>
          );
        })}
      </Card>
      <p className="text-sm mb-4" style={{ color: "var(--ink-soft)" }}>
        <LegalSentence prefix="Đọc đầy đủ" />
      </p>
      {error && <p role="alert" className="text-sm font-medium mb-3" style={{ color: "var(--error-text)" }}>{error}</p>}
      <Button size="lg" fullWidth onClick={accept} disabled={isSaving}>
        {isSaving ? "Đang lưu..." : "Đồng ý và tiếp tục"}
      </Button>
      <Button variant="ghost" fullWidth className="mt-1.5" onClick={() => setAsk({ ...ask, step: "decline" })} disabled={isSaving}>
        Không đồng ý
      </Button>
    </Modal>
  );
}
