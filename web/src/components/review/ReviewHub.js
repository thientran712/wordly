"use client";

// Ôn tập: Quiz từ vựng / Sổ tay câu hay — bản web của ReviewHubView iOS.
// Tab giữ trên URL (?tab=) để link /quiz, /journal cũ chuyển hướng đúng chỗ.

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import HubTabs from "@/components/ui/HubTabs";
import Quiz from "@/components/review/Quiz";
import Journal from "@/components/review/Journal";
import { pickTab } from "@/lib/ui/tabs";

export const REVIEW_TABS = [
  { key: "quiz", label: "Quiz từ vựng" },
  { key: "journal", label: "Sổ tay câu hay" },
];

export default function ReviewHub() {
  const router = useRouter();
  const params = useSearchParams();
  const tab = pickTab(params.get("tab"), REVIEW_TABS, "quiz");
  // Đang làm bài thì ẩn thanh chọn tab (như iOS) — khỏi bấm nhầm mất lượt
  const [inSession, setInSession] = useState(false);

  return (
    <main className="max-w-2xl mx-auto px-4 py-6 sm:py-8 pb-16">
      {!inSession && (
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight mb-4" style={{ color: "var(--ink)" }}>
            Ôn tập
          </h1>
          <HubTabs
            label="Ôn tập"
            tabs={REVIEW_TABS}
            value={tab}
            onChange={(key) => router.replace(`/review?tab=${key}`, { scroll: false })}
          />
        </div>
      )}
      {tab === "quiz" ? <Quiz onSessionChange={setInSession} /> : <Journal />}
    </main>
  );
}
