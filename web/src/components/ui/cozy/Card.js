// Thẻ Cozy (spec §3.4): nền trắng, bo r-lg, bóng đặc line-2 thay viền.
export default function Card({ as: Tag = "div", padding = 16, className, style, children, ...rest }) {
  return (
    <Tag
      className={className}
      style={{
        background: "var(--cz-card)",
        borderRadius: "var(--cz-radius-lg)",
        boxShadow: "var(--cz-shadow-card)",
        padding,
        color: "var(--cz-ink)",
        ...style,
      }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
