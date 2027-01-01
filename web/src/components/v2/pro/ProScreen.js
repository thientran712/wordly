"use client";

// P2 /pro Cozy (spec §5.3): lợi ích, chọn gói, bảng so sánh Free / Pro (số từ hạn mức thật).
import { useState } from "react";
import Card from "@/components/ui/cozy/Card";
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import ProBadge from "@/components/ui/cozy/ProBadge";
import SpeechBubble from "@/components/ui/cozy/SpeechBubble";
import { useBuyWebPro } from "@/components/pro/useBuyWebPro";
import { formatDateVn } from "@/lib/billing/pro-ui";
import { PRO_BENEFITS, compareRows } from "@/lib/billing/pro-view";
import PlanPicker from "./PlanPicker";

const soft = { color: "var(--cz-ink-soft)" };

export default function ProScreen({ prices, ready }) {
  const [plan, setPlan] = useState("year");
  const { status, busy, error, buy } = useBuyWebPro();
  const appleRenewing = status?.has_active_subscription;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
      <div className="grid items-start gap-5 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-4">
          <span className="self-start"><ProBadge /></span>
          <h1 className="cz-text-title-1">Học không giới hạn với Wordly Pro</h1>
          <SpeechBubble character="c-mochi-cheer">Dùng chung tài khoản với app iPhone nha!</SpeechBubble>
          <ul className="flex flex-col gap-2">
            {PRO_BENEFITS.map((b) => (
              <li key={b.key} className="flex items-center gap-3 cz-text-body">
                <Icon name={b.icon} size={28} />
                <span>{b.text}</span>
              </li>
            ))}
          </ul>
        </div>

        <Card padding={16} className="flex flex-col gap-4">
          {status?.pro && (
            <p className="cz-text-body" style={{ color: "var(--cz-leaf-700)" }}>
              {status.expires_at ? `Bạn đang dùng Wordly Pro đến ${formatDateVn(status.expires_at)}. Mua thêm sẽ cộng nối thời gian.` : "Bạn đang dùng Wordly Pro."}
            </p>
          )}
          <PlanPicker prices={prices} value={plan} onChange={setPlan} />
          {appleRenewing ? (
            <p className="cz-text-body-soft" style={soft}>Bạn đang dùng gói tự gia hạn qua Apple. Đổi hoặc huỷ gói trong app iPhone.</p>
          ) : (
            <>
              <CozyButton size="lg" block loading={busy} disabled={!ready} onClick={() => buy(plan)}>
                {status?.pro ? "Gia hạn thêm" : "Tiếp tục"}
              </CozyButton>
              <p className="cz-text-body-soft text-center" style={soft}>
                {ready ? "Trả trước bằng chuyển khoản, không tự gia hạn." : "Thanh toán trên web chưa mở. Thử lại sau nhé."}
              </p>
            </>
          )}
          {error && <p role="alert" className="cz-text-body-soft" style={{ color: "var(--cz-coral-600)" }}>{error}</p>}
        </Card>
      </div>

      <CompareTable />
    </div>
  );
}

function CompareTable() {
  return (
    <Card padding={0} className="overflow-hidden">
      <table className="w-full text-left cz-text-body" aria-label="So sánh Free và Pro">
        <thead>
          <tr style={{ background: "var(--cz-butter-100)" }}>
            <th scope="col" className="cz-text-action px-4 py-3">So sánh</th>
            <th scope="col" className="cz-text-action px-3 py-3">Free</th>
            <th scope="col" className="cz-text-action px-3 py-3"><ProBadge size="sm" /></th>
          </tr>
        </thead>
        <tbody>
          {compareRows().map((r) => (
            <tr key={r.label} style={{ borderTop: "2px solid var(--cz-line)" }}>
              <th scope="row" className="w-[42%] px-4 py-3 font-bold">{r.label}</th>
              <td className="px-3 py-3" style={soft}>{r.free}</td>
              <td className="px-3 py-3 font-bold">{r.pro}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
