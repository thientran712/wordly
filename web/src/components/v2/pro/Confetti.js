// Hoa giấy màn ăn mừng (spec §5.4) — thuần CSS, ẩn hẳn khi Giảm chuyển động (app/cozy.css).
const COLORS = ["var(--cz-butter)", "var(--cz-coral)", "var(--cz-mint)", "var(--cz-sky)", "var(--cz-lilac)", "var(--cz-leaf)"];
const PIECES = Array.from({ length: 24 }, (_, i) => ({
  left: `${(i * 41) % 100}%`,
  delay: `${(i % 8) * 0.12}s`,
  color: COLORS[i % COLORS.length],
  rotate: `${(i * 67) % 360}deg`,
}));

export default function Confetti() {
  return (
    <div aria-hidden="true" className="cz-confetti pointer-events-none absolute inset-0 overflow-hidden">
      {PIECES.map((p, i) => (
        <span key={i} style={{ left: p.left, animationDelay: p.delay, background: p.color, rotate: p.rotate }} />
      ))}
    </div>
  );
}
