import Link from "next/link";

// "… Điều khoản sử dụng và Chính sách quyền riêng tư…" có link — bản web của
// iOS LegalLinks.sentence. Mở tab mới để không mất dữ liệu đang nhập ở form.
export default function LegalSentence({ prefix, suffix = "." }) {
  const link = { target: "_blank", rel: "noopener noreferrer", className: "font-semibold hover:underline", style: { color: "var(--electric-text)" } };
  return (
    <>
      {prefix}{" "}
      <Link href="/terms" {...link}>Điều khoản sử dụng</Link>
      {" và "}
      <Link href="/privacy" {...link}>Chính sách quyền riêng tư</Link>
      {suffix}
    </>
  );
}
