import { memoryBars, MEMORY_MAX } from "@/lib/design/variants";

// Độ nhớ một từ: 5 vạch (spec §3.5, mockup .mem). Dùng review_count + state của translate_history.
export default function MemoryBar({ reviewCount, state }) {
  const n = memoryBars(reviewCount, state);
  return (
    <span role="img" aria-label={`Độ nhớ ${n}/${MEMORY_MAX}`} className="inline-flex" style={{ gap: 2.5 }}>
      {Array.from({ length: MEMORY_MAX }, (_, i) => (
        <i
          key={i}
          style={{
            width: 14,
            height: 5,
            borderRadius: 9,
            background: i < n ? (state === "relearning" ? "var(--cz-coral)" : "var(--cz-leaf)") : "var(--cz-line-2)",
          }}
        />
      ))}
    </span>
  );
}
