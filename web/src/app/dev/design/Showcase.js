"use client";

import { useState } from "react";
import Icon from "@/components/ui/cozy/Icon";
import CozyButton from "@/components/ui/cozy/CozyButton";
import IconButton from "@/components/ui/cozy/IconButton";
import Card from "@/components/ui/cozy/Card";
import { Chip, Pill } from "@/components/ui/cozy/Chip";
import FilterChips from "@/components/ui/cozy/FilterChips";
import CefrTag from "@/components/ui/cozy/CefrTag";
import ProgressBar from "@/components/ui/cozy/ProgressBar";
import MemoryBar from "@/components/ui/cozy/MemoryBar";
import ProBadge from "@/components/ui/cozy/ProBadge";
import SpeechBubble from "@/components/ui/cozy/SpeechBubble";
import Toast from "@/components/ui/cozy/Toast";
import ListState from "@/components/ui/cozy/ListState";
import BottomSheet from "@/components/ui/cozy/BottomSheet";

// Icon vẽ thêm ở Phase 1 (Q4) — đánh dấu để chủ dự án duyệt riêng.
const NEW_ICONS = new Set([
  "k-settings", "k-bell", "k-widget", "k-search", "k-trash", "k-undo", "k-history", "k-pin",
  "k-image", "k-logout", "k-pro", "k-qr", "k-refresh", "k-spinner", "k-chevron", "k-back", "k-checkbox",
]);
const SAMPLE = "Kiểm Ổn Ỗ Ữ Ặ — Tra gì nè?";
const TONES = ["primary", "sky", "mint", "lilac", "butter", "coral", "white", "ghost"];

function Section({ id, title, note, children }) {
  return (
    <section aria-labelledby={id} style={{ marginTop: 32 }}>
      <h2 id={id} className="cz-text-title-1">{title}</h2>
      {note && <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)", marginBottom: 12 }}>{note}</p>}
      {children}
    </section>
  );
}

const ratio = (r) => (Number.isFinite(r) ? r.toFixed(2) : "–");

export default function Showcase({ swatches, pairs, type, radius, icons, lineIcons }) {
  const [filter, setFilter] = useState("all");
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState("saved");

  return (
    <div style={{ background: "var(--cz-bg)", color: "var(--cz-ink)", minHeight: "100vh", colorScheme: "light" }} className="cz-text-body">
      <div style={{ maxWidth: 1120, margin: "0 auto", padding: "24px 16px 64px" }}>
        <SpeechBubble animate characterLabel="Mochi">
          Bảng design <b style={{ color: "var(--cz-leaf-700)" }}>Cozy Journey</b> · Phase 1. Chỉ chạy ở máy dev, chưa màn nào dùng.
        </SpeechBubble>

        <Section id="mau" title="Màu" note="Tỉ lệ tương phản WCAG: chữ ink trên màu / chữ trắng trên màu. Ngưỡng 4,5 chữ thường, 3 chữ lớn.">
          <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))" }}>
            {swatches.map((s) => (
              <Card key={s.name} padding={0} style={{ overflow: "hidden" }}>
                <div style={{ background: s.hex, height: 56, display: "flex", alignItems: "center", justifyContent: "space-around", font: '800 15px var(--cz-font-baloo), "Baloo 2"' }}>
                  <span style={{ color: "var(--cz-ink)" }}>Aa</span>
                  <span style={{ color: "#FFFFFF" }}>Aa</span>
                </div>
                <div style={{ padding: "8px 10px" }}>
                  <div style={{ fontWeight: 900 }}>{s.name}</div>
                  <div className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>
                    {s.hex} · ink {ratio(s.onInk)} · trắng {ratio(s.onWhite)}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <h3 className="cz-text-title-3" style={{ marginTop: 20 }}>Cặp chữ/nền đã khai báo (test tự động)</h3>
          <Card padding={0} style={{ overflowX: "auto", marginTop: 8 }}>
            <table className="cz-text-body-soft" style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr className="cz-text-label" style={{ textAlign: "left", color: "var(--cz-ink-soft)" }}>
                  <th style={{ padding: "8px 12px" }}>Mẫu</th><th>Chữ / nền</th><th>Loại</th><th>Tỉ lệ</th><th>Dùng cho</th>
                </tr>
              </thead>
              <tbody>
                {pairs.map((p) => (
                  <tr key={`${p.fg}/${p.bg}`} style={{ borderTop: "2px dashed var(--cz-line)" }}>
                    <td style={{ padding: "6px 12px" }}>
                      <span style={{ background: `var(--cz-${p.bg})`, color: `var(--cz-${p.fg})`, padding: "2px 10px", borderRadius: 8, fontWeight: 800, fontSize: p.text === "large" ? 18 : 13 }}>Kiểm Ổn</span>
                    </td>
                    <td>{p.fg} / {p.bg}</td>
                    <td>{p.text === "large" ? "lớn" : "thường"}</td>
                    <td style={{ fontWeight: 900, color: p.ratio >= p.min ? "var(--cz-leaf-700)" : "#B3261E" }}>{ratio(p.ratio)} ≥ {p.min}</td>
                    <td style={{ paddingRight: 12 }}>{p.use}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </Section>

        <Section id="chu" title="Chữ" note="Baloo 2 (tiêu đề) + Nunito (nội dung). Khung viền đứt = hộp dòng: dấu chồng không được chạm/bị cắt.">
          <div className="grid gap-3">
            {Object.entries(type).map(([name, s]) => (
              <Card key={name} style={{ display: "grid", gap: 4 }}>
                <div className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>
                  {name} · {s.font === "baloo" ? "Baloo 2" : "Nunito"} {s.weight} · {s.size}/{s.lineHeight}px ({(s.lineHeight / s.size).toFixed(2)})
                </div>
                <p className={`cz-text-${name}`} style={{ outline: "1.5px dashed var(--cz-line-2)", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                  {SAMPLE}
                </p>
              </Card>
            ))}
          </div>
        </Section>

        <Section id="icon" title={`Icon (${icons.length})`} note="Viền lá + nhãn “mới” = 17 icon vẽ thêm ở Phase 1, cần duyệt. Icon nét hiển thị 2 màu để thấy nhuộm theo ngữ cảnh.">
          <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))" }}>
            {icons.map((n) => {
              const isNew = NEW_ICONS.has(n);
              const isLine = lineIcons.includes(n);
              return (
                <Card key={n} padding={8} style={{ textAlign: "center", boxShadow: isNew ? "0 0 0 3px var(--cz-leaf), var(--cz-shadow-card)" : undefined }}>
                  <div className="flex justify-center gap-1" style={{ height: 48, alignItems: "center" }}>
                    {isLine ? (
                      <>
                        <Icon name={n} size={40} style={{ color: "var(--cz-ink)" }} />
                        <Icon name={n} size={40} style={{ color: "var(--cz-leaf-600)" }} />
                      </>
                    ) : (
                      <Icon name={n} size={48} />
                    )}
                  </div>
                  <div className="cz-text-body-soft" style={{ fontSize: 12, marginTop: 4 }}>{n}</div>
                  {isNew && <Pill style={{ marginTop: 4, background: "var(--cz-leaf-100)" }}>mới</Pill>}
                </Card>
              );
            })}
          </div>
          <h3 className="cz-text-title-3" style={{ marginTop: 16 }}>Kích cỡ</h3>
          <div className="flex items-end gap-4" style={{ marginTop: 8 }}>
            {[16, 20, 24, 32, 48, 64].map((s) => (
              <div key={s} className="text-center">
                <Icon name="k-translate" size={s} />
                <div className="cz-text-body-soft">{s}</div>
              </div>
            ))}
          </div>
        </Section>

        <Section id="nut" title="Nút">
          {["md", "lg"].map((size) => (
            <div key={size} className="flex flex-wrap gap-3 items-center" style={{ marginBottom: 16 }}>
              {TONES.map((t) => (
                <CozyButton key={t} tone={t} size={size} icon={t === "primary" ? "k-bookmark" : undefined}>
                  {t === "primary" ? "Lưu từ" : t} {size}
                </CozyButton>
              ))}
            </div>
          ))}
          <div className="flex flex-wrap gap-3 items-center">
            <CozyButton disabled>Đã tắt</CozyButton>
            <CozyButton loading>Đang lưu</CozyButton>
            <CozyButton tone="butter" icon="k-pro">Mở khoá với Pro</CozyButton>
            <IconButton icon="k-close" label="Đóng" />
            <IconButton icon="k-speaker" label="Phát âm" />
            <IconButton icon="k-copy" label="Sao chép" />
            <IconButton icon="k-settings" label="Cài đặt" />
          </div>
          <div style={{ maxWidth: 360, marginTop: 16 }}>
            <CozyButton block size="lg" icon="k-arrow">Bắt đầu</CozyButton>
          </div>
        </Section>

        <Section id="thanh-phan" title="Thẻ, chip, nhãn">
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}>
            <Card>
              <div className="flex items-center gap-2">
                <span className="cz-text-title-2">serendipity</span>
                <CefrTag level="C1" showName />
              </div>
              <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>/ˌser.ənˈdɪp.ə.ti/ · danh từ</p>
              <p className="cz-text-body">Sự tình cờ may mắn</p>
              <div className="flex items-center gap-2" style={{ marginTop: 8 }}>
                <MemoryBar reviewCount={3} state="review" />
                <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>Ôn 3 lần</span>
              </div>
            </Card>
            <Card style={{ display: "grid", gap: 10, alignContent: "start" }}>
              <div className="flex flex-wrap gap-2">
                <Chip icon="k-flame">5 ngày</Chip>
                <Chip icon="k-inbox">3</Chip>
                <Chip>Không icon</Chip>
              </div>
              <div className="flex flex-wrap gap-2">
                <Pill icon="k-star">Đã lưu 12 từ</Pill>
                <Pill>Nghe</Pill>
                <ProBadge />
                <ProBadge size="sm" />
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                {["A1", "A2", "B1", "B2", "C1", "C2", "intermediate"].map((l) => <CefrTag key={l} level={l} />)}
                <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>(“intermediate” → ẩn)</span>
              </div>
            </Card>
            <Card style={{ display: "grid", gap: 10, alignContent: "start" }}>
              <FilterChips
                label="Lọc sổ từ"
                value={filter}
                onChange={setFilter}
                options={[{ value: "all", label: "Tất cả" }, { value: "new", label: "Mới" }, { value: "due", label: "Cần ôn" }, { value: "known", label: "Đã thuộc" }]}
              />
              <ProgressBar value={2} max={3} label="Mục tiêu hôm nay" />
              <ProgressBar value={4} max={5} label="Trả lời tin" tone="sky" />
              <ProgressBar value={1} max={0} label="max = 0" tone="coral" />
              <div className="grid gap-1">
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <div key={n} className="flex items-center gap-2 cz-text-body-soft">
                    <MemoryBar reviewCount={n} state="review" /> ôn {n}
                    <MemoryBar reviewCount={n} state="relearning" /> vừa quên
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </Section>

        <Section id="phan-hoi" title="Linh vật, toast, trạng thái, sheet">
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}>
            <Card style={{ display: "grid", gap: 12, alignContent: "start" }}>
              <SpeechBubble characterLabel="Mochi">Từ này hay gặp ở chặng <b style={{ color: "var(--cz-leaf-700)" }}>Sân bay</b> đó!</SpeechBubble>
              <SpeechBubble character="c-hana" characterLabel="Chị Hana">Bạn muốn gọi món gì?</SpeechBubble>
              <div>
                {toast === "saved" && <Toast actionLabel="Hoàn tác" onAction={() => setToast("undone")}>Đã lưu vào Sổ từ +1</Toast>}
                {toast === "undone" && <Toast icon="k-undo">Đã hoàn tác</Toast>}
              </div>
              <CozyButton tone="white" onClick={() => setToast(toast === "saved" ? "undone" : "saved")}>Hiện lại toast</CozyButton>
            </Card>
            <Card padding={0}><ListState state="loading" title="Đang tải…" /></Card>
            <Card padding={0}><ListState state="empty" title="Sổ từ còn trống" description="Tra một từ rồi bấm Lưu để bắt đầu." actionLabel="Tra từ" /></Card>
            <Card padding={0}><ListState state="error" title="Không tải được" description="Kiểm tra mạng rồi thử lại nhé." actionLabel="Thử lại" /></Card>
            <Card style={{ display: "grid", gap: 8, alignContent: "start" }}>
              <p className="cz-text-body">BottomSheet: Esc / nền mờ / nút X để đóng, focus bị giữ trong sheet.</p>
              <CozyButton tone="sky" icon="k-history" onClick={() => setSheet(true)}>Mở sheet Lịch sử</CozyButton>
            </Card>
            <Card style={{ display: "grid", gap: 6, alignContent: "start" }}>
              <div className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>Bo góc</div>
              <div className="flex gap-2 flex-wrap">
                {Object.entries(radius).map(([n, r]) => (
                  <div key={n} style={{ width: 64, height: 48, borderRadius: Math.min(r, 24), background: "var(--cz-leaf-100)", boxShadow: "var(--cz-shadow-chip)", display: "grid", placeItems: "center", fontWeight: 900 }}>{n}</div>
                ))}
              </div>
            </Card>
          </div>
        </Section>
      </div>

      <BottomSheet open={sheet} onClose={() => setSheet(false)}>
        <h2 className="cz-text-title-2" style={{ paddingRight: 48 }}>Lịch sử tra</h2>
        <ul style={{ display: "grid", gap: 8, marginTop: 8 }}>
          {[["serendipity", "C1"], ["boarding pass", "A2"], ["reluctant", "B2"]].map(([w, l]) => (
            <li key={w} className="flex items-center gap-2" style={{ padding: "8px 0", borderBottom: "2px dashed var(--cz-line)" }}>
              <Icon name="k-history" size={28} />
              <span className="cz-text-title-3">{w}</span>
              <CefrTag level={l} />
              <span style={{ marginLeft: "auto" }}><IconButton icon="k-trash" label={`Xoá ${w}`} /></span>
            </li>
          ))}
        </ul>
      </BottomSheet>
    </div>
  );
}
