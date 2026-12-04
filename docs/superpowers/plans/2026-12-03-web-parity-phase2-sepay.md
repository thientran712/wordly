# Web parity — Phần 2: Pro trên web qua SePay — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Người dùng web mua Pro 1 tháng / 12 tháng bằng VietQR; SePay báo tiền về → Pro mở trên web và iOS.

**Architecture:** Bảng riêng `web_pro` (không đụng `entitlements` của Apple). Webhook `/api/billing/sepay` xác thực `Apikey`, bỏ qua giao dịch không có mã `WDL…`, gọi hàm SQL nguyên tử `apply_sepay_transfer`. `getEntitlement()` gộp hai nguồn nên `isPro`/`buildStatus`/enforce dùng lại nguyên vẹn.

**Spec:** `docs/superpowers/specs/2026-12-03-web-parity-design.md` §2

## Global Constraints

- Mã đơn: `WDL` + 8 ký tự từ `23456789ABCDEFGHJKLMNPQRSTUVWXYZ` (như Classora `CLS`).
- Giá: env `WEB_PRO_PRICE_MONTH` mặc định 29000, `WEB_PRO_PRICE_YEAR` mặc định 249000. Gói `month` = +1 tháng, `year` = +12 tháng, cộng từ `max(now, hạn web hiện tại)`.
- Env tài khoản nhận: `SEPAY_BANK` (tên ngân hàng cho qr.sepay.vn), `SEPAY_ACCOUNT_NUMBER`, `SEPAY_ACCOUNT_NAME`; khoá `SEPAY_WEBHOOK_KEY`. Thiếu bất kỳ → `POST /api/billing/web-orders` trả 503 "Thanh toán web chưa mở".
- Đơn `pending` giữ 30 phút; tiền về muộn cho đơn đã quá hạn vẫn mở Pro (tiền đã nhận).
- Không log nội dung chuyển khoản, số tài khoản hay khoá.
- Giao dịch không có mã `WDL` → 200, không ghi gì (tài khoản dùng chung với Classora).

## Review Focus

- Webhook lặp cùng `id` SePay → chỉ cộng hạn một lần (SQL test).
- Chuyển thiếu tiền / sai tài khoản nhận → không mở Pro, đơn `review` (SQL + JS test).
- Mã viết thường/có dấu cách trong nội dung (`wdl 7kq3 mz9p`) → vẫn khớp (JS test).
- Đang Pro Apple tự gia hạn → không cho tạo đơn web (route test).
- Pro Apple hết hạn nhưng web còn hạn (và ngược lại) → `pro: true`, `expires_at` = mốc xa hơn (status test).

---

### Task 1: Migration `20261203000100_web_pro.sql`

**Files:** Create `supabase/migrations/20261203000100_web_pro.sql`, `web/tests/sql/web_pro.sql` (kịch bản chạy trên Postgres tạm, có stub `auth`).

- Bảng `web_pro`, `web_pro_orders`, `sepay_transactions` như spec; RLS bật; SELECT-own cho `web_pro`, `web_pro_orders`; `sepay_transactions` không policy.
- `create_web_pro_order(p_plan text, p_amount int, p_ref text) returns web_pro_orders` (SECURITY DEFINER, `auth.uid()`; trả đơn pending < 30 phút cùng gói nếu có).
- `apply_sepay_transfer(p_sepay_id bigint, p_ref text, p_amount int, p_account_ok boolean, p_transacted_at timestamptz) returns text` ∈ `duplicate|unknown_code|already_paid|review|paid` (chỉ service_role).
- `is_pro()` thêm nhánh `web_pro`.
- [ ] Kịch bản SQL: tạo đơn, chuyển đủ → `paid` + hạn +1 tháng; lặp id → `duplicate`; mua tiếp gói năm → cộng nối; thiếu tiền → `review`; mã lạ → `unknown_code`; `is_pro` đúng.
- [ ] Chạy trên DB tạm `wordly_webpro_test` → kết quả khớp.

### Task 2: `web/src/lib/billing/sepay.js`

**Interfaces:** `parseSepay(body) -> {id, amount, content, accountNumber, direction, transactedAt}|null`; `REF_PREFIX="WDL"`; `newRefCode(rand?) -> string`; `extractRefCodes(content) -> string[]`; `apikeyMatches(header, key) -> boolean` (so sánh thời gian hằng, `Apikey <k>` không phân biệt hoa thường ở tiền tố, key rỗng → false).
- [ ] Test: payload SePay mẫu; số dạng chuỗi; ngày không tồn tại → null; mã thường/có cách; header sai/thiếu/khoá rỗng.

### Task 3: `web/src/lib/billing/web-pro.js`

**Interfaces:** `webProConfig(env) -> {prices:{month,year}, bank, accountNumber, accountName, ready}`; `PLAN_MONTHS={month:1,year:12}`; `extendWebPro(currentExpiresAt, plan, now) -> Date`; `sepayQrUrl({bank, accountNumber, amount, ref}) -> string`; `handleSepayWebhook({authorization, body}, {key, accountNumber, apply}) -> {status, body}`.
- [ ] Test giá mặc định/env; cộng từ now khi hết hạn, nối khi còn hạn; URL QR mã hoá đúng; webhook: 401 sai khoá trước khi parse, 400 body hỏng, 200 bỏ qua `out` / không mã (không gọi `apply`), gọi `apply` với `p_account_ok=false` khi khác tài khoản.

### Task 4: Gộp `web_pro` vào trạng thái gói

**Files:** `web/src/lib/billing/store.js` (`getEntitlement` đọc thêm `web_pro`), `plan.js` (`mergeWebPro(entitlement, webPro, now)`; `isPro` chấp nhận `source:"web"`).
- [ ] Test: Apple hết + web còn → `{source:"web", expires_at:web}`; Apple còn xa hơn → giữ Apple; `has_active_subscription` false với web.

### Task 5: Routes

**Files:** `api/billing/sepay/route.js`, `api/billing/web-orders/route.js` (POST), `api/billing/web-orders/[id]/route.js` (GET); `middleware.js` thêm `/api/billing/sepay`; `ADMIN_ALLOWED` thêm route sepay.
- [ ] Test (đọc nguồn + hàm thuần): webhook dùng `handleSepayWebhook` + admin client; POST từ chối `has_active_subscription` (409), 503 khi `!ready`; rate limit 10/phút.

### Task 6: Trang `/pro` và `/pro/checkout/[id]` (theo mockup đã duyệt)

- `/pro`: 2 PlanCard (năm chọn sẵn), nút "Mua gói năm · 249.000đ", dòng "Trả một lần bằng chuyển khoản, không tự gia hạn."; đang Pro → "Bạn đang dùng Wordly Pro đến dd/MM/yyyy" + nút gia hạn.
- `/pro/checkout/[id]`: ảnh QR, bảng ngân hàng/số TK/chủ TK/số tiền/nội dung có nút "Chép", trạng thái chờ hỏi lại mỗi 3 giây (dừng sau 30 phút → "Mã đã hết hạn" + "Tạo mã mới"), `paid` → màn "Đã mở Wordly Pro".
- [ ] Logic thuần (định dạng tiền, trạng thái hỏi lại) có test; build sạch; chụp màn hình kiểm tay.

### Task 7: Kiểm chứng + PROGRESS
