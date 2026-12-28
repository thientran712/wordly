"use client";

// Sửa tên, trình độ, mục tiêu học (bản web của EditProfileView iOS). Giữ nguyên
// chức năng trang /profile cũ, chuyển vào Modal để trang Cá nhân thành trang tổng.
import { useState } from "react";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Dropdown from "@/components/ui/Dropdown";
import { LEVELS, LEVEL_LABELS, GOALS } from "@/lib/profile/hub";

const LEVEL_OPTIONS = LEVELS.map((l) => ({ value: l, label: `${l} — ${LEVEL_LABELS[l]}` }));
const GOAL_OPTIONS = GOALS.map((g) => ({ value: g.key, label: g.label }));

export default function EditProfileModal({ profile, onClose, onSaved }) {
  const [name, setName] = useState(profile?.name || "");
  const [level, setLevel] = useState(profile?.skill_level || "B1");
  const [goal, setGoal] = useState(profile?.learning_goal || "daily");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), skill_level: level, learning_goal: goal }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error();
      onSaved(d.profile);
    } catch {
      setError("Lưu thất bại, thử lại nhé.");
      setBusy(false);
    }
  };

  return (
    <Modal onClose={onClose} maxWidth="26rem">
      <h2 className="text-xl font-bold mb-5 pr-8" style={{ color: "var(--ink)" }}>Hồ sơ học tập</h2>
      <form onSubmit={save} className="grid gap-4">
        <label className="grid gap-1.5 text-sm font-bold" style={{ color: "var(--ink)" }}>
          Tên hiển thị
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="ví dụ: Minh Anh" maxLength={60} autoFocus />
        </label>
        <div className="grid gap-1.5 text-sm font-bold" style={{ color: "var(--ink)" }}>
          Trình độ
          <Dropdown value={level} onChange={(v) => v && setLevel(v)} options={LEVEL_OPTIONS} allLabel={null} ariaLabel="Trình độ" />
          <span className="text-xs font-normal" style={{ color: "var(--ink-soft)" }}>
            Wordly dùng trình độ để chọn từ mới phù hợp.
          </span>
        </div>
        <div className="grid gap-1.5 text-sm font-bold" style={{ color: "var(--ink)" }}>
          Mục tiêu
          <Dropdown value={goal} onChange={(v) => v && setGoal(v)} options={GOAL_OPTIONS} allLabel={null} ariaLabel="Mục tiêu" />
        </div>
        {error && <p role="alert" className="text-sm" style={{ color: "var(--error-text)" }}>{error}</p>}
        <Button type="submit" size="lg" fullWidth disabled={busy}>{busy ? "Đang lưu..." : "Lưu hồ sơ"}</Button>
      </form>
    </Modal>
  );
}
