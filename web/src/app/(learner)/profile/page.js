"use client";

// Trang Cá nhân — bản web của ProfileView.swift (spec 2026-12-03 §3, Task E):
// đầu trang hồ sơ → thẻ Pro → Học & nhắc → Giao diện → Tài khoản (có "Tải dữ
// liệu của tôi" — GET /api/account/export) → Xoá tài khoản.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, BookOpen, Crown, Download, FileText, HelpCircle, KeyRound, LogOut, Shield } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import HubTabs from "@/components/ui/HubTabs";
import SettingRow, { SettingGroup } from "@/components/ui/SettingRow";
import EditProfileModal from "@/components/profile/EditProfileModal";
import ChangePasswordModal from "@/components/profile/ChangePasswordModal";
import DeleteAccountModal from "@/components/profile/DeleteAccountModal";
import { createClient } from "@/lib/supabase/client";
import { useTheme, setTheme } from "@/lib/ui/theme";
import { profileSubtitle, proCardState, deletionMode, canChangePassword } from "@/lib/profile/hub";
import { reminderSummary } from "@/lib/reminders/schedule";
import { pinnableWords, wordSourceSummary } from "@/lib/word-source/ui";

const THEMES = [{ key: "light", label: "Sáng" }, { key: "dark", label: "Tối" }];
const PROVIDER_LABEL = { google: "Đăng nhập bằng Google", apple: "Đăng nhập bằng Apple" };

/** Tải bản xuất dữ liệu cá nhân (GET /api/account/export) về máy. */
async function downloadMyData() {
  const res = await fetch("/api/account/export");
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || "Không tải được dữ liệu, thử lại sau");
  }
  const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") || "")?.[1] || "wordly-data.json";
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const getJson = (url) => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));

function loadProfile() {
  return getJson("/api/profile");
}

/** Dòng tóm tắt "Thông báo nhắc ôn" + "Nguồn từ"; lỗi → chuỗi rỗng (không chặn trang). */
function loadSummaries() {
  const reminders = Promise.all([getJson("/api/push/preferences"), getJson("/api/push/slots")])
    .then(([p, s]) => reminderSummary(p.preferences, (s.slots || []).map((x) => x.send_time)))
    .catch(() => "");
  const source = Promise.all([getJson("/api/word-source"), getJson("/api/translate-history?saved=1&limit=200")])
    .then(([w, h]) => wordSourceSummary(w.settings, new Set(pinnableWords(h.history).map((x) => x.id))))
    .catch(() => "");
  return Promise.all([reminders, source]);
}

export default function ProfilePage() {
  const router = useRouter();
  const theme = useTheme();
  const [data, setData] = useState(null); // { profile, email, auth_provider }
  const [failed, setFailed] = useState(false);
  const [billing, setBilling] = useState(null);
  const [summaries, setSummaries] = useState(["", ""]);
  const [modal, setModal] = useState(null); // "edit" | "password" | "delete"
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const fetchProfile = () =>
    loadProfile().then((d) => { setData(d); setFailed(false); }).catch(() => setFailed(true));

  useEffect(() => {
    fetchProfile();
    // Lỗi → coi như miễn phí (vẫn có lối sang /pro); chưa tải xong thì chưa vẽ thẻ
    getJson("/api/billing/status").then(setBilling).catch(() => setBilling({}));
    loadSummaries().then(setSummaries);
  }, []);

  const exportData = () => {
    if (exporting) return;
    setExporting(true);
    setExportError("");
    downloadMyData().catch((e) => setExportError(e.message)).finally(() => setExporting(false));
  };

  const retry = () => { setFailed(false); fetchProfile(); };

  const signOut = async () => {
    await createClient().auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const provider = data?.auth_provider || "email";
  const name = data?.profile?.name || "";
  const pro = proCardState(billing);

  return (
    <main className="relative z-10 max-w-xl mx-auto px-4 sm:px-6 py-8 pb-16">
      <h1 className="sr-only">Cá nhân</h1>

      {modal === "edit" && (
        <EditProfileModal
          profile={data?.profile}
          onClose={() => setModal(null)}
          onSaved={(p) => { setData((d) => ({ ...d, profile: p })); setModal(null); }}
        />
      )}
      {modal === "password" && <ChangePasswordModal onClose={() => setModal(null)} />}
      {modal === "delete" && (
        <DeleteAccountModal
          mode={deletionMode(provider)}
          warnSubscription={Boolean(billing?.has_active_subscription)}
          onClose={() => setModal(null)}
        />
      )}

      {/* Đầu trang: ai đang đăng nhập — đọc đầu tiên */}
      {failed ? (
        <Card className="mb-5" padding="1.25rem">
          <p className="font-semibold mb-3" style={{ color: "var(--ink)" }}>Không tải được hồ sơ. Kiểm tra mạng rồi thử lại.</p>
          <Button variant="secondary" onClick={retry}>Thử lại</Button>
        </Card>
      ) : !data ? (
        <div className="flex items-center gap-4 mb-5" aria-busy="true">
          <div className="w-14 h-14 rounded-full animate-pulse" style={{ background: "var(--hover-bg)" }} />
          <div className="flex-1 grid gap-2">
            <div className="h-5 w-40 rounded-lg animate-pulse" style={{ background: "var(--hover-bg)" }} />
            <div className="h-4 w-56 rounded-lg animate-pulse" style={{ background: "var(--hover-bg)" }} />
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-4 mb-5">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center text-2xl font-extrabold shrink-0"
            style={{ background: "linear-gradient(135deg, var(--electric), var(--duo-blue))", color: "var(--on-electric)" }}
            aria-hidden="true"
          >
            {(name || data.email || "?").charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-lg font-bold truncate" style={{ color: name ? "var(--ink)" : "var(--ink-soft)" }}>{name || "Thêm tên của bạn"}</p>
            <p className="text-[13px] truncate" style={{ color: "var(--ink-soft)" }}>{data.email}</p>
            <p className="text-xs font-semibold mt-0.5" style={{ color: "var(--electric-text)" }}>{profileSubtitle(data.profile, provider)}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setModal("edit")}>Sửa hồ sơ</Button>
        </div>
      )}

      {/* Thẻ Pro — hành động chính duy nhất của trang khi chưa Pro */}
      {billing === null ? (
        <div className="h-[116px] rounded-2xl mb-6 animate-pulse" style={{ background: "var(--hover-bg)" }} aria-busy="true" />
      ) : (
        <Card elevated className="mb-6" padding="1rem">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: "var(--hover-bg)", color: "var(--orange-text)" }}>
              <Crown size={16} />
            </span>
            <div className="flex-1 min-w-0">
              <p className="flex items-center gap-1.5 text-[15px] font-bold" style={{ color: "var(--ink)" }}>
                Wordly Pro <Badge tone="pro">PRO</Badge>
              </p>
              <p className="text-[13px]" style={{ color: "var(--ink-soft)" }}>
                {pro.kind === "pro"
                  ? (pro.until ? `Đang dùng Pro đến ${pro.until}` : "Đang dùng Pro")
                  : "Dịch ảnh, giọng nói không giới hạn"}
              </p>
              {pro.soon && (
                <p className="text-[13px] font-semibold" style={{ color: "var(--orange-text)" }}>{pro.soon}</p>
              )}
            </div>
            {pro.kind === "pro" && pro.renew && (
              <Link href="/pro" className="text-sm font-bold shrink-0" style={{ color: "var(--electric-text)" }}>Gia hạn</Link>
            )}
          </div>
          {pro.kind === "free" && (
            <Link href="/pro" className="block mt-3">
              <Button fullWidth tabIndex={-1}>Xem gói Pro</Button>
            </Link>
          )}
        </Card>
      )}

      <SettingGroup title="Học & nhắc">
        <SettingRow icon={Bell} title="Thông báo nhắc ôn" subtitle={summaries[0]} href="/profile/reminders" />
        <SettingRow icon={BookOpen} iconColor="var(--blue-text)" title="Nguồn từ" subtitle={summaries[1]} href="/profile/word-source" />
      </SettingGroup>

      <SettingGroup title="Giao diện">
        <SettingRow title="Chế độ" right={<HubTabs tabs={THEMES} value={theme} onChange={setTheme} label="Giao diện" />} />
      </SettingGroup>

      <SettingGroup title="Tài khoản" footer={data ? (PROVIDER_LABEL[provider] || "Đăng nhập bằng email") : null}>
        {data && canChangePassword(provider) && (
          <SettingRow icon={KeyRound} iconColor="var(--orange-text)" title="Đổi mật khẩu" onClick={() => setModal("password")} />
        )}
        <SettingRow icon={FileText} iconColor="var(--ink-soft)" title="Điều khoản sử dụng" href="/terms" />
        <SettingRow icon={Shield} iconColor="var(--blue-text)" title="Chính sách quyền riêng tư" href="/privacy" />
        <SettingRow icon={HelpCircle} title="Hỗ trợ & liên hệ" href="/support" />
        <SettingRow
          icon={Download}
          iconColor="var(--duo-blue)"
          title="Tải dữ liệu của tôi"
          subtitle={exportError || (exporting ? "Đang chuẩn bị tệp…" : "Tệp JSON gồm mọi dữ liệu Wordly lưu về bạn")}
          onClick={exportData}
        />
        <SettingRow icon={LogOut} iconColor="var(--ink-soft)" title="Đăng xuất" onClick={signOut} />
      </SettingGroup>

      {/* Không hoàn tác: nhóm riêng, cuối trang, nút đỏ + hộp xác nhận */}
      <section className="mt-8">
        <Button variant="danger" fullWidth onClick={() => setModal("delete")} disabled={!data}>Xoá tài khoản</Button>
      </section>
    </main>
  );
}
