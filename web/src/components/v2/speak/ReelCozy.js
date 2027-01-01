"use client";

// Vòng quay kiểu máy đánh bạc — bản Cozy (lát G). Toàn bộ logic quay (dựng dải câu, độ lệch,
// cần gạt kéo trên máy tính) ở useReelSpinner, dùng chung với ReelSpinner v1; ở đây chỉ vẽ.
// Tên lớp reel-item / handle-arm / handle-knob phải giữ: hook tìm theo các lớp này.
import CozyButton from "@/components/ui/cozy/CozyButton";
import { useReelSpinner } from "@/components/spinner/useReelSpinner";

export default function ReelCozy({ items, renderItem, onLanded, onSpinStart, disabled = false }) {
  const { stripRef, windowRef, armRef, isSpinning, hasHinted, spin, spinDisabled } = useReelSpinner({ items, renderItem, onLanded, onSpinStart, disabled });

  return (
    <div className="cz-reel w-full flex flex-col items-center">
      <div className="flex items-stretch w-full relative gap-3">
        <div
          ref={windowRef}
          className="reel-window flex-1 min-w-0 relative overflow-hidden h-[340px] sm:h-[420px]"
          style={{ background: "var(--cz-bg)", borderRadius: "var(--cz-radius-lg)", boxShadow: "inset 0 0 0 2px var(--cz-line-2)" }}
        >
          {/* Mờ trên/dưới bằng lớp phủ (không dùng mask-image: chữ mất khi đang quay trên máy thật). */}
          <div className="absolute top-0 left-0 w-full pointer-events-none" style={{ height: 80, zIndex: 3, background: "linear-gradient(to bottom, var(--cz-bg), transparent)" }} />
          <div className="absolute bottom-0 left-0 w-full pointer-events-none" style={{ height: 80, zIndex: 3, background: "linear-gradient(to top, var(--cz-bg), transparent)" }} />
          <div
            className="absolute top-1/2 left-1/2 pointer-events-none"
            style={{
              transform: "translate(-50%,-50%)",
              width: "92%",
              height: 112,
              borderRadius: "var(--cz-radius-md)",
              background: "var(--cz-card)",
              boxShadow: "0 4px 0 var(--cz-line-2)",
              zIndex: 0,
            }}
          />
          <div ref={stripRef} className="reel-strip absolute w-full left-0 top-0" style={{ willChange: "transform", zIndex: 1 }} />
        </div>

        {/* Cần gạt — chỉ máy tính, kéo xuống để quay */}
        <div className="slot-handle hidden md:block relative flex-shrink-0" style={{ width: 56, height: 420 }} aria-hidden="true">
          <div
            ref={armRef}
            className={`handle-arm ${hasHinted ? "hint" : ""} ${spinDisabled ? "disabled" : ""}`}
            style={{ position: "absolute", bottom: 160, left: "50%", marginLeft: -4, width: 8, height: 72, transformOrigin: "center bottom", zIndex: 3 }}
          >
            <div style={{ width: 8, height: "100%", borderRadius: 4, background: "var(--cz-line-2)" }} />
            <div
              className="handle-knob"
              style={{
                position: "absolute", top: -20, left: "50%", transform: "translateX(-50%)",
                width: 42, height: 42, borderRadius: "50%",
                background: "var(--cz-coral)", boxShadow: "0 4px 0 var(--cz-coral-600)",
                cursor: "grab", touchAction: "none",
              }}
            />
          </div>
          <div
            style={{
              position: "absolute", bottom: 150, left: "50%", transform: "translateX(-50%)",
              width: 24, height: 24, borderRadius: "50%", background: "var(--cz-card)", boxShadow: "var(--cz-shadow-chip)", zIndex: 4,
            }}
          />
        </div>
      </div>

      <div className="flex w-full gap-3 mt-5">
        <div className="flex-1 min-w-0 flex justify-center">
          <CozyButton size="lg" icon={isSpinning ? undefined : "k-spinner"} loading={isSpinning} disabled={spinDisabled} onClick={spin} style={{ minWidth: 200 }}>
            {isSpinning ? "Đang quay..." : "Quay!"}
          </CozyButton>
        </div>
        <div className="hidden md:block flex-shrink-0" style={{ width: 56 }} />
      </div>
    </div>
  );
}
