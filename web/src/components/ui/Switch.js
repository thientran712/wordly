"use client";

// Công tắc bật/tắt — bản web của Toggle iOS (design system: Switch). Thêm vào
// components/ui vì chưa có component nào cho cài đặt bật/tắt và trang Cá nhân
// cần ở 4 chỗ (nhắc ôn, 2 nguồn từ, chỉ dùng từ ghim); ô tick trông như form,
// không giống cài đặt có hiệu lực ngay (tự lưu). <button role="switch"> để
// bàn phím + trình đọc màn hình hiểu đúng.
export default function Switch({ checked, onChange, disabled = false, label, id }) {
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="no-min-h relative inline-flex shrink-0 items-center rounded-full transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      style={{ width: 44, height: 26, background: checked ? "var(--electric)" : "var(--hover-bg)", border: "1px solid var(--card-border)" }}
    >
      <span
        className="inline-block rounded-full transition-transform"
        style={{
          width: 20, height: 20, background: "#FFFFFF", boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
          transform: checked ? "translateX(20px)" : "translateX(2px)",
        }}
      />
    </button>
  );
}
