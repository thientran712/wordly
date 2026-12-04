# Mở lại website Wordly, ngang tính năng với iOS + thanh toán Pro qua SePay (design, 03/12/2026)

## Vì sao

Chủ dự án muốn mở lại website học (đang tắt bằng `WEB_UI_ENABLED` từ 13/10) và để
web có đủ những gì app iOS 1.0.2 có, đặc biệt là Wordly Pro. Web không dùng được
Apple, nên Pro trên web trả bằng chuyển khoản VietQR, xác nhận tự động qua SePay
(cùng tài khoản SePay chủ dự án đã nối cho Classora).

## Hiện trạng (kiểm kê 03/12)

- Web có: dịch chữ/ảnh/giọng nói, thẻ từ điển, lịch sử dịch, quiz (chỉ báo kết
  quả cuối), sổ tay, spinner `/speak` và kho từ `/vocabulary-chat` (không có link
  vào), Alex `/practice`, hồ sơ, đăng nhập email/Google.
- **Chặn chính nó:** production chạy `BILLING_ENFORCE=1`. Web không gửi
  `X-Wordly-Build` → `requiresUpdate()` coi web là app cũ → dịch câu/ảnh/giọng
  nói, lưu từ, tra từ mới trả **426**; giao diện nuốt lỗi. Web không gửi
  `quota_key` → mỗi lần gõ có thể trừ một lượt.
- Thiếu so với iOS: Pro/paywall, trang Từ đã lưu, Đã nhắc, Nhắc ôn (khung giờ),
  Nguồn từ, xoá tài khoản, đồng ý điều khoản, OTP khi đăng ký, quiz báo đúng/sai
  từng câu, hoàn tác sổ tay/lịch sử.
- Còn sót: chữ "nhắc qua email" (đã bỏ 13/10), thẻ streak (iOS đã bỏ), class
  Tailwind `text-[--x]` không chạy ở v4 (journal, forgot/reset password).

## Mục tiêu

1. Web chạy đúng khi `BILLING_ENFORCE=1`: không 426, có `quota_key`, hết lượt →
   mở paywall với đúng câu của server.
2. Điều hướng 5 mục như iOS: **Dịch · Từ vựng · Ôn tập · Luyện nói · Cá nhân**.
3. Mua Pro trên web: gói 1 tháng / 12 tháng **trả trước**, quét VietQR, tự mở Pro
  khi SePay báo tiền về.
4. Pro dùng chung: mua ở web thì app iOS cũng là Pro (server là nguồn sự thật).

## Không làm (non-goals)

- Widget, theme widget, quảng cáo trên web (không áp dụng cho trình duyệt).
- Thông báo đẩy trên trình duyệt (web push). Trang Nhắc ôn trên web chỉnh lịch
  gửi về iPhone.
- Bước thiết lập bắt buộc 3 bước và 4 màn giới thiệu của iOS.
- Tự gia hạn trên web (cổng VN không trừ tiền định kỳ).
- Đăng nhập Apple trên web (cần cấu hình Services ID riêng ở Apple + Supabase;
  ghi vào "chờ quyết định").
- Đổi gì trong app iOS.

## Không được xảy ra (anti-goals)

- Cấp Pro cho sai người hoặc cấp Pro khi chưa nhận đủ tiền.
- Một giao dịch SePay được tính hai lần (webhook lặp).
- Webhook không xác thực được mà vẫn ghi dữ liệu.
- Pro Apple bị web ghi đè, hoặc ngược lại.
- Đổi đường dẫn/hình dạng response của API mà app iOS đang dùng.

## Cách làm đã xét

| Hướng | Ưu | Nhược |
|---|---|---|
| **A. Bảng `web_pro` riêng, `is_pro` = Apple HOẶC web** (chọn) | Không đụng logic Apple; webhook Apple không thể ghi đè hạn web | `is_pro` (SQL) + `getEntitlement` (JS) phải gộp hai nguồn |
| B. Thêm `source='web'` vào `entitlements` | Một bảng | Một dòng/người: Apple sync ghi đè hạn web; phải sửa `apply_entitlement` vốn đã chạy production |
| C. Cổng PayOS | SDK có sẵn | Chủ dự án chọn SePay, đã có tài khoản |

Chọn A + SePay (chủ dự án chọn SePay, cho phép dùng lại cách làm của Classora).

## 1. Server: nhận diện web

- Web gửi header `X-Wordly-Client: web` mọi request `/api/*` (qua một hàm
  `apiFetch` dùng chung).
- `requiresUpdate(build, minBuild, enforce, client)`: `client === "web"` → không
  bao giờ 426. Bản iOS cũ không gửi header này nên vẫn bị 426 như cũ. Giả mạo
  header chỉ né được màn "cập nhật app" (không phải biện pháp bảo mật); hạn mức
  vẫn tính đủ.
- Web nhận mã giới hạn mới (`limit_image`, `limit_voice`) như build ≥ 25.

## 2. Thanh toán Pro trên web (SePay)

### Dữ liệu (migration `20261203000100_web_pro.sql`)

- `web_pro_orders`: `id uuid`, `user_id`, `plan` (`month`|`year`), `amount int`,
  `ref_code text UNIQUE` (`WDL` + 8 ký tự, bảng chữ không 0/1/I/O như Classora),
  `status` (`pending`|`paid`|`review`), `created_at`, `paid_at`,
  `sepay_tx_id text UNIQUE`. RLS: người dùng chỉ SELECT đơn của mình. Không
  policy ghi.
- `sepay_transactions`: log mọi giao dịch SePay nhận được (`sepay_id bigint
  UNIQUE`, số tiền, nội dung, tài khoản, thời điểm, `order_id`, `result`). RLS
  bật, không policy nào (chỉ service role).
- `web_pro`: `user_id PK`, `expires_at`, `updated_at`. RLS SELECT của mình.
- Hàm `create_web_pro_order(p_plan, p_amount, p_ref)`: tạo đơn cho `auth.uid()`.
  Mỗi người tối đa 1 đơn `pending` còn hạn (30 phút) cho cùng gói → trả lại đơn
  cũ thay vì tạo mới.
- Hàm `apply_sepay_transfer(...)` (chỉ service role): trong một transaction —
  ghi `sepay_transactions` (trùng `sepay_id` → `duplicate`, dừng); tìm đơn theo
  mã trong nội dung; tiền ≥ giá đơn và đơn chưa trả → đơn `paid`, cộng hạn:
  `web_pro.expires_at = max(now, expires_at hiện tại) + 1 tháng | 12 tháng`;
  thiếu tiền / không mã / mã lạ / đơn đã trả → `review` để chủ dự án xử lý tay.
- `is_pro()` SQL: thêm `OR EXISTS (web_pro.expires_at > p_now)`.

### Webhook `POST /api/billing/sepay`

- Công khai (thêm vào `PUBLIC_API_PATHS`), xác thực
  `Authorization: Apikey <SEPAY_WEBHOOK_KEY>` (so sánh thời gian hằng), trước mọi
  lần ghi. Sai → 401.
- Body ≤ 16 KB, parse theo schema SePay (port `parseSepay` của Classora sang JS).
  Sai → 400. `transferType = out` → bỏ qua, 200.
- Tài khoản nhận khác `SEPAY_ACCOUNT_NUMBER` → `review`.
- Lỗi DB → 500 để SePay gửi lại; log không chứa nội dung chuyển khoản hay khoá.

### Mua trên web

- `POST /api/billing/web-orders {plan}` → `{order:{id, plan, amount, ref_code,
  status, expires_at}, qr:{url, bank, account_number, account_name}}`. Từ chối
  nếu đang có thuê bao Apple tự gia hạn (`has_active_subscription`) — tránh trả
  tiền hai lần.
- `GET /api/billing/web-orders/[id]` → trạng thái đơn (trang thanh toán hỏi lại
  mỗi 3 giây, dừng khi `paid` hoặc sau 30 phút).
- Ảnh QR: `https://qr.sepay.vn/img?acc=&bank=&amount=&des=` (SePay tạo, không
  thêm thư viện).
- Giá theo env `WEB_PRO_PRICE_MONTH` (mặc định 29000), `WEB_PRO_PRICE_YEAR`
  (mặc định 249000) — bằng giá App Store.
- `GET /api/billing/status` thêm `source: "web"` khi Pro đến từ web và
  `web_pro_expires_at`; các trường cũ giữ nguyên (iOS không vỡ).

### App iOS

Không đổi. iOS đọc `status.pro` nên Pro mua ở web mở Pro trên iPhone. iOS đã từ
chối mua khi đang Pro.

## 3. Giao diện web

Dùng component có sẵn (`Button`, `Card`, `Badge`, `Modal`, `Dropdown`,
`BackButton`) và token trong `globals.css`. Không thêm thư viện UI.

- **Khung:** sidebar 5 mục như iOS; Alex ẩn như iOS (`alexPracticeEnabled`).
  Trang con dùng thanh chọn kiểu viên thuốc (component mới `HubTabs`, dùng chung).
- **Dịch (`/`):** gửi `quota_key` (UUID mỗi lần soạn), 402 → paywall, dòng "Còn n
  lượt" khi ≤ 2, ổ khoá trên nút ảnh/giọng nói khi hết, chỉ lưu khi ≤ 6 từ/60 ký
  tự, báo lỗi rõ thay vì ô trống. Bỏ streak và chữ email.
- **Từ vựng (`/vocabulary`):** Đã lưu (mặc định; thanh lưu n/30 khi miễn phí,
  "Ôn n từ này", popup chi tiết), Đã nhắc (7 ngày, nhóm theo ngày), Từ mới (kho từ
  hiện có, lọc trong sheet, "Lưu từ này").
- **Ôn tập (`/review`):** Quiz (báo đúng/sai từng câu qua `/api/quiz/check`, ôn
  lại câu sai), Sổ tay (hoàn tác xoá).
- **Luyện nói (`/speak`):** spinner hiện có.
- **Cá nhân (`/profile`):** thẻ Pro, hồ sơ học tập, Nhắc ôn (khung giờ, ngày),
  Nguồn từ, giao diện sáng/tối, đổi mật khẩu, điều khoản, xoá tài khoản (nhóm
  riêng cuối trang, hộp xác nhận).
- **Pro:** `/pro` (2 gói, năm chọn sẵn, giá thật nổi bật nhất, "Thanh toán một
  lần, không tự gia hạn"), `/pro/checkout/[id]` (QR + số tài khoản + nội dung có
  nút chép, trạng thái chờ → thành công). Paywall dạng modal dùng chung cho mọi
  chỗ hết lượt, nút chính dẫn tới `/pro`.
- **Đăng ký:** ô đồng ý điều khoản bắt buộc; nhập mã 6 số xác nhận email (giống
  iOS). Đã đăng nhập mà điều khoản cũ → màn đồng ý.
- Đường dẫn cũ `/quiz`, `/journal`, `/vocabulary-chat` chuyển hướng sang trang
  mới.

## 4. Bật web

`WEB_UI_ENABLED=1` trong `.env` production + deploy = việc production, chỉ làm
khi chủ dự án đồng ý. Migration production cũng vậy.

## Chờ chủ dự án

- Thông tin tài khoản nhận tiền + khoá webhook SePay (đưa vào `.env` bằng
  `atlas-secret-handoff`, không qua chat); tạo webhook mới trong my.sepay.vn trỏ
  `https://app.wordly.skillproof.work/api/billing/sepay`.
- Đồng ý chạy migration production và deploy.
- Có muốn đăng nhập Apple trên web không.

## Phần để người làm tự quyết

Bố cục chi tiết từng trang theo mockup đã duyệt, chia nhỏ component, thứ tự PR.
