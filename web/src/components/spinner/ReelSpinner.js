"use client";

import { useReelSpinner } from "./useReelSpinner";

// Ported from the reference project's TopicSpinner.astro vanilla-DOM script.
// Direct DOM manipulation (via refs) is kept for the strip's transform/transition,
// matching the original — this is an animation-heavy "slot machine" effect that
// doesn't benefit from React re-renders on every frame. Styling follows Wordly's
// convention of inline style={{}} + CSS custom properties (see globals.css for
// the .reel-item/.handle-arm class rules this component relies on).
export default function ReelSpinner({ items, renderItem, onLanded, onSpinStart, disabled = false }) {
  const { stripRef, windowRef, armRef, isSpinning, hasHinted, spin, spinDisabled } = useReelSpinner({ items, renderItem, onLanded, onSpinStart, disabled });

  return (
    <div className="reel-col w-full flex-1 flex flex-col items-center">
      <div className="reel-assembly flex items-stretch w-full relative gap-3">
        <div
          ref={windowRef}
          className="reel-window flex-1 min-w-0 mt-4 relative overflow-hidden rounded-2xl h-[340px] sm:h-[420px]"
          style={{ background: "var(--surface)" }}
        >
          {/* Fade-out top/bottom, as two solid-to-transparent overlay layers
              instead of a mask-image on the window itself. mask-image caused
              the reel text to blank out both mid-spin and mid-scroll on real
              mobile devices (a known GPU-compositing bug where masked layers
              drop their paint under animation/scroll pressure) — plain
              overlay divs have no such interaction since they don't mask
              anything, just paint over it. */}
          <div
            className="absolute top-0 left-0 w-full pointer-events-none"
            style={{ height: 80, zIndex: 3, background: "linear-gradient(to bottom, var(--surface), transparent)" }}
          />
          <div
            className="absolute bottom-0 left-0 w-full pointer-events-none"
            style={{ height: 80, zIndex: 3, background: "linear-gradient(to top, var(--surface), transparent)" }}
          />

          <div
            className="absolute top-1/2 left-1/2 pointer-events-none"
            style={{
              transform: "translate(-50%,-50%)",
              width: "88%",
              height: 110,
              borderTop: "1px solid var(--line)",
              borderBottom: "1px solid var(--line)",
              zIndex: 2,
            }}
          />
          <div ref={stripRef} className="reel-strip absolute w-full left-0 top-0" style={{ willChange: "transform" }} />
        </div>

        {/* Pull lever — desktop only, sits inside the card as its own column instead of overflowing past the edge */}
        <div className="slot-handle hidden md:block relative flex-shrink-0 mt-4" style={{ width: 56, height: 420 }}>
          <div
            ref={armRef}
            className={`handle-arm ${hasHinted ? "hint" : ""} ${spinDisabled ? "disabled" : ""}`}
            style={{
              position: "absolute", bottom: 160, left: "50%", marginLeft: -3,
              width: 6, height: 68, transformOrigin: "center bottom", zIndex: 3,
            }}
          >
            <div className="handle-shaft" style={{ width: 6, height: "100%", borderRadius: 3, background: "var(--electric-muted)" }} />
            <div
              className="handle-knob"
              style={{
                position: "absolute", top: -18, left: "50%", transform: "translateX(-50%)",
                width: 40, height: 40, borderRadius: "50%",
                background: "radial-gradient(circle at 35% 35%, var(--duo-purple), var(--electric-muted))",
                border: "2px solid var(--electric-muted)", cursor: "grab", touchAction: "none",
                boxShadow: "0 2px 6px rgba(0,0,0,0.2)", display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >
              <div
                className="handle-knob-grip"
                style={{
                  width: 16, height: 16, borderRadius: "50%",
                  background: "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.3) 3px, rgba(255,255,255,0.3) 5px)",
                }}
              />
            </div>
          </div>
          <div
            className="handle-pivot"
            style={{
              position: "absolute", bottom: 150, left: "50%", transform: "translateX(-50%)",
              width: 20, height: 20, borderRadius: "50%",
              background: "radial-gradient(circle at 40% 40%, var(--electric-muted), var(--electric))",
              border: "2px solid var(--electric-muted)", zIndex: 4,
            }}
          />
        </div>
      </div>

      {/* Same flex-1 + lever-width layout as .reel-assembly above, so the button
          centers under the reel-window itself rather than under the whole
          assembly (which includes the lever column and would skew it right). */}
      <div className="flex w-full gap-3 mt-5">
        <div className="flex-1 min-w-0 flex justify-center">
          <button
            onClick={spin}
            disabled={spinDisabled}
            className="rounded-full font-bold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              padding: "0.75rem 2.5rem",
              fontSize: "1rem",
              color: "var(--on-electric)",
              background: "linear-gradient(135deg, var(--electric), var(--electric-muted))",
              boxShadow: "0 4px 12px rgba(var(--electric-rgb),0.3)",
            }}
          >
            {isSpinning ? "Đang quay..." : "Quay!"}
          </button>
        </div>
        <div className="hidden md:block flex-shrink-0" style={{ width: 56 }} />
      </div>
    </div>
  );
}
