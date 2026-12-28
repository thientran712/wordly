# Changelog

Phiên bản theo app iOS (`MARKETING_VERSION` trong `mobile/ios/project.yml`). Web/API đi cùng,
deploy production qua `deploy-production.yml`. Mục `[Unreleased]` chuyển thành số phiên bản khi
bản đó được phát hành trên App Store.

## [Unreleased]

### Added
- Website mở lại, đủ tính năng như app iOS: Dịch · Từ vựng · Ôn tập · Luyện nói · Cá nhân
  <details><summary>Chi tiết</summary>

  Paywall chung khi hết lượt, đăng ký bằng mã 6 số + đồng ý điều khoản, quên mật khẩu bằng mã,
  nhắc ôn, nguồn từ, xoá tài khoản. Spec `docs/superpowers/specs/2026-12-03-web-parity-design.md`.
  </details>
- Mua Wordly Pro trên web (gói 1 tháng / 12 tháng trả trước) bằng VietQR, tự xác nhận qua SePay
  <details><summary>Chi tiết</summary>

  Migration `20261203000100_web_pro` (bảng `web_pro`, `web_pro_orders`, `sepay_transactions`;
  `is_pro` gồm cả Pro web) đã chạy production 04/12/2026. Webhook `/api/billing/sepay`.
  Pro mua trên web cũng là Pro trên app iOS.
  </details>
- Nhắc gia hạn Pro mua trên web (gói chuyển khoản không tự gia hạn): 3 ngày trước khi hết hạn gửi
  email + push một lần; web hiện thanh nhắc, app iOS ghi "Pro hết hạn sau N ngày", bấm push mở tab Cá nhân
  <details><summary>Chi tiết</summary>

  Migration `20261228000100_web_pro_reminders` đã chạy production 28/12/2026 (PR #87). Phần iOS có từ 1.0.3 (27).
  </details>

### Changed
- Webhook SePay ghi log mọi lần bị từ chối / bỏ qua (lý do, id, tên trường; không lộ nội dung CK)

### Fixed
- Mua Pro trên web: nội dung chuyển khoản thêm tiền tố SEVQR để SePay nhận giao dịch VietinBank
  <details><summary>Chi tiết</summary>

  VietinBank qua SePay chỉ báo giao dịch có nội dung bắt đầu bằng `SEVQR`; thiếu tiền tố thì
  webhook không bao giờ được gọi. Đổi được qua env `SEPAY_CONTENT_PREFIX` (rỗng = tắt).
  </details>
- Web không còn bị server trả 426 "cập nhật app" khi thu phí đang bật (header `X-Wordly-Client: web`)

## [1.0.2] — 2026-11-16

### Added
- Quảng cáo khi mở app cho bản miễn phí (#66): 3 lần mỗi ngày, cách nhau ít nhất 3 tiếng
  <details><summary>Chi tiết</summary>

  Server gửi `app_open_per_day` + `app_open_min_gap_minutes` (`ADS_APP_OPEN_MIN_GAP_MINUTES`);
  giãn cách giữ qua nửa đêm. Gói Pro không thấy quảng cáo, bảng giá thêm "Không quảng cáo".
  </details>
- Bộ hình nền widget học tập miễn phí (#68)

### Changed
- Bản miễn phí dịch bằng ảnh và giọng nói 1 lượt mỗi ngày, hết lượt thì mời nâng cấp ngay (#69)
  <details><summary>Chi tiết</summary>

  Đếm riêng, tách khỏi 5 lượt dịch câu. Migration `20261111000100_free_image_voice` đã chạy production.
  </details>
- Giao diện iOS sửa theo review 33/39 điểm: đăng nhập, quiz, hồ sơ, widget, kho từ (#70)
  <details><summary>Chi tiết</summary>

  Đăng nhập Apple/Google lên đầu, ô mã 6 số tự xác nhận; quiz ẩn thanh tab và ghim nút Tiếp;
  hồ sơ tự lưu; kho từ có bộ lọc và nghĩa tiếng Việt; hướng dẫn thêm widget lên đầu khi chưa cài.
  </details>
- Thu phí Wordly Pro bật lại trên production 14/11/2026 (#71)

### Fixed
- Bản Release biên dịch được lại sau #70, build 25 (#71)
- Build 26 lên App Store: Pro không quảng cáo, 3 lần/ngày, dọn quảng cáo cũ (#74)

### Removed
- Dọn bảng và hàm DB của hệ quảng cáo thưởng cũ, code đã gỡ ở #65 (#73)
  <details><summary>Chi tiết</summary>

  Migration `20261114000100_remove_old_ads`: xoá `ad_credits`, `ad_rewards`, `theme_unlocks`,
  `translate_ad_keys`, `translate_charges` + 6 hàm; `usage_daily.kind` còn 4 loại. Bảng đều 0 dòng.
  </details>
