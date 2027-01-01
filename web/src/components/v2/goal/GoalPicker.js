"use client";

// ⓪ Chọn mục tiêu (spec §4.1): 4 con đường + 3 mức trình độ. Dùng ở Tôi → Mục tiêu (lát D)
// và sau đăng nhập lần đầu (lát F). Ghi qua PUT /api/profile có sẵn (journey_goal + skill_level).
import { useState } from "react";
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import SpeechBubble from "@/components/ui/cozy/SpeechBubble";
import { COMFORT_LEVELS, JOURNEY_GOALS, goalChoice, skillToSave } from "@/lib/profile/journey-goal";
import { JOURNEY_GOAL_LABELS } from "@/lib/profile/me";

const GOAL_ICONS = { study: "p-class", work: "p-interview", travel: "p-plane", daily: "p-hello" };

export default function GoalPicker({ profile, submitLabel = "Bắt đầu", onSaved }) {
  const [initial] = useState(() => goalChoice(profile));
  const [goal, setGoal] = useState(initial.picked);
  const [comfort, setComfort] = useState(initial.comfort);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (!goal || busy) return;
    setBusy(true);
    setError("");
    const body = { journey_goal: goal };
    const skill = skillToSave(profile?.skill_level ?? null, comfort);
    if (skill) body.skill_level = skill;
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error();
      onSaved?.(d.profile);
    } catch {
      setError("Chưa lưu được, thử lại nhé.");
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <SpeechBubble>
        {initial.guessed ? `Mình đoán bạn học để ${JOURNEY_GOAL_LABELS[initial.picked].toLowerCase()}, đúng không?` : "Bạn học tiếng Anh để…?"}
      </SpeechBubble>
      <div role="radiogroup" aria-label="Mục tiêu" className="grid grid-cols-2 gap-3">
        {JOURNEY_GOALS.map((g) => {
          const on = g === goal;
          return (
            <button
              key={g}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setGoal(g)}
              className="cz-press flex flex-col items-center gap-1 p-3 text-center"
              style={{
                background: on ? "var(--cz-leaf-100)" : "var(--cz-card)",
                borderRadius: "var(--cz-radius-lg)",
                boxShadow: on ? "0 0 0 3px var(--cz-leaf-600), var(--cz-shadow-card)" : "var(--cz-shadow-card)",
                color: "var(--cz-ink)",
              }}
            >
              <Icon name={GOAL_ICONS[g]} size={56} />
              <span className="cz-text-action">{JOURNEY_GOAL_LABELS[g]}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-col gap-2">
        <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>Bạn nói tiếng Anh thế nào?</span>
        <div role="radiogroup" aria-label="Trình độ" className="grid grid-cols-3 gap-2">
          {COMFORT_LEVELS.map((l) => {
            const on = l.key === comfort;
            return (
              <button
                key={l.key}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setComfort(l.key)}
                className="cz-press cz-text-action px-2 py-3"
                style={{
                  background: on ? "var(--cz-leaf-600)" : "var(--cz-card)",
                  color: on ? "#fff" : "var(--cz-ink)",
                  borderRadius: "var(--cz-radius-pill)",
                  boxShadow: "var(--cz-shadow-chip)",
                }}
              >
                {l.label}
              </button>
            );
          })}
        </div>
      </div>
      {error && <p role="alert" className="cz-text-body-soft" style={{ color: "var(--cz-coral-600)" }}>{error}</p>}
      <CozyButton size="lg" block loading={busy} disabled={!goal} onClick={save}>{submitLabel}</CozyButton>
    </div>
  );
}
