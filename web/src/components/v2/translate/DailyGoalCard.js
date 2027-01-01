import Card from "@/components/ui/cozy/Card";
import Icon from "@/components/ui/cozy/Icon";
import ProgressBar from "@/components/ui/cozy/ProgressBar";
import { dailyGoalProgress } from "@/lib/ui/translate-view";

// Thẻ mục tiêu ngày "Lưu 3 từ mới hôm nay" — chỉ thanh tiến độ (XP từ Phase 5, §9-D2).
export default function DailyGoalCard({ savedToday }) {
  const g = dailyGoalProgress(savedToday);
  return (
    <Card className="flex flex-col gap-3" style={{ background: g.complete ? "var(--cz-mint-100)" : "var(--cz-card)" }}>
      <div className="flex items-center gap-3">
        <Icon name={g.complete ? "k-trophy" : "k-target"} size={36} />
        <div className="flex-1">
          <h2 className="cz-text-title-3">Lưu {g.target} từ mới hôm nay</h2>
          <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>
            {g.complete ? "Xong mục tiêu hôm nay rồi, giỏi quá!" : `Đã lưu ${g.done}/${g.target} từ`}
          </p>
        </div>
      </div>
      <ProgressBar value={g.done} max={g.target} label={`Đã lưu ${g.done} trên ${g.target} từ hôm nay`} tone={g.complete ? "mint-600" : "leaf"} />
    </Card>
  );
}
