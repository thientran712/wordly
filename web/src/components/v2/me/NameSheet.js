"use client";

// Sửa tên hiển thị từ bút ở IdCard (spec §4.5: sửa tên ở IdCard). PUT /api/profile { name }.
import { useState } from "react";
import BottomSheet from "@/components/ui/cozy/BottomSheet";
import CozyButton from "@/components/ui/cozy/CozyButton";

export default function NameSheet({ name, onClose, onSaved }) {
  const [value, setValue] = useState(name || "");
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
        body: JSON.stringify({ name: value.trim() }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error();
      onSaved(d.profile);
    } catch {
      setError("Chưa lưu được, thử lại nhé.");
      setBusy(false);
    }
  };

  return (
    <BottomSheet onClose={onClose} ariaLabel="Tên hiển thị">
      <form onSubmit={save} className="flex flex-col gap-4">
        <h2 className="cz-text-title-2">Tên hiển thị</h2>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="ví dụ: Minh Anh"
          maxLength={60}
          aria-label="Tên hiển thị"
          autoFocus
          className="cz-text-body w-full px-4 py-3 outline-none"
          style={{ background: "var(--cz-bg)", borderRadius: "var(--cz-radius-md)", boxShadow: "inset 0 0 0 2px var(--cz-line-2)", color: "var(--cz-ink)" }}
        />
        {error && <p role="alert" className="cz-text-body-soft" style={{ color: "var(--cz-coral-600)" }}>{error}</p>}
        <CozyButton type="submit" size="lg" block loading={busy}>Lưu tên</CozyButton>
      </form>
    </BottomSheet>
  );
}
