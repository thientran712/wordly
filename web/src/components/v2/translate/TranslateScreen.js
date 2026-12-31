"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/ui/cozy/Icon";
import GuestInvite from "@/components/v2/shell/GuestInvite";
import { useTranslateHistory } from "@/components/home/useTranslateHistory";
import { savedTodayCount, recentLookups } from "@/lib/ui/translate-view";
import TranslatePanel from "./TranslatePanel";
import DailyGoalCard from "./DailyGoalCard";
import RecentLookups from "./RecentLookups";
import HistorySheet from "./HistorySheet";
import GuestCard from "./GuestCard";

// Màn Dịch Cozy ①②③ (spec §4.2, plan Phase 2 lát B). Chỉ là lớp trình bày:
// logic dịch ở useTranslate, lịch sử ở useTranslateHistory (dùng chung với giao diện cũ).
// Bố cục: < 768px 1 cột · 768–1100px 2 cột (cột phụ xuống dưới) · ≥ 1100px 3 cột.
export default function TranslateScreen({ signedIn }) {
  const [refreshToken, setRefreshToken] = useState(0);
  const [pick, setPick] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [invite, setInvite] = useState(null);
  const [savedToday, setSavedToday] = useState(0);

  const history = useTranslateHistory({ refreshToken, isLoggedIn: signedIn });
  const recent = recentLookups(history.groups.flatMap((g) => g.entries));

  // Thẻ mục tiêu ngày: đếm từ đã lưu hôm nay từ API lịch sử có sẵn (saved=1).
  useEffect(() => {
    if (!signedIn) return;
    fetch("/api/translate-history?saved=1&limit=50")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setSavedToday(savedTodayCount(d?.history)))
      .catch(() => {});
  }, [signedIn, refreshToken]);

  const reopen = (entry) => {
    setPick({ ...entry, at: Date.now() });
    setHistoryOpen(false);
  };

  const side = (
    <>
      {signedIn ? <DailyGoalCard savedToday={savedToday} /> : <GuestCard />}
      {signedIn && (
        <RecentLookups items={recent} onPick={reopen} onSeeAll={() => setHistoryOpen(true)} />
      )}
    </>
  );

  return (
    <div className="mx-auto w-full px-4 py-5 md:py-8" style={{ maxWidth: 1240, color: "var(--cz-ink)" }}>
      <header className="flex items-center gap-3 mb-4">
        <Icon name="c-mochi" size={56} className="cz-anim-bob" />
        <div className="flex flex-col">
          <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>Wordly Dịch</span>
          <h1 className="cz-text-title-1">Tra gì nè?</h1>
        </div>
      </header>

      <div className="cz-translate-grid">
        <TranslatePanel
          signedIn={signedIn}
          initialPick={pick}
          onTranslated={() => setRefreshToken((t) => t + 1)}
          onGuestSave={() => setInvite("save")}
        />
        <aside aria-label="Mục tiêu và lịch sử" className="cz-translate-side flex flex-col gap-4">
          {side}
        </aside>
      </div>

      <HistorySheet open={historyOpen} onClose={() => setHistoryOpen(false)} history={history} onPick={reopen} />
      <GuestInvite tab={invite} onClose={() => setInvite(null)} />
    </div>
  );
}
