# Web parity — Phần 3: giao diện 5 mục như iOS — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development (Task B–E song song, mỗi task một worktree). Steps dùng checkbox.

**Goal:** Web có đủ màn như app iOS 1.0.2: Dịch · Từ vựng · Ôn tập · Luyện nói · Cá nhân, hết lượt thì mở paywall dẫn sang `/pro`.

**Spec:** `docs/superpowers/specs/2026-12-03-web-parity-design.md` §3. Mockup: https://claude.ai/artifact/FaaybcYzShXuQJm54s6Dgu. Design system: https://claude.ai/artifact/JyJskGWi44UJkh6NP5zzSE.

## Global Constraints

- Chỉ dùng `components/ui/*` (`Button`, `Card`, `Badge` có `tone="pro"`, `Modal`, `Dropdown`, `BackButton`, `HubTabs`) + token CSS (`var(--ink)`, `var(--ink-soft)`, `var(--card-bg)`…). Component mới đặt trong thư mục dùng chung, không inline trong page.
- Tailwind v4: biến CSS viết `text-(--ink-soft)` hoặc `style={{ color: "var(--ink-soft)" }}`, KHÔNG `text-[--ink-soft]` (không chạy).
- Một nút đặc (`Button` primary) mỗi màn/khối. Hành động = `<button>`/`Button`; điều hướng = `next/link`. Phá huỷ = `variant="danger"` + `Modal` xác nhận lặp động từ.
- Chữ tiếng Việt, copy y như iOS (báo cáo kiểm kê trong spec). Nút = động từ + kết quả. Tối đa 1 dòng helper. Không "email nhắc", không streak.
- Mọi danh sách có trạng thái trống / đang tải / lỗi.
- API: dùng nguyên route iOS đang dùng; KHÔNG đổi route/response. `fetch` đã tự gắn `X-Wordly-Client: web`; 402 tự mở paywall (Task A) — trang chỉ cần không hiện lỗi trùng.
- Logic thuần đặt trong `web/src/lib/` và có test `web/tests/unit/*.test.mjs` (TDD: test đỏ trước). Chạy `cd web && npm test`, `npx eslint <file>`, `npx next build`.
- `useEffect` không gọi setState đồng bộ (luật `react-hooks/set-state-in-effect`): setState trong `.then` của promise.
- Next 16: `params`/`searchParams` của page là Promise.
- Commit tiếng Việt nêu vì sao, `git add <file>`, không Co-Authored-By.

## Review Focus

- 402 từ bất kỳ route nào → đúng một paywall, đúng câu theo `code` (test Task A).
- Đã đăng nhập nhưng `BILLING_ENFORCE` tắt (`enforced:false`) → không hiện bộ đếm/ổ khoá (test `showsLimits`).
- Tab không hợp lệ trên URL (`?tab=xyz`) → về tab mặc định (test `pickTab`).
- Khách chưa đăng nhập vào `/vocabulary`, `/review`, `/profile` → middleware chuyển `/login` (route protected mặc định).
- Đường dẫn cũ `/quiz`, `/journal`, `/vocabulary-chat` → chuyển hướng sang trang mới, không 404.

---

### Task A (nền, làm trước): menu, HubTabs, paywall toàn cục

- `lib/billing/pro-ui.js`: `paywallCopy(code, limit) -> {title, hint|null}` theo bảng tiêu đề iOS; `showsLimits(status) = Boolean(status?.enforced && !status?.pro)`; `remainingOf(status, key) -> number|null`.
- `lib/web-client.js`: response 402 của `/api/*` → `win.dispatchEvent(new CustomEvent("wordly:limit", { detail: {code, error, limit} }))` (đọc `res.clone().json()`, lỗi đọc bỏ qua). Export `LIMIT_EVENT = "wordly:limit"`.
- `lib/ui/tabs.js`: `pickTab(value, tabs, fallback)`.
- `components/ui/HubTabs.js`: props `{ tabs: [{key,label}], value, onChange }`, viên thuốc như mockup.
- `components/pro/PaywallModal.js`: nghe `LIMIT_EVENT`, `Modal` với Badge PRO, tiêu đề `paywallCopy`, 3 lợi ích, `Link` "/pro" dạng Button "Xem gói Pro · từ 29.000đ", nút ghost "Để sau". Render trong `app/layout.js`.
- `AppSidebar`: 5 mục `/` Dịch, `/vocabulary` Từ vựng, `/review` Ôn tập, `/speak` Luyện nói, `/profile` Cá nhân; bỏ Alex (ẩn như iOS `alexPracticeEnabled=false`); ẩn sidebar trên `/terms`, `/mobile-only`.
- `next.config.mjs` redirects: `/quiz`→`/review?tab=quiz`, `/journal`→`/review?tab=journal`, `/vocabulary-chat`→`/vocabulary?tab=new` (không permanent).

### Task B: Dịch (`/`)

- Bỏ `HomeRightRail` streak; bỏ mọi chữ "email" (GuestBanner, TranslateOnboarding, TranslateHistory, SuggestionHistoryTab).
- `InlineTranslate`: lỗi dịch hiện câu rõ ("Mất kết nối — thử lại nhé", 429 "Bạn dịch hơi nhanh…") thay vì ô trống; 402 để paywall lo (không ghi "Lỗi"). Dòng "Còn n lượt dịch câu hôm nay" khi `showsLimits` và còn ≤ 2; ổ khoá trên nút ảnh/giọng nói khi `image`/`voice` còn 0 (bấm → mở paywall qua `LIMIT_EVENT`). Chỉ cho "Lưu" khi ≤ 6 từ và ≤ 60 ký tự (`canSaveText` trong `lib/translate/`), ngoài ra ghi "Câu dài chỉ lưu trong lịch sử".

### Task C: Từ vựng (`/vocabulary`, HubTabs Đã nhắc / Đã lưu (mặc định) / Từ mới)

- Đã lưu: `GET /api/translate-history?saved=1&limit=200`, khử trùng theo từ; thẻ "Đã lưu used/limit từ" + thanh (cam từ 80%, link "Nâng cấp để lưu không giới hạn" → `/pro`) khi `showsLimits`; nút "Ôn {min(n,10)} từ này" → `/review?tab=quiz`; hàng: từ, nghĩa, nút nghe (`/api/tts`); bấm hàng → `Modal` chi tiết (từ đơn EN: `WordDefinitions` qua `lookupWord`); trống: "Chưa lưu từ nào" + Link "Đi dịch ngay".
- Đã nhắc: `GET /api/suggestion-log`, 7 ngày, nhóm theo ngày VN ("Hôm nay", "Hôm qua", "Thứ Hai, 03/12"), một hàng mỗi từ mỗi ngày + kênh ("Thông báo · Widget"); nút "Ôn bằng quiz"; trống: "Chưa nhắc từ nào" + "Bật thông báo nhắc ôn trên app iPhone hoặc thêm widget."; logic nhóm trong `lib/learning/reminded.js` có test.
- Từ mới: dời nội dung `/vocabulary-chat` vào component `components/vocabulary/NewWords.js`, lọc trong `Modal` ("Lọc (n)" → "Xem {n} từ"/"Bỏ lọc"), "Lưu từ này" (`PATCH /api/translate-history` với nghĩa Việt từ `/api/dictionary`); bỏ link sang `/practice`.

### Task D: Ôn tập (`/review`, HubTabs Quiz từ vựng / Sổ tay câu hay)

- Quiz: dời `/quiz` vào `components/review/Quiz.js`; sau mỗi lựa chọn gọi `POST /api/quiz/check {word_id, mode, given}`; đúng → tự sang câu sau 0.8 s, sai → hiện đáp án + "Tiếp", câu cuối "Nộp bài"; kết quả có "Ôn lại {n} từ sai" (trộn lại đáp án tại chỗ), "Lượt mới", "Đổi chế độ"; nhớ chế độ (localStorage); 409/rỗng → câu server + Link "Đi dịch & lưu từ". Bỏ chữ "email". Logic trộn/ôn lại trong `lib/learning/quiz-session.js` có test.
- Sổ tay: dời `/journal` vào `components/review/Journal.js`; xoá có thanh "Đã xoá" + "Hoàn tác" (`POST /api/journal/restore`); sửa class `text-[--x]`.

### Task E: Cá nhân (`/profile`)

- Đầu trang: tên + "Trình độ B1 · IELTS · Google" + Link "Sửa hồ sơ" (trang hiện có thành `/profile/edit` hoặc sheet).
- Thẻ Pro: miễn phí → "Wordly Pro / Dịch ảnh, giọng nói không giới hạn" + Link Button "Xem gói Pro"; Pro → "Đang dùng Pro đến dd/MM/yyyy" (`source:"web"` thêm Link "Gia hạn").
- Học & nhắc: "Thông báo nhắc ôn" → `/profile/reminders` (`/api/push/preferences` + `/api/push/slots`: tần suất Mỗi ngày/Thứ 2–6/Tuỳ chọn + chip ngày, khung giờ :00/:30, thêm/xoá, khung vượt hạn mức khoá + 402 → paywall; helper "Thông báo gửi tới app Wordly trên iPhone"); "Nguồn từ" → `/profile/word-source` (`/api/word-source`: 2 công tắc, ghim tối đa 30, "Chỉ dùng từ ghim"). Logic thời gian/khung giờ trong `lib/reminders/` có test.
- Giao diện Sáng/Tối; Tài khoản: Đổi mật khẩu (chỉ email), Điều khoản, Quyền riêng tư, Hỗ trợ, Đăng xuất.
- Nhóm cuối "Xoá tài khoản" (danger) → `Modal` "Xoá vĩnh viễn tài khoản?" ("Giữ tài khoản" / "Xoá vĩnh viễn"), có thuê bao Apple đang chạy thì cảnh báo; `DELETE /api/account` → đăng xuất → `/login`. Bỏ `/profile/email`.

### Task F: Đăng ký, điều khoản, sửa CSS

- `AuthForm` chế độ signup: ô đồng ý điều khoản bắt buộc (link `/terms`, `/privacy`); sau signUp hiện màn nhập mã 6 số (`supabase.auth.verifyOtp({ email, token, type: "signup" })`, gửi lại sau 60 s); thành công → `POST /api/consent {version}` → `/`.
- `components/auth/TermsGate.js` trong layout: đã đăng nhập, `profile.terms_version` null → tự `POST /api/consent`; cũ hơn `terms_current_version` → `Modal` chặn "Wordly cập nhật Điều khoản" ("Đồng ý và tiếp tục" / "Không đồng ý" → đăng xuất). Logic quyết định trong `lib/legal/terms-gate.js` có test.
- Sửa `text-[--x]` ở `(auth)/forgot-password`, `(auth)/reset-password`.

### Task G: Gộp, kiểm chứng, PROGRESS

- Merge các worktree, `npm test`, `npx next build`, eslint file đã sửa, chụp màn hình được thì chụp.
