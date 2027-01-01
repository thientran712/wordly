"use client";

// ⑩ Tôi (spec §4.5, plan Phase 2 lát D): IdCard + Mục tiêu · Wordly Pro · Học & nhắc · Tài khoản · Thông tin.
// Logic + API dùng chung bản cũ qua useProfileHub. Thẻ Pro giữ trạng thái cũ tới lát E.
import { useState } from "react";
import Link from "next/link";
import BottomSheet from "@/components/ui/cozy/BottomSheet";
import Card from "@/components/ui/cozy/Card";
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import ProBadge from "@/components/ui/cozy/ProBadge";
import SettingRow, { SettingGroup } from "@/components/ui/cozy/SettingRow";
import ChangePasswordModal from "@/components/profile/ChangePasswordModal";
import DeleteAccountModal from "@/components/profile/DeleteAccountModal";
import { useProfileHub } from "@/components/profile/useProfileHub";
import { buttonVariant } from "@/lib/design/variants";
import { OPEN_CONSENT_EVENT } from "@/lib/privacy/analytics-consent";
import { canChangePassword, deletionMode } from "@/lib/profile/hub";
import { proCardState } from "@/lib/billing/pro-card";
import { proCardText } from "@/lib/billing/pro-view";
import { goalSummary, idCard } from "@/lib/profile/me";
import { ROUTES } from "@/lib/routes";
import { VOICE_OPTIONS } from "@/lib/ui/voice";
import { useVoicePreference } from "@/lib/ui/use-voice";
import GoalPicker from "@/components/v2/goal/GoalPicker";
import IdCard from "./IdCard";
import NameSheet from "./NameSheet";

const PROVIDER_LABEL = { google: "Đăng nhập bằng Google", apple: "Đăng nhập bằng Apple" };

export default function MeScreen() {
  const { data, setData, failed, billing, summaries, modal, setModal, exporting, exportError, exportData, retry, signOut } = useProfileHub();
  const [voice, setVoice] = useVoicePreference();
  const provider = data?.auth_provider || "email";
  const pro = proCardState(billing);
  const card = idCard(data?.profile, data?.email);
  const saved = (p) => { setData((d) => ({ ...d, profile: p })); setModal(null); };

  return (
    <div className="mx-auto w-full flex flex-col gap-5 px-4 py-5 md:py-8" style={{ maxWidth: 560, color: "var(--cz-ink)" }}>
      <h1 className="sr-only">Tôi</h1>

      {modal === "edit" && <NameSheet name={data?.profile?.name} onClose={() => setModal(null)} onSaved={saved} />}
      {modal === "goal" && (
        <BottomSheet onClose={() => setModal(null)} ariaLabel="Mục tiêu">
          <h2 className="cz-text-title-2 mb-3">Mục tiêu</h2>
          <GoalPicker profile={data?.profile} submitLabel="Lưu mục tiêu" onSaved={saved} />
        </BottomSheet>
      )}
      {modal === "password" && <ChangePasswordModal onClose={() => setModal(null)} />}
      {modal === "delete" && (
        <DeleteAccountModal mode={deletionMode(provider)} warnSubscription={Boolean(billing?.has_active_subscription)} onClose={() => setModal(null)} />
      )}

      {failed ? (
        <Card className="flex flex-col gap-3">
          <p className="cz-text-body font-extrabold">Không tải được hồ sơ. Kiểm tra mạng rồi thử lại.</p>
          <CozyButton tone="white" onClick={retry}>Thử lại</CozyButton>
        </Card>
      ) : !data ? (
        <div aria-busy="true" className="cz-anim-pulse" style={{ height: 118, borderRadius: 26, background: "var(--cz-line)" }} />
      ) : (
        <IdCard card={card} email={data.email} pro={pro.kind === "pro"} onEdit={() => setModal("edit")} />
      )}

      <SettingGroup title="Mục tiêu">
        <SettingRow icon="k-target" title="Mục tiêu học" subtitle={data ? goalSummary(data.profile) : ""} onClick={data ? () => setModal("goal") : undefined} />
      </SettingGroup>

      {billing === null ? (
        <div aria-busy="true" className="cz-anim-pulse" style={{ height: 112, borderRadius: "var(--cz-radius-lg)", background: "var(--cz-line)" }} />
      ) : (
        <ProCard pro={pro} />
      )}

      <SettingGroup title="Học & nhắc">
        <SettingRow icon="k-bell" title="Thông báo nhắc ôn" subtitle={summaries[0]} href={ROUTES.reminders} />
        <SettingRow icon="k-book" title="Nguồn từ" subtitle={summaries[1]} href={ROUTES.wordSource} />
        <div className="pb-3">
          <SettingRow icon="k-speaker" title="Giọng đọc mặc định" subtitle="Cho mọi nút phát tiếng Anh" />
          <div className="px-4"><VoiceSwitch value={voice} onChange={setVoice} /></div>
        </div>
      </SettingGroup>

      <SettingGroup title="Tài khoản" footer={data ? (PROVIDER_LABEL[provider] || "Đăng nhập bằng email") : null}>
        {data && canChangePassword(provider) && <SettingRow icon="k-lock" title="Đổi mật khẩu" onClick={() => setModal("password")} />}
        <SettingRow
          icon="k-share"
          title="Tải dữ liệu của tôi"
          subtitle={exportError || (exporting ? "Đang chuẩn bị tệp…" : "Tệp JSON gồm mọi dữ liệu Wordly lưu về bạn")}
          onClick={exportData}
          busy={exporting}
        />
        <SettingRow icon="k-logout" title="Đăng xuất" onClick={signOut} />
      </SettingGroup>

      <SettingGroup title="Thông tin">
        <SettingRow icon="k-book" title="Điều khoản sử dụng" href={ROUTES.terms} />
        <SettingRow icon="k-lock" title="Chính sách quyền riêng tư" href={ROUTES.privacy} />
        <SettingRow icon="k-settings" title="Cài đặt cookie" onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))} />
        <SettingRow icon="k-chat" title="Hỗ trợ & liên hệ" href={ROUTES.support} />
      </SettingGroup>

      {/* Không hoàn tác: riêng, cuối trang, có hộp xác nhận */}
      <SettingGroup>
        <SettingRow icon="k-trash" title="Xoá tài khoản" tone="danger" onClick={data ? () => setModal("delete") : undefined} />
      </SettingGroup>
    </div>
  );
}

const proLink = buttonVariant({ tone: "butter", block: true });

// Thẻ Pro (spec §5.5): free / đang Pro (+ nguồn gói) / sắp hết / Apple lỗi trừ tiền / đã hết hạn.
function ProCard({ pro }) {
  const t = proCardText(pro);
  const alert = pro.kind === "grace" || pro.kind === "expired";
  const tint = pro.kind === "pro" ? "var(--cz-card)" : alert ? "var(--cz-coral-100)" : "var(--cz-butter-100)";
  const showBig = t.action === "upgrade" || (t.action === "renew" && pro.kind === "expired");
  return (
    <Card className="flex flex-col gap-3" style={{ background: tint }}>
      <div className="flex items-center gap-3">
        <Icon name={alert ? "k-warning" : "k-crown"} size={40} />
        <div className="flex-1 min-w-0">
          <p className="flex items-center gap-2 cz-text-title-3">Wordly Pro <ProBadge size="sm" /></p>
          <p className="cz-text-body-soft" style={{ color: alert ? "var(--cz-ink)" : "var(--cz-ink-soft)" }}>{t.line}</p>
          {t.note && <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>{t.note}</p>}
          {t.warn && <p className="cz-text-body-soft font-extrabold" style={{ color: "var(--cz-coral-600)" }}>{t.warn}</p>}
        </div>
        {t.action === "renew" && !showBig && (
          <Link href={ROUTES.pro} className="cz-text-action shrink-0" style={{ color: "var(--cz-leaf-700)" }}>Gia hạn</Link>
        )}
      </div>
      {showBig && (
        <Link href={ROUTES.pro} className={proLink.className} style={proLink.style}>{t.action === "upgrade" ? "Xem gói Pro" : "Gia hạn Pro"}</Link>
      )}
    </Card>
  );
}

function VoiceSwitch({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Giọng đọc mặc định" className="flex gap-1 p-1" style={{ background: "var(--cz-line)", borderRadius: "var(--cz-radius-pill)" }}>
      {VOICE_OPTIONS.map((o) => {
        const on = o.key === value;
        return (
          <button
            key={o.key}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.key)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 cz-text-action"
            style={{ background: on ? "var(--cz-card)" : "transparent", borderRadius: "var(--cz-radius-pill)", boxShadow: on ? "var(--cz-shadow-chip)" : "none", color: on ? "var(--cz-ink)" : "var(--cz-ink-soft)", border: "none" }}
          >
            <Icon name={o.key === "US" ? "f-us" : "f-uk"} size={22} />
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
