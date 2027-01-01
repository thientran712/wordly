"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Card from "@/components/ui/cozy/Card";
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import SpeechBubble from "@/components/ui/cozy/SpeechBubble";
import QuizCozy from "./QuizCozy";
import { fetchRemindedItems } from "@/components/v2/vocab/useNotebook";
import { ROUTES } from "@/lib/routes";
import { dedupeSaved } from "@/lib/learning/vocabulary";
import { quickQuizEnabled, QUICK_QUIZ_MIN } from "@/lib/learning/notebook";
import { remindedWithin7Days } from "@/lib/learning/reminded";

// ⑦ Ôn tập (spec §4.4, plan Phase 2 lát C): đầu màn + nút Sổ từ, menu "Ôn nhanh 10 câu" /
// "Ôn từ đã được nhắc", hộp thư trạng thái trống (tin nhắn ôn là Phase 3).
// Quiz vẽ lại (QuizCozy), state + API dùng chung useQuiz với giao diện cũ.
export default function ReviewScreen({ startInQuiz = false }) {
  const router = useRouter();
  const [quizOpen, setQuizOpen] = useState(startInQuiz);
  const [inSession, setInSession] = useState(false);
  const [counts, setCounts] = useState({ saved: null, reminded: null });

  useEffect(() => {
    fetch("/api/translate-history?saved=1&limit=200")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setCounts((c) => ({ ...c, saved: d ? dedupeSaved(d.history).length : 0 })))
      .catch(() => setCounts((c) => ({ ...c, saved: 0 })));
    fetchRemindedItems()
      .then((items) => setCounts((c) => ({ ...c, reminded: remindedWithin7Days(items, new Date()).length })))
      .catch(() => setCounts((c) => ({ ...c, reminded: 0 })));
  }, []);

  const openQuiz = () => {
    setQuizOpen(true);
    router.replace(`${ROUTES.review}?tab=quiz`, { scroll: false });
  };
  const closeQuiz = () => {
    setQuizOpen(false);
    router.replace(ROUTES.review, { scroll: false });
  };

  if (quizOpen) {
    return (
      <div className="mx-auto w-full flex flex-col gap-4 px-4 py-5 md:py-8" style={{ maxWidth: 720, color: "var(--cz-ink)" }}>
        {!inSession && (
          <header className="flex items-center gap-3">
            <button
              type="button"
              onClick={closeQuiz}
              aria-label="Về Ôn tập"
              className="cz-press inline-flex items-center justify-center"
              style={{ width: 44, height: 44, borderRadius: "var(--cz-radius-pill)", background: "var(--cz-card)", boxShadow: "var(--cz-shadow-chip)", color: "var(--cz-ink)" }}
            >
              <Icon name="k-back" size={22} />
            </button>
            <h1 className="cz-text-title-1">Ôn nhanh 10 câu</h1>
          </header>
        )}
        <QuizCozy onSessionChange={setInSession} />
      </div>
    );
  }

  const canQuick = quickQuizEnabled(counts.saved ?? 0);
  const canReminded = canQuick && (counts.reminded ?? 0) > 0;
  const needMore = counts.saved != null && !canQuick;

  return (
    <div className="mx-auto w-full flex flex-col gap-5 px-4 py-5 md:py-8" style={{ maxWidth: 720, color: "var(--cz-ink)" }}>
      <header className="flex items-center gap-3">
        <div className="flex flex-col flex-1">
          <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>Ôn tập</span>
          <h1 className="cz-text-title-1">Tin nhắn</h1>
          <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>Chưa có tin mới</span>
        </div>
        <Link href={ROUTES.vocabulary} tabIndex={-1}>
          <CozyButton tone="white" icon="k-book">Sổ từ</CozyButton>
        </Link>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <MenuCard
          icon="k-bolt"
          tint="var(--cz-leaf-100)"
          title="Ôn nhanh 10 câu"
          description={needMore ? `Cần ít nhất ${QUICK_QUIZ_MIN} từ đã lưu` : "Anh → Việt hoặc Việt → Anh, chấm từng câu"}
          disabled={!canQuick}
          onClick={openQuiz}
        />
        <MenuCard
          icon="k-bell"
          tint="var(--cz-sky-100)"
          title="Ôn từ đã được nhắc"
          description={
            counts.reminded == null ? "Đang đếm…" : counts.reminded > 0 ? `${counts.reminded} từ được nhắc 7 ngày qua` : "Chưa có từ nào được nhắc"
          }
          disabled={!canReminded}
          onClick={openQuiz}
        />
      </div>

      <Card className="flex flex-col items-center gap-3 text-center" padding={24}>
        <Icon name="k-inbox" size={48} />
        <SpeechBubble character="c-mochi" animate>
          Chưa có ai nhắn. Lưu vài từ ở màn Dịch, vài ngày nữa sẽ có người nhắn bạn ôn.
        </SpeechBubble>
        {counts.saved === 0 && (
          <Link href={ROUTES.translate} tabIndex={-1}>
            <CozyButton icon="k-translate">Đi dịch ngay</CozyButton>
          </Link>
        )}
      </Card>
    </div>
  );
}

function MenuCard({ icon, tint, title, description, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="cz-press text-left"
      style={{ opacity: disabled ? 0.55 : 1, cursor: disabled ? "not-allowed" : "pointer" }}
    >
      <Card className="flex items-center gap-3 h-full">
        <span className="flex items-center justify-center shrink-0" style={{ width: 52, height: 52, borderRadius: "var(--cz-radius-md)", background: tint }}>
          <Icon name={icon} size={30} />
        </span>
        <span className="flex-1 flex flex-col gap-0.5">
          <span className="cz-text-title-3">{title}</span>
          <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>{description}</span>
        </span>
        <Icon name="k-chevron" size={22} style={{ color: "var(--cz-ink-soft)" }} />
      </Card>
    </button>
  );
}
