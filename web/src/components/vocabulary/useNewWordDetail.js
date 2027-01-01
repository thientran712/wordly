"use client";

// Logic chi tiết một từ trong kho (tách khỏi NewWordDetail ở lát G để bản Cozy dùng chung):
// tra nghĩa tiếng Việt qua /api/dictionary, "Lưu từ này" = PATCH /api/translate-history.
import { useEffect, useState } from "react";
import { lookupWord } from "@/lib/ai/dictionary-client";
import { shortMeaningVi } from "@/lib/learning/vocabulary";

export function useNewWordDetail(word) {
  const [vi, setVi] = useState({ loading: true, value: null });
  const [save, setSave] = useState("idle"); // idle | saving | saved | error

  useEffect(() => {
    const ctrl = new AbortController();
    lookupWord(word.word, { signal: ctrl.signal }).then((r) => {
      if (!r.aborted) setVi({ loading: false, value: shortMeaningVi(r.detail) });
    });
    return () => ctrl.abort();
  }, [word.word]);

  const saveWord = async () => {
    setSave("saving");
    try {
      const res = await fetch("/api/translate-history", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source_text: word.word, translated_text: vi.value, direction: "EN→VI" }),
      });
      // 402 (đủ 30 từ): paywall toàn cục tự mở — không báo lỗi trùng
      if (res.status === 402) return setSave("idle");
      setSave(res.ok ? "saved" : "error");
    } catch {
      setSave("error");
    }
  };

  const en = (word.def_en || "").trim();
  return { vi, save, saveWord, en, main: vi.value || en, notes: (word.usage_notes || "").trim() };
}
