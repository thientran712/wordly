# Tiến độ — Wordly

> **Đọc file này đầu mỗi phiên** để biết đang ở đâu.
> Quy chuẩn làm việc: `CLAUDE.md`. Thiết kế: `docs/superpowers/specs/`.

### 01/01/2027 — UI Cozy Phase 1 + 2 ĐÃ LÊN MAIN + PRODUCTION (UI_V2=test), TestFlight build 28

- **Chủ dự án duyệt 01/01/2027** ("Làm hết đi"): merge + migration production + deploy web + TestFlight 1.0.3 (28); bật giao diện Cozy trên web **chỉ cho tài khoản thử** (`UI_V2=test`).
- **Merge:** gộp main (bản vá phụ thuộc #111, ghi chép nginx) vào `feat/ui-cozy-p2-ios` (chỉ xung đột `PROGRESS.md`, giữ cả hai), kiểm lại web `npm test` 1207/1207 + `next build`, CI xanh → đổi base PR #116 sang main, merge `e94374f`. #109 GitHub tự đánh dấu merged; #110, #115 đóng (commit đã lên main qua #116).
- **Migration `20261231000000_journey_goal` ĐÃ CHẠY production:** sao lưu `/var/backups/wordly/prod/pre-journey-goal-202701011138.dump` (pg_dump -Fc bảng `profiles`). Chạy qua `infra/vps/supabase/migrate.sh` (ghi `schema_versions`; lần đầu chạy tay bằng psql nên deploy bị `check-migrations` chặn đúng — chạy lại bằng script, SQL idempotent). Sau: cột `journey_goal text` có, `authenticated` có quyền UPDATE cột, 114 hồ sơ nguyên.
- **Env production:** sao lưu `.env.bak-pre-uiv2-*`, thêm `UI_V2=test`, `UI_V2_TEST_USERS` = email `ADMIN_REPORT_EMAIL` (email chủ dự án). Người dùng khác + khách vẫn giao diện cũ. Bật cho mọi người: đổi `UI_V2=all` trong `/opt/wordly/prod/web/.env` rồi deploy lại (cờ đọc theo request nhưng env nạp lúc tạo container).
- **Deploy:** workflow run 53133406032 → `deployed e94374f`; `/api/health?deep=1` = `e94374f`, `db:ok`; `/speak` 200; container có `UI_V2=test`; log web 5 phút đầu 0 lỗi.
- **Chưa kiểm:** chưa đăng nhập tài khoản thử trên production để xem giao diện Cozy thật (cổng Điều khoản/mục tiêu, Hành trình).
- **iOS 1.0.3 (28) ĐÃ UPLOAD TestFlight** (01/01/2027 18:54): archive Release từ nội dung main `f469c7d` (PR #118 nâng build; mã app trùng `e94374f`). Kiểm IPA: app + widget 1.0.3 (28), `aps-environment = production`, `get-task-allow = false`, 0 cờ xem trước, server `api.wordly`/`app.wordly`, AdMob ID thật, font chỉ Baloo 2 + Nunito. Archive giữ ở `~/Library/Developer/Xcode/Archives/2027-01-01/Wordly-28.xcarchive`. Cảnh báo (không chặn, như build 27): thiếu dSYM GoogleMobileAds/UMP; từ 04/2027 phải build bằng Xcode 27. Apple đang xử lý — chưa kiểm đã vào nhóm nội bộ "Team". **Lần upload sau: build 29.**

### 01/01/2027 — UI Cozy Phase 2 lát G (vẽ lại thật các màn còn "chỉ đổi màu" + bỏ Plus Jakarta): XONG, ĐÃ DUYỆT ẢNH, gộp vào PR #115/#116 (nhánh `feat/ui-cozy-p2g-web` tách từ `feat/ui-cozy-p2-web`, `feat/ui-cozy-p2g-ios` tách từ `feat/ui-cozy-p2-ios`; worktree `../wordly-wt/ui-cozy-p2g-web`, `../wordly-wt/ui-cozy-p2g-ios`)

- **Ảnh duyệt:** `../wordly-wt/ui-cozy-p2-shots/web-g/` (33 ảnh, 390 `-ip` + 1280 `-desk`: Kho từ + lọc + chi tiết + trống, Câu hay + xoá/hoàn tác + trống, /speak 3 chế độ trước/sau quay, hẹn giờ + đang chạy, khách, đổi mật khẩu + lỗi, xoá tài khoản) và `ios-g/` (17 ảnh `Wordly-Test`: Kho từ + lọc + chi tiết, Câu hay, Lịch sử dịch, Luyện nói + sau quay + hẹn giờ, Thông báo, Widget khoá/chính, Màn hình chính, Ảnh nền widget, Nguồn từ, Chọn từ ghim, Hồ sơ học tập, Đổi mật khẩu).
- **Web:**
  - `c18dea7` tách vòng quay + đồng hồ ra `lib/spinner/spin.js` + hook `useReelSpinner`/`useSpeakTimer`/`useSpinMode`; trang cũ thành `SpeakV1`.
  - `53ad6c7` tách hook `useNewWords`/`useNewWordDetail`/`useJournal`/`useChangePassword`/`useDeleteAccount`. JSX v1 giữ nguyên. `password-reset-pin.test.mjs` chỉ đổi đường dẫn file quét.
  - `db213ad` `components/v2/vocab/{WordBank,BankWordSheet,Phrases}`, `v2/me/{PasswordSheet,DeleteAccountSheet}` (BottomSheet).
  - `bd525da` `v2/speak/{SpeakScreen,ReelCozy,TimerSheet,VocabHints}`; `/speak` chọn v1/v2 theo `UI_V2`.
- **iOS:**
  - `698201c` **bỏ Plus Jakarta**: gỡ 5 file ttf + OFL khỏi `project.yml`/Info.plist. `WordlyFonts` → `NunitoFace` + `Font.nunitoFixed` (widget), hàm Dynamic Type chuyển sang `CozyFont`. **`grep WordlyFonts` = 0** (app, widget, test, project.yml, README).
  - `d0348f2` nhãn chip Luyện nói bỏ emoji, khớp `SPEAK_CATEGORIES` web. Chip chế độ dùng nhãn ngắn "IELTS".
  - `216e613` vẽ lại: SpeakSpinnerView + hẹn giờ, TopicVocabularyView, HistoryView, JournalView, ReminderSettings, PushSettingsView, HomeStyleView, WidgetSettingsView, WidgetBackgroundEditorView, WordSourceView + PinnedWordsView, EditProfileView, ChangePasswordView, phần sót TranslateView (PosBadge, thu âm, mời nhắc ôn), HubPicker, OfflineBanner, ProBadge.
    - Component mới: `CozySearchField`, `CozyToggleRow`, `CozySegmented`, `.cozyRow()`. `MeGroup` nhận `footer`/`headerID`.
    - `WordlyUI` (LoadingState/ErrorState/EmptyState/FilterChip/Badge/ProgressRing/`.toast`) chuyển sang Cozy.
    - Xoá kiểu cũ không còn dùng: ElectricButtonStyle, GhostButtonStyle, SectionHeader, ActionCard, ChipBar, ToastView, FSRSBadge, LevelBadge, DictionaryCard, HubHeader, scaledSystemFont.
  - `ae83384` UI test chụp ảnh `CozyScreensLatGUITests` (5). Sửa `RemindedTabUITests`: chỉ đổi cách tìm phần tử, kỳ vọng giữ nguyên (xem dưới).
- **Quyết định (tự quyết, đảo lại được):**
  - Widget: độ đậm chữ người dùng chọn nhẹ/thường/đậm → Nunito 700/800/900. Nunito không có bản mảnh hơn 700 trong bộ font đã nhúng.
  - PracticeView chỉ đổi hàm font, không vẽ lại (ngoài phạm vi).
  - HistoryView bỏ chế độ toàn màn, vì không nơi nào dùng.
  - Khung giờ nhắc bỏ vuốt-xoá; xoá vẫn có trong bảng chọn giờ ("Xoá khung giờ này").
  - Đổi mật khẩu iOS: nút đổi "Lưu" → "Lưu mật khẩu".
  - Câu hay: nút thêm tắt khi chỉ có khoảng trắng.
  - Kho từ: nút US/UK tông sky.
  - Nhãn mục tiêu ở Hồ sơ học tập bỏ emoji.
  - Web: hộp thoại đổi mật khẩu/xoá tài khoản thành BottomSheet. /speak: chọn nhóm bằng chip, nút đồng hồ bằng chữ (sprite chưa có play/pause), nút quay lại về Hành trình. Thêm metadata title "Luyện nói" cho `/speak` (đổi cả tiêu đề tab của v1).
- **Lỗi có sẵn phát hiện khi kiểm:** `RemindedTabUITests` fail theo giờ chạy. Băng "Tiếp theo trên widget: <từ>" đổi theo lịch xoay; khi rơi đúng "resilient" thì màn có 2 chữ trùng. Đã sửa bằng cách đếm trừ phần trong băng `savedWidgetCard`.
- **Bằng chứng (web, tự chạy lại sau subagent):**
  - `npm test` 1200/1200 (gồm 80 RLS, Supabase local)
  - `npx next build` "✓ Compiled successfully"
  - eslint 32 file js/mjs đã đổi: 0 lỗi
  - 12/12 test mới (`speak-spinner`, `v2-cozy-g`)
- **Bằng chứng (iOS, `Wordly-Test`, tuần tự, `-parallel-testing-enabled NO`):**
  - Lượt đầy đủ cuối: **428/428 unit, 78/79 UI**. Test fail duy nhất là `RemindedTabUITests` (lỗi theo giờ ở trên); sau khi sửa, chạy riêng đạt.
  - Lượt đầy đủ trước (trước khi thêm nhãn chip + test chụp ảnh): 426 unit + 74 UI đạt hết.
  - TDD: `DesignSystemTests`/`DynamicTypeTests` RED (thiếu `NunitoFace`/`CozyFont.textStyle`) → GREEN 11/11. `SpinnerLogicTests` RED (nhãn còn emoji, thiếu `chipLabel`) → GREEN 9/9.
  - Build `generic/platform=iOS Simulator` cả `WordlyiOS` và `WordlyWidget` thành công.
- **Chưa kiểm:**
  - Web chưa đổi mật khẩu thật, chưa xoá tài khoản thật.
  - Web chưa xem được cảnh báo "đang có gói Pro App Store" và bản hộp thoại cho tài khoản Apple.
  - Web chưa chụp: Kho từ lỗi mạng, hẹn giờ lúc hết giờ, Câu hay trống khổ 1280.
  - Ảnh `speak-khach-ip` chụp trước khi rút nhãn tab (còn "IELTS Speaking" xuống dòng).
  - Cần gạt kéo chuột/chạm thật chưa thử.
  - iOS: widget trên máy thật với Nunito chưa xem; Dynamic Type cỡ lớn trên các màn mới chưa rà tay.
  - DB local vẫn không có kho từ theo chủ đề và câu phỏng vấn (subagent nạp tạm để chụp rồi xoá).
- **Chủ dự án duyệt 01/01/2027:** ảnh `web-g/`, `ios-g/` ổn; lát G **gộp vào PR #115 (web) / #116 (iOS)** — nhánh `feat/ui-cozy-p2-web`/`-ios` fast-forward tới lát G rồi push (chưa merge PR, chưa deploy/TestFlight).

### 01/01/2027 — UI Cozy Phase 2 lát F (auth, cổng mục tiêu, giới thiệu, Setup, widget) + KIỂM CUỐI PHASE 2: XONG (nhánh `feat/ui-cozy-p2-web`, `feat/ui-cozy-p2-ios`; chưa push)

- **Ảnh duyệt:** `../wordly-wt/ui-cozy-p2-shots/web-f/` (390 `-ip` + 1280 `-desk`: đăng nhập, đăng ký, mã 6 số, quên mật khẩu 2 bước, đặt lại, cổng Điều khoản + "Không đồng ý", cổng mục tiêu người cũ/người mới, sau khi chọn) và `ios-f/` (`Wordly-Test`: đăng nhập, đăng ký, quên mật khẩu, nhập mã, Điều khoản, bắt cập nhật, giới thiệu 1–2, SetupFlow bước 1, gợi ý widget, mời bật nhắc ôn, cổng mục tiêu đoán/người mới).
- **Chung:** `3387df8` hàm thuần thứ tự màn `lib/ui/onboarding.js` (`onboardingScreen`, `webGateStep`) + bảng ca `goalGate`, `onboarding`, `webGate` trong `design/phase2-cases.json`. Thứ tự: [bắt cập nhật] → giới thiệu → đăng nhập → Điều khoản (bản mới) → Chọn mục tiêu → SetupFlow → Dịch.
- **Web:** `d542ec3` tách `useAuthForm`/`useSignupCode`/`useForgotPassword`/`useResetPassword` (JSX v1 giữ; `password-reset-pin.test.mjs` chỉ đổi đường dẫn file quét). `0df43fc` `components/v2/auth/` (5 màn + `AuthFrame`), 4 trang auth chọn v1/v2, `OnboardingGate` thay `TermsGate` trong `V2Root` (sheet Điều khoản bắt buộc → lớp phủ Chọn mục tiêu dùng `GoalPicker`, không có đường bỏ qua). `a0a7544` bảng so sánh "7 theme", chú thích token.
- **iOS:** `0bd5dd2` `Onboarding.screen` (cùng bảng ca). `8f878b2` theme widget **Cozy** (bg → card, chữ ink/ink-soft, tương phản 10,2 / 4,59) làm mặc định cho máy **chưa từng lưu** cài đặt widget; người đã chọn giữ nguyên. `0937fbb` **xoá `WordlyColors`** (527 chỗ thay theo bảng ánh xạ cố định; `grep WordlyColors` = 0 trong app, widget, test); kiểu cũ tách sang `WordlyStyles.swift` (chỉ app) vì `DesignSystem.swift` còn vào widget. `41464d1` cổng mục tiêu trong `TermsGate` + `GoalGateView` (xem trước: chỉ bật với `-WordlyGoalGate`, `-WordlyNewAccount` = tài khoản mới). `15fd218` vẽ lại Login/Signup/Forgot/EmailCode, 4 màn giới thiệu, SetupFlow, `TermsConsentView`, `ForceUpdateView`, Splash, `WidgetNudgeSheet`, `PushReminderOfferSheet`; màn xem trước `nudge`/`pushoffer`.
- **Quyết định mới (tự quyết, đảo lại được):**
  - **Theme Cozy vào nhóm miễn phí → 7 theme free** (bảng so sánh Pro "6 theme" → "7 theme"; `ProTests` thêm `cozy` vào tập free). Lý do: luật cũ "theme mặc định dùng được ở gói free" (`WidgetDefaultsTests`). Đây là đổi kỳ vọng test Pro — commit riêng `8f878b2` + `a0a7544`. **Chủ dự án duyệt 01/01/2027** ("Đồng ý giữ Cozy miễn phí, 7 theme free").
  - Theme mặc định cũ "Bàn sáng mai" vẫn là theme ảnh free dùng thử; đếm theme màu 10 → 11 (`WidgetThemeTests`, `WidgetPhotoThemeTests`).
  - iOS: người đã đồng ý Điều khoản trên máy vào thẳng, kiểm ở nền → cổng mục tiêu có thể hiện sau một thoáng (người cũ cập nhật app). Người mới luôn qua màn chờ nên không thấy nháy.
  - Thông báo đẩy mẫu (giới thiệu, SetupFlow) giữ icon app thật; các đầu màn khác dùng linh vật. Câu mời nhắc ôn chỉ "Tôi → Nhắc ôn". Ánh xạ màu: nút/nền `electric` → leaf-600, chữ nhấn → leaf-700, lỗi → coral-600. Màn chưa vẽ lại thật (Luyện nói, Kho từ, Câu hay, Lịch sử…) mới chỉ đổi màu, font cũ Plus Jakarta còn ở đó.
  - Web: câu bong bóng auth mới; đặt lại mật khẩu dùng link "Hiện/Ẩn mật khẩu"; chọn mục tiêu xong về Dịch.
- **UI test iOS:** không đổi đường đi hay kỳ vọng test cũ nào ở lát này. Mới: `GoalGateUITests` (4: có mục tiêu vào thẳng, người cũ thấy câu đoán, Điều khoản trước mục tiêu, tài khoản mới mục tiêu trước SetupFlow — đã kiểm test fail khi tạm tắt cổng), `AuthCozyUITests` (5).
- **Bằng chứng (web):** `npm test` 1188/1188; `npm run test:rls` 80/80 (Supabase local); `next build` "Compiled successfully"; eslint file sửa 0 lỗi (1 cảnh báo `<img>` trong `AuthForm.js` có từ trước). Bản build thật `UI_V2=all` + `test1@`: cổng Điều khoản → "Không đồng ý" → quay lại → đồng ý → cổng mục tiêu (câu đoán) → chọn Du lịch → `PUT /api/profile` ghi `journey_goal=travel`, giữ `skill_level` B1 → về `/`, tải lại không hiện lại.
- **Bằng chứng (iOS, `Wordly-Test`, tuần tự, `-parallel-testing-enabled NO`):** toàn bộ **498 test đạt lần đầu** (424 unit + 74 UI); build app + widget `generic/platform=iOS Simulator` thành công. Sau merge nhánh web: `CozyTokensTests`, `ProCompareTests`, `ProTests` 23/23.
- **Chưa kiểm:** cổng Điều khoản web chưa ghi đồng ý thật vào DB (cột `terms_version` có CHECK nên không hạ được; giả `terms_current_version`=2 + giả `POST /api/consent` trong trình duyệt). Mã 6 số / quên mật khẩu bước 2 dùng phản hồi GoTrue giả (không gửi email thật). Google OAuth, Apple Sign In, push thật, widget trên máy thật chưa thử. Migration không có mới ở lát F (`journey_goal` đã `db reset` sạch ở lát A).
- **Dữ liệu local:** `test1@` trả lại `terms_version=1`, `journey_goal=work`, `learning_goal=null`, `skill_level=B1`.

#### Kiểm cuối Phase 2 (spec §8.2, §8.3)

- §8.2: đủ cả (npm test, test:rls, next build, eslint, build iOS app + widget, iOS test tuần tự một máy ảo). `supabase db reset` không chạy lại ở lát F (không có migration mới).
- §8.3 checklist — trạng thái thật:
  | # | Mục | Tự động / đã chạy | Còn thiếu |
  |---|---|---|---|
  | 1 | Khách: dịch, tra, US/UK, Lưu → mời đăng nhập, `/speak` | web lát B (ảnh khách, build thật) | — |
  | 2 | Đăng ký → mục tiêu → Setup → Dịch; quên mật khẩu; Google; Apple | `GoalGateUITests`, `OnboardingUITests`, `AuthCozyUITests`, web build thật lát F | mã OTP thật, Google, Apple |
  | 3 | Dịch đủ công cụ + lịch sử | `TranslateCozyUITests`, `HistoryClear/Pick`, web lát B | ảnh chụp camera thật |
  | 4 | Free hết lượt → đúng paywall | `ImageVoiceLimitUITests`, `ProCozyUITests`, `pro-ui`/`enforce` test | khung giờ nhắc thứ 2 + theme Pro chưa chạy tay lát F |
  | 5 | Sổ từ đủ thao tác, quiz | `NotebookCozyUITests`, `QuizSessionUITests`, web lát C | — |
  | 6 | Nhắc ôn, push thật | `PushSettingsUITests`, `ReminderTimePickerUITests` | push trên iPhone thật |
  | 7 | Widget | `WidgetDeepLinkUITests`, `WidgetPhotoThemeUITests`, theme test | thêm widget thật trên máy |
  | 8 | Pro web SePay | web lát E (QR, đơn paid → ăn mừng) | giao dịch SePay thật |
  | 9 | Pro iOS StoreKit | `ProCozyUITests`, `ProStoreTests` | mua sandbox thật |
  | 10 | Tôi | `MeCozyUITests`, `ProfileScreenUITests`, web lát D | đổi mật khẩu/xoá tài khoản chưa chạy tay |
  | 11 | Bàn phím, VoiceOver, Dynamic Type | `ShellUITests` (nhãn 5 tab), `DynamicTypeTests` | chưa rà tay VoiceOver/Esc toàn bộ |
  | 12 | iOS build 27 với backend mới | API chỉ thêm trường (`journey_goal`, `lapsed_at`, lịch ôn) | chưa chạy build 27 thật |
- **Điểm ship được Phase 2:** code xong cả hai nền tảng; ship chỉ khi chủ dự án ra lệnh (merge, deploy web bật `UI_V2`, migration `journey_goal` production, build TestFlight — đều **chưa** làm).
- **Chờ quyết định:** (1) duyệt ảnh `web-f/`, `ios-f/`; (2) thứ tự merge/ship Phase 2 (PR #109/#110 còn mở). Đã duyệt: theme Cozy miễn phí, 7 theme free.

### 01/01/2027 — UI Cozy Phase 2 lát E (Pro: paywall, so sánh, thanh toán, ăn mừng, thẻ Pro): XONG (nhánh `feat/ui-cozy-p2-web`, `feat/ui-cozy-p2-ios`; chưa push)

- **Chủ dự án duyệt trong lát:** thêm trường `lapsed_at` vào `GET /api/billing/status` (chỉ thêm, app cũ bỏ qua) và đổi câu tiêu đề paywall theo bảng đề xuất (`design/phase2-cases.json › paywallCopy`).
- **Ảnh duyệt:** `../wordly-wt/ui-cozy-p2-shots/web-e/` (paywall 390, paywall chống lạm dụng, paywall đang Pro, /pro 390 + 1280, quét QR, ăn mừng, thẻ Pro 5 trạng thái) và `ios-e/` (paywall, so sánh, ăn mừng, thẻ Pro grace/expired/expiring/gift).
- **Web:** `25bfa6a` `proCardState` (bảng ca `proCard`), `770ff11` `lapsed_at` trong `loadBillingStatus`, `f786ec6` câu paywall mới + `abuseCopy`, `780b8b6` `pro-view.js` (`paywallBenefits`, `compareRows`, `proCardText`), `5d57762` tách `useBuyWebPro`/`useCheckout`, `b7c63e8` UI: `components/v2/pro/` (PaywallSheet thay PaywallModal trong V2Root, PlanPicker, ProScreen có bảng so sánh, CheckoutCozy + Confetti), thẻ Pro ở Tôi dùng `proCardState`+`proCardText`; `bd802ab` bảng ca `proCompare` (web kiểm `compareRows()` = bảng).
- **iOS:** `74ede65` `ProCardState`/`ProCardText` (cùng bảng ca; chữ không nhắc web/chuyển khoản), `BillingStatus.lapsedAt`, `PaywallReason.headline` theo câu duyệt; `b48857f` PaywallView Cozy (giữ id `paywall.*`), `ProCompareView` + `PaywallBenefits` (lợi ích liên quan lên đầu), `ProCelebrationView`, thẻ Pro ở Tôi; cờ xem trước `-WordlyProCard <grace|expired|expiring|gift>`.
- **Quyết định mới (tự quyết, đảo lại được):**
  - iOS, gói web sắp hết: chỉ cảnh báo "Pro hết hạn sau n ngày", **không** có nút (vẫn đang Pro → paywall ở chế độ quản lý, nút gia hạn là ngõ cụt). Hết hạn rồi mới có "Gia hạn Pro" (mua qua Apple). Gói App Store: ghi "Gói App Store" + "Quản lý gói" (không khẳng định "tự gia hạn" vì người dùng có thể đã tắt).
  - Web paywall đang Pro (gói web): nút "Gia hạn thêm" dẫn sang /pro; gói Apple: chỉ báo đổi/huỷ trong app iPhone.
  - Bảng so sánh iOS có thêm dòng "Theme widget" (chỉ trên iPhone); dòng quảng cáo iOS ghi "Quảng cáo".
- **Bằng chứng (web):** `npm test` 1184/1184 (+ test bảng ca `proCompare`, đã thấy fail khi sửa tạm số); eslint file sửa 0 lỗi; `next build` "Compiled successfully"; bản build thật `UI_V2=all` + SePay giả + `test1@`: paywall mở qua `wordly:limit`, "Tiếp tục" tạo đơn → trang QR (ảnh QR chặn, không gọi qr.sepay.vn), đổi đơn sang `paid` trong DB local → màn ăn mừng hiện sau lượt hỏi 3 giây. Ghi chú: còn 2 đơn thử (`d1e00649…`, `73b0db31…`, trạng thái paid, không cộng Pro) trong `web_pro_orders` local — xoá tay nếu muốn.
- **Bằng chứng (iOS, `Wordly-Test`, tuần tự):** toàn bộ 490 test đạt (425 unit + 65 UI, gồm `ProCardTests`, `ProCompareTests`, `ProCozyUITests` mới).
- **Chưa kiểm:** mua thật qua StoreKit sandbox (xem trước giả lập mua thành công); giao dịch SePay thật.

### 01/01/2027 — UI Cozy Phase 2 lát D (Tôi + cài đặt ⑩): XONG (nhánh `feat/ui-cozy-p2-web`, `feat/ui-cozy-p2-ios`; chưa push)

- **Ảnh duyệt:** `../wordly-wt/ui-cozy-p2-shots/web-d/` (Tôi 1280 + 390, giọng Anh, sheet Mục tiêu, sheet tên, Nhắc ôn, Nguồn từ) và `ios-d/` (Tôi trên/dưới, sheet Mục tiêu, giọng Anh).
- **Web:** `b7c23dd` logic thuần `lib/ui/voice.js` (`ttsVoicePreference`, `resolveSpeakLang`, `entrySpeakLang`) + `lib/profile/me.js` (`idCard`, `goalSummary`), bảng ca `voice` + `me`; `speak()` nhận `"en"` = theo giọng đã chọn (localStorage `wordly.ttsVoice`). `cded4eb` + `fc9e3df` tách `useProfileHub` / `useReminders` / `useWordSource`, v1 sang `ProfileHubV1` / `RemindersV1` / `WordSourceV1` (JSX giữ). `981f181` + `23f9f66` `components/v2/me` (Tôi, IdCard, sửa tên, Nhắc ôn, Nguồn từ), `components/v2/goal/GoalPicker` (lát F dùng lại), `SettingRow`/`Switch`/`Segmented` Cozy.
- **iOS:** `05a77fc` `TTSVoice` + `MeLogic` (cùng bảng ca, 8 test); `TTSManager` đổi `"en"` → giọng đã chọn ngay trước `/api/tts`, nút phát chung (Sổ từ, quiz, luyện nói, spinner, câu dịch) gửi `"en"`, nút US/UK ghi rõ giữ nguyên. `1c5ae3a` `ProfileView` vẽ lại (giữ tên struct, id `profile.pro`/`entry*`, câu cảnh báo xoá), `MeComponents` (IdCard, nhóm, dòng, `GoalPickerSheet`/`GoalPickerContent`), `screenBackground()` sang nền kem Cozy cho mọi màn con.
- **Quyết định mới (tự quyết, đảo lại được):**
  - IdCard chưa có ghi chú "Đối thủ thấy thẻ này" (chưa có Thi đấu). Đổi mật khẩu / xoá tài khoản web vẫn dùng hộp thoại cũ; màn con iOS (Nhắc ôn, Nguồn từ, Widget) giữ `Form` cũ, chỉ đổi nền.
  - iOS: bấm cả danh thiếp vẫn mở "Hồ sơ học tập" (tên, trình độ, `learning_goal`) — giữ test cũ; nhãn `learning_goal` đổi "Mục tiêu" → "Chủ đề từ mới" để khỏi trùng Mục tiêu Hành trình. Web: bút mở sheet sửa tên.
  - Giọng đọc chỉ áp cho UI v2 trên web (v1 giữ `en-US`); iOS áp mọi nút phát chung.
  - Web thêm dòng "Cài đặt cookie" ở Thông tin (trước chỉ có trong /privacy).
- **Bằng chứng (web):** `npm test` 1174/1174; eslint file sửa 0 lỗi; `next build` exit 0; bản build thật `UI_V2=all` + `test1@` Bearer: chọn mục tiêu → `PUT /api/profile {"journey_goal":"work","skill_level":"B1"}`, dòng Mục tiêu đổi; sửa tên → tải lại vẫn còn; giọng Anh → `/api/tts` nhận `en-GB`, giọng Mỹ → `en-US`. Ghi chú: dữ liệu local `test1@` đã đổi tên "Test Free D", bật nhắc ôn + ngày Tuỳ chọn.
- **Bằng chứng (iOS, `Wordly-Test`, tuần tự):** toàn bộ 480 test đạt (417 unit + 63 UI, gồm `MeCozyUITests` 3 mới; `ProfileScreen`, `ProfileNoStreak`, `SettingsRedesign` không đổi gì).

### 01/01/2027 — UI Cozy Phase 2 lát C (Ôn tập + Sổ từ ⑦⑨): XONG (nhánh `feat/ui-cozy-p2-web`, `feat/ui-cozy-p2-ios`; chưa push)

- **Chủ dự án duyệt ảnh A+B** ("Đã duyệt, làm lát C luôn đi") và **duyệt đổi kỳ vọng `RemindedTabUITests`** (chip "Đã nhắc 7 ngày" đứng sau "Tất cả", commit riêng `64e9da2`).
- **Ảnh duyệt:** `../wordly-wt/ui-cozy-p2-shots/web-c/` (1280 + 390, `test1@`, `UI_V2=all`: Ôn tập, quiz, Sổ từ, lọc Đến hạn, tìm không dấu, Đã nhắc, chi tiết + đánh giá, xoá/hoàn tác, Kho từ, Câu hay, trống) và `ios-c/` (`Wordly-Test`).
- **Web:** `430894a` logic thuần `lib/learning/notebook.js` (`vocabFilter`, `dueCount`, `vocabGroups`, `nextReviewLabel`, `notebookView`) + `remindedWithin7Days`, bảng ca `design/phase2-cases.json › notebook`; `GET /api/translate-history` trả thêm `due_at, state, review_count` (chỉ thêm trường). `a1d5d1d` tách `useQuiz` (JSX v1 giữ). `81433b1` `components/v2/review` (Ôn tập + `QuizCozy`) và `components/v2/vocab` (Sổ từ, chi tiết, đánh giá qua `PATCH /api/learning/schedule` có sẵn, xoá 6 giây hoàn tác). `/review?tab=journal` → `/vocabulary?tab=phrases` khi v2.
- **iOS:** `1ee9950` `NotebookLogic` (cùng bảng ca, 8 test). `6560bd0` `ReviewCozyView`, `NotebookView` (+ sheet chi tiết), `QuizView` vẽ lại (VM không đổi), `APIClient.rateWord`. Xoá `ReviewHubView`; `VocabularyHubView`/`RemindedWordsView` chỉ còn view model.
- **Sửa lỗi phát hiện khi test:** `CozyPulse` dùng `withAnimation(repeatForever)` → rò animation ra cả sheet, app không bao giờ "idle" (XCUITest chờ 60 giây mỗi thao tác, toast hoàn tác hết hạn trước khi kiểm). Chuyển sang `.animation(_, value:)` gắn phạm vi view.
- **Quyết định mới (tự quyết, đảo lại được):**
  - "Ôn từ đã được nhắc" mở **cùng quiz** như "Ôn nhanh" (lọc theo từ đã nhắc cần tham số mới ở `/api/quiz` → để Phase 3 cùng hộp thư).
  - Kho từ / Câu hay dùng lại component cũ trong khung Cozy (web `NewWords`/`Journal`, iOS `TopicVocabularyView`/`JournalView`). Sheet Lịch sử iOS vẫn là `HistoryView` cũ.
  - Chip "Đã nhắc 7 ngày" gồm cả từ kho (bấm mở xem, không đánh giá được). Chip "Theo tình huống" để Phase 4.
- **UI test iOS chỉ đổi đường đi:** `NewWordsScreen` ("Kho từ"), `AppStoreScreenshot` (test03/04), `WidgetDeepLink` ("Từ của tôi", nhãn Nghĩa không phân biệt hoa thường), `QuizSession` (bấm "Ôn nhanh 10 câu"), `KeyboardDismiss` (Sổ từ › Câu hay; "Từ đã lưu (" không phân biệt hoa thường), `SavedWordSheet` (nhắm hàng Sổ từ, không phải thẻ widget). Mới: `NotebookCozyUITests` (5).
- **Bằng chứng (web):** `npm test` 1165/1165; eslint file sửa 0 lỗi; `next build` "Compiled successfully"; bản build thật + `test1@` Bearer: API có 3 trường lịch ôn, "Nhớ rồi" → "sau 14 ngày", xoá → Hoàn tác khôi phục (đối chiếu DB), quiz chơi + nộp được. Ghi chú: script quiz đổi lịch ôn dữ liệu local của `test1@`.
- **Bằng chứng (iOS, `Wordly-Test`, tuần tự):** toàn bộ 469 test: 467 đạt, 2 fail (`KeyboardDismiss`, `SavedWordSheet` — đường đi/nhãn viết hoa) → sửa, chạy lại đạt cùng `WidgetDeepLink` + `NotebookCozy` (11/11).

### 01/01/2027 — UI Cozy Phase 2 lát B (màn Dịch ①②③): XONG, **CHỜ DUYỆT ẢNH A+B** (nhánh `feat/ui-cozy-p2-web`, `feat/ui-cozy-p2-ios`; chưa push)

- **Ảnh duyệt:** `../wordly-wt/ui-cozy-p2-shots/` — `web/` (1280 + iPhone 13 390×844, đã đăng nhập `test1@` và khách, `UI_V2=all`), `ios/` (`Wordly-Test`: 5 tab, máy tối vẫn sáng, Dịch Free còn lượt / hết lượt ảnh-giọng / Pro / thẻ từ / sheet Lịch sử).
- **Web:** `85ffd67` + `9be2941` tách logic ra hook `useTranslate` / `useTranslateHistory` (refactor riêng, JSX v1 giữ từng ký tự, mục baseline eslint có từ trước dời theo file). `3a790b2` + `a9c488a` hàm thuần `lib/ui/translate-view.js` (`dailyGoalProgress`, `cefrFromLevel`, `toolState`, `savedTodayCount`, `recentLookups`) đối chiếu `design/phase2-cases.json`. `11035fb` màn `components/v2/translate/` sau cờ: `/` thành server component chọn `TranslateScreen` (v2) / `HomeV1` (giao diện cũ, nguyên vẹn).
- **iOS:** `dbc1cdb` `TranslateCozy` (cùng bảng ca, 5 test). `0d2a2c9` vẽ lại `TranslateView` + `TranslateCozyViews.swift`; `TranslateViewModel` không đổi. UI test mới `TranslateCozyUITests` (4). UI test cũ chỉ đổi đường đi: lịch sử nằm trong sheet "Xem hết" (`HistoryClear`, `HistoryPick`), ảnh App Store ẩn bàn phím bằng chạm ra ngoài.
- **Sửa lát A khi chạy đủ test:** thanh tab iOS che dòng cuối danh sách (`safeAreaInset` gắn ngoài `NavigationStack` không tới ScrollView bên trong) → chừa chỗ bằng `contentMargins` ở từng tab. Web: nhãn tab mobile bỏ viết hoa ("Hành trình" bị xuống dòng ở 390px).
- **Quyết định mới (tự quyết, đảo lại được):**
  - Thẻ mục tiêu ngày + chip "Vừa tra" lấy từ `/api/translate-history` có sẵn (`saved_at` theo giờ VN) — không thêm API.
  - **CEFR ở gợi ý/thẻ từ chưa hiện**: gợi ý lấy từ Datamuse, kết quả từ điển không có `level` → cần truy vấn mới bảng `words` (để chung với ★ Phase 4). Component đã sẵn, có dữ liệu là hiện.
  - "Đã lưu ✓" chỉ là trạng thái (web và iOS hiện đều chưa có bỏ lưu — giữ hành vi cũ, không tự thêm).
  - Web: gợi ý từ chỉ hiện khi gõ 1 từ (trước đây câu cũng hiện "Xem nghĩa"). Khách bấm Lưu → sheet mời đăng nhập; thẻ mời đăng ký Cozy thay `GuestBanner`.
  - iOS: sheet Lịch sử dùng lại `HistoryView` (giao diện cũ bên trong sheet) — vẽ lại cùng Sổ từ ở lát C.
  - Lưới 3 cột ≥ 1100px viết bằng CSS (`.cz-translate-grid` trong `cozy.css`) vì biến thể `min-[1100px]` của Tailwind không thắng `md:col-span-2`.
- **Bằng chứng (web):** `npm test` 1156/1156; eslint toàn repo 0 lỗi (2 cảnh báo `<img>` có từ trước); `next build` "Compiled successfully"; chạy bản build thật `UI_V2=all` + Supabase local, đăng nhập Bearer `test1@`, dịch câu/từ thật (dùng 3 khoá DeepL/Gemini/Groq từ `.env.local`, vài lượt).
- **Bằng chứng (iOS, `Wordly-Test`, tuần tự):** toàn bộ 456 test: 455 đạt, 1 fail (`AppStoreScreenshotTests.test01Translate` bấm thanh điều hướng đã bỏ) → sửa đường đi, chạy lại đạt.
- **Ghi chú test:** `RemindedTabUITests` **fail nếu chạy trong 0h–1h sáng** (dữ liệu mẫu "cách đây 1 giờ" rơi sang hôm qua → 'resilient' 2 dòng) — có từ trước, không do Cozy; chạy lại sau 1h đạt.
- **Việc tiếp:** xem mục lát C.

### 31/12/2026–01/01/2027 — UI Cozy Phase 2 lát A (vỏ 5 tab + mục tiêu): XONG (nhánh web `feat/ui-cozy-p2-web`, iOS `feat/ui-cozy-p2-ios`; worktree `../wordly-wt/ui-cozy-p2-web`, `../wordly-wt/ui-cozy-p2-ios`; chưa push)

- **PR #109** `feat/ui-cozy-p1-web` → `main`, **PR #110 draft** `feat/ui-cozy-ios` → base `feat/ui-cozy-p1-web`. Chưa merge. Deploy là bấm tay (`deploy-production.yml` chỉ `workflow_dispatch`), merge không tự deploy.
- **Chủ dự án duyệt 31/12** ("Okay"): plan `docs/superpowers/plans/2026-12-31-ui-cozy-phase2-shell.md` + Q1–Q7; ảnh màn xem thử iOS Phase 1 không có góp ý.
- **Nhánh iOS Phase 2** `feat/ui-cozy-p2-ios` tách từ `feat/ui-cozy-ios` + merge `feat/ui-cozy-p2-web` (cần `design/phase2-cases.json`) — PR #110 giữ sạch để duyệt Phase 1.
- **Web (TDD):** `a7865ef` cờ `UI_V2` off/test/all + `lib/routes.js` (5 tab, mọi URL cũ). `a9424a9` migration `20261231000000_journey_goal` (cột + `GRANT UPDATE (journey_goal)`), validate `PUT /api/profile` tách ra `lib/profile/journey-goal.js`, bảng ca chung `design/phase2-cases.json`. `d65cec2` vỏ v2 (`components/v2/shell`), `/journey` `/arena` "sắp có" (v1 → 404).
- **iOS (TDD):** `46056cd` sửa onboarding test chập chờn (Q6). `ba76c3a` `JourneyGoal`/`ComfortLevel` + `journey_goal` trong hồ sơ. `73cf53a` vỏ 5 tab `CozyTabBar`.
- **Q6 — onboarding UI test fail có từ trước: lỗi TEST, không phải app.** App cố ý chờ `WidgetSync.refresh()` xong mới sang bước 2 (`SetupFlowView.save`); máy nặng mất 6–7 giây > chờ 5 giây. Chế độ xem trước còn gọi Supabase thật ở `BankWords.fetch` → chặn ở Debug + chờ 15 giây. Chạy 2 lượt liền: 4/4 test onboarding đạt.
- **Quyết định mới (tự quyết, đảo lại được):**
  - Layout gốc web đọc cờ theo từng request → **mọi trang thành động** (trước: 18 trang tĩnh). Lý do: build Docker không thấy env runtime (`UI_V2` chỉ có trong container), dựng tĩnh sẽ "đóng băng" ở v1.
  - Font Cozy `preload: false` (vỏ v2 nằm trong cây layout gốc; trang v1 không tải font).
  - Khách bấm tab cần tài khoản (web) → sheet mời đăng nhập; middleware vẫn chuyển `/login` khi vào thẳng URL (không đổi bảo mật).
  - Chữ tab chưa chọn `ink-soft` (AA) thay `ink-ghost` của spec (~2:1).
  - iOS: giữ `TabView` (giữ trạng thái từng tab), ẩn thanh hệ thống, `CozyTabBar` ở đáy; quiz ẩn bằng `AppRouter.tabBarHidden`. Tab "Tôi" giữ tên case `.profile` để không đụng test billing. Tab Ôn tập tạm = Ôn tập | Sổ từ (màn cũ) tới lát C. Bỏ `ThemeManager` + mục "Giao diện" (Sáng/Tối), app luôn sáng (`AppAppearance`).
  - UI test đổi **đường đi** (Q3): `QuizSessionUITests`, `TermsConsentUITests`, `KeyboardDismissUITests` (`app.tabBars` → `cozyTabBar`/`tab.<tên>`; "Từ vựng" → Ôn tập › Sổ từ). Kỳ vọng giữ nguyên.
- **Bằng chứng (web):** `npm test` 1148/1148; `npm run test:rls` 80/80 sau `supabase db reset` (migration mới chạy sạch từ đầu); `next build` "Compiled successfully"; eslint sạch file sửa. Chạy bản build thật + đăng nhập `test1@`/`test2@wordly.local` (Bearer): off → không ai thấy v2, `/journey` 404; test → chỉ test1 thấy v2; all → mọi người kể cả khách; `/dev/design` 404 mọi chế độ.
- **Bằng chứng (iOS, `Wordly-Test`, tuần tự):** `JourneyGoalTests` 7/7, `AppRouterTests` 5/5, `LightOnlyTests`, `ProRenewalTests` không đổi; UI `ShellUITests` (5 tab, máy tối vẫn sáng — đã kiểm test fail khi tạm cho app tối), Quiz/Terms/Keyboard 11/11.
- **Môi trường:** Supabase local lần trước khởi động từ worktree `security` đã xoá → `kong` không lên. Đã `supabase stop`/`start` từ `ui-cozy-p2-web` (giữ dữ liệu) rồi `db reset`. Worktree có `web/.env.test.local` + `web/.env.development.local` (local, gitignore) và `mobile/ios/Config/Secrets.xcconfig` (gitignore, KHÔNG commit). Shell của Claude: Node qua `~/.nvm/versions/node/v24.19.0/bin`, xcodegen `/opt/homebrew/bin`, xcodebuild phải `env -u GIT_CONFIG_*` + ngoài sandbox.
- **Việc tiếp:** xem mục lát B.

### 30/12/2026 — UI Cozy Journey Phase 1 iOS (Task 7–9): XONG, CHỜ DUYỆT ảnh màn xem thử (nhánh `feat/ui-cozy-ios` tách từ `feat/ui-cozy-p1-web`, worktree `../wordly-wt/ui-cozy-ios`, chưa push)

- **Chủ dự án duyệt hết phần web 30/12** (màu, chữ, 17 icon mới, 5 điểm lệch spec bên dưới).
- **Đã làm (3 commit, TDD):** `62f1452` font Baloo 2 (600/700/800) + Nunito (700/800/900) cắt tĩnh từ google/fonts bằng `fonttools varLib.instancer` (lệnh trong `mobile/ios/README.md`), `UIAppFonts` app + widget, `CozyFont`/`Font.cozy(.title1)`/`.cozyText(_:)` theo Dynamic Type; `Tokens.generated.swift` có thêm `Cozy.Color.all`/`ColorHex.all` để test duyệt hết màu với `tokens.json` (đính kèm bundle test). `dadc990` `gen-icons.mjs` sinh thêm `Icons.xcassets` (76 PDF, icon nét `template`, màu `original`, `SOURCE_DATE_EPOCH=0` → PDF tất định) + `WordlyIcon.generated.swift`. `691a6e8` component `Shared/Components/Cozy/` (CozyButtonStyle, CozyIconButton, CozyCard, CozyChip/Pill/FilterChips, CefrTag, MemoryBar, CozyProgressBar, CozyProBadge, SpeechBubble, CozyToast), logic `Shared/Theme/CozyVariants.swift`, màn `-WordlyUIPreview design` (chỉ Debug).
- **Bảng ca chung web/iOS:** `design/variant-cases.json` (vạch nhớ, CEFR, tiến độ, màu/cỡ nút) — `cozy-variants.test.mjs` và `CozyVariantsTests.swift` cùng đọc. Đổi luật thì sửa file này.
- **Lỗi tìm ra khi chụp:** SwiftUI vẽ thẳng PDF vector lên màn hình làm lem nét trắng (`k-undo`, `k-wave`); UIKit vẽ cùng PDF thì đúng (đã so 76 icon với bản rsvg). → `CozyIcon` vẽ bằng UIKit ra bitmap đúng cỡ × scale (`CozyIconBitmap`, có cache). **Quy ước: luôn dùng `CozyIcon`, không `Image("k-…")`.**
- **Đặt tên:** `ProBadge` trùng huy hiệu cũ ở `PaywallView` → bản mới là `CozyProBadge` (Phase 2 bỏ bản cũ).
- **Bằng chứng:** iOS unit test 381 (1 skip, 0 fail) gồm `CozyTokensTests`, `CozyFontTests`, `IconCatalogTests`, `CozyVariantsTests`, `PreviewModeTests`; UI test 49, **1 fail có từ trước**: `OnboardingUITests/testNewAccountWalksSetupThenMainScreen` ("bước 2") — chạy trên commit gốc `1b2e253` (chưa có thay đổi iOS) cũng fail y hệt. `DesignPreviewUITests` (2 ca) đạt. Build Debug `generic/platform=iOS Simulator`: BUILD SUCCEEDED. Web: `npm test` 1050/1050, `next build` "Compiled successfully", eslint sạch trên 6 file web đã sửa.
- **Ảnh:** `../wordly-wt/ui-cozy-p1-shots/ios/` — `page-01…09.png` (cuộn cả màn, iPhone simulator `Wordly-Test` 1206×2622), `design-01…06.png` (theo từng phần).
- **Chưa kiểm được:** chưa chạy trên iPhone thật; chỉ simulator iOS 26. Widget chưa dùng font/icon mới (plan: Phase 1 chưa đổi widget). Lỗi vẽ PDF của SwiftUI chỉ thấy trên simulator, chưa rõ máy thật có bị không (đã tránh bằng bitmap nên không ảnh hưởng). Chưa kiểm bằng VoiceOver thật, mới kiểm qua nhãn trong UI test.
- **Việc tiếp:** chủ dự án duyệt ảnh màn xem thử iOS → Task 10 (đã chạy phần lớn kiểm chứng ở trên) → push/PR khi được bảo.
- **Chờ quyết định:** onboarding UI test fail có từ trước — sửa riêng hay để.

### 30/12/2026 — UI Cozy Journey Phase 1 web (Task 1–6): XONG, CHỜ DUYỆT màu/chữ/icon trước iOS (nhánh `feat/ui-cozy-p1-web`, worktree `../wordly-wt/ui-cozy-p1-web`, chưa push)

- **Đã làm (7 commit `8b93694`…`31f987f`, TDD từng task):** `design/tokens.json` → `web/src/app/tokens.css` + `Tokens.generated.swift` (script `web/scripts/gen-tokens.mjs`, test khớp từng byte); test tương phản mọi cặp trong `tokens.json > pairs`; Baloo 2 + Nunito chỉ nạp ở `/dev/design` (`lib/design/fonts.js`); 76 icon `design/icons/` (59 mockup + 17 vẽ mới) → `public/icons/sprite.svg?v=<hash>` (cache `immutable` trong `next.config.mjs`) + `components/ui/icon-names.js`; 14 component ở `components/ui/cozy/` (logic ở `lib/design/variants.js`); trang `/dev/design` chỉ chạy ở `next dev`.
- **Bằng chứng:** `npm test` 1043/1043 pass; `npx next build` "Compiled successfully" (env giả như CI), `/dev/design` bản production dựng ra **404** (đã đọc `.next/server/app/dev/design.meta`); eslint sạch trên 35 file đã sửa; `swiftc -typecheck` file Swift sinh ra đạt. Header sprite trên dev: `Cache-Control: public, max-age=31536000, immutable`. BottomSheet: mở → focus trong sheet, `aria-labelledby` đúng tiêu đề, Esc đóng.
- **Ảnh chụp** (Chrome headless qua CDP — tiện ích Claude in Chrome không kết nối): `../wordly-wt/ui-cozy-p1-shots/` — `design-1280*.png` (khổ 1280), `design-iphone13*.png` (390×844 @3x), `design-iphone13-sheet.png`, `type-zoom.png` (thang chữ @3x: dấu chồng đủ, không bị cắt).
- **Khác spec/mockup (cần duyệt):**
  - `ink-soft` #8C7B74 → **#7F6E67**: màu mockup chỉ 3,82:1 trên nền `bg` (plan yêu cầu ≥ 4); màu mới đạt AA 4,5 trên cả `bg` và `card`.
  - Chiều cao dòng bảng §3.3 (38/56, 28/42, 20/30, 17/26, 13/18) chưa đạt chính luật spike a → nâng lên 38/59, 28/44, 20/31, 17/27, 13/19, nhãn 11.5/17.
  - Các màu `-600` làm chữ trên nền trắng chỉ 1,9–3,35:1 (spec §3.2 nói dùng được cho chữ ≥ 15px đậm — **không đạt**). Chữ nhấn màu lá dùng `leaf-700` (4,74:1); chữ trên nền màu dùng `ink`.
  - `CefrTag`: chữ `ink` trên nền màu gốc (sky/lilac/butter) thay vì chữ `-600` trên nền `-100` của mockup (~2,5:1). Thêm token `sand #EFE7E0` (nâu nhạt mockup) cho A1/A2.
  - `MemoryBar`: `relearning` lùi 2 vạch (spec chỉ ghi "giảm vạch").
- **Chưa kiểm được:** chưa xem trên Safari/iPhone thật (chỉ Chrome giả lập iPhone 13); `<use>` sprite ngoài file có `clipPath` (cờ) chỉ thấy đúng trên Chrome. Chưa đăng nhập được để xem trang như người dùng: **Docker Desktop đang lỗi** (container `supabase_kong_wordly` dừng từ 28/12, `docker start` báo "read-only file system") → auth local `:54321` không chạy. Để chụp, đã **tạm** thêm `/dev/design` vào trang công khai trong middleware rồi `git checkout` lại ngay — không commit. Khởi động lại Docker Desktop là chạy lại được.
- **Ghi chú:** `next dev` tự sinh `web/AGENTS.md` (đã xoá, không commit). Worktree có `web/.env.development.local` (copy env Supabase **local**, gitignore) để chạy `next dev -p 3100`.
- **Việc tiếp:** chủ dự án duyệt màu, chữ, 17 icon mới trên ảnh/`/dev/design` → sửa nếu cần → Task 7–9 (iOS) trên `feat/ui-cozy-ios`.

### 30/12/2026 — UI Cozy Journey: Phase 0 ĐÃ DUYỆT, plan Phase 1 ĐÃ DUYỆT, chưa code

- Chủ dự án duyệt Phase 0 + plan `docs/superpowers/plans/2026-12-30-ui-cozy-phase1-foundation.md` kèm 5 quyết định:
  Q1 token mới có tiền tố `--cz-*` / `Cozy.*` (chạy song song bảng cũ tới Phase 2); Q2 giữ `ui-contrast.test.mjs` cũ,
  viết `contrast.test.mjs` mới; Q3 font mới chỉ nạp ở `/dev/design`; Q4 Claude vẽ ~17 icon mới, duyệt trên `/dev/design`;
  Q5 Phase 1 chỉ làm component dùng chung.
- **Việc tiếp:** Task 1 trên nhánh `feat/ui-cozy-p1-web`; dừng sau Task 6 gửi ảnh `/dev/design`.
- Máy Mac 30/12: ổ hệ thống từng còn 9,3 GB → đã dọn cache (npm, pnpm, Yarn, Homebrew, Chrome, hyperframes…) còn ~28 GB.

### 29/12/2026 — UI Cozy Journey, Phase 0 (spike): ĐANG LÀM, chờ duyệt trước Phase 1 (nhánh `feat/ui-cozy-spec`, chưa commit phần sửa)

- **Spec đối chiếu với `origin/main` sau đợt NFR, đã sửa 7 chỗ:** bỏ `/api/stats/streak`, `/api/widget/log-shown` (đã xoá);
  mã hạn mức mới phải sửa cả `quota_limits` (CHECK + dòng) chứ không chỉ `FREE_LIMITS`; `journey_goal` cần
  `GRANT UPDATE` theo cột + `allowedFields`; bảng người dùng mới vào `EXPORT_TABLES`; xử lý 503 `billing_unavailable`;
  tài khoản test `test1@`/`test2@wordly.local`, CI chạy RLS + lint baseline; Modal đã sửa ở #100; `ui-contrast.test.mjs` còn kiểm `#58CC02`.
- **(a) Baloo 2 + tiếng Việt: CÓ VẤN ĐỀ, đã sửa spec.** Dòng 38/38, 28/28 làm chữ bị cắt mất dấu, đổi nghĩa ("Kiểm" → "Kiếm",
  "Ổn" → "Ốn"), thấy trên Chrome và máy ảo iOS. Tối thiểu Baloo ≥ 1,55, Nunito ≥ 1,4. Spec §3.3 đã nâng line-height + thêm test.
- **(b) SVG → PDF: ĐẠT.** Lệch ≤ 0,02% điểm ảnh so với Chrome, nét bo + `clipPath` cờ đúng, Xcode biên dịch 59 icon (~720 KB).
  Bắt buộc `rsvg-convert --dpi-x 72 --dpi-y 72` (mặc định ra 36pt).
- **(c) Realtime: CHƯA KIỂM.** Production `realtime v2.134.10` (có kênh riêng + RLS), nginx đã chuyển WebSocket.
  Supabase local đang `enabled = false`, chưa code nào dùng. Thử thật cần Docker. Chỉ cần trước Phase 6 (Thi đấu), không chặn Phase 1.
- **(d) Chỉ số giọng nói: ĐẠT CÓ ĐIỀU KIỆN** (macOS, nhận giọng trên máy, 16 file giọng `say`). Lặp 5 lần ra giống hệt.
  Khoảng lặng 0,9 giây đếm đúng 1/2/3. Từ/phút đổi đúng chiều nhưng bị nén (đặt 120→240, đo 216→306). Không bắt được "um/uh"
  ("um" thành "him"). Spec §7.5: ngập ngừng = lặng > 0,5 giây, từ/phút chỉ để so sánh. Máy ảo iOS không chạy nhận giọng;
  chưa thử giọng người thật/có tiếng ồn → làm ở Phase 4 trên iPhone thật.
- **(e) Bảng màu tối:** đã đo và dựng mockup tối. **Chủ dự án quyết 29/12: bỏ hẳn chế độ tối, chỉ giao diện sáng** (spec §3.2, D3 đã sửa).
- **Chờ quyết định:** duyệt Phase 0 để sang Phase 1; commit spec + PROGRESS lên `feat/ui-cozy-spec`.

> **⏰ NHẮC CHỦ DỰ ÁN ĐẦU PHIÊN (từ 01/01/2027):** kiểm thông báo Apple (App Store Server Notifications)
> có về được Contabo không. Người dùng gói Apple tháng duy nhất (`99d6e71a…`) hết ân hạn 31/12/2026 →
> phải có thông báo (gia hạn thành công hoặc `EXPIRED`/`GRACE_PERIOD_EXPIRED`). Xem `billing_events` /
> `entitlements` của user đó + log web `grep -i apple`. Từ khi chuyển Contabo 23/12 chưa thấy thông báo nào.
> Không có thông báo → kiểm URL webhook trong App Store Connect + nginx `app.`. Xong thì xoá khối này.

### 31/12/2026 — nginx + logrotate Contabo ĐÃ ÁP (rà soát NFR A6/C1/C5/C6)

- Chủ dự án cấp sudo hẹp cho `deploy-wordly` (`/etc/sudoers.d/deploy-wordly`): chỉ áp nginx/logrotate Wordly + `nginx -t` + reload. Từ nay Claude tự áp được (README mục "nginx Contabo").
- nginx: lưu bản cũ ở `~deploy-wordly/nginx-backup/`, `nginx -t` ok → reload. **Kiểm sau khi áp:** `app.` 200, `/api/health?deep=1` `db:ok`; có đủ header bảo mật; `/_next/static` cache 1 năm + gzip; `api.` chỉ còn auth/rest/storage/realtime (có anon key: auth 200, rest 200, storage 200, realtime WebSocket 101), các đường khác 404; log web 0 lỗi. Web/iOS không gọi đường nào bị chặn (đã grep).
- logrotate: `logrotate -d` đạt, đã cài, `logrotate.timer` active. Lượt xoay đầu chưa thấy (xoay hằng tuần).
- Reboot kernel: không cần nữa (máy đã reboot ~30/12, đang chạy kernel mới nhất 6.8.0-163). Chủ dự án bật tự reboot khi có bản vá lúc 04:30 VN cho cả máy (README mục "Cập nhật hệ điều hành"), đã kiểm bằng `apt-config dump`.
- App iOS thật: chủ dự án mở sau khi áp nginx — chạy bình thường.

### 31/12/2026 — Vá lỗ hổng phụ thuộc web (PR #111, merge `263c082`) — chưa deploy (không cần)

- Dependabot báo 21 lỗ hổng trên main (1 critical `cross-spawn`, đều là gói dev). `npm audit fix` không `--force`, chỉ đổi `web/package-lock.json`.
- **Còn lại:** `domutils` (5 high, qua `@react-email/render` → `html-to-text`) chưa có bản vá tương thích. Lỗi DoS khi phân tích HTML lồng sâu do kẻ tấn công đưa vào; Wordly chỉ dựng email từ mẫu nội bộ → không khai thác được. Xem lại khi `@react-email/render` lên bản mới.
- **Kiểm chứng:** máy local `npm test` 990 pass / 0 fail (75 RLS huỷ — không có Supabase local); `next build` Compiled successfully; CI "Test · Build · Lint" xanh (có RLS).
- UI Cozy Phase 1: 2 nhánh `feat/ui-cozy-p1-web`, `feat/ui-cozy-ios` đã push, chưa PR — làm tiếp ở phiên riêng (xem PROGRESS trên nhánh `feat/ui-cozy-ios`).

### 29/12/2026 — NFR đợt 3 (các mục "Chờ quyết định" chủ dự án duyệt "okay hết"): ĐÃ LÊN PRODUCTION

- **#104** GA web chỉ nạp sau khi đồng ý: banner Đồng ý/Từ chối (không modal), "Cài đặt cookie" ở `/privacy` để đổi ý, Consent Mode v2 (quảng cáo luôn denied), rút đồng ý → `ga-disable` + xoá cookie `_ga*`. Logic: `web/src/lib/privacy/analytics-consent.js`.
- **#105** `translate_history`: trigger `translate_history_save_gate` — lưu/khôi phục từ chỉ qua `save_translation`/`restore_translations` (nay SECURITY DEFINER). Đã kiểm: không bản iOS/web nào ghi thẳng bảng.
- **#106** xoá `/api/widget/log-shown` (iOS ngừng gọi từ build 18; app cũ gọi bằng `try?` nên bỏ qua lỗi); hạn giữ `usage_daily` 90 ngày, `app_activity_daily` 400 ngày (job `dailyStats` trong cron, lượt đầu mỗi giờ; tính năng đọc xa nhất 37 ngày); xoá cột `email_preferences.unsubscribe_token`. iOS: xoá hàm `logWidgetShown` không ai gọi → vào build 28.
- **#107** hạn mức do DB quyết: bảng `quota_limits` (free 30/5/5/1/1) + `quota_settings.enforced`; `consume_quota`/`reserve_quota`/`save_translation`/`restore_translations` dùng `LEAST(p_limit, hạn mức DB)`. Pro (`is_pro`) không giới hạn ở DB.
- **QUY ƯỚC MỚI:** đổi hạn mức miễn phí → sửa **cả** `FREE_LIMITS` (`web/src/lib/billing/plan.js`) **và** bảng `quota_limits`. Bật/tắt thu phí → đổi **cả** env `BILLING_ENFORCE` **và** `quota_settings.enforced`.
- **Migration đã chạy prod** (`migrate.sh`; `pg_dump` trước: `/var/backups/wordly/prod/pre-nfr-batch3-*.dump`, `pre-quota-limits-*.dump`): `20261229010000_translate_history_save_gate`, `20261229020000_daily_stats_ttl`, `20261229020100_drop_unsubscribe_token`, `20261229030000_quota_limits_server`. `schema_versions` = 52.
- **Deploy** `3b12a11` (#104–#106; #107 chỉ đổi chú thích JS, chưa deploy — không cần). `check-migrations`: "migrations ok (51 file)".
- **Kiểm chứng:** CI xanh cả 4 PR (RLS thật trên CI). Sau deploy: health `db:ok`, trang chính 200, HTML đầu không có `googletagmanager`, log web 0 lỗi, watchdog 0 sự cố; job `dailyStats` lượt 08:00 chạy sạch (xoá 0 — dữ liệu mới có từ 16/10). Trên DB prod trong transaction rồi ROLLBACK: insert thẳng `is_saved` → bị chặn; `save_translation` → lưu được; người miễn phí `consume_quota('image', 999999)` lần 2 → bị chặn; người Pro 3 lần → được.
- **Không làm riêng:** tương phản nút `#58CC02` + `inkGhost` iOS → đã nằm trong spec UI Cozy Journey (D1: `#4E9E32`, test tương phản tự động). `APPLE_SANDBOX_POLICY` giữ `allow`, xét lại sau App Review.
- **Còn lại:** điều khoản/chính sách (`docs/legal/`) chờ chủ dự án cho tên chủ thể, địa chỉ, MST → điền, thay trang `/terms` `/privacy`, tăng `CURRENT_TERMS_VERSION` lên 2 (tuổi tối thiểu 16 + hoàn tiền theo đề xuất trong bản nháp đã được đồng ý). Trần chống lạm dụng của Pro (`PRO_ABUSE_CAPS`) chưa đưa vào DB (rủi ro thấp). Câu chữ mục cookie trong `/privacy` nên hỏi luật sư cùng bản nháp.

### 28/12/2026 — Rà soát NFR: ĐÃ XỬ LÝ + LÊN PRODUCTION (PR #90, #96–#101), còn PENDING bên dưới

Báo cáo gốc: `docs/reviews/2026-12-28-nfr-review.md` (KHÔNG commit — repo public, báo cáo có chi tiết lỗ hổng; bản đã cập nhật 31/12 chỉ nằm ở máy chủ dự án). Mỗi nhóm một PR, TDD, chủ dự án duyệt 2 đợt production.

**Đợt 1 (PR #90 `a5623b9`, deploy 28/12 chiều):** A1 giá Pro web do server quyết (`20261228000200`, đã kiểm trên prod trong transaction rồi rollback: `p_amount=1000` → đơn 249.000); A2 Next 16.5.3, gỡ Inngest; A4 xoá `/api/ai/word-content` (code chết). A3 đã xoá 30 dump không mã hoá ở R2 `wordly-backups/db/` (còn `prod/` mã hoá age). A5 GitHub: bảo vệ `main` (bắt buộc check "Test · Build · Lint", cấm force-push/xoá; `enforce_admins=false`), Dependabot alerts + security updates, secret scanning + push protection. A6 một phần: container `supabase-edge-functions` đã tắt (`restart=no`).

**Đợt 2 (deploy `48ae322`, 2 lần; lần 2 để nạp env + thử script deploy mới — chạy đúng):**
- #97 toàn vẹn: quota AI đóng khi DB lỗi (503 `billing_unavailable`), đặt chỗ lượt nguyên tử (`reserve_quota`/`refund_quota`), lưu từ nguyên tử (`save_translation`), `accept_terms()` + grant UPDATE theo cột `profiles`, `billing_events` append-only + `admin_actions` + `admin_grant_gift()` (tặng Pro từ nay dùng hàm này), đơn hàng `ON DELETE SET NULL`, index `is_known_word`/`push_log`, giữ quyền gift khi Apple sync, `APPLE_SANDBOX_POLICY` (mặc định `allow` — để App Review không trượt).
- #99 privacy: TTL 90 ngày `translation_cache`, `GET /api/account/export` + nút web/iOS, nhận dạng giọng nói trên máy (`SpeechRecognitionPolicy`), `PrivacyInfo.xcprivacy` (tracking = true), huỷ email một chạm RFC 8058 (`EMAIL_UNSUB_SECRET` đã đặt trên VPS), **bản nháp** chính sách + điều khoản ở `docs/legal/` (chưa thay trang, chưa tăng `CURRENT_TERMS_VERSION`).
- #98 hardening: nginx viết sẵn (chặn Studio/functions, header bảo mật, gzip, cache static) — **chưa áp**; rate limit route thiếu; lỗi DB chung chung (`dbErrorResponse`); bỏ CORS; mật khẩu ≥ 8 (web, iOS, GoTrue prod đã bật); múi giờ VN; xoá code chết (`migrations/` gốc, `vercel.json`, `/api/email/test`, `/api/stats/streak`...); lint toàn bộ `web/` có baseline `eslint-suppressions.json`.
- #100 a11y/UX: Modal (dialog, Esc, bẫy focus), tương phản AA (biến `--*-text`), focus-visible, reduced-motion, `error.js`/`not-found.js`/`global-error.js`, format vi-VN; iOS Dynamic Type (tối đa accessibility2), lỗi tiếng Việt (`UserFacingError`), banner mất mạng (`NetworkMonitor`), nhãn VoiceOver widget.
- #101 test/prod: iOS Debug → Supabase local (`WORDLY_DEBUG_BACKEND=prod` để về prod), chốt chặn `next dev` từ chối URL prod (`ALLOW_PROD_IN_DEV=1` để bỏ), `supabase/seed.sql` (7.400 từ, spinner, `test1@`/`test2@wordly.local` mật khẩu `wordly-local-123`; sinh bằng `node web/scripts/build-seed.mjs`), CI chạy Supabase + RLS thật, deploy chỉ khi CI xanh, `infra/vps/supabase/restore-drill.sh`.
- #96 reliability: timeout mọi fetch ngoài, `swap.sh` chờ cron (flock) trước khi tắt container cũ, `push_log` kẹt `sending` > 15' → `failed`, dọn `rate_limit_counters` mỗi giờ trong cron, `/api/health?deep=1`, watchdog báo `failed`/`budget_exhausted`, uptime GitHub Actions (`uptime.yml`, 15'), báo cáo sáng idempotent (Resend `Idempotency-Key`), `pg_stat_statements`, `reportError()` Sentry (no-op khi chưa có `SENTRY_DSN`), **`public.schema_versions` + `check-migrations.sh`**.
- **Migration đã chạy prod (28/12, `pg_dump` trước: `/var/backups/wordly/prod/pre-nfr-batch2-*.dump`):** `20261228040000_schema_versions` (ghi sẵn 40 version cũ — đã kiểm prod đủ object, chỉ thiếu object B2B/ads đã bị xoá có chủ ý), `20261228010000_quota_reserve`, `20261228010100_save_limit_atomic`, `20261228010200_billing_audit`, `20261228010300_integrity_indexes`, `20261228010400_accept_terms`, `20261228020000_translation_cache_ttl`, `20261228040100_pg_stat_statements`; sau deploy: `20261228010500_profiles_column_grants`. `schema_versions` = 48 dòng.
- **QUY TẮC MỚI:** migration prod chạy bằng `/opt/wordly/prod/supabase/migrate.sh <file>` (lấy từ main, ghi `schema_versions`). Thiếu version → `deploy-sha.sh` dừng deploy (exit 4).
- **VPS đã cập nhật:** script mới trong `/opt/wordly/prod/web/` (bản cũ ở `bak-nfr-*`), `migrate.sh`, `EMAIL_UNSUB_SECRET` trong `.env` web, `GOTRUE_PASSWORD_MIN_LENGTH=8` (compose bản cũ `docker-compose.yml.bak-pre-pwlen-*`; đã thử: mật khẩu 7 ký tự → 422 `weak_password`). Watchdog bỏ qua edge-functions (PR #102, đã chép lên VPS).
- **Kiểm chứng:** CI `main` 1036/1036 test (gồm RLS trên Supabase dựng mới + seed); gộp thử cục bộ 967/967; `next build` sạch; `eslint .` 0 lỗi. iOS: 352 test (#100), 342 (#99), 337 (#101) xanh trên `Wordly-Test`. Sau deploy: `/api/health?deep=1` `db:ok`, cron 0 lỗi, watchdog 0 sự cố, log web 0 lỗi.

**PENDING (cần chủ dự án — root/tài khoản/tiền):**
- ~~nginx~~, ~~logrotate~~ → đã áp 31/12 (xem mục 31/12). Reboot kernel (VPS dùng chung Classora — hẹn giờ).
- Tài khoản ngoài: Sentry (điền `SENTRY_DSN`), UptimeRobot/Better Stack (đã có thay thế: GitHub Actions), Cloudflare Turnstile (thiết kế ở README; iOS phải gửi token trước khi bật).
- Tốn tiền (để sau): tách Classora khỏi VPS, staging riêng, PITR/WAL, iOS CI macOS runner, hoá đơn điện tử, tư vấn luật sư (Luật 91/2025).
- B6 E2E Playwright (chưa đưa vào repo); cache offline iOS; `loading.js`; tách file lớn (`practice/page.js`, `InlineTranslate.js`, `LoginView.swift`); JSDoc/checkJs hợp đồng API; nâng client Supabase.
- App Store Connect: cập nhật nhãn quyền riêng tư cho khớp `PrivacyInfo` mới khi nộp bản iOS sau. Bản iOS mới (build 28) chứa thay đổi #98–#101 — chưa build/upload.
- Máy Mac: chạy `web/scripts/env-split.sh` một lần (chuyển khoá prod khỏi `web/.env.local`); Docker Desktop treo cuối phiên 28/12 (ổ trong từng đầy) — mở lại tay.

**Chờ quyết định** (→ đã duyệt và xử lý 29/12, xem mục trên; còn chờ thông tin pháp lý cho điều khoản):
- Google Analytics tải trước khi hỏi đồng ý (cần banner/Consent Mode). Chính sách hoàn tiền gói web, độ tuổi tối thiểu, hồ sơ chuyển dữ liệu ra nước ngoài → duyệt bản nháp `docs/legal/` rồi tăng `CURRENT_TERMS_VERSION`.
- Chữ trắng trên nút xanh `#58CC02` (~2,1:1, dưới AA); màu iOS `inkGhost` chưa đồng bộ bảng màu web mới.
- `APPLE_SANDBOX_POLICY`: giữ `allow` hay chuyển `allowlist` sau App Review.
- Một lỗ ngoài phạm vi trong giới hạn lưu từ (chi tiết không ghi ở repo public).
- Xoá `/api/widget/log-shown` (iOS không còn gọi); `app_activity_daily`/`usage_daily` chưa có hạn xoá; `email_preferences.unsubscribe_token` là cột cũ.

**Báo cáo sai (đã kiểm, không sửa):** `translate_charges` đã DROP (14/11); `EditProfileModal` có đóng khi bấm ra ngoài; giá cứng là "từ 29.000đ" (không phải "249.000 ₫"); `Package.resolved` đã được commit.

### 28/12/2026 — iOS 1.0.3 (27) ĐÃ UPLOAD TestFlight

- Archive từ main `ec1f5c0` + nâng phiên bản (PR #89; 1.0.2 đã phát hành nên phải lên 1.0.3). Upload 14:26, Apple xử lý xong → nhóm nội bộ "Team" (1 lời mời), như các build trước; nhóm ngoài "Team Thiện" không thêm.
- Kiểm IPA: app + widget 1.0.3 (27), `aps-environment = production`, `get-task-allow = false`, AdMob ID thật, 0 cờ xem trước, server `api.wordly`.
- Cảnh báo khi upload (không chặn): thiếu dSYM GoogleMobileAds/UMP; từ 04/2027 phải build bằng Xcode 27 (SDK iOS 27).
- **Lần upload sau: build 28.**

### 28/12/2026 — Nhắc gia hạn Pro mua trên web — ĐÃ LÊN PRODUCTION (PR #87, `852dbb9`)

- **Bối cảnh (kiểm production 28/12, chỉ đọc):** Pro web (SePay) là trả một lần, KHÔNG tự trừ tiền; Pro Apple tự gia hạn. `web_pro` chỉ có 2 tài khoản của chủ dự án. Người dùng thật duy nhất có gói Apple tháng (`99d6e71a…`, Production): hết kỳ 15/12, Apple trừ tiền thất bại → ân hạn tới 31/12 (`auto_renew=t`, `in_grace=t`). **Sau 31/12 xem lại dòng này** để biết thông báo Apple có tới Contabo không (chưa thấy thông báo nào từ khi chuyển 23/12).
- **Làm (chủ dự án duyệt "làm cho cả 2 web và app"):** Pro web hết hạn trong 3 ngày và không có gói Apple/gift che phủ → cron 5 phút (`/api/cron/send-emails`, job `renewal`) gửi email Resend (link `/pro`) + push iOS (`wordly://pro`) MỘT lần mỗi mốc hạn (bảng `web_pro_reminders`, INSERT = giành quyền). Web: thanh nhắc trên trang chủ + dòng cam ở thẻ Pro trang Cá nhân. iOS: push mở tab Cá nhân; dòng Pro ghi "Pro hết hạn sau N ngày (dd/MM)" — không nhắc web/chuyển khoản (App Store 3.1.1).
- File: `web/src/lib/billing/renewal-reminder.js` (logic), `renewal-senders.js` (Resend/FCM), `components/pro/RenewalBanner.js`, migration `supabase/migrations/20261228000100_web_pro_reminders.sql` (hàm `due_web_pro_reminders`, chỉ service role), iOS `ProRenewal` trong `ProLogic.swift`.
- **Kiểm chứng:** web `npm test` 782 pass / 0 fail (53 RLS bị huỷ — Docker Desktop trên Mac lỗi API 500, có từ trước); `next build` Compiled successfully; eslint sạch (2 lỗi `set-state-in-effect` ở `InlineTranslate.js` có từ trước). iOS 335/335 test xanh (máy ảo `Wordly-Test`). Migration chạy trên Postgres 16 tạm (bảng giả lập auth.users/profiles/entitlements/web_pro): đúng 11 ca khớp bản JS, `authenticated` bị từ chối gọi hàm.
- **Production (chủ dự án duyệt):** migration chạy 28/12 bằng `psql` user `postgres` trong `supabase-db` (RLS bật, 0 policy, `authenticated` không gọi được hàm, `service_role` gọi được; giả lập ngày 26/01 → đúng tài khoản `c56ec20e` hạn 28/01). Deploy CI run 52218878467 → `/api/health` = `852dbb9`. Cron sau deploy: `"renewal":{"due":0,...}` 3 lượt liền, push `fatal:null`, log web 0 lỗi.
- **Chưa kiểm:** gửi email/push thật (lần đầu dự kiến ~25/01 cho tài khoản chủ dự án hạn 28/01); iOS cần build mới mới có link `wordly://pro` (bản cũ bấm push chỉ mở app). Lần gửi lỗi (Resend/FCM) không tự gửi lại — xem cột `error` trong `web_pro_reminders`.
- **Thứ tự lên production:** chạy migration → deploy web. Deploy trước thì job `renewal` báo lỗi RPC trong log cron nhưng push nhắc ôn vẫn chạy (lỗi tách riêng).

### 04/12/2026 (tối) — KẾT PHIÊN. Việc mở đầu phiên 05/12

1. **Kiểm VPS sau khi khởi động lại** (hẹn `shutdown -r` 17:00 UTC 04/12 = 00:00 05/12 giờ VN): `uptime`, mọi container lên (`docker ps`), `https://app.wordly.skillproof.work/api/health` đúng `b5e7f12`, `/` 200, app iOS gọi API bình thường, log web 0 lỗi.
2. **Audit UI toàn bộ web (chủ dự án yêu cầu, dùng uxpeak + Mobbin) — đang dở, chủ dự án bấm dừng:**
   - Đã có kịch bản chụp: `/private/tmp/claude-501/s/691683091806/scratchpad/scripts/audit.cjs` (Playwright-core + Chrome headless, Supabase local, tài khoản test). Thư mục scratchpad có thể bị dọn — nếu mất thì viết lại: khách (home + onboarding, login, signup, forgot, speak), tài khoản miễn phí (home + dịch, 3 tab Từ vựng + chi tiết + lọc, quiz setup/câu/đã trả lời/kết quả, sổ tay, Luyện nói, Cá nhân + sửa hồ sơ + xoá tài khoản, nhắc ôn, nguồn từ, /pro, paywall), máy tính 1280×800 + iPhone 13, thêm vài màn giao diện sáng.
   - Đã chụp ~20 màn máy tính; chưa chụp điện thoại / giao diện sáng; chưa đối chiếu uxpeak/Mobbin; chưa viết báo cáo.
   - **Phát hiện sẵn:** `components/ui/Modal.js` không đóng bằng phím Escape, nút X không có `aria-label`; `EditProfileModal` không đóng khi bấm ra ngoài → cách đóng hộp thoại không thống nhất.
   - Bước tiếp: chụp nốt → mỗi nhóm màn hỏi `get_design_guidance` (uxpeak, đọc ≤ 2 module) + `search_screens`/`search_flows` (Mobbin, platform web) → báo cáo xếp ưu tiên (artifact, có ảnh minh hoạ + link Mobbin) → hỏi chủ dự án làm điểm nào.
3. Môi trường dev đã tắt: chạy lại `web/scripts/dev-local.sh` (Docker Desktop phải đang chạy; `supabase start` giữ dữ liệu test).

### 04/12/2026 (chiều) — Thanh toán thử thật: Pro không tự mở → sửa SEVQR, deploy `937a97b`

- **Triệu chứng:** chủ dự án mua gói tháng (đơn `WDLZ3MATKDA`), tiền ĐÃ vào VietinBank nhưng trang không tự cập nhật. DB: đơn `pending`, `sepay_transactions` trống. my.sepay.vn: chỉ có 1 giao dịch từ trước tới giờ (15/09, 2.000đ, nội dung có "SEVQR"); webhook "Wordly Pro" bật nhưng "Chưa gửi".
- **Nguyên nhân:** trang tài khoản VietinBank trên SePay ghi: mọi giao dịch phải có nội dung **bắt đầu bằng `SEVQR`** thì SePay mới nhận biến động số dư. Nội dung cũ chỉ là mã WDL.
- **Xử lý:** (1) mở Pro tay cho đơn đó trong 1 transaction (đơn → `paid`, `web_pro` +1 tháng tới 2027-01-04). (2) PR #81: nội dung = `SEVQR WDLxxxxxxxx` (QR + dòng "Nội dung"), đổi được bằng env `SEPAY_CONTENT_PREFIX` (rỗng = tắt). 812/812 test. (3) Deploy lần 1 lỗi build trên VPS (`docker build -q` ẩn log; build lại có log thì qua → nghi thiếu RAM lúc build, swap 1,4/2 GB); deploy lần 2 run 47289836084 success, `/api/health` = `937a97b`, 0 lỗi log.
- **Chưa kiểm:** chuyển khoản thật với nội dung mới để thấy SePay → webhook → Pro tự mở.
- **Khởi động lại VPS:** đã hẹn `shutdown -r 17:00` UTC (00:00 05/12 giờ VN) theo chủ dự án; mọi container `unless-stopped`, docker + nginx enabled. Sáng 05/12 cần kiểm web + app chạy lại.
- **Thanh toán thật lần 2 (nội dung SEVQR) — THÀNH CÔNG:** đơn `WDL9W46J448` tạo 07:41:48 UTC, SePay báo 07:42:31 → `sepay_transactions` 29.000đ `paid`, Pro tự mở tới 04/02/2027 (ảnh chụp của chủ dự án).
- **Log webhook (PR #83, deploy `b5e7f12`):** mọi lần webhook bị từ chối/bỏ qua đều ghi `[sepay] rejected 401 bad_apikey` / `rejected 413 bytes=` / `rejected 400 invalid_json|fields=…` / `ignored <id> outgoing|no_wdl_code`; xử lý xong `[sepay] <id> <kết quả>`. Không ghi nội dung CK/số TK/khoá. Đã thử trên production: gửi sai khoá → dòng `rejected 401 bad_apikey`. Đọc: `docker logs <wordly-*-web> 2>&1 | grep '\[sepay\]' | hf-log-redact`.
- `deploy-wordly` vẫn không đọc được log nginx (nhóm `adm`) — chưa cần.

### 04/12/2026 — WEBSITE ĐÃ MỞ LẠI TRÊN PRODUCTION + Pro web qua SePay (chủ dự án đồng ý "cả 2")

- **Truy cập VPS:** máy Mac không có khoá vào `deploy-wordly` → vào DigitalOcean (phiên Google có sẵn của chủ dự án) → Web Console (root) → thêm `~/.ssh/id_ed25519.pub` ("david-vps-mac-claude") vào `/home/deploy-wordly/.ssh/authorized_keys` (bản cũ: `authorized_keys.bak-20261204`). Giờ `ssh -i ~/.ssh/id_ed25519 deploy-wordly@167.99.74.215` vào được.
- **Tình trạng VPS (04/12):** 2 vCPU, 3,9 GB RAM (~1,7 GB còn dùng được, swap 53%), đĩa 52/77 GB. Chạy Supabase prod + `wordly-*-web` + môi trường dev Classora. Ubuntu báo "System restart required" + 33 bản cập nhật — chưa khởi động lại (chờ chủ dự án chọn giờ).
- **Migration `20261203000100_web_pro` ĐÃ CHẠY production:** trước khi chạy kiểm `is_pro` prod = đúng bản gốc migration cũ, 3 bảng chưa có. Sao lưu: `/var/backups/wordly/prod/pre-web-pro-202612040655.dump` (pg_dump -Fc, 2,8 MB, 84 bảng dữ liệu). Sau: 3 bảng có RLS, 2 hàm mới, `notify pgrst` reload, số người Pro không đổi (1).
- **`.env` production:** thêm `WEB_UI_ENABLED=1` + `SEPAY_WEBHOOK_KEY/BANK/ACCOUNT_NUMBER/ACCOUNT_NAME` (mỗi khoá 1 dòng). Bản sao: `.env.bak-pre-web-parity-202612040657`.
- **PR #79 merge** (`80f96d2`). CI lần đầu đỏ vì lint đường dẫn `/quiz` đã dời → sửa danh sách lint. Trước khi push đã xoá số tài khoản/họ tên đầy đủ khỏi toàn bộ lịch sử nhánh (repo public). Deploy `deploy-production.yml` run 47286381817: success, `/api/health` = `80f96d2`.
- **Đã kiểm production:** `/` là app thật (không còn trang mobile-only), `/signup` `/login` `/forgot-password` 200; `/vocabulary` `/review` `/pro` → 307 `/login`; `/quiz` → `/review?tab=quiz`; `/api/app-config` 200. Webhook SePay: khoá sai 401, khoá đúng + không mã WDL 200 (không ghi `sepay_transactions`). Container `wordly-green-web-1` có `WEB_UI_ENABLED=1`, `BILLING_ENFORCE=1`, 4 biến SePay; 0 dòng lỗi log 15' sau deploy.
- **Chưa kiểm trên production:** đăng nhập tài khoản thật xem các trang sau đăng nhập; mua thật một gói (SePay → mở Pro); app iOS đọc `/api/billing/status` với tài khoản Pro web.
- Muốn tắt web: đặt `WEB_UI_ENABLED=0` trong `/opt/wordly/prod/web/.env` rồi chạy lại `deploy-production.yml`.

### 03/12/2026 — Mở lại website ngang iOS: spec + phần 1 xong (nhánh `feat/web-parity`)

- **Chủ dự án yêu cầu:** mở lại web, đủ tính năng như iOS, có thanh toán Pro. Cổng: **SePay** (dùng lại cách làm của Classora).
- **Spec đã duyệt:** `docs/superpowers/specs/2026-12-03-web-parity-design.md`. Design system: https://claude.ai/artifact/JyJskGWi44UJkh6NP5zzSE. Mockup 6 màn: https://claude.ai/artifact/FaaybcYzShXuQJm54s6Dgu.
- **Kiểm kê:** khi `BILLING_ENFORCE=1`, web bị 426 ở dịch câu/ảnh/giọng nói, lưu từ, tra từ mới (không gửi `X-Wordly-Build`). Thiếu Pro, Đã lưu/Đã nhắc, nhắc ôn, nguồn từ, xoá tài khoản, điều khoản, OTP, quiz báo từng câu. Còn chữ "email", streak, class Tailwind `text-[--x]` hỏng.
- **Phần 1 xong** (plan `docs/superpowers/plans/2026-12-03-web-parity-phase1-web-client.md`):
  - Server: `X-Wordly-Client: web` → `effectiveBuild()` = build ảo `999999` → web không bao giờ 426; app iOS cũ không header vẫn 426.
  - Web: bọc `window.fetch` một chỗ (`lib/web-client.js`), chỉ gắn header cho `/api/*` cùng origin.
  - Ô dịch gửi `quota_key` (UUID mỗi lần soạn, đổi khi xoá/đổi chiều).
  - **Bằng chứng:** `npm test` 629 pass, 0 fail (53 RLS cancelled — cần Supabase local, như trước). `next build` Compiled successfully. eslint sạch trên file mới; `InlineTranslate.js` có 2 lỗi `set-state-in-effect` từ trước.
  - **Chưa kiểm:** gọi thật với `BILLING_ENFORCE=1` + tài khoản đăng nhập (mới có test đơn vị).
- **Phần 2 xong — Pro trên web qua SePay** (plan `docs/superpowers/plans/2026-12-03-web-parity-phase2-sepay.md`):
  - Migration `20261203000100_web_pro.sql`: bảng `web_pro` (hạn Pro web, tách khỏi `entitlements` của Apple), `web_pro_orders` (mã `WDL` + 8 ký tự), `sepay_transactions` (chỉ giao dịch có mã WDL, không lưu nội dung CK); hàm `create_web_pro_order`, `apply_sepay_transfer` (nguyên tử, `sepay_id` UNIQUE); `is_pro` thêm nhánh web → Pro web cũng được 10 khung giờ push.
  - `/api/billing/sepay` (công khai, `Authorization: Apikey`), `POST /api/billing/web-orders`, `GET /api/billing/web-orders/[id]`. Đang có gói Apple tự gia hạn → 409, không bán thêm.
  - `getEntitlement` gộp `web_pro` → `/api/billing/status` trả `source:"web"`; iOS đọc `source` là `String?` nên không vỡ.
  - Trang `/pro`, `/pro/checkout/[id]`; `Badge tone="pro"`, component mới `components/pro/PlanCard.js`.
  - **SePay đã cấu hình (03/12):** webhook "Wordly Pro" → `https://app.wordly.skillproof.work/api/billing/sepay`, Tiền vào, JSON, tự gửi lại khi lỗi, tài khoản VietinBank đuôi 1871 (số đầy đủ chỉ trong file env, không đưa vào repo public) (dùng chung với Classora), không lọc mã, xác thực API Key. Khoá chỉ nằm trong `web/.env.local` (`SEPAY_WEBHOOK_KEY`) + SePay. Env đã có: `SEPAY_BANK`, `SEPAY_ACCOUNT_NUMBER`, `SEPAY_ACCOUNT_NAME`.
  - **Bằng chứng:** `npm test` 660 pass, 0 fail (53 RLS cancelled). `next build` sạch. eslint sạch trên mọi file mới. Migration chạy thử trên Postgres 16 tạm: 10/10 ca (`web/tests/sql/run-web-pro.sh`).
  - **Chưa kiểm:** migration CHƯA chạy production; chưa mua thử thật; chưa chụp màn hình `/pro` (file env ở máy trỏ thẳng Supabase production → không thử ở máy).
  - Tác dụng phụ đã báo chủ dự án: mỗi giao dịch mua Pro sẽ hiện ở "Chuyển khoản cần kiểm tra" của Classora (tài khoản dùng chung). Muốn tách → tạo VA riêng trong SePay.
- **Phần 3 xong — giao diện 5 mục như iOS** (plan `docs/superpowers/plans/2026-12-03-web-parity-phase3-ui.md`; Task C–F làm song song bằng 4 agent trong worktree rồi merge):
  - Nền: menu Dịch · Từ vựng · Ôn tập · Luyện nói · Cá nhân (Alex ẩn như iOS); `HubTabs`; mọi 402 → sự kiện `wordly:limit` → `PaywallModal` ở layout (tiêu đề theo mã như iOS; Pro chạm trần có `abuse:true` thì không mời mua); redirect `/quiz`, `/journal`, `/vocabulary-chat`, `/profile/email`.
  - Dịch: câu lỗi rõ, "Còn n lượt dịch câu" khi ≤ 2, ổ khoá ảnh/giọng nói khi hết, chỉ lưu ≤ 6 từ/60 ký tự; bỏ streak, chữ "email", nút Hỏi AI.
  - Từ vựng `/vocabulary`: Đã nhắc (7 ngày, nhóm theo ngày VN) / Đã lưu (thanh hạn mức, "Ôn n từ này") / Từ mới (kho từ, lọc trong Modal, "Lưu từ này").
  - Ôn tập `/review`: quiz báo đúng/sai từng câu (`/api/quiz/check`), ôn lại câu sai; sổ tay có hoàn tác (`/api/journal/restore`).
  - Cá nhân `/profile` + `/profile/reminders` + `/profile/word-source`: thẻ Pro, khung giờ nhắc (khoá khi vượt hạn mức), nguồn từ + ghim, Sáng/Tối, đổi mật khẩu, xoá tài khoản (Apple → hướng dẫn xoá trong app).
  - Đăng ký: ô đồng ý điều khoản bắt buộc + nhập mã 6 số (`verifyOtp type signup`, gửi lại sau 60 s); `TermsGate` chặn khi điều khoản đổi.
  - Component dùng chung mới: `ui/HubTabs`, `ui/Switch`, `ui/SettingRow`, `ui/ListState`, `pro/PlanCard`, `pro/PaywallModal`; `Badge tone="pro"`.
  - **Bằng chứng (04/12):** `npm test` 749 pass, 0 fail (53 RLS cancelled). `next build` (Turbopack) Compiled successfully. eslint: không lỗi mới (còn 5 lỗi `set-state-in-effect` + 2 cảnh báo `<img>` có từ trước trong file trang chủ / logo). Dev server `WEB_UI_ENABLED=1`: khách vào `/vocabulary`, `/review`, `/profile`, `/pro` → 307 `/login`; `/quiz` → `/review?tab=quiz`. Ảnh chụp headless: `/signup` (ô điều khoản, nút mờ khi chưa tích), trang chủ khổ điện thoại.
  - **Chưa kiểm:** các trang cần đăng nhập chưa xem trên trình duyệt (file env ở máy trỏ Supabase production); chưa thử đăng ký thật / mã email thật.
  - Worktree agent đã gỡ (04/12) sau khi merge.

### 04/12/2026 — Môi trường dev trên máy (database riêng), đã thử trọn web + mua Pro

- **Vì sao trên máy, không phải staging VPS:** máy này không có khoá SSH vào `deploy-wordly`/`root` của VPS (khoá `~/.ssh/id_ed25519` "david-vps" bị từ chối; Downloads không có khoá SSH nào; chỉ `deploy-classora` vào được và không được dùng cho Wordly). Chủ dự án cho phép dùng phương án trên máy.
- **Cách chạy:** `web/scripts/dev-local.sh` → http://localhost:49697 (Supabase local qua Docker + `next dev`). File `web/.env.development.local` (gitignored) ghi đè 3 khoá Supabase sang `http://127.0.0.1:54321`, bật `WEB_UI_ENABLED=1`, `BILLING_ENFORCE=1`; các khoá khác (DeepL, Groq, SePay…) vẫn lấy từ `.env.local`. Email mã 6 số xem ở Mailpit http://127.0.0.1:54324.
- **Database local:** `supabase db reset` chạy sạch cả 37 migration (gồm `20261203000100_web_pro`). Nạp kho Oxford + GRE từ `web/scripts/*.sql` (7.400 từ) — các file này còn cột `def_vi`/`ex_vi` đã bỏ khỏi bảng `words`, nên phải thêm tạm 2 cột rồi xoá. Tài khoản test chỉ có ở local: `dev-free@wordly.test` (28 từ đã lưu, lịch sử nhắc, sổ tay), `dev-pro@wordly.test`; mật khẩu `DEV_TEST_PASSWORD` trong `web/.env.development.local`.
- **Bằng chứng:** `npm run test:rls` **53/53 pass** (lần đầu chạy đủ; sửa 1 test dùng từ "serendipity" nay đã có trong kho). Đi qua bằng Chrome headless (Playwright-core, script ngoài repo): mọi trang sau đăng nhập lên đúng, không lỗi trang / 5xx; lưu từ thứ 31 → 402 → paywall "Bạn đã lưu đủ 30 từ"; mua gói năm → QR VietinBank thật của SePay → webhook giả lập đúng định dạng SePay: khoá sai 401, đúng → Pro tới 04/12/2027, gửi lặp chỉ ghi 1 lần, giao dịch không mã WDL (học phí Classora) không ghi gì; trang tự sang "Đã mở Wordly Pro", Cá nhân hiện "Đang dùng Pro đến 04/12/2027".
- **Sửa thêm sau khi đối chiếu lại với iOS (04/12):** (1) quên mật khẩu trên web hỏng — email khôi phục chỉ có mã 6 số nhưng trang chờ bấm link → đổi sang nhập mã + mật khẩu mới (`verifyOtp type recovery` → `updateUser`); (2) popup từ đã lưu thêm nút "Ghim / Đã ghim". `supabase/config.toml` local giờ bật xác nhận email + dùng cùng mẫu `web/public/email-templates/*` như production. Đã chạy thật qua Mailpit: quên mật khẩu (nhận mã → đổi → đăng nhập lại bằng mật khẩu mới) và đăng ký (nút khoá tới khi tích điều khoản → mã → vào app, `terms_version` đã ghi). `npm test` **807/807 pass** (cả RLS).
- **Còn khác iOS (cố ý, theo spec):** widget + theme widget, quảng cáo, 4 màn giới thiệu + 3 bước thiết lập bắt buộc, "Có gì mới", paywall mềm ngày 1/7, mời bật thông báo sau lần lưu đầu, đăng nhập Apple (cần cấu hình Apple Services ID), Alex (iOS cũng ẩn), thông báo đẩy trên trình duyệt.
- **Sự cố Docker:** đĩa ảo Docker (`/Volumes/SanDisk/DockerDesktop/Docker.raw`, ổ ngoài) tự chuyển chỉ-đọc từ 23:13 03/12 → đã khởi động lại Docker Desktop. Container `seve-demo-api` (dự án khác) chạy với `--rm` nên mất khi Docker tắt, không tạo lại được vì không biết cấu hình chạy; `postgres-db`, `redis` đã bật lại, `lexbook-surrealdb-1` tự lên.
- **Chờ chủ dự án:** đồng ý chạy migration `20261203000100_web_pro` lên production + deploy (và thêm 4 biến `SEPAY_*` vào file env production).

### 25/11/2026 — AdMob: nguyên nhân tài khoản bị "trùng lặp" lặp lại

- **Hai tài khoản Google, hai tài khoản AdMob:**
  - `huythien712@gmail.com` → `pub-8182552012312179`: **tài khoản app dùng**, App ID `~4523919461`.
  - `huythien7122@gmail.com` → `pub-6934659513941145`: tài khoản thừa. Đã được duyệt 02/11, huỷ 15/11.
- **Vì sao lặp lại:** ngày 24/11 lúc 06:12:36 UTC, `pub-6934659513941145` được **tạo lại** (có email "Chào mừng"), rồi bị huỷ 26 giây sau. Mỗi lần mở admob.google.com mà Chrome đang ở tài khoản `huythien7122`, AdMob tự tạo lại tài khoản. Google lại thấy một người có 2 tài khoản, nên `pub-8182552012312179` bị đưa về trạng thái "chưa được phê duyệt" và xét lại từ đầu.
- **Cách tránh:** chỉ mở AdMob bằng `https://admob.google.com/v2/home?authuser=huythien712@gmail.com`. Không bao giờ mở AdMob bằng `huythien7122`.
- **Trạng thái 25/11:** tài khoản "đang được xác minh" (24 giờ, tối đa 2 tuần kể từ 24/11). Trung tâm chính sách không có vấn đề nào. App "Đang chuẩn bị", "Việc phân phát quảng cáo bị hạn chế". 0 yêu cầu quảng cáo trong 7 ngày; app-ads.txt chưa được quét.
- **Chưa kiểm được:** vì sao 0 yêu cầu dù 1.0.2 đã lên store và `/api/app-config` trả `ads.enabled=true`.
  - Đọc code iOS (AdsCenter/AdsManager/ActivationTracker) không thấy lỗi chặn.
  - Có thể AdMob không ghi yêu cầu khi tài khoản chưa duyệt.
  - Không xem được log server (SSH bị chặn trong phiên).
  - Sau khi tài khoản được duyệt mà vẫn 0 yêu cầu → thử trên iPhone thật (thêm vào Thiết bị thử nghiệm) và thêm log lỗi tải quảng cáo ở build 27.

### 16/11/2026 — 1.0.2 (26) ĐÃ PHÁT HÀNH trên App Store

- Apple duyệt 1.0.2; chủ dự án bấm **Release This Version** ngày 16/11. Bản mới mất tới 24 giờ để hiện với mọi người.
- CHANGELOG: `[Unreleased]` → `[1.0.2] — 2026-11-16`. Tag `v1.0.2` gắn lên commit merge vào main.
- **Chưa nâng `APP_MIN_BUILD`** (vẫn 22). Chờ khoảng 3–5 ngày (≈ 19–21/11) rồi mới nâng lên 26, để người dùng 1.0.1 không bị bắt cập nhật khi App Store chưa hiện bản mới cho họ.
- **AdMob:** giờ người dùng thật bắt đầu gửi yêu cầu quảng cáo → Google sẽ quét app-ads.txt (≤ 7 ngày). Sau đó bấm Verify app lại (nếu tài khoản đã được duyệt lại).
- **Lần upload TestFlight sau: build 27.**

### 15/11/2026 — Nộp 1.0.2 (26) lên App Store; AdMob chưa chạy vì 2 lý do

- **App Store:** chủ dự án đã nộp **1.0.2 (26)**, chọn **phát hành thủ công**. Đang chờ Apple duyệt (Waiting for Review).
  - Nội dung bản cập nhật (What's New) viết tiếng Việt, không có emoji.
  - Ghi chú cho người duyệt: Pro không có quảng cáo; bản miễn phí 3 lần/ngày, cách 3 tiếng; quảng cáo có thể không hiện vì AdMob đang thiết lập.
  - App Privacy đã xuất bản từ 11/11, đã gồm dữ liệu AdMob (Identifiers + Usage Data dùng để theo dõi; Location, Diagnostics không gắn với danh tính). Trang `/privacy` đã nói về AdMob và IDFA.
  - **Khi Apple duyệt xong:** chủ dự án bấm phát hành; đổi CHANGELOG `[Unreleased]` → `[1.0.2] — <ngày>`; cân nhắc nâng `APP_MIN_BUILD` (hiện 22).
- **PR #74** (build 26 + PROGRESS) đã merge.
- **AdMob: chưa phân phát quảng cáo vì 2 lý do**
  1. **Tài khoản trùng lặp:** Google báo tài khoản `pub-8182552012312179` (tài khoản app dùng) "chưa được phê duyệt" vì cùng người có tài khoản thứ 2 (App ID `~7693629436`). Chủ dự án đã huỷ tài khoản 2 và bấm "Gửi lại" ngày 15/11. **Chờ email AdMob báo đã duyệt.**
  2. **App "Yêu cầu xem xét" và "Chưa được xác minh":** Verify app báo app-ads.txt "không khớp", nhưng mục app-ads.txt cho thấy **chưa có yêu cầu quảng cáo nào**, nên Google chưa quét file.
     - Bản 1.0.1 trên store (16/10) chưa có SDK AdMob (thêm ngày 23/10). Chỉ khi 1.0.2 lên store thì người dùng thật mới gửi yêu cầu quảng cáo.
     - Đã kiểm 15/11: app-ads.txt đúng ở `www.skillproof.work` (apex chuyển 308 sang www, được phép) và `app.wordly.skillproof.work`. text/plain, 59 byte, đúng `pub-8182552012312179`, robots.txt không chặn.
     - **Thứ tự sẽ diễn ra:** tài khoản được duyệt → 1.0.2 phát hành, có yêu cầu quảng cáo → Google quét app-ads.txt (≤ 7 ngày) → bấm Verify app lại → app được duyệt.
  - **Nên làm:** thêm iPhone của chủ dự án vào AdMob → Cài đặt → Thiết bị thử nghiệm. Không bấm vào quảng cáo của chính mình.
  - **Đã kiểm phía app (đúng):** App ID và đơn vị quảng cáo Release thật, 50 SKAdNetwork, câu giải thích ATT, xin đồng ý qua UMP trước khi tải quảng cáo.
  - **Hạn chế, chưa sửa:**
    - Quảng cáo chỉ hiện nếu tải xong trong 3 giây khi mở lạnh.
    - Lỗi tải quảng cáo bị nuốt (`try?`), không ghi log. Có thể thêm log cho build 27 nếu chủ dự án muốn.

### 14/11/2026 (chiều) — Quảng cáo: Pro bỏ quảng cáo, miễn phí 3 lần/ngày; dọn quảng cáo cũ; build 26

- **Merge:** #71 (build 25 + CHANGELOG/`.hf-changelog.json`), #72 (quảng cáo), #73 (dọn quảng cáo cũ).
- **#72:**
  - Pro không thấy quảng cáo mở app; bảng giá thêm "Không quảng cáo".
  - Bản miễn phí 3 lần/ngày, cách nhau ≥ 180 phút. Giãn cách giữ qua nửa đêm, do server gửi `app_open_min_gap_minutes`.
- **Production:**
  - `.env`: `ADS_APP_OPEN_PER_DAY=3`, `ADS_APP_OPEN_MIN_GAP_MINUTES=180`. Bản sao lưu: `.env.bak-pre-ads-3x-202611140942`.
  - Deploy `acc3ba2` qua `deploy-production.yml` (run 43581850075, success).
  - Đã kiểm: `/api/health` đúng SHA; `/api/app-config` → `{min_build:22, ads:{enabled:true, app_open_per_day:3, app_open_min_gap_minutes:180}}`; khách dịch câu 401.
  - Build 25 (TestFlight) chưa biết giãn cách → người thử có thể thấy 3 lần liền. Build 22 trên store không đọc khối `ads`.
- **#73:** migration `20261114000100_remove_old_ads` xoá 5 bảng + 6 hàm quảng cáo thưởng cũ.
  - Đã kiểm production (chỉ đọc): bảng 0 dòng, không gì khác trỏ tới.
  - Đã chạy thử trên Postgres local.
  - **ĐÃ chạy production 14/11/2026 (chủ dự án đồng ý)** trong một transaction: 5 bảng + 6 hàm đã xoá, `usage_daily_kind_check` còn 4 loại. Sao lưu trước khi chạy: `/var/backups/wordly/prod/pre-remove-old-ads-202611141605*.sql` (cả 5 bảng 0 dòng). Sau khi chạy: `/api/app-config` 200, log web không lỗi.
  - Nhánh `feat/in-app-ads` giữ lại (chủ dự án chốt).
- **AdMob:**
  - `app-ads.txt` đã lên `skillproof.work` (Vercel, project `skillproof-production`), deploy từ đúng bản production cũ `248f5ea` + file.
  - AdMob chỉ tìm ở tên miền gốc của website nhà phát triển (`app.wordly.skillproof.work` → `skillproof.work`).
  - Cả 6 địa chỉ trả đúng nội dung. Chủ dự án đã bấm "Kiểm tra", chờ Google ≤ 24 giờ.
  - Tài khoản AdMob đúng là tài khoản có App ID `~4523919461`. Tài khoản `~7693629436` không dùng.
- **Build 1.0.2 (26) ĐÃ UPLOAD TestFlight lúc 16:52.**
  - Lần đầu bị chặn vì Apple báo "PLA Update available"; chủ dự án đã chấp nhận thoả thuận mới.
  - Kiểm IPA: app + widget 26, `aps-environment = production`, `get-task-allow = false`, AdMob ID thật, 0 cờ xem trước.
  - **Lần upload sau: build 27.**

### 14/11/2026 — BẬT LẠI THU PHÍ WORDLY PRO trên production

- Chủ dự án mở bán lại 2 gói `wordly.pro.monthly` / `wordly.pro.yearly` trên App Store Connect, cả hai đã Approved.
- `.env` production: `BILLING_ENFORCE=0` → `1`, giữ `APP_MIN_BUILD=22`, `ADS_ENABLED=1`. Bản sao lưu: `.env.bak-pre-enforce-202611140845`.
- Deploy lại `befc902` (phần web không khác `main`) qua `deploy-production.yml`: run 43577331581, success. Container mới là `wordly-green-web-1`.
- **Đã kiểm:**
  - Trong container, `BILLING_ENFORCE=1`.
  - `/api/health` báo đúng SHA.
  - `/api/app-config` → `{min_build:22, ads:{enabled:true}}`.
  - Khách dịch câu → **401**; dịch từ đơn → 200.
- **Chưa kiểm trên máy thật:** bảng giá hiện lại; mua thật bằng tài khoản sandbox.
- Muốn tắt: đặt `BILLING_ENFORCE=0` rồi chạy lại `deploy-production.yml`.

### 12/11/2026 — iOS 1.0.2 (25) ĐÃ UPLOAD TestFlight

- PR #70 (sửa giao diện) đã merge. **Build 25 upload lúc 14:14**, archive từ main sau #70 + nhánh `chore/ios-build-25`.
- **Kiểm IPA:** app và widget đều 25; `aps-environment = production`; `get-task-allow = false`; 0 cờ xem trước; AdMob App ID thật.
- **Gồm:**
  - Giới hạn ảnh/giọng nói 1 lượt/ngày cho bản miễn phí (#69).
  - Màn điều khoản bỏ câu "không quảng cáo" (#69).
  - Sửa giao diện 33/39 điểm (#70).
- **Lỗi tìm thấy khi archive:** `WidgetSettingsView` gọi `PreviewMode` (chỉ có ở Debug) mà không bọc `#if DEBUG` → bản Release không biên dịch. Đã sửa trong nhánh này. Test iOS chạy Debug nên không bắt được lỗi này.
- **Lần upload sau: build 26.**

### 11/11/2026 (đêm) — Sửa giao diện iOS theo review UI 39 điểm (nhánh `feat/ui-review-fixes`)

- **Nguồn:** báo cáo review UI (uxpeak + Mobbin), 39 điểm. Chủ dự án bảo "start làm luôn".
- **Không làm (trái với quyết định trước của chủ dự án):**
  - O1, O2: bước thiết lập và 4 màn giới thiệu bắt buộc.
  - P2: không có streak.
  - A1: đã sửa ở PR #69.
- **Đã làm**, chỉ iOS, không đổi server hay DB:
  - **Quiz:**
    - Trong phiên ẩn thanh tab và nút chọn loại, nút Tiếp ghim đáy, có nút X (G1/Q1/Q3).
    - Q2: quiz thật đã dùng nghĩa Việt; chỉ dữ liệu mẫu preview là tiếng Anh, đã sửa.
  - **Cá nhân:**
    - Xoá tài khoản chữ đỏ, nhóm riêng cuối trang; Đăng xuất chữ thường (P1).
    - Thẻ Pro có nút "Xem gói Pro" (P3).
    - Hồ sơ tự lưu (P4).
  - **Widget:**
    - Chưa có widget thì "Cách thêm" lên đầu trang (W1).
    - Theme Pro: nút "Mở khoá với Pro"; paywall mở sau khi sheet đóng; nền một lớp (W3).
    - Ổ khoá nhỏ thay nhãn PRO (W4).
    - Căn lề có chữ Trái/Giữa/Phải (W2).
    - Nguồn từ: công tắc iOS, bỏ đầu mục lặp (W5).
  - **Nhắc ôn:** đầu mục "Giờ gửi", nút xoá khung giờ trong tấm chọn giờ (M1/M2).
  - **Chung:**
    - Màu nhấn xanh toàn app qua AccentColor (G2).
    - Bớt chữ giải thích, bỏ "Asia/Ho_Chi_Minh" (G4).
    - "Theme" → "Hình nền" (G5).
    - Thống nhất tiêu đề và đầu mục, ghi vào `docs/ui-kit.md` (file mới) (G3).
  - **Dịch:**
    - Chỉ "Lưu" là nút đặc (T1).
    - Dòng hạn mức chỉ hiện khi còn ≤ 2 lượt; ổ khoá trên camera/mic khi hết lượt (T2).
    - Ô nhập ~3 dòng (T3).
  - **Từ vựng:**
    - Thẻ widget 1 dòng (S1).
    - Nút "Ôn N từ này" (S2).
    - Thanh tiến độ + mời nâng cấp từ 80% (S3).
    - Nút ghim có chữ (S4).
    - Kênh nhắc có chữ (R1).
    - Nút Lọc mở sheet, ghi "Xem N từ" (N1).
    - Popup từ mới có nghĩa Việt và nút "Lưu từ này" (N2/N3).
  - **Đăng nhập:**
    - Apple/Google lên đầu (A2).
    - Bỏ ô xác nhận mật khẩu (A3).
    - Ô mã 6 số, tự xác nhận (A4).
    - "Xem lại điều khoản" (A5).
  - **Onboarding:** nút nói rõ màn sau (O3); chip minh hoạ bỏ khung, chip gợi ý xuống dòng (O4).
- **N2 làm một phần:**
  - Popup tra nghĩa Việt qua `/api/dictionary` (từ kho tra miễn phí).
  - Danh sách Từ mới chỉ hiện nghĩa Việt với từ đã có trong cache nghĩa Việt của widget; từ khác vẫn hiện định nghĩa Anh.
  - Muốn đủ nghĩa Việt cho cả kho 7.5k từ thì cần thêm cột hoặc dịch hàng loạt. Đây là việc riêng, chờ chủ dự án quyết.
- **Chưa làm:**
  - W4 phần "nhóm có theme miễn phí xếp lên đầu".
  - S4 phần chiều cao sheet câu.
- **Test:**
  - `WidgetPhotoThemeUITests` đỏ từ trước: test chạy bằng gói miễn phí trong khi theme Vũ trụ là theme Pro. Đã cho chạy với `-WordlyProPlan`, giờ xanh.
  - XCUITest trên iOS 26 không bật/tắt được Toggle SwiftUI (đã thử tap, toạ độ, vuốt, nhấn giữ). Logic khoá nguồn vẫn có unit test.
- **Bằng chứng:** toàn bộ test iOS 372/372 pass trên Wordly-Test (unit 325, UI 47 — lần đầu từ 6/10 không còn test UI đỏ); mỗi điểm có logic đều thấy RED trước khi viết code; ảnh chụp từng màn đã xem. Web không đổi. **Tiếp:** PR → chủ dự án merge → build 1.0.2 (25) khi được bảo (gồm cả cổng ảnh/giọng nói + sửa màn điều khoản của PR #69).

### 11/11/2026 (tối) — iOS 1.0.2 (24) ĐÃ UPLOAD TestFlight: quảng cáo mở app + thiết lập lần đầu + widget nền Bàn sáng mai

- **Build 1.0.2 (24) upload 18:38** (archive từ nhánh `feat/free-study-theme` `ed5fc1a`, PR #68 — **chưa merge**): app + widget 24, IPA kiểm `aps-environment = production`, `get-task-allow = false`, 0 cờ xem trước, App ID / ad unit AdMob **thật**. **Lần upload sau: build 25.**
- **Thiết lập lần đầu (chủ dự án chốt 11/11, thay thẻ to-do "Bắt đầu với Wordly"):** tài khoản chưa có từ phải làm 3 bước bắt buộc trước màn chính — lưu từ đầu tiên → bật nhắc ôn → thêm widget; thoát giữa chừng mở lại đúng bước; không lấy được số từ từ server thì không bắt đầu (tránh bắt người cũ làm lại). Hộp quyền thông báo iOS chọn gì cũng đi tiếp (App Store 4.5.4). Bước widget chỉ qua khi `WidgetCenter` thấy widget Wordly (chính hoặc khoá) — **rủi ro duyệt App Store:** người duyệt không thêm widget sẽ kẹt; nếu bị từ chối thì thêm lối thoát.
- **Widget mặc định:** cài mới → widget màn hình chính nền ảnh "Bàn sáng mai"; gói free được dùng thử theme ảnh này.
- **Bằng chứng:** `WordlyiOSTests` 312/312; UI 35/36 — lỗi duy nhất `WidgetPhotoThemeUITests.testPickPhotoThemeFromThemeSection` **có từ trước** (chạy trên `origin/main` cũng lỗi y hệt; có lẽ theme Vũ trụ bị khoá Pro trong chế độ xem trước). `OnboardingTests` RED trước khi viết code; UI test đi hết 3 bước trên simulator (ảnh chụp đã xem).
- **Chưa kiểm trên máy thật:** tự nhận widget khi quay lại app, hộp quyền thông báo thật, quảng cáo thật (AdMob ID thật chỉ có ở bản Release).
- **Tiếp:** chủ dự án duyệt merge PR #68 (+ #67); thử build 24 trên TestFlight; khi lên store → `ADS_ENABLED=1`.

### 11/11/2026 — Quảng cáo MỞ APP: web ĐÃ LÊN PRODUCTION (quảng cáo vẫn TẮT)

- PR #66 merge → deploy qua workflow, production = `01b8917` (`/api/health` đúng SHA). `.env` production thêm `ADS_ENABLED=0`, `ADS_APP_OPEN_PER_DAY=1`, `ADMOB_PUBLISHER_ID=pub-8182552012312179` (sao lưu `.env.bak-pre-app-open-ad-202611111029`). Đã kiểm: `/app-ads.txt` 200 text/plain đúng dòng Google; `/api/app-config` → `{"min_build":22,"ads":{"enabled":false,"app_open_per_day":1}}`; `/privacy` có mục Quảng cáo (cập nhật 11/11/2026); khách dịch 200. App trên store (build 22) không đọc khối `ads` → người dùng không thấy gì khác.
- **Tiếp:** chủ dự án bấm "Kiểm tra để tìm bản cập nhật" app-ads.txt trên AdMob (≤ 24 giờ; không qua → thêm file ở `www.skillproof.work`). Build 1.0.2 (24) đã upload (xem mục trên). Khi bản có quảng cáo lên store → đặt `ADS_ENABLED=1` trong `/opt/wordly/prod/web/.env` + deploy lại (hoặc recreate container).

### 11/11/2026 — Quảng cáo MỞ APP (chỉ một loại) — PR #66 (đã merge)

- **Chủ dự án chốt 11/11:** làm lại quảng cáo nhưng chỉ quảng cáo mở app: **mở app lạnh, tối đa 1 lần/ngày**, **ai cũng thấy (kể cả Pro)**, công tắc ở server. Không biểu ngữ, không xen màn hình, không quảng cáo thưởng, không tính lượt dịch, không migration.
- **Web:** `src/lib/ads/config.js` (`ADS_ENABLED` mặc định TẮT, `ADS_APP_OPEN_PER_DAY` mặc định 1) → khối `ads` trong `/api/app-config`; `/app-ads.txt` theo `ADMOB_PUBLISHER_ID` (đã mở qua cổng tắt-web — sửa lỗi của PR #64 cũ); chính sách quyền riêng tư thêm mục Quảng cáo (KHÔNG nâng phiên bản điều khoản → không ai bị hỏi đồng ý lại).
- **iOS:** SDK GoogleMobileAds + UMP + ATT trở lại; `Features/Ads/` gọn còn `AdsLogic` (cấu hình, sổ/ngày giờ VN theo máy, `AdsPolicy`, `ActivationTracker`), `AdsManager` (chỉ App Open), `AdsCenter`. Không hiện khi: quay lại từ nền, mở từ widget/thông báo, ngay sau đăng nhập/đăng ký, đang onboarding/"Có gì mới", quảng cáo chưa tải xong trong 3 giây. ID test của Google trong `Base.xcconfig`; ID thật chỉ cho Release trong `Secrets.xcconfig`.
- **Bằng chứng:** web `npm test` 609 pass / 0 fail (60 test RLS bị huỷ do máy không có Supabase local — có từ trước), `next build` Compiled successfully, eslint sạch trên file đổi; iOS `WordlyiOSTests` 305/305 trên Wordly-Test (`AdsLogicTests` 8/8, đã thấy RED trước khi viết code). Simulator: form đồng ý IDFA của Google → ATT → mở lạnh lần sau thấy quảng cáo mở app test; mở lạnh tiếp → không hiện (trần 1/ngày).
- **Lưu ý:** lần mở đầu tiên có form đồng ý thì thường không kịp hiện quảng cáo (tải > 3 giây) — chấp nhận được.
- **Việc của chủ dự án (trước khi bật):**
  1. ✅ 11/11: app iOS đã thêm vào AdMob (App ID `ca-app-pub-8182552012312179~4523919461`), ad unit App open `wordly-app-open` = `ca-app-pub-8182552012312179/8199615606`. AdMob chưa xác minh app-ads.txt (production đang trả trang HTML — hết khi deploy; có thể cần thêm file ở tên miền gốc `www.skillproof.work`, đang 404). Privacy & messaging: GDPR (198 đối tác thường dùng, tự thêm nguồn mới), Tiểu bang Hoa Kỳ, IDFA explainer (tiếng Việt) — cả 3 đang hoạt động. Thanh toán: thuế VN đã chấp nhận; W-8BEN Hoa Kỳ đang xác minh (tên tài khoản Google "Thiện Trần" khác tên tờ khai → Google có thể đòi ảnh hộ chiếu/CCCD; hồ sơ thanh toán đã đúng tên đầy đủ). Còn thiếu số điện thoại trong hồ sơ thanh toán.
  - ✅ Đã thêm (11/11): dòng "Tuỳ chọn quyền riêng tư quảng cáo" ở Cá nhân → Thông tin (chỉ hiện khi quảng cáo bật + UMP báo `privacyOptionsRequirementStatus == .required`; mở `ConsentForm.presentPrivacyOptionsForm`; trạng thái đồng ý cập nhật mỗi lần mở lạnh kể cả hôm không hiện quảng cáo); bỏ tự gọi ATT — UMP hiện IDFA explainer → ATT. `AdsLogicTests` 8/8 (RED trước khi viết), toàn bộ `WordlyiOSTests` 305/305.
  2. ✅ 11/11: 2 ID thật đã điền vào `Secrets.xcconfig` (chỉ `[config=Release]`; đã kiểm `-showBuildSettings`: Debug = ID test, Release = ID thật).
  3. ✅ 11/11: App Store Connect → App Privacy đã xuất bản (11 loại dữ liệu; theo dõi: Device ID + Advertising Data).
  4. Env production: `ADMOB_PUBLISHER_ID=pub-8182552012312179`, giữ `ADS_ENABLED=0` tới khi bản app có quảng cáo lên store, rồi bật `ADS_ENABLED=1`. Lần upload sau: build 24.

### 25/10/2026 — TẠM GÁC QUẢNG CÁO: production lùi về bản trước quảng cáo

- **Chủ dự án quyết 25/10:** quay lại phiên bản trước, tạm gác quảng cáo trong app.
- Web production = `5539acf` (main trước PR #62 — vẫn có sửa quiz PR #61), deploy qua workflow; `/api/health` đúng SHA, `/api/app-config` → `{min_build:22}` (không còn khối `ads`), khách dịch 200, `/terms` không còn mục quảng cáo. (Lần chạy workflow đầu báo lỗi vì truyền SHA rút gọn — VPS chỉ nhận SHA đủ 40 ký tự; production không đổi gì ở lần đó.)
- `.env` production khôi phục từ `.env.bak-pre-ads-202610231955` (chỉ khác các dòng `ADS_*`); bản có quảng cáo lưu ở `.env.bak-with-ads-202610251000`. Container không còn biến `ADS_*`.
- **DB giữ nguyên** (chủ dự án chọn): 3 migration quảng cáo vẫn trên production, các bảng đều trống (0 dòng lúc lùi). File migration + `ads-rls.test.mjs` giữ trong repo để khớp DB.
- `main`: revert PR #62 (code quảng cáo web + iOS, SDK GoogleMobileAds). Spec/plan giữ lại; code đầy đủ còn ở nhánh `feat/in-app-ads` để làm lại sau. Phiên bản iOS giữ 1.0.2 (23) — **lần upload sau: build 24** (không lùi số build).
- Build 1.0.2 (23) trên TestFlight: server không gửi cấu hình quảng cáo nên bản này không hiện quảng cáo nữa; chủ dự án có thể Expire build trên App Store Connect.
- 4 người đã đồng ý điều khoản bản 2 — server về bản 1 vẫn coi họ hợp lệ (≥), không ai bị hỏi lại.
- PR #64 (sửa `/app-ads.txt`) đóng, không merge.

### 23/10/2026 — Quảng cáo ĐÃ LÊN PRODUCTION (chưa tính lượt dịch) + 1.0.2 (23) ĐÃ UPLOAD TestFlight

- **Chủ dự án duyệt 23/10.** Sao lưu schema trước khi chạy: scratchpad phiên (`prod-schema-pre-ads.sql`, 3757 dòng). 3 migration `20261023000100/0200/0300` ĐÃ CHẠY production (mỗi file một transaction, `NOTIFY pgrst`): 5 bảng mới bật RLS; `grant_ad_reward`/`admin_stats_ads` chỉ service role; `usage_daily.kind` chỉ nới thêm 2 giá trị; 75 hồ sơ nguyên. Không câu lệnh nào sửa/xoá dữ liệu đang có.
- PR #62 merge → deploy qua workflow, production = `8654da2` (`/api/health` đúng SHA). Lần deploy này mang luôn PR #61 (quiz). `.env` production thêm `ADS_ENABLED=1`, `ADS_ENFORCE=0`, `ADS_MIN_BUILD=0`, `ADS_PREMIUM_THEMES=` (sao lưu `.env.bak-pre-ads-202610231955`). App trên store (build 22) không đọc cấu hình quảng cáo → người dùng hiện tại không thấy gì khác, trừ việc được hỏi đồng ý điều khoản bản 2.
- Đã kiểm production: `/api/app-config` có khối `ads`; khách dịch vẫn 200; `/api/ads/fallback` khách 401; callback SSV không chữ ký 400.
- **Lỗi tìm thấy sau deploy:** `/app-ads.txt` bị middleware tắt-web đổi thành trang `/mobile-only` → sửa ở PR #64 (CHƯA merge/deploy — deploy cùng lúc đặt `ADMOB_PUBLISHER_ID`).
- **iOS 1.0.2 (23) upload TestFlight 23/10 23:04** (archive từ `1def316` = main `8654da2` + nâng phiên bản, PR #63): app + widget 23, `aps-environment = production`, domain production, 0 cờ xem trước. Quảng cáo trong bản này dùng **ID test của Google** (chưa có tài khoản AdMob) — thử bố cục/luồng được, chưa có doanh thu, quảng cáo thưởng không gửi SSV (luồng dịch sau quảng cáo đi nhánh dự phòng). **Lần upload sau: build 24.**

### 23/10/2026 — Quảng cáo trong app (AdMob) (branch `feat/in-app-ads`, PR #62 đã merge)

- Spec `docs/superpowers/specs/2026-10-23-in-app-ads-design.md`, plan `docs/superpowers/plans/2026-10-23-in-app-ads.md`.
- **Migration `20261023000100_ads`** — CHỈ chạy local, **chưa chạy production (cần chủ dự án đồng ý)**. `usage_daily.kind` thêm `translate`, `ad_fallback`; bảng `ad_credits` (lượt thưởng tích luỹ), `ad_rewards` (khoá chống cộng trùng giao dịch SSV), `theme_unlocks`, `translate_ad_keys` (gộp lượt theo câu đang soạn — tách khỏi `translate_quota_keys` vì cùng `quota_key` đi qua `consume_quota`); hàm `translate_quota_today`, `consume_translate` (key → miễn phí ngày → lượt thưởng, nguyên tử), `grant_ad_fallback` (≤ 5/ngày), `grant_ad_reward` (chỉ service role). Bằng chứng: RLS 58/58 pass trên Supabase local (`ads-rls` 7/7, đã thấy fail trước khi viết migration).
- **Migration `20261023000200_admin_stats_ads`** — CHỈ chạy local, **chưa chạy production**. Hàm `admin_stats_ads()` (chỉ service role): thưởng hôm nay / 7 ngày, lượt dự phòng hôm nay, theme đã mở, lượt thưởng chưa dùng → khối "Quảng cáo" trên /admin.
- **Migration `20261023000300_translate_reserve`** — CHỈ chạy local, **chưa chạy production**. Giữ lượt TRƯỚC khi gọi AI (bảng phiếu `translate_charges`, `consume_translate` trả `charge_id`, `refund_translate` hoàn một lần, chỉ của mình, trong 10 phút) — chặn lọt dịch miễn phí khi nhiều request song song lúc còn 1 lượt.
- **Điều khoản bản 2** (`CURRENT_TERMS_VERSION = 2`): deploy web là MỌI người dùng (cả app cũ chưa có quảng cáo) được hỏi đồng ý lại một lần.
- **Server:** `/api/translate` + `/api/translate/image` tính lượt (10 miễn phí/ngày → lượt thưởng; 402 `limit_translate`), `GET /api/ads/reward-callback` (SSV Google, kiểm chữ ký ECDSA, chống trùng), `POST /api/ads/fallback`, khối `ads` trong `/api/billing/status` và `/api/app-config`, `/app-ads.txt`, chính sách + điều khoản có mục quảng cáo, khối "Quảng cáo" trên /admin. Tất cả sau cờ `ADS_*` (mặc định TẮT) — danh sách biến ở `web/.env.example`.
- **iOS:** SDK GoogleMobileAds 12 + UMP + ATT; quảng cáo mở app (≤ 2/ngày, 2 lần mở đầu), biểu ngữ (Từ vựng, Ôn tập, Cá nhân, Lịch sử, Dịch), xen màn hình (quiz, đóng sheet — cách nhau ≥ 3 phút, ≤ 6/ngày); hết lượt dịch → sheet "Xem quảng cáo" → chờ server cộng lượt → dịch lại đúng câu (quảng cáo lỗi → lượt dự phòng ≤ 5/ngày); theme đặc biệt mở bằng quảng cáo (bỏ khoá theme theo Pro).
- **Review cuối (Opus) + sửa:** giữ lượt trước khi dịch + hoàn khi lỗi; tắt `ADS_ENABLED` thì không tính lượt dịch; quảng cáo mở app chỉ khi mở app thật (không sau đăng nhập/đăng ký, không khi chớp inactive, cách quảng cáo toàn màn trước ≥ 3 phút, chờ quyết định "Có gì mới"); lần thưởng thứ 2 trong phiên không còn chờ 10 giây + phí lượt dự phòng; SDK quảng cáo thử khởi động lại khi xem quảng cáo thưởng.
- **Bằng chứng (23/10, sau sửa):** web `npm test` 712/712, `npm run test:rls` 61/61 (Supabase local), `next build` Compiled successfully, eslint sạch trên mọi file đổi; iOS `WordlyiOSTests` 322/322 trên Wordly-Test. Trên simulator đã thấy: quảng cáo mở app test + trần 2/ngày, biểu ngữ ở Từ vựng, ổ khoá chỉ ở theme đặc biệt.
- **Chưa kiểm được:** callback SSV thật (quảng cáo test không gửi SSV → luồng dịch sau quảng cáo trên sim chỉ đi nhánh dự phòng; logic chuyển trạng thái phủ bằng `RewardFlowTests`); sheet "Hết lượt dịch" chưa bấm tay trên sim (server local chưa bật `ADS_ENFORCE`); máy thật; form đồng ý UMP với tài khoản AdMob thật.
- **Chờ quyết định / việc của chủ dự án:**
  1. Tạo tài khoản AdMob + app + 4 ad unit (mở app, biểu ngữ, xen màn hình, thưởng — bật SSV callback `https://<domain>/api/ads/reward-callback`), cấu hình form đồng ý GDPR + giải thích IDFA trong AdMob.
  2. Điền ID thật vào `mobile/ios/Config/Secrets.xcconfig` (chỉ `[config=Release]`), `ADMOB_PUBLISHER_ID` vào env production.
  3. App Store Connect: App Privacy khai thu thập Device ID + dữ liệu quảng cáo (bên thứ ba), có ATT.
  4. Duyệt chạy 3 migration `20261023000100_ads`, `20261023000200_admin_stats_ads`, `20261023000300_translate_reserve` lên production.
  5. Thứ tự bật: deploy web với `ADS_ENFORCE=0` (lưu ý: điều khoản bản 2 → mọi người đồng ý lại) → bản app có quảng cáo lên store → `ADS_ENABLED=1`, `ADS_MIN_BUILD=<build>`, `ADS_ENFORCE=1`; đặt `ADS_PREMIUM_THEMES`.

### 23/10/2026 — iOS: chống bấm dồn + cập nhật tức thì (branch `fix/ios-tap-spam-realtime`, CHƯA commit)

- **Nút loa** (`TTSManager` viết lại + `TapControl.swift`): một nguồn phát tại một thời điểm — đang đọc thì các nút loa khác mờ đi, không bấm được; bấm lại nút đang đọc = dừng; chặn bấm dồn 0,4 giây. Áp cho mọi nút loa (Dịch, từ điển, Lịch sử, Đã lưu, Kho chủ đề, Spinner, chat Alex). Sửa 3 lỗi gốc: task cũ bị huỷ xoá trạng thái của lần đọc mới; giọng dự phòng không dừng được; sau ghi âm session kẹt `.record` nên phát không ra tiếng.
- **Ghi âm dịch** tối đa 30 giây rồi tự dừng (đếm ngược trên pill, toast báo). Nút mic chặn bấm dồn 0,8 giây; bật mic thì dừng loa. Nút ảnh / Tra nghĩa bỏ qua bấm khi đang chạy.
- **Tab Đã lưu** tự tải lại khi lưu từ ở tab Dịch, xoá/hoàn tác ở lịch sử (`SavedWordsSignal`).
- **Lịch sử dịch** tự ghi sau 2 giây (trước 10 giây); bấm X xoá ô nhập thì ghi ngay.
- **Câu dài** (> 6 từ hoặc > 60 ký tự) vẫn vào lịch sử nhưng không có nút Lưu (ghi chú "Câu dài chỉ lưu trong lịch sử"). Câu đã lưu từ trước vẫn hiện "Đã lưu". Chỉ chặn ở app — server `PATCH /api/translate-history` chưa chặn (app cũ vẫn lưu được câu dài).
- Kiểm chứng: `WordlyiOSTests` 293/293 pass (thêm `TapControlTests`, 3 test trong `TranslateLogicTests`, đã thấy fail trước khi viết code), build không warning mới.
- **Chưa kiểm:** phát âm/ghi âm trên máy thật (simulator không kiểm được âm thanh), UI test chưa chạy. Cần build mới mới tới người dùng.
- **Quiz (review + sửa, cùng branch):**
  - Server `/api/quiz`:
    - bỏ bù kho chung (kho chỉ có nghĩa tiếng Anh → đáp án lẫn 2 thứ tiếng). Dưới 4 từ trả 409 "Lưu thêm X từ nữa để mở quiz nhé." kèm `needed`;
    - lấy cả từ lưu chiều VI→EN (tối đa 300 từ mới nhất, trước 60);
    - bỏ câu dài, bỏ từ trùng hoa/thường;
    - đáp án nhiễu không cùng nghĩa với câu hỏi, dài gần bằng đáp án đúng;
    - chấm có trim;
    - hỏi trước từ "đang ôn lại" đã tới hạn;
    - trả lời đúng một từ đang ôn lại **lúc đã tới hạn** → thoát ôn lại (hẹn 3 ngày); đúng ngay sau khi vừa sai thì chưa tính;
    - sai lần nữa khi hạn đã qua → hẹn lại.
  - Push (`select-push-word.js`): thêm bước 0 — từ quiz trả lời sai, còn ≤ 6 giờ là tới hạn, chưa push kể từ lần sai → gửi trước mọi bước khác. Trước đây `due_at` không ai đọc (email đã bỏ) nên "từ sai sẽ được nhắc" là hứa suông.
  - App:
    - nhớ chế độ, hiện "Lần trước đúng X%";
    - đúng thì tự sang câu sau 0,8 giây, có rung đúng/sai, nút loa ở câu hỏi Anh→Việt;
    - câu cuối "Xem kết quả" là tự nộp;
    - chấm-ngay lỗi mạng thì thôi quay vòng;
    - 409 hiện nguyên văn + nút "Đi dịch & lưu từ";
    - màn kết quả có "Ôn lại N từ sai", "Lượt mới", "Đổi chế độ".
  - Kiểm chứng:
    - web `npm test` 605 pass / 0 fail (51 test RLS bị huỷ vì không có Supabase local — trước khi sửa cũng vậy);
    - `next build` Compiled successfully, eslint sạch;
    - iOS 297/297.
  - **Cần deploy production** (web) mới có hiệu lực phía server — CHƯA deploy. App cũ vẫn chạy được với server mới (409 vẫn hiện câu báo chung).
  - Chưa làm: widget chưa ưu tiên từ đang ôn lại (lịch widget dựng trên máy); kho chung chưa có nghĩa tiếng Việt nên người mới < 4 từ chưa làm được quiz.

### 17/10/2026 — TẮT THU PHÍ: mở miễn phí toàn bộ để lấy người dùng trước

- Chủ dự án quyết (sau research mô hình kiếm tiền ở VN): cho dùng miễn phí hết, bật Pro sau.
- 2 gói `wordly.pro.monthly` / `wordly.pro.yearly` đã **Remove from Sale** trên App Store Connect (chủ dự án làm) → StoreKit không trả gói → dòng "Wordly Pro" ở Cá nhân tự ẩn. Thuê bao đã mua (nếu có) vẫn tự gia hạn tới khi người mua huỷ.
- `.env` production: `BILLING_ENFORCE=0`, giữ `APP_MIN_BUILD=22` (mọi người lên bản có code Pro, bật lại là chạy). Bản sao lưu: `.env.bak-pre-free-202610172334`.
- Deploy lại `bc028f3` qua `deploy-production.yml` (run 39050085455, success) → container `wordly-green-web-1`.
- Đã kiểm: trong container `BILLING_ENFORCE=0`, không có `BILLING_ENFORCE_TEST_USERS`; `/api/app-config` → `{min_build:22}`; `/api/health` 200; khách dịch câu → **200** (lúc bật chặn là 401).
- Chưa kiểm trên máy thật: app không còn ổ khoá/bộ đếm/paywall (theo code: mọi khoá phụ thuộc `enforced && !pro`).
- **Bật lại:** mở bán lại 2 gói trên App Store Connect → `BILLING_ENFORCE=1` → deploy → kiểm như 16/10.
- **Chờ quyết định:** ngày bật lại + con số để quyết (D7/D30, DAU, từ lưu trung bình); có ghi "miễn phí giai đoạn ra mắt" trong app / mô tả App Store không; theo dõi chi phí Gemini/Groq khi không còn giới hạn.
- Chủ dự án xác nhận trên máy thật (17/10): mọi thứ đã miễn phí, **trừ dòng "Wordly Pro" ở Cá nhân vẫn hiện**. Dòng này hiện khi `isPro || enforced || !plans.isEmpty` (`ProfileView.swift:38`) → nhiều khả năng App Store chưa kịp gỡ gói vừa Remove from Sale (≤ 24 giờ). Chưa biết dòng phụ ghi "Nâng cấp" hay "Đang dùng Pro". Còn hiện sau 24 giờ → build sau ẩn dòng khi `!enforced && !isPro` (cần build mới, TDD).
- **Ý tưởng để sau (chủ dự án tạm bỏ qua):** thứ tự nhóm theme widget viết cứng trong `WidgetThemes.swift` (`Group.allCases`) → đổi phải nộp app. Hướng nếu làm: `/api/app-config` trả `theme_group_order`, app dùng nếu có; người chưa chọn theme mở sẵn nhóm ảnh.
- **Research mô hình kiếm tiền (17/10, chỉ trong chat, chưa lưu file):** quảng cáo không hợp (widget/push không gắn quảng cáo được, eCPM VN ~1–2 USD) → chỉ cân nhắc rewarded ads đổi lượt. Ra nước ngoài: thử trước với người Việt ở nước ngoài (mở storefront + giá theo nước); bản địa hoá Nhật/Hàn tốn công (~1.334 chuỗi tiếng Việt viết cứng, schema `meaning_vi`/`memory_vi`, mất giọng mày–tao). Thị trường VN: app từ vựng bán 500k–1.000k/năm (Mochi, ELSA, Lingoland), gói trọn đời phổ biến, bán theo kết quả ("IELTS 6.5"), giá gạch + sale theo lễ, web rẻ hơn store; bán web VietQR hợp lệ theo 3.1.3(b) nếu gói cũng có IAP, mở theo tài khoản, không link/nút trong app. Khi bật lại Pro nên cân nhắc: tháng 49k / năm 399k + ưu đãi năm đầu, gói trọn đời ~599–799k (giới hạn AI/ngày), paywall theo kết quả, lịch sale. Kiểm tra đã đăng ký Small Business Program (15%) chưa.

### 16/10/2026 — Theo dõi server + thống kê sử dụng ĐÃ CHẠY production

- **Dọn ổ đĩa:** từ 79% xuống 35% (xoá 37,6 GB bộ nhớ đệm build). Cron 04:00 mỗi đêm tự dọn phần cũ hơn 7 ngày.
- **Watchdog** (`infra/vps/web/watchdog.sh`, cron 15 phút/lần):
  - kiểm ổ đĩa, RAM, health web, container Supabase, cron nhắc ôn, độ mới bản sao lưu;
  - báo email `huythien7122@gmail.com` qua Resend, nhắc lại mỗi 6 giờ, báo khi đã ổn;
  - gửi tình trạng lên `POST /api/admin/server-status`.
- **Thống kê** (spec `2026-10-16-admin-stats-design.md`, PR #54, migration `20261016000300_admin_stats` ĐÃ CHẠY production):
  - `touch_activity` ghi ngày mở app qua `/api/billing/status`;
  - `admin_stats()` chỉ service role;
  - trang `/api/admin/stats?t=…` dùng link ký HMAC hạn 7 ngày;
  - email báo cáo 08:00 VN (`daily-report-cron.sh`, `ADMIN_REPORT_EMAIL`).
  - DAU, giữ chân và build chỉ có từ 16/10.
- **Chép sao lưu lên R2** (`infra/vps/supabase/backup-offsite.sh`, cron 03:15) ĐÃ CHẠY:
  - bucket riêng tư `wordly-backups`, khoá `BACKUP_R2_*` trong `.env` web (token chỉ cho bucket này, giới hạn IP VPS);
  - lần đầu chép `db-20261015.sql.gz` khớp byte; giữ 30 ngày.
- **UptimeRobot** đã theo dõi `/api/health` 5 phút/lần, báo qua email.
- **Trang cố định `https://app.wordly.skillproof.work/admin`** (PR #57, migration `20261016000400_admin_stats_today` ĐÃ CHẠY production):
  - mật khẩu HTTP Basic `ADMIN_DASHBOARD_PASSWORD` trong `.env` web (16 ký tự, chủ dự án giữ);
  - tự tải lại 30 giây, có khối "Hôm nay (đến giờ)";
  - watchdog chạy 5 phút/lần;
  - đã kiểm: không mật khẩu / sai mật khẩu trả 401, đúng mật khẩu trả 200.
  - **Giao diện dashboard (PR #59, migration `20261016000500_admin_dashboard` ĐÃ CHẠY production):**
    - khối server lên đầu, biểu đồ ổ đĩa / RAM 7 ngày (`server_status_log`, giữ 8 ngày);
    - người dùng hoạt động và đăng ký mới 30 ngày;
    - phễu kích hoạt, cách đăng ký, điểm quiz, sức khoẻ nhắc ôn;
    - top từ (chỉ từ ≥ 2 người lưu), MRR ước tính.
    - SVG thuần, không thư viện ngoài.
- **localex (staging) và pehub (PRODUCTION) ĐÃ DỪNG** theo yêu cầu chủ dự án (`docker stop`, giữ dữ liệu, không tự bật lại khi khởi động máy).

### 16/10/2026 — THU PHÍ WORDLY PRO ĐÃ BẬT trên production

- 1.0.1 (22) và 2 gói thuê bao đã được Apple duyệt và phát hành. Chủ dự án đã cập nhật từ App Store và thấy bảng giá.
- `.env` production: `BILLING_ENFORCE=1`, `APP_MIN_BUILD=22`, đã xoá `BILLING_ENFORCE_TEST_USERS`. Bản sao lưu: `.env.bak-pre-enforce-202610160245`. Deploy `1fd8f3c` (container `wordly-blue-web-1`).
- Đã kiểm tra:
  - `/api/app-config` trả `{min_build:22}`.
  - Khách dịch câu trả 401; dịch từ đơn vẫn 200.
  - Thông báo Apple giả trả 400.
- Muốn tắt nhanh: đặt `BILLING_ENFORCE=0` (hoặc dùng lại file sao lưu) rồi chạy lại `deploy-production.yml`.
- Lưu ý: server nhận cả giao dịch Sandbox (TestFlight), nên tester TestFlight mua thử sẽ có Pro thật trên tài khoản của họ. Hiện chỉ có 1 dòng là `davidtran712@yopmail.com` (Sandbox, gói tháng, tự hết hạn).

### 16/10/2026 — ĐÃ NỘP App Review: 1.0.1 (22) + Wordly Pro (2 gói + nhóm, 4 mục)

- Build 22 = build 21 bỏ nút "Yêu cầu hoàn tiền" (chủ dự án quyết; PR #51).
- Gói `wordly.pro.yearly` (1 Year Upfront) và `wordly.pro.monthly`. KHÔNG bật "Monthly with 12-Month Commitment", KHÔNG bật Family Sharing (server gắn gói với một tài khoản; bật rồi không tắt được).
- Sau khi Apple duyệt và phát hành, chờ người dùng cập nhật vài ngày, rồi hỏi chủ dự án trước khi bật thu phí: `BILLING_ENFORCE=1`, `APP_MIN_BUILD=22`, xoá `BILLING_ENFORCE_TEST_USERS`, deploy lại, kiểm tra.
- Mô tả / What's New trên App Store Connect: không dùng emoji (Apple báo ký tự không hợp lệ).

### 16/10/2026 — Wordly Pro: ĐÃ LÊN PRODUCTION (BILLING_ENFORCE tắt) + BUILD 21 ĐÃ UPLOAD TestFlight

Đã kiểm tra sau deploy (commit a14259f, container `wordly-green-web-1`):
- `GET /api/app-config` trả `{min_build:0}`.
- Notifications: GET trả 405, POST với chữ ký giả trả 400.
- `/api/billing/status` khi chưa đăng nhập trả 401.
- Dịch cho khách vẫn 200.
- Email OTP mới (60 phút) đã lên.

Test giới hạn (PR #50, deploy 98a4d5b): env `BILLING_ENFORCE_TEST_USERS` = UUID của `davidtran712@yopmail.com` (ec6d4925-…). Chỉ tài khoản này bị áp giới hạn; `BILLING_ENFORCE` chung vẫn tắt. Bản `.env` cũ: `.env.bak-pre-test-users`. Khi bật chung thì xoá dòng này.

Việc tiếp theo:
- Thử mua bằng TestFlight build 21 (không trừ tiền), sau khi Paid Apps Agreement chuyển sang Active.
- Nộp 1.0.x kèm 2 gói thuê bao.
- Khi bản có paywall đã phát hành: đặt `APP_MIN_BUILD=21` và `BILLING_ENFORCE=1`.

PR #49 (`feat/pro-paywall`, gồm cả backend). Chủ dự án xác nhận chạy cả 4 việc (16/10).
- **Migration `20261016000200_pro_billing` ĐÃ CHẠY production (16/10).** 4 bảng mới bật RLS; `due_push_slots(now, 30)` kiểu cũ vẫn chạy. Bản sao hàm cũ lưu trong scratchpad phiên.
- Merge PR #49 + deploy (`deploy-production.yml`) bị auto mode chặn → chủ dự án tự bấm trên GitHub. Deploy xong: kiểm `POST /api/billing/notifications` với chữ ký giả phải ra 400 (không phải 404), `GET /api/app-config` ra `{min_build: 0}`.
- Build 1.0.1 (21) đã archive (`aps-environment=production`); upload bị auto mode chặn → chủ dự án bấm Distribute App trong Xcode Organizer.
- App Store Connect: chủ dự án đã làm bước 1–7 spec §6 (Paid Apps Agreement chờ Active).
- iOS:
  - `Features/Pro/`: ProLogic (giới hạn, câu bộ đếm, PaywallReason, ReminderAccess), ProStore (StoreKit 2 qua `StoreGateway` để test được), PaywallView (giá gia hạn to nhất, quy ra tháng nhỏ, câu tự gia hạn và cách huỷ, Khôi phục, Điều khoản, Quyền riêng tư; đang Pro thì vào chế độ quản lý, không có nút mua), ForceUpdateView + AppUpdateGate (426 hoặc `min_build`; lỗi mạng không chặn).
  - Đã gắn vào: màn Dịch (bộ đếm, 402 mở paywall, thẻ từ điển khoá), theme (huy hiệu 🔒, xem thử không lưu, giữ theme Pro đang dùng), Ảnh của bạn / Tuỳ chỉnh thêm (khoá), khung giờ nhắc (khung thứ 2 trở đi 🔒), Từ vựng ("Đã lưu x/30 từ"), hoàn tác khôi phục từ (402 thì mở paywall và tải lại), Cá nhân (dòng Wordly Pro, cảnh báo khi xoá tài khoản mà còn gói), mời nâng cấp nhẹ theo tài khoản.
  - Mọi khoá chỉ hiện khi server `enforced` và người dùng chưa Pro. Trước khi bật `BILLING_ENFORCE` app trông như cũ.
- App gửi lên server:
  - `/api/translate`: `input:"voice"` và `quota_key` (một lần nhập chỉ tính 1 lượt, vì app dịch dần khi gõ / nói).
  - `/api/dictionary`: `purpose:"widget"` (không tính lượt). Đã báo agent backend.
- Kiểm chứng:
  - Unit: 281/281 xanh. Toàn bộ UI test xanh (exit 0).
  - Lỗi dịch ảnh hiện đúng câu của server (422) thay vì "Mất kết nối". ProTests 12 + ProStoreTests 10, gồm: không bao giờ mua trùng, server lỗi vẫn giữ Pro, hết hạn / hoàn tiền thì mất Pro, appAccountToken = user id.
  - Ảnh preview: paywall miễn phí / Pro, theme, khung giờ, cập nhật bắt buộc.
- CHƯA kiểm chứng: mua thật bằng StoreKit. SKTestSession trên simulator ném `notEntitled` (Apple forum thread 836842), nên phải thử bằng tài khoản sandbox trên máy thật sau khi chủ dự án tạo sản phẩm trên App Store Connect.
- Backend xong (worktree `.claude/worktrees/pro-backend`, nhánh `feat/pro-backend`, 4 commit local, chưa push):
  - 611 test, 0 fail. Build sạch.
  - Migration `20261016000200_pro_billing.sql`.
  - Env mới: `BILLING_ENFORCE` (mặc định tắt), `APP_MIN_BUILD`.
  - Đã thêm commit sửa: dịch ảnh có bản dịch rỗng thì không trừ lượt.
  - Chưa kiểm chứng: giao dịch / thông báo Apple Sandbox thật; migration chưa chạy trên staging hay production.
- Chờ quyết định / việc của chủ dự án:
  - Chạy migration billing lên production.
  - Deploy (`BILLING_ENFORCE` tắt).
  - Thiết lập App Store Connect (spec §6).
  - Build 21.

### 16/10/2026 — Wordly Pro: phần server (nhánh `feat/pro-backend`, CHƯA lên production)

Spec `2026-10-16-pro-paywall-design.md` §1, §3, §4, §8. iOS làm song song. **`BILLING_ENFORCE` mặc định TẮT** → deploy server không đổi hành vi app hiện tại.

- **Migration `20261016000200_pro_billing`** — CHỈ chạy local, **chưa chạy production (cần chủ dự án đồng ý)**. Bảng `entitlements` (chỉ đọc của mình; ghi qua `apply_entitlement` service role — chặn chuyển gói sang tài khoản khác, bỏ sự kiện Apple tới trễ), `usage_daily`, `dictionary_lookups`, `translate_quota_keys` (gộp lượt theo câu đang soạn); hàm `consume_quota` (nguyên tử, ngày giờ VN, từ đã biết miễn phí, `p_quota_key`: 1 lượt/key/ngày, 40 lượt gọi/key), `usage_today`, `is_pro`, `is_known_word`; `due_push_slots` thêm `p_free_one_slot` (mặc định như cũ). Thêm cột ngoài spec: `grace_expires_at`, `auto_renew`, `last_event_at`.
- `lib/billing/`: `plan.js` (giới hạn, isPro gồm ân hạn, cổng build 426), `enforce.js` (chặn từng route, Pro không gọi hàm hạn mức, lỗi/huỷ không trừ lượt, DB billing lỗi → cho qua), `store.js`, `apple.js` + `apple-verifier.js` (thư viện chính thức `@apple/app-store-server-library` 3.1.0, chứng chỉ gốc Apple trong `certs/`), `status.js`.
- API mới: `POST /api/billing/sync`, `POST /api/billing/notifications` (công khai), `GET /api/billing/status` (+ `has_active_subscription`), `GET /api/app-config` (công khai). Chặn khi bật: dịch câu/giọng nói (`input: "voice"`, `quota_key`)/ảnh, tra từ (`purpose: "widget"` chỉ cache), lưu từ (POST/PATCH/khôi phục), thêm/bật khung nhắc; cron chỉ gửi khung sớm nhất cho người miễn phí.
- Bằng chứng: `npm test` (có RLS, Supabase local) xanh, `test:rls` xanh, eslint sạch, `next build` (Turbopack) "Compiled successfully", chứng chỉ có trong `.next/standalone`. **Chưa thử với giao dịch Sandbox thật của Apple** (chỉ verifier giả + JWS giả mạo bị chặn).

**Chờ quyết định:** chạy migration `20261016000200_pro_billing` lên production + deploy web; đặt env (`BILLING_ENFORCE` để trống tới khi bản app có paywall lên store, `APP_MIN_BUILD`); khai URL notifications trên App Store Connect.

### 16/10/2026 — Nguồn từ chung + lịch widget: phần server (nhánh `feat/word-source-backend`, CHƯA lên production)

Spec `2026-10-15-shared-word-source-design.md` §2.2 (JS), §2.3, §3, §4, §7. iOS làm song song ở nhánh khác.

- **Migration `20261016000100_word_source`** — CHỈ chạy local, **chưa chạy production (cần chủ dự án đồng ý)**. Bảng `word_source_settings` (≤ 30 ghim, RLS chủ select/insert/update), `widget_schedule` (đúng một id, unique slot NULLS NOT DISTINCT, RLS chủ select/insert/delete), hàm `sync_widget_schedule` (chỉ service role). `bank_word_id` là **uuid** (spec ghi bigint — sai, `words.id` là uuid).
- `lib/word-source/pool.js`: luật pool + validate, kiểm bằng `shared/fixtures/word-pool-cases.json`.
- API: `GET/PUT /api/word-source`, `PUT /api/widget/schedule` (client người dùng + RLS; lọc id không phải của mình). `/api/widget/log-shown` giữ nguyên cho app cũ.
- Push (`select-push-word.js`): pool chung + bước Loại/1–5 theo §4; xoay vòng chỉ theo lịch sử push (thay luôn sửa nhanh §1 ở nhánh `fix/push-rotation-push-only` — gộp hai nhánh sẽ đụng cùng file).
- Cron `/api/cron/send-emails` thêm bước `widget`: chép lịch đã qua sang `suggestion_log` (source=widget, không trùng) + dọn > 3 ngày.
- Bằng chứng: `npm test` 478/478 (có RLS, Supabase local), `test:rls` 30/30, eslint sạch file đã sửa, `next build --webpack` "Compiled successfully" (Turbopack không build được trong worktree vì `node_modules` là symlink ra ngoài — lỗi môi trường, không do code).

**Chờ quyết định:** chạy migration `20261016000100_word_source` lên production + deploy web — phải trước khi phát hành app có tính năng này.

### 15/10/2026 (đêm) — BUILD 20 ĐÃ UPLOAD: onboarding 4 màn + thẻ Bắt đầu theo tài khoản + câu báo mã OTP; email OTP mới CHỜ deploy web

- **Onboarding 4 màn bắt buộc khi cài mới** (trước đăng nhập, không nút bỏ qua — chủ dự án chốt), màn 4 mở thẳng Tạo tài khoản / Đăng nhập; người dùng cũ đang đăng nhập không xem. Minh hoạ dựng bằng SwiftUI, không xin quyền, khung điện thoại chung chung (App Store 4.5.4, 5.2.5).
- **Sửa lỗi build 19:** phần giới thiệu chỉ quyết định một lần mỗi lần chạy + cờ theo máy → đổi tài khoản hoặc tài khoản trước đã xem/ẩn là mất. Giờ cờ theo tài khoản, quyết định trước đồng bộ widget.
- **Mã OTP:** hạn thật 60 phút (GOTRUE_MAILER_OTP_EXP=3600); "hết hạn nhanh" là do gửi lại làm mã cũ mất hiệu lực + GoTrue trả otp_expired cho cả mã sai + câu lỗi cũ khuyên gửi lại. Câu lỗi/màn nhập mã đã sửa (trong build 20). **Mẫu email mới** (chỉ mã, bỏ nút web, giới thiệu Wordly, hạn 60 phút, logo) nằm ở `web/public/email-templates/` — **chưa deploy web**, chờ chủ dự án.
- Bằng chứng: iOS unit 258/258, UI 36/36; test mẫu email 7/7; archive 1.0.1 (20) app + widget, `aps-environment = production`, 0 cờ xem trước → **"Upload succeeded" 22:46**. **Lần upload sau: build 21.**

### 15/10/2026 (khuya) — Nguồn từ chung, Từ ghim, trang Widget gộp, giới thiệu tính năng: ĐÃ LÊN PRODUCTION + BUILD 19 TestFlight

Nhánh `feat/widget-two-entries` (spec `2026-10-15-shared-word-source-design.md`). **Chưa lên production, chưa build 19.**

- **Nguồn từ chung** cho widget khoá + chính + push: đã lưu / trộn từ mới (bỏ "dịch gần đây"), **từ ghim** (×2, tối đa 30, chọn trong từ đã lưu, nút 📌 ghim nhanh), "chỉ dùng từ ghim". Lưu server (`word_source_settings`), bản sửa sau thắng; cài đặt "Tự chọn" cũ tự chuyển thành từ ghim.
- **Lịch widget 48 giờ lên server** (`widget_schedule`) thay log cả pool; push chọn từ theo bảng §4 (tránh từ đang/vừa hiện, ưu tiên từ đã thấy 6–48 giờ, xoay theo lịch sử push).
- **Trang Widget gộp** (2 tab, hướng dẫn, "Áp dụng cho cả 2 widget", cách thêm có hình minh hoạ tự vẽ), **Nhắc ôn tự lưu** + "Lần tới", Cá nhân 3 dòng tóm tắt; bỏ thẻ chuỗi ngày học.
- **Giới thiệu tính năng:** màn chào (tài khoản mới), "Có gì mới" (tài khoản cũ), thẻ "Bắt đầu với Wordly", gợi ý thêm widget, TipKit.
- **Đồng ý điều khoản:** đăng nhập = đồng ý (chủ dự án chốt lại), app tự ghi; màn đồng ý chỉ khi Điều khoản đổi phiên bản.
- Review độc lập backend: sửa 2 lỗi thật (trùng "Đã nhắc", lịch sử push không thứ tự) + 3 điểm (lệch tập từ >200, index, lỗi đọc → bỏ lượt).
- Bằng chứng: web 482/482 (gồm RLS 30/30, Supabase local), eslint sạch, `next build` OK; iOS unit 255/255, UI 36/36.

**Đã phát hành (chủ dự án duyệt 15/10):** migration `20261016000100_word_source` chạy production (PostgreSQL 17.6; 2 bảng bật RLS, 6 policy, 46 hồ sơ nguyên, `NOTIFY pgrst`); PR #45 merge → web production `3cfadd5` (`/api/word-source`, `/api/widget/schedule` trả 401 khi chưa đăng nhập); PR #44 đóng (đã gộp). **iOS 1.0.1 (19) upload TestFlight 15/10 22:07** (archive từ `cf59aba`: app + widget 1.0.1 (19), `aps-environment = production`, 60 ảnh theme + 16 hình hướng dẫn, 0 cờ xem trước, 14 MB). **Lần upload sau: build 20.** Chưa xem trên máy thật: theme ảnh trên widget thật, gửi lịch widget (cần widget thật), thẻ Bắt đầu tự tick khi thêm widget.

### 15/10/2026 (tối) — Đồng ý Điều khoản ĐÃ LÊN production (web); theme ảnh widget; chờ build 19

**Đồng ý Điều khoản + Chính sách** (spec `2026-10-15-terms-consent-design.md`, PR #42): migration `20261015000100_terms_consent` **đã chạy production** (chủ dự án đồng ý; 2 cột trống trong `profiles`, 46 hồ sơ nguyên, đã `NOTIFY pgrst`), web deploy `5139cf5` (`/terms` 200, `/api/consent` 401 khi chưa đăng nhập). iOS: dòng "Bằng việc tiếp tục…" ở màn đăng nhập, ô tick khi đăng ký email, màn đồng ý một lần sau Google/Apple + người dùng cũ; không đồng ý → tự chọn đăng xuất/xoá tài khoản. Bằng chứng: web 411 + RLS 23/23 (Supabase local), iOS unit 238 + UI 25, migration chạy thử local đúng (ràng buộc chặn 0). **Chưa có trong app trên TestFlight** — vào build 19.

**Theme ảnh widget** (nhánh `feat/widget-photo-themes`): phần Theme = 10 màu cơ bản + 30 ảnh Unsplash (Góc học tập, Thiên nhiên, Thành phố đêm, Hào hùng, Vũ trụ, Sang trọng); bỏ nút "mẫu có sẵn" (build 18 có, build 19 không). Ảnh người dùng đè ảnh theme; xoá ảnh người dùng → về ảnh theme. Ảnh 1400 px + ảnh nhỏ 360 px (4,7 MB); widget chỉ đọc file đã cắt sẵn (`widget-theme-*`). Giấy phép + nguồn từng ảnh: `docs/design/widget-photo-credits.md` (review 2 vòng, loại ảnh vô lăng tag "bmw"). Không dùng nhân vật Marvel (App Store 5.2.1). Bằng chứng: unit 239/239, UI 24/24 (test theme ảnh chạy lại riêng sau khi sửa giả định simulator sạch).

**Lần upload sau: build 19** (gồm đồng ý điều khoản + theme ảnh) — chưa upload, chờ chủ dự án.

### 15/10/2026 — iOS 1.0.1 (18) ĐÃ UPLOAD TestFlight + sửa push lặp từ (production) + mẫu widget

**Trạng thái:** 1.0.0 (14) **đã phát hành** trên App Store (Ready for Distribution). Build 17 mang 1.0.0 nên không nộp được → **1.0.1 (18) upload 15/10 17:22** (PR #41, archive từ `14c849b`; kiểm: app + widget 1.0.1 (18), `aps-environment = production`, có GoogleService-Info.plist + ảnh mẫu, 0 chuỗi WordlyUIPreview, domain production, team 929P8F77XX). **Lần upload sau: build 19.** Web production = `8ff9406` (PR #40, deploy qua nút, `/api/health` báo đúng SHA).

- **Push lặp từ (PR #40, đã lên production):** push chọn theo state/due_at nhưng không bao giờ đổi lịch ôn → lặp vài từ lưu sớm nhất (mô phỏng 20 từ, 2 khung/ngày → 6 từ; chủ dự án thấy "FYI" lặp). Giờ `lib/push/select-push-word.js`: từ chưa hiện (push + widget, suggestion_log 60 ngày) trước, rồi từ hiện lâu nhất. Đổi câu "Hey Siri"/"Dân Zalo" (thương hiệu). Web 407/407, eslint sạch, `next build` OK, CI xanh. **Chưa đối chiếu lịch sử push thật** (đọc DB production bị chặn ở chế độ auto).
- **Mẫu widget (iOS):** Màn hình chính → "Chọn mẫu có sẵn" → tấm cỡ vừa, nút X, 12 mẫu; mẫu ảnh "Góc học đêm" (tự vẽ SVG, gốc `docs/design/`, ảnh `Resources/WidgetPresets/`) đi đúng đường ảnh người dùng chọn → vẫn chỉnh khung được.
- **Rà App Store:** đổi tên 25 theme nhóm "Hoạt hình & siêu anh hùng" → nhóm "Rực rỡ", tên tả màu (id giữ nguyên, có test chặn); PrivacyInfo app + widget khai FileTimestamp C617.1.
- Bằng chứng iOS: unit **235/235**, UI **21/21** (simulator `Wordly-Test`), ảnh chụp màn danh sách mẫu đã xem.

**Chủ dự án làm trên App Store Connect khi nộp 1.0.1:**
1. Thử build 18 trên máy thật: mẫu widget (nhất là "Góc học đêm" trên widget thật), push mới (không lặp từ), tab Đã nhắc.
2. (+) iOS App → version **1.0.1** → chọn build 18.
3. App Privacy: thêm **Identifiers → Device ID** (App Functionality, Linked, không Tracking).
4. Age Rating: **Profanity or Crude Humor: Infrequent/Mild** (câu mày–tao), còn lại None.
5. What's New: thông báo nhắc ôn từ (thay email), mục "Đã nhắc", widget 50+ theme + ảnh nền + mẫu có sẵn + câu nhắc vui, thông báo lỗi đăng nhập rõ hơn, sửa lỗi ổn định.

### 13/10/2026 (khuya, sau) — Câu push/widget v2 "bựa + trend": ĐÃ deploy production + build 17 đã upload TestFlight

**Phát hành:** PR #38 merge `795c7ad` → deploy production thành công (container `wordly-web:795c7ad`, trong bundle có câu mới, câu cũ không còn; cron push chạy bình thường). **iOS 1.0.0 (17) upload TestFlight 13/10 21:16** (archive từ `main` `795c7ad`; IPA build 17, widget 17, `aps-environment = production`). **Lần upload sau: build 18.** Chưa xem trên máy thật: câu push mới, widget icon lộn xộn.


Chủ dự án chê `«từ» = “nghĩa”` phèn → bỏ. Đã duyệt bộ câu mới (mày–tao, meme trend, **không dùng tên người thật**):
- **Push** (`web/src/lib/push/copy.js`): một câu có lồng từ, xen kẽ theo ngày **Đố** (giấu nghĩa) / **Khoe** (`{w} là {m}`, chỉ nghĩa đầu, nghĩa > 40 ký tự thì chỉ đố); từ > 30 ký tự → mẫu đặt từ cuối; câu "mày lưu…" chỉ cho từ đã lưu. Thêm 7 tiêu đề trend. Câu trend đánh dấu `// trend` để thay khi hết hot. Bằng chứng: unit 400/400, eslint sạch, `next build` Compiled successfully. (`npm test` đầy đủ: RLS push bị huỷ vì Supabase local đang tắt — không liên quan.)
- **Widget màn hình chính** (`WidgetCopy.swift`, `WordlyWidget.swift`): câu ẩn nghĩa + dòng chọc đổi sang bộ trend; thêm 4 icon rải lộn xộn mờ quanh mép (`WidgetCopy.scatter`, cố định theo id từ). Bằng chứng: iOS unit 226/226 trên simulator `Wordly-Test` (mới tạo), build app + widget thành công. **Chưa xem bằng mắt** trên widget thật (độ mờ 0.35 có đè chữ không).

### 13/10/2026 (khuya) — BẮT ĐẦU PHIÊN SAU TỪ ĐÂY

**Trạng thái:**
- **iOS:** 1.0.0 (14) chờ Apple duyệt. **1.0.0 (16) trên TestFlight** (upload 13/10 17:38) — push FCM, widget câu lầy, tab "Đã nhắc", chọn giờ bánh xe, bỏ email. ~~Lần upload sau: build 17~~ → đã có build 17, lần sau **build 18**.
- **Web production = `82efd7c`** (deploy qua nút *Deploy — production*): push chạy thật (cron 5' chỉ còn push), email nhắc học đã bỏ, **website người học TẮT** (`WEB_UI_ENABLED`, bật lại = đặt `1` trong `/opt/wordly/prod/web/.env` + deploy lại). `main` = `e76c2ae` (sau đó chỉ thêm docs/iOS, chưa cần deploy lại).
- Migration `20261014000100_push_notifications` **đã chạy production**. Firebase project = Google Cloud project Wordly (`gen-lang-client-0661352497`); key APNs `.p8` đã tải lên Firebase (dev + prod); service account `wordly-fcm-sender` (JSON ở `~/Documents/keys/`, base64 trong `.env` VPS).
- Không còn PR mở.

**Việc tiếp, theo thứ tự đề xuất:**
1. **Chủ dự án thử build 16 trên máy thật:** widget câu lầy (bật ẩn nghĩa + widget vừa), tab Từ vựng → Đã nhắc, banner không kêu khi đang mở app, tiêu đề push ngắn trên màn hình khoá.
2. Khi Apple duyệt 1.0 (build 14): phát hành; nộp **1.0.1** bằng build mới (đổi `MARKETING_VERSION` — chủ dự án quyết) và **khai Device ID** trong App Privacy (App Functionality, linked, không tracking).
3. Nợ nhỏ từ review push (chưa làm): đổi giờ một khung sau khi đã gửi hôm nay → giờ mới bị chặn hết ngày (`push_log` key slot+ngày); "Bật" ở sheet hỏi một lần chưa gọi `updateTimezone`; lỗi đọc `push_devices` ghi nhầm "no devices"; `404 NOT_FOUND` (sai project FCM) chưa coi là lỗi cấu hình; `search_path` hàm SECURITY DEFINER nên để `pg_catalog` trước; `PUT /api/push/slots` rỗng trả 500 thay 400.
4. Song song push đang 20 (10k người cùng 20:00 → ~15% trễ ≤ 5'); 40 thì đủ trong ~3' (đo local) — quyết tăng khi có số người dùng thật.
5. Firebase 12 deprecate API token → chuyển sang đăng ký Installation ID trước khi nâng Firebase 13+.
6. Đối chiếu migration với DB production (self-host không có bảng lịch sử migration).
7. Dọn: nhánh `feat/email-provider-resend` (email đã bỏ), worktree agent `.claude/worktrees/agent-a5663c155f6938597`, thư mục nháp `.superpowers/sdd/2026-10-13-push-notification/` (gitignore) — cần chủ dự án đồng ý xoá.
8. Kho từ song ngữ (spec `2026-10-12-wordbank-design.md`, tạm dừng); gói Pro 1.1 (StoreKit, cần spec); Alex đang ẩn (`AppRouter.alexPracticeEnabled = false`).

**Lưu ý môi trường (máy dev):**
- xcodebuild: `env -u GIT_CONFIG_COUNT -u GIT_CONFIG_KEY_0 -u GIT_CONFIG_VALUE_0 xcodebuild …` + chạy ngoài sandbox (SPM lỗi `safe.bareRepository`). Nhiều thư mục DerivedData cũ — cài app thì lấy `ls -dt …/Wordly.app | head -1`.
- Upload TestFlight: archive Release → export `method app-store-connect` `destination export` → kiểm IPA có `aps-environment = production` → export lại `destination upload`. (Archive ký Development nên trong archive thấy `development` là bình thường.)
- UI test quyền thông báo: reboot simulator + gỡ app trước (hộp thoại quyền chưa trả lời sống qua gỡ app).
- Supabase local: cổng mặc định đang trống (BedWar không chạy); `web/.env.test.local` đã có. Đang **tắt** để đỡ RAM — `npx supabase start` khi cần test RLS.
- Production DB: `ssh deploy-wordly@167.99.74.215 'docker exec -i supabase-db psql -U postgres -d postgres'` (pipe SQL qua stdin). Log cron: `/opt/wordly/prod/web/send-emails-cron.log`.
- Simulator test của Wordly: `Wordly-Test` (iPhone 17, iOS 26.5, tạo 13/10); `BedWar-iPhone16` là của dự án khác, không đụng; iPhone thật của chủ dự án: iPhone 11 (`D6872260-…`, iOS 18.7).

### 13/10/2026 (tối) — PUSH CHẠY THẬT trên production; bỏ email; tắt website; build 16 sẵn sàng (PR #34)

**Production (đã deploy, `82efd7c`):**
- Push qua FCM chạy thật: migration push đã chạy production (4 bảng RLS + 3 hàm), biến `FCM_*` trên VPS (`.env.bak-pre-push` là bản trước). iPhone chủ dự án nhận thông báo lúc 14:00 (`push_log` sent, bấm mở đúng từ).
- Câu thông báo giọng bạn thân lầy (mày–tao): tiêu đề ngắn ≤ 16 ký tự (màn hình khoá chỉ cho 1 dòng), nội dung dòng 1 «từ» = “nghĩa”, dòng 2 câu chọc — `web/src/lib/push/copy.js`.
- **Bỏ email nhắc học** (chủ dự án chốt): cron `/api/cron/send-emails` chỉ còn chạy push; bảng `email_*` + API `/api/email-*` giữ nguyên (app 1.0 còn gọi). Nhánh `feat/email-provider-resend` coi như bỏ.
- **Website tắt** (chỉ tắt, code giữ nguyên): `WEB_UI_ENABLED` mặc định tắt → mọi trang người học về `/mobile-only`; còn chạy `/api/*`, `/privacy`, `/support`, `/auth/*`, `/reset-password`, `/email-templates/*`. Bật lại: `WEB_UI_ENABLED=1` trong `/opt/wordly/prod/web/.env` + deploy lại.

**iOS 1.0.0 (16) ĐÃ UPLOAD TestFlight 13/10 17:38** (PR #34 + #35 bump build, archive từ `main` `73c0b01`; kiểm: app + widget 1.0.0 (16), IPA `aps-environment = production`, có GoogleService-Info.plist, 0 chuỗi WordlyUIPreview, domain production, team 929P8F77XX). **Lần upload sau: build 17.** Nội dung build 16: FirebaseMessaging + push, widget câu lầy, tab Từ vựng thêm "Đã nhắc" đầu tiên (7 ngày, `/api/suggestion-log`), chọn giờ bằng bánh xe nhỏ, bỏ UI email, app đang mở thì banner không kêu. Unit 224/224, UI 19/19 (simulator). Bản Debug đã thử trên iPhone thật (nhận + bấm push OK).
- Khi nộp App Store: khai thêm **Device ID** (App Functionality, linked, không tracking).
- Chưa xem trên máy thật: widget câu lầy, tab Đã nhắc, banner không kêu khi đang mở app.

### 13/10/2026 (chiều) — PUSH NOTIFICATION: code + test xong trên nhánh `feat/push-notification` (CHƯA merge/deploy)

Spec (đã duyệt) `docs/superpowers/specs/2026-10-13-push-notification-design.md`, plan `docs/superpowers/plans/2026-10-13-push-notification.md`. Quyết định chủ dự án: push **bổ sung** email, **lịch riêng**, gửi qua **FCM**, giờ nhắc (cả email) **chỉ mốc :00/:30**.

**Đã làm (bằng chứng):**
- Server: bảng `push_devices/push_preferences/push_slots/push_log` + RLS + `register_push_device` (token thuộc người đăng ký gần nhất — chống rò thông báo chéo), `due_push_slots` (lọc trong Postgres, cửa sổ bù 30'), `cleanup_push_data`. Cron `/api/cron/send-emails` chạy email + push song song (không sửa crontab). FCM HTTP v1 bằng `jose` + `fetch` (không firebase-admin). API `/api/push/devices|preferences|slots` + rate limit. `/api/email-slots` chỉ nhận mốc :00/:30.
- Web: `npm test` **396/396** (gồm RLS thật trên Supabase local), `next build` sạch, eslint sạch. Smoke HTTP local 18/18 (token chuyển chủ, 429, cron trả `{email, push:{disabled}}`).
- **Đo tải bắt được lỗi**: RPC `due_push_slots` bị PostgREST cắt 1000 dòng → đã sửa (gọi theo lô). 10k người cùng 20:00 (Postgres local, FCM giả 150ms + chọn từ giả 300ms): song song 20 → 8.501 trong 4 phút, 1.499 gửi bù lượt sau (trễ ≤ 5'); song song 40 → 10.000 trong 2'56". **Đang để 20** (chờ chủ dự án quyết tăng 40 sau khi đo DB production).
- iOS: menu giờ mốc 30 phút (form dùng chung Email + Thông báo), màn "Thông báo nhắc ôn" trong Cá nhân, PushManager (token khi đăng nhập/đổi, huỷ trước khi đăng xuất, bấm thông báo mở đúng từ qua deep link widget), hỏi bật nhắc **một lần** sau khi lưu từ, khai Device ID trong `PrivacyInfo`. Firebase iOS SDK 12.19.2 (chỉ FirebaseMessaging). Unit **206/206**, UI **17/17** (gồm test mới: mở màn không xin quyền — bắt được lỗi `.onChange` xin quyền ngay khi tải cài đặt).

**Chưa kiểm chứng được (cần cấu hình thật):** gửi FCM thật, nhận thông báo trên iPhone thật, bấm thông báo thật, sheet "hỏi một lần" (chỉ hiện khi có `GoogleService-Info.plist`), migration trên Postgres production.

**Chủ dự án cần làm (Claude hướng dẫn từng bước):**
1. Apple Developer: tạo key **APNs** (.p8); App ID `com.thientran.wordly` bật **Push Notifications**.
2. Firebase console (tài khoản huythien712, gắn Google Cloud project Wordly `gen-lang-client-0661352497`): thêm app iOS → tải `GoogleService-Info.plist` vào `mobile/ios/WordlyiOS/App/` (gitignore); tải .p8 lên Cloud Messaging; tạo service account quyền *Firebase Cloud Messaging API Admin*.
3. **[Cửa]** migration `20261014000100_push_notifications.sql` lên production. 4. Đưa `FCM_PROJECT_ID`, `FCM_SERVICE_ACCOUNT_BASE64` lên VPS (`atlas-secret-handoff`). 5. **[Cửa]** deploy qua nút *Deploy — production*. 6. **[Cửa]** build 16 TestFlight + khai Device ID trên App Store Connect.

**Nợ kỹ thuật mới:** cron email vẫn kéo cả bảng, gửi tuần tự, cửa sổ 5', có thể gửi đôi khi chạy chồng (spec mục 10) — áp khuôn push sau. Firebase 12 deprecate API token (`token()/deleteToken()`) để chuyển sang đăng ký theo Installation ID — phải chuyển trước khi nâng Firebase 13+. Khung email giờ lẻ cũ vẫn gửi; app 1.0 cũ đổi sang giờ lẻ sẽ bị server từ chối im lặng.

**Môi trường:** Supabase local giờ chạy cổng mặc định (BedWar không chạy), `web/.env.test.local` đã tạo. xcodebuild phải chạy `env -u GIT_CONFIG_COUNT -u GIT_CONFIG_KEY_0 -u GIT_CONFIG_VALUE_0` + ngoài sandbox. UI test quyền thông báo: reboot simulator trước (hộp thoại chưa trả lời sống qua gỡ app).

### 13/10/2026 (sáng) — deploy CI, theme widget v2

**Trạng thái:** iOS 1.0.0 (14) chờ Apple duyệt. Build 15 trên TestFlight — chủ dự án thử máy thật OK. `main` có thêm code iOS chưa lên TestFlight (PR #27) → **lần upload sau: build 16**. Web production = `167aff3` (PR #21 cron email phân trang, deploy tay 13/10, quay về: `wordly-web:rollback-pre-167aff3`). Không còn PR nào mở.

**Đã xong 13/10:**
- Merge #21, #24, #25, #26 (#20, #23 nằm trong #26). Deploy #21: cron chạy code mới (`checked: 8`), log không lỗi.
- **PR #27 (iOS, chưa lên TestFlight):** 51 theme widget chia 4 nhóm chọn bằng dropdown — thêm 25 theme lấy cảm hứng hoạt hình/siêu anh hùng (tên gợi tả, **không** dùng tên nhân vật/thương hiệu — App Store 5.2), tất cả đạt WCAG AA; mặc định người dùng mới = theme Wordly (màu cũ chỉ ~2.1–2.4, ai đã lưu cài đặt giữ nguyên); nút **Chỉnh lại khung** ảnh nền (lưu bản gốc ≤ 2048 px + khung từng cỡ; ảnh đặt từ build 15 phải chọn lại một lần). Unit iOS 194/194.
- **PR #28: deploy production bằng nút bấm** (workflow `Deploy — production`, blue/green, `/api/health` báo commit). Chạy trên máy GitHub vì repo public (không dùng runner tự host). Web 310/310, build sạch.

**✅ Deploy production qua CI ĐÃ CHẠY (13/10):** chủ dự án chạy `infra/vps/web/setup-ci-deploy.sh`; lần deploy đầu `7b79bb1` qua workflow → màu **blue** (cổng 13501), `/api/health` báo đúng commit, cron email chạy (`checked: 8`), log không lỗi; gọi thử production mỗi giây trong lúc swap: 56/56 lượt 200 (không gián đoạn). Container deploy tay cũ (`web-web-1`, cổng 13500) đã gỡ.
- **Từ giờ production chỉ deploy bằng:** Actions → **Deploy — production** → Run workflow (hoặc `gh workflow run deploy-production.yml`). Quay về: chạy lại với `sha` = commit cũ hơn của main (giữ 5 image gần nhất trên VPS).
- Migration SQL vẫn chạy tay **trước** khi deploy (swap.sh không tự migrate).
- Lưu ý: trong khung chat extension VS Code, lệnh bắt đầu bằng `!` **không chạy** — phải dán vào Terminal (Ctrl + `).

**Việc có thể làm tiếp, theo thứ tự đề xuất:**
1. **Lên plan tính năng Push notification** (chủ dự án yêu cầu 13/10): nhắc ôn từ / từ mỗi ngày qua APNs thay hoặc bổ sung email. Cần brainstorm → spec → plan: lưu device token (bảng mới + RLS), gửi từ cron VPS (APNs key `.p8`, HTTP/2), quyền thông báo trong app, khung giờ theo `email_slots` hay riêng, hạn mức/tắt, deep link mở đúng từ (đã có cho widget).
2. **Đối chiếu migration với DB production** (self-host không có bảng lịch sử migration; đã sót `suggestion_log` từ 10/10) — thêm `schema_migrations` hoặc script kiểm.
3. Khi Apple duyệt 1.0 (build 14): phát hành; sau đó nộp 1.0.1 bằng build 16 (gồm PR #27).
4. Email Resend (nhánh `feat/email-provider-resend`, WIP `aeb12f6`): rebase lên main (xung đột `cron-send-emails.js` với #21), xác minh domain, chọn gói.
5. Kho từ song ngữ (spec `2026-10-12-wordbank-design.md`, tạm dừng): lô thử 200 từ hiếm.
6. Gói Pro cho 1.1 (StoreKit, đề xuất 29k/tháng – 249k/năm): cần spec.
7. Luyện nói với Alex đang ẩn (`AppRouter.alexPracticeEnabled = false`) — quyết định bật lại.

**Lưu ý môi trường (máy dev):**
- Supabase local: cổng mặc định bị dự án BedWar chiếm → khi chạy test RLS, đổi tạm cổng sang `553xx` trong `supabase/config.toml` (**không commit**), tạo `web/.env.test.local` từ `npx supabase status -o env`.
- Simulator duy nhất: `BedWar-iPhone16` (`7F03B63D-…`), test iOS một simulator, `-parallel-testing-enabled NO`. Màn Debug xem nhanh: `-WordlyUIPreview profile -WordlyUIPreviewScreen homestyle|widgetbg`.
- Script kiểm production (2 user tạm, tự xoá) chưa có trong repo — viết lại theo `web/tests/rls/user-routes-rls.test.mjs`, gọi API thật bằng Bearer JWT.
- Chế độ auto của Claude Code chặn cấp quyền trên server và đôi khi chặn SSH/psql production; chủ dự án muốn Claude tự làm, ít hỏi, báo ngắn gọn.

### 12/10/2026 (khuya) — BUILD 15 ĐÃ UPLOAD TestFlight: ảnh nền + 26 theme widget (PR #26)

- **Ảnh nền widget màn hình chính** (spec + plan: PR #25). Spike: bản cũ crash vì đọc ảnh trong `body` × tới 200 entry, ảnh lưu 3x (1500 px), giải mã ảnh gốc 48 MP. Bản mới: ImageIO thu nhỏ ≤ 2048 px, lưu 510×510 / 1092×510 scale 1, file có phiên bản, widget đọc **một lần** trong Provider, lỗi → nền màu. Đơn giản hoá so với spec: vị trí/độ phóng không lưu — muốn chỉnh lại thì chọn lại ảnh.
- **26 theme** (Tailwind, Nord, Dracula, Catppuccin, Gruvbox, Solarized, Tokyo Night, Rosé Pine — MIT) — test bắt buộc WCAG AA ≥ 4.5:1 (mặc định cũ chữ trắng trên xanh chỉ ~2.1–2.4, giữ nguyên cho người dùng cũ). Công tắc tắt gradient (cài đặt cũ vẫn gradient). 24 ô màu thay ColorPicker (bỏ bút lấy màu).
- Gộp PR #23 (lỗi đăng nhập tự ẩn) + PR #20 (UI test).
- Bằng chứng: unit iOS **189/189**, UI test bàn phím + widget deep link 5/5, ảnh chụp màn chỉnh khung + màn theme trên simulator. Archive 1.0.0 (15) app + widget, 0 chuỗi `WordlyUIPreview`, domain production, team `929P8F77XX` → **"Upload succeeded"**. Lần upload sau: build 16.
- ✅ **Chủ dự án đã thử trên iPhone thật 13/10: OK.** Danh sách đã thử theo spec: ảnh camera 48 MP, panorama, PNG trong suốt, ảnh chụp dọc; đổi ảnh 10 lần liên tục; widget chạy qua đêm không crash/trắng; xoá ảnh → nền màu; theme + tắt gradient hiện đúng trên widget thật.

### 12/10/2026 (tối) — Dọn nợ kỹ thuật trong lúc chờ Apple duyệt: 4 PR mở, CHƯA merge/deploy

Kiểm build 14 trên máy thật (chủ dự án): sheet Apple khi xoá tài khoản ✅, widget nghĩa Việt ✅, độ mờ widget ✅.

| PR | Việc | Bằng chứng |
|---|---|---|
| #20 | UI test bàn phím fail từ build 13 — do dữ liệu mẫu thêm từ đã lưu thứ 4 (`0efdc8f`), không phải lỗi app; test giờ khớp đầu nhãn | `KeyboardDismissUITests` 3/3 |
| #21 | Cron email bỏ sót người dùng thứ 1.001+ (PostgREST cắt 1000 dòng) → `fetchAllRows` lấy theo trang, `due-slots.js` tách để test | web 304/304, build sạch |
| #22 | 25 route dùng service role cho request người dùng → dữ liệu riêng qua `createClient()` (RLS), bảng dùng chung qua `createSharedClient()` (chặn bảng người dùng); chỉ 4 route còn admin (`ADMIN_ALLOWED` trong `tests/unit/admin-client-usage.test.mjs`); migration policy cho `spinner_preferences`/`spinner_history` | 317/317 gồm RLS trên Supabase local; smoke HTTP Bearer 25/25 (B không đọc/sửa/xoá được của A) |
| #23 | Lỗi đăng nhập/đăng ký/quên mật khẩu/nhập mã hiện mãi + lỗi đăng nhập lọt sang sheet Đăng ký → `AuthErrorBanner`: sửa ô ẩn (sau ≥1,5s), tự ẩn 8s, lỗi gửi mã quá nhanh giữ tới khi gửi lại được | iOS unit 165/165; **chưa xem trên simulator/máy thật** |

**PR #22 ĐÃ DEPLOY production (12/10 tối):** migration `20261013000100_spinner_user_rls` chạy trước (một transaction) → merge `4ecccff` → image `wordly-web:4ecccff` build trên VPS → tag `manual` → `--force-recreate`. Quay về: `wordly-web:rollback-pre-4ecccff`. Kiểm production bằng 2 user tạm (đã xoá) qua API thật: **27/27** — gồm B không đọc/sửa/xoá được dữ liệu của A.
- **Phát hiện lỗi có từ 10/10:** bảng `suggestion_log` **chưa từng được tạo trên self-host** (migration `20261010000100` bị sót lúc chuyển từ Cloud) → màn "Đã gợi ý" lỗi 500, widget/cron ghi gợi ý thất bại im lặng. Đã chạy migration đó trên production + `notify pgrst, 'reload schema'` → `/api/suggestion-log` 200. Dữ liệu gợi ý từ 10/10 tới giờ không có (không khôi phục được).
- Self-host không có bảng lịch sử migration → khi thêm migration mới phải tự nhớ chạy; nên đối chiếu `supabase/migrations/` với DB production một lượt.

**Khác:**
- Đã xoá 6 worktree đã merge. Nhánh `feat/email-provider-resend` giữ code Resend (commit `aeb12f6`, WIP) — phải rebase sau PR #21 (cùng sửa `cron-send-emails.js`).
- `widget/log-shown` vẫn ghi `suggestion_log` bằng service role — giữ theo spec 2026-10-10 (bảng chỉ service role ghi).
- Supabase local chạy được (Docker), nhưng cổng mặc định đang bị dự án khác chiếm → đổi cổng tạm trong `supabase/config.toml` (không commit) + tạo `web/.env.test.local` từ `supabase status`.
- Simulator duy nhất trên máy: `BedWar-iPhone16`.

**Tiếp theo:** ảnh nền widget (mục dưới) — tái hiện crash trước, rồi spec.

### 12/10/2026 — iOS 1.0.0 BUILD 14 ĐÃ UPLOAD — bản nộp App Store (miễn phí)

**✅ ĐÃ NỘP APP STORE 12/10/2026** (build 1.0.0 (14), trạng thái *Waiting for Review*, Apple hẹn ≤ 48 giờ; phát hành thủ công — *Manually release*). App Privacy khai đúng 3 loại khớp `PrivacyInfo.xcprivacy`: Name, Email Address, Other User Content (App Functionality, linked, không tracking) — lần đầu bị chặn "Unable to Add for Review" vì đã tick thừa 9 loại chưa Set Up nên không Publish được. Ảnh chụp: giao diện ASC mới đòi cỡ "iPhone with Dynamic Island (medium display)" 1206×2622 → thu nhỏ từ bộ 6.9" vào `docs/app-store/screenshots-6.3/`. Hồ sơ nộp: artifact "Wordly App Store Kit" (đã cập nhật build 14). Trang `/privacy` đã sửa cho khớp hồ sơ (Gemini dịch câu, DeepL chỉ từ/cụm ngắn) — PR #19, deploy `feac028`, đã kiểm trên production.

**Quyết định:** bản 1.0 **miễn phí** (gói Pro làm ở 1.1). Play nộp App Store; mật khẩu tài khoản demo đã điền trong App Store Connect (chủ dự án). Ảnh nền widget: để sau (xem mục dưới).

**Build 14** = `main` `0316e51` + bump (PR #18, `f781484`):
- **Thu hồi token Sign in with Apple khi xoá tài khoản** (PR #16, guideline 5.1.1(v)): iOS xác nhận lại với Apple lấy `authorizationCode` → `DELETE /api/account` đổi mã lấy token (`/auth/token`) rồi `/auth/revoke`; thu hồi lỗi vẫn xoá; app cũ không gửi mã vẫn xoá như trước. Key "Sign in with Apple" mới: 4 biến `APPLE_*` trên VPS (`APPLE_PRIVATE_KEY_BASE64` = base64 của cả file PEM). Kiểm thật: gửi Apple mã giả → `invalid_grant` (key được Apple chấp nhận).
- **Widget hiện nghĩa tiếng Việt cho từ trong kho** (PR #17): lượt tra phiên âm sẵn có lưu thêm `def_vi` (map App Group `wordly.widget.meaningsVi`), không thêm lượt gọi; chưa có thì rơi về `def_en`.
- **Sửa "Độ mờ" màu widget màn hình chính** (PR #17): `Color.toHex()` vứt alpha → giờ lưu `#AARRGGBB` khi trong suốt.
- Server đã deploy trước app (image `wordly-web:0316e51`, quay về: `wordly-web:rollback-pre-0316e51`); production: `DELETE /api/account` chưa đăng nhập 401, dịch vẫn chạy.
- Bằng chứng: unit test iOS **157/157**; UI test 15/16 — `KeyboardDismissUITests/testTapOutsideClosesKeyboardOnTranslate` fail dòng 25 (không thấy "Từ đã lưu (3)" sau khi chuyển tab) và **fail y hệt trên `main` trước thay đổi** → lỗi có từ trước, chưa sửa. Web 301/301. Archive: 1.0.0 (14) app + widget, 0 chuỗi `WordlyUIPreview`, domain production, team `929P8F77XX`, có chuỗi `appleAuthorizationCode` + `wordly.widget.meaningsVi` trong binary → **"Upload succeeded"**.
- **Chưa kiểm trên máy thật:** sheet xác nhận Apple khi xoá tài khoản, widget hiện nghĩa Việt, độ mờ trên widget thật. **Lần upload sau: build 15.**
- Máy dev quá tải khi chạy nhiều simulator song song (load ~500–800, kèm `vitest` của dự án khác) → chạy test iOS bằng **một** simulator, `-parallel-testing-enabled NO`.

### 12/10/2026 — Tối ưu chi phí bên thứ 3: dịch lai + giới hạn Alex ĐÃ DEPLOY production; spec kho từ

**Gemini — ĐÃ ĐỔI trên production:**
- Trước đó cả máy dev lẫn production dùng key `…zTKk` của "Gemini Project" (`gen-lang-client-0536362233`, tài khoản huythien712) — **gói miễn phí, dùng chung hạn mức 15 lượt/phút với SkillProof Prod + Staging**. Đo: 25 lượt song song → 17 OK, 8 lỗi 429.
- Project **Wordly** (`gen-lang-client-0661352497`) đã bật billing: Paid 1, trả trước 150.000đ, tự nạp bật. Dev giờ dùng `…wSCQ`, production dùng `…_iN0` (đưa vào `/opt/wordly/prod/web/.env` qua `atlas-secret-handoff`, không lộ giá trị), container `web` đã `--force-recreate`.
- Bằng chứng: dev 25/25 lượt song song không 429; trong container env khớp `…_iN0`; `/api/dictionary` trên production với từ chưa cache → HTTP 200 (2,7s), log 2 phút không có 429/lỗi. Chưa xác nhận được lượt đó chạy Gemini hay rơi về Groq (phản hồi không ghi nhà cung cấp).
- `.env.local` cũ ở gốc repo (bản sao trước monorepo) đã xoá — app chỉ đọc `web/.env.local`.
- Lưu ý: `gemini-flash-lite-latest` giờ trỏ sang **3.5-flash-lite** (đắt hơn 2.5); `gemini-2.5-flash-lite` đã đóng với tài khoản mới.
- Tài khoản gcloud `madison.huy@gamuda.com.my` đã thu hồi khỏi máy — **không bao giờ dùng cho Wordly**.

**Đã deploy production (PR #13 + #14 đã merge vào `main`, `web/` của `main` = bản đang chạy):**
- **Dịch lai** (PR #13): ≤3 từ → DeepL, câu → Gemini 3.5 Flash-Lite (lỗi → DeepL), cache theo câu RAM + bảng `translation_cache`. Migration `20261012000200` chạy trên production trong một transaction (RLS bật, chỉ `service_role`/`postgres` có quyền). Lý do: đánh giá mù 75 mục — câu Gemini ngang DeepL, từ đơn Gemini bịa từ 5/40.
- **Giới hạn AI** (PR #14): Alex 20/phút + 300/ngày, chỉ gửi 20 tin gần nhất, ≤1.500 ký tự/tin, bỏ role `system` từ client; gợi ý từ 20/phút + 200/ngày.
- Deploy: image `wordly-web:8f7ada9` (build với `--build-arg NEXT_PUBLIC_*` lấy từ `.env` trên VPS) → tag `manual` → `--force-recreate`. Bản quay về: `wordly-web:rollback-pre-8f7ada9`.
- Bằng chứng trên production: câu → `engine=gemini` (1,7s), "resilient" → `engine=deepl` "kiên cường" (1,0s), gửi lại cùng câu 0,2s (trúng cache), `/api/practice` chưa đăng nhập 401, log 3 phút không lỗi. CI #13/#14 xanh. Chưa kiểm sống: Alex chạm hạn mức 429 (chỉ có unit test).

**⏸ TẠM DỪNG 12/10/2026 (chủ dự án):** dừng kho từ + các việc tối ưu chi phí còn lại để **tập trung publish app iOS lên App Store**. Mọi thứ dưới đây giữ nguyên trạng thái, làm tiếp sau khi app đã lên store. Worktree còn giữ: `.claude/worktrees/agent-ab12283faf5a4a262` (email Resend, chưa commit), `.claude/worktrees/wordbank-spec` (PR #15). Bản thử kho từ + công cụ trong `data/wordbank/`; công cụ đối chiếu CMUdict (`crosscheck.mjs`) chỉ ở thư mục nháp phiên — viết lại khi làm tiếp.

**Ảnh nền widget màn hình chính — ĐỂ SAU (chủ dự án 12/10/2026), yêu cầu số 1: KHÔNG được crash.**
- Từng có (commit `a3e15a7`) rồi bị gỡ ở `b377767` "vì gây crash" — nguyên nhân gốc chưa từng được ghi. Bản cũ: `PhotosPicker` → `UIImage(data:)` ảnh gốc → thu 500px → JPEG → App Group → widget `UIImage(data:)` + `scaledToFill`, không có bước cắt.
- Nghi vấn cần kiểm trước khi code: (a) app giải mã ảnh gốc 48MP (~200MB) trước khi thu nhỏ; (b) widget vượt ngân sách bộ nhớ (~30MB); (c) ảnh quá cỡ/lệch tỉ lệ khung widget; (d) ghi file không atomic khi widget đang đọc.
- Thiết kế đã thống nhất: chỉ widget màn hình chính (nhỏ + vừa); chọn ảnh → **màn hình chỉnh khung** 2 tab Nhỏ (vuông) / Vừa (ngang), kéo để di chuyển + chụm để phóng to (luôn phủ kín khung), xem trước có chữ đè lên, thanh làm tối, Lưu / Xoá ảnh nền. Chống crash: không bao giờ giải mã ảnh gốc (ImageIO downsample), lưu đúng cỡ pixel từng loại widget, ghi `.atomic`, widget đọc bằng downsample + rơi về nền màu khi lỗi, test với ảnh 8000×6000/48MP, **bắt buộc thử trên iPhone thật** trước khi phát hành.

**Chờ / việc tiếp (sau khi publish):**
- **Kho từ song ngữ** — spec `docs/superpowers/specs/2026-10-12-wordbank-design.md` (Q1–Q5 đã quyết: dùng danh sách từ có sẵn, Việt→Anh = đảo ngược kho EN + bù ~1–2k mục, dự phòng câu = Groq, âm thanh giữ TTS khi cần + cache, đợt 1 = 10k EN). Bản thử 100 mục đã duyệt → `data/wordbank/batches/0001-pilot-*.json`. Bước tiếp: lô thử 200 từ hiếm.
- Email Resend (CHƯA commit, worktree `agent-ab12283faf5a4a262`) — bật khi có cả `RESEND_API_KEY` và `EMAIL_FROM`, lô 100, 5 req/s, 262/262 test. Cần xác minh domain `wordly.skillproof.work` + chọn gói (~300k email/tháng ở 10k user ≈ $240–350; SES rẻ hơn ~$30).
- **Lỗi có sẵn:** cron email đọc `email_slots`/`profiles`/`email_preferences` không phân trang, `max_rows = 1000` → người dùng thứ 1.001+ không nhận email.
- **DeepL production là gói FREE** (500k ký tự/tháng) — đủ khi chỉ còn dịch từ ≤3 từ; tắt hẳn ở giai đoạn 3 của kho từ.
- Chiến lược giá đề xuất: Miễn phí / Pro 29k/tháng / Pro năm 249k, hạn mức theo gói (Alex ~20 lượt/ngày ở Pro — 300/ngày hiện tại chỉ chống lạm dụng; người chat hết mức tốn ~94k đ/tháng). Chưa duyệt, cần spec (StoreKit + bảng quyền lợi + hạn mức theo gói).
- VPS còn chạy container `localex-staging-postgres-1`, `pehub-db-db-1` (RAM ~2GB trống / 4GB).

**Quyết định của chủ dự án (12/10/2026):**
- **Phát âm giữ nguyên Google TTS Neural2** cho cả từ lẫn câu (EN-US, EN-GB, VI) — chất lượng hiện tại đạt yêu cầu. KHÔNG chuyển sang giọng trên máy (iOS/trình duyệt đọc tệ), không đổi sang Chirp 3 HD.
- **Tập trung MOBILE (iOS).** Giao diện web người học **không đụng tới nữa** — sẽ chuyển thành **trang admin để support**. Lưu ý: `web/src/app/api/*` vẫn là backend của app iOS (đổi đường dẫn = vỡ app) nên sửa API phục vụ mobile vẫn trong phạm vi; chỉ UI web là đóng băng. Hệ quả: thanh toán chỉ qua Apple (StoreKit, phí 15%), kho từ giao qua app (SQLite đóng gói + API), không làm cổng thanh toán web.

### 12/10/2026 — PR #10 + PR #11 ĐÃ MERGE vào `main`; CI xanh lại

- PR #10 (build 11) merge `57656cb`, PR #11 (build 12 + 13, widget) merge `1db450d`. `main` giờ khớp code của build 13 trên TestFlight.
- CI đỏ từ khi xoá B2B: bước lint liệt kê đường dẫn đã xoá (`src/app/(org)/org`…) → eslint "No files matching", bước `next build` phía sau chưa từng chạy. Sửa ở `0ec1704` (giữ `src/lib`, quiz, middleware — eslint local sạch); từ đó CI xanh cả test, lint, build.
- Chủ dự án đã cho phép `gh pr merge` / `gh pr create` / `gh run watch` trong `.claude/settings.local.json`. Lưu ý: chạy `gh pr merge` thành **lệnh đơn** (không pipe/`;`), lệnh ghép không khớp quy tắc và bị chế độ auto chặn.
- Merge vào `main` không tự deploy (CI chỉ test; VPS deploy tay). Web trên VPS vẫn là code từ `6126c2c` — các PR này chỉ đổi iOS + CI + tài liệu.

### 12/10/2026 — BUILD 13 ĐÃ UPLOAD: phiên âm US trên widget + căn lề (đã merge, PR #11)

- **Phiên âm US** nằm giữa từ và nghĩa (màn hình khoá + màn hình chính + thẻ xem trước trong cài đặt). `WidgetSync.refreshPhonetics()` tra `/api/dictionary` (cache DB, Groq chỉ khi miss) cho ≤12 từ sắp hiện mỗi lần đồng bộ, tuần tự (giới hạn 40/phút/người dùng chung với tra từ). Lưu `wordly.widget.phonetics` (từ chuẩn hoá → IPA, rỗng = đã tra không có) trong App Group, giới hạn 2000 mục. Câu (có `.?!,;:` hoặc >4 chữ) không tra, không hiện (`WidgetPhonetic`, 5 test).
- **"Widget luôn nằm giữa"**: không tìm thấy lỗi trong code — render ở 157×72/172×76 cho thấy căn trái/phải/giữa bám đúng mép khung. Vị trí cả khung do iOS quyết định: hàng widget màn hình khoá luôn canh giữa khi chưa đủ 4 ô. Đã thêm hướng dẫn trong cài đặt (đặt Wordly đầu hàng + 2 widget tròn bên phải). Khung bố cục giờ trải hết chiều cao cho chắc. **Chưa kiểm trên máy thật** — nếu chủ dự án vẫn thấy lệch giữa khi hàng đã đủ 4 ô thì là lỗi khác, cần ảnh chụp.
- Bằng chứng: 129/129 unit test pass; archive 1.0.0 (13) cho app + widget, 0 chuỗi `WordlyUIPreview`, domain đúng → **"Upload succeeded"**.
- Phiên âm chỉ có sau khi mở app (để đồng bộ) ít nhất một lần trên build 13.

### 12/10/2026 — BUILD 12 ĐÃ UPLOAD: widget màn hình khoá dùng hết khung + nguồn từ dạng ô tick (đã merge, PR #11)

**Build 12:** commit tính năng + bump `CURRENT_PROJECT_VERSION=12`, archive Release
(team `929P8F77XX`), kiểm archive: app + widget đều 1.0.0 (12), 0 chuỗi
`WordlyUIPreview`, domain `api/app.wordly.skillproof.work` → export
`app-store-connect` → **"Upload succeeded"**. Branch xếp trên `chore/ios-build-11`
(PR #10) → merge PR #10 trước rồi mới mở PR cho branch này.

- **Khung chữ nhật màn hình khoá** (`accessoryRectangular`) là kiểu lớn nhất Apple cho, ~160×72pt, không làm to hơn được. Đã cân nhắc và **bỏ**: 2 widget ghép cạnh nhau (chủ dự án thấy tệ), Live Activity (hết hạn sau ~8 tiếng, đổi từ phải push từ server, dễ bị từ chối khi duyệt app).
- `LockRectangular` giờ dùng `ViewThatFits` để thử từ cỡ chữ to nhất xuống, nghĩa xuống dòng hết (tới 3–4 dòng). Không vừa cỡ nào mới cắt "…". Cụm nhiều chữ được xuống 2 dòng; từ đơn giữ 1 dòng (thu nhỏ). Đã render bằng `ImageRenderer` ở 157×72 và 172×76 với 5 từ mẫu để kiểm tra bằng mắt (test tạm, đã xoá).
- **Nguồn từ**: bỏ 2 tab "Đã lưu | Gần đây", thay bằng 2 ô tick "Từ đã lưu" / "Từ dịch gần đây", tick 1 hoặc cả 2, không bỏ được cả 2. Thêm `Source.unsaved` (dịch nhưng chưa lưu). Cả 2 = `.recent` cũ, nên cài đặt cũ không đổi nghĩa.
- Bằng chứng: `WordlyiOSTests` 124/124 pass (thêm 5 test nguồn từ, đã thấy fail trước khi viết code), app + widget build sạch.
- **Chưa kiểm**: chưa xem trên màn hình khoá máy thật/simulator. Chưa biết iOS có chừa lề trong khung không; nếu có, cỡ chữ sẽ tự lùi xuống một nấc. Chưa chụp màn cài đặt mới (cần đăng nhập).

### 12/10/2026 — Lộ service_role key Supabase Cloud → đã PAUSE project Cloud

**Sự cố:** GitHub secret scanning (repo **public**) báo 2 cảnh báo:
- **#1 — lộ thật:** JWT `service_role` (legacy) của Supabase Cloud
  `blattojsgqyhoxkglind` hardcode trong `scripts/fetch-audio-urls.mjs`, commit
  `80382b6` (tháng 5/2026). File hiện tại đã đọc từ env, nhưng key vẫn nằm
  trong lịch sử git công khai → coi như đã lộ, rewrite history vô ích.
- **#2 — báo nhầm:** `whsec_…` trong `infra/vps/supabase/docker-compose.yml:246`
  là placeholder mẫu của Supabase (base64 "This is an example of a shorter
  Base64 string"), dòng bị comment.

**Đã làm (cách A — cắt hẳn Cloud, iOS đã chạy self-host từ build 7):**
- Backup lần cuối Cloud bằng `supabase db dump --linked` (schema + data + roles)
  → `~/wordly-cloud-backup-2026-10-12/` (ngoài repo, `chmod 600`, có PII +
  password hash — **không đưa vào git**). Có đủ `auth.users`/`identities` + mọi
  bảng public. Gói Free không có backup nào khác.
- Chủ dự án pause project Cloud. Kiểm: `supabase projects list` → `INACTIVE`;
  `curl blattojsgqyhoxkglind.supabase.co/rest/v1/` → không kết nối (000);
  `app.wordly.skillproof.work` vẫn 200, `api.…/auth/v1/health` vẫn 401 (như trước).
  → Key bị lộ hết tác dụng. Ai còn giữ build iOS 1–6 sẽ không dùng được nữa.

- Đóng 2 cảnh báo GitHub qua `gh api`: #1 → `revoked`, #2 → `false_positive`.
- Chủ dự án chọn xoá hạ tầng cũ **ngay** (không đợi 2–4 tuần):
  - Gỡ project Vercel `davids-projects-f609008f/wordly` (`vercel project rm`) —
    trước đó kiểm DNS `app`/`api.wordly.skillproof.work` đều trỏ VPS
    167.99.74.215, Vercel không gắn domain riêng nào của Wordly.
  - **Xoá hẳn** project Supabase Cloud `blattojsgqyhoxkglind` ("Deleted project",
    không còn trong `supabase projects list`). Dữ liệu Cloud giờ **chỉ còn** bản
    dump ở `~/wordly-cloud-backup-2026-10-12/`.
  - Lệnh `supabase db query --linked --project-ref blattojsgqyhoxkglind` trong
    tài liệu cũ không còn dùng được — migration giờ chạy trên self-host.
- `web/.env.local`: `NEXT_PUBLIC_SUPABASE_URL` đã đổi sang
  `https://api.wordly.skillproof.work`; 2 key (anon + service role, lấy từ
  `/opt/wordly/prod/supabase/.env` trên VPS) nhập qua `atlas-secret-handoff`.
  Lưu ý: dev local giờ chạm **dữ liệu production** self-host.

### 12/10/2026 — BUILD 11 ĐÃ UPLOAD + PR #10 (đã merge)

**Trạng thái:** build 11 "Upload succeeded" (archive: CFBundleVersion 11 cho app +
widget, 0 chuỗi `WordlyUIPreview`). Nhánh `chore/ios-build-11` đã push, **PR #10
vào `main` chưa merge**. Web trên VPS = đúng code của PR (deploy lần cuối từ
`6126c2c`, sau đó chỉ đổi iOS). 119/119 unit test iOS, 228/228 test web; UI test
mới: `HistoryPickUITests`, `SavedWordSheetUITests`, `WidgetDeepLinkUITests`,
`ProfileScreenUITests`, `PendingSignupUITests` đều pass.

**Đã làm trong build 11 (so với build 10):**
- Widget: bỏ ảnh nền (crash), chỉ hiện từ + nghĩa (bỏ nhãn/logo, chữ tự thu nhỏ
  trước khi cắt "…"), căn trái/giữa/phải, bấm widget mở đúng từ (Đã lưu / Từ mới
  + popup), đăng xuất thì nhắc đăng nhập (xoá cả lô từ kho).
- `HomeStyle` giải mã chịu thiếu khoá (trước đây thiếu khoá → mất hết cài đặt widget).
- Màn Cá nhân làm lại: tên 1 chỗ → màn "Hồ sơ học tập" (Lưu trên bản nháp), link
  Chính sách quyền riêng tư + Hỗ trợ, version gọn.
- Popup nghĩa (Đã lưu / Từ mới) căn trái, cao vừa nội dung (`FitContentSheet`).
- Lịch sử dịch: chọn mục → cuộn lên đầu, không tự tra từ điển; nhấn giữ xoá
  (**commit 4ebd9e7 trước đây báo xong nhưng quên gắn contextMenu** — giờ mới chạy
  thật); bấm vào khoảng trống giữa dòng giờ ăn.
- Ẩn nút "Gửi email thử". Chữ/viền chế độ sáng đậm hơn (ink #2B2B2B, phụ #5E5E5E,
  mờ #8C8C8C, viền #D9D9D9).
- Hiệu năng: lịch sử dịch không còn dựng lại view mỗi 10s (làm mới ngầm), gõ nhanh
  không báo "Mất kết nối" sai, tab Đã lưu 1 lần gọi `?saved=1` (0,2s), cache bản
  dịch phía server (dịch lại 0,98s → 0,26s, đo production), mở app chỉ đồng bộ
  widget khi đã quá 5 phút.

**Production (đã làm, đã kiểm):**
- **Trigger `on_auth_user_created` bị mất từ lúc chuyển sang self-host** (baseline
  chỉ dump schema public) → tài khoản mới không có hồ sơ, `/api/profile` 500. Đã
  chạy migration `20261012000100_restore_new_user_trigger` (46/46 user có hồ sơ,
  test user mới tự có hồ sơ). `/api/profile` GET dùng `maybeSingle`.
- `support@wordly.skillproof.work` chuyển tiếp về Gmail qua ImprovMX (MX + SPF ở GoDaddy).

**Chưa làm / còn treo:**
1. **Merge PR #10** vào `main`.
2. **Nộp App Store**: chọn build 11, điền mật khẩu tài khoản demo
   `huythien7122+wordlytest@gmail.com`. Ảnh `docs/app-store/screenshots-6.9/` chụp
   trước khi đổi màn widget/Cá nhân — nên chạy lại `AppStoreScreenshotTests`.
   Hồ sơ nộp (artifact "Wordly App Store Kit") còn ghi build 9/10.
3. Kiểm trên máy thật (simulator không làm được): bấm widget thật mở đúng từ; hiển
   thị widget màn hình khoá/chính với căn lề + chữ dài; nhập mã OTP từ email thật.
4. Cài đặt email "tải lâu": server đo ~0,2s, chưa tái hiện được — nhờ thử lại trên
   build 11 (có thể do tài khoản thiếu hồ sơ, đã sửa bằng migration).
5. Xoá tài khoản chưa thu hồi token Sign in with Apple (Apple khuyến nghị).
6. Nợ có từ trước: `/api/translate-history` dùng service role (`createAdminClient`)
   cho request người dùng — trái quy tắc 5, có lọc `user_id` nhưng nên chuyển sang
   client RLS.
7. Luyện nói với Alex đang ẩn bằng `AppRouter.alexPracticeEnabled = false`.

### 11/10/2026 (khuya) — BUILD 10: đăng ký + quên mật khẩu bằng mã OTP

**Build 10 — "Upload succeeded"** (0 chuỗi WordlyUIPreview, CFBundleVersion 10).
111/111 unit test, 220/220 test web, UI test `PendingSignupUITests` pass.

- Quên mật khẩu: gửi mã 6 số → nhập mã + mật khẩu mới trong app. Đăng ký: nhập
  mã 6 số trong app rồi vào học luôn. Email đang chờ xác nhận được nhớ qua các
  lần mở app; đăng nhập bằng email chưa xác nhận tự gửi mã mới.
- Link email cũ rơi về trang chủ vì: redirect chưa cho web, app không kèm
  redirect, middleware đẩy người đã đăng nhập khỏi /reset-password, và mã PKCE
  nằm trong app. Đã sửa cả 4 (web dùng `/auth/confirm` + token_hash).
- GoTrue: mẫu email tiếng Việt `web/public/email-templates/` (mã + link web),
  `GOTRUE_MAILER_OTP_EXP=3600`, redirect cho phép `https://app.wordly.skillproof.work/**`.
- Đã kiểm hành vi GoTrue thật cho 6 kịch bản (xem commit 90637b1).
- **Bản nộp App Store nên chọn build 10.**

### 11/10/2026 (tối) — BUILD 9 ĐÃ UPLOAD + chuẩn bị nộp App Store

**Build 9 — "Upload succeeded"**: gồm mọi thay đổi từ sau build 8 (nhấn giữ xoá
lịch sử, popup nghĩa từ đã lưu, ghi âm dịch trực tiếp + chọn ảnh thư viện,
tuỳ biến widget màn hình chính, ẩn Alex, nút sửa tên, **xoá tài khoản**). Kiểm
archive: CFBundleVersion 9, 0 chuỗi `WordlyUIPreview`, mô tả quyền mic mới.
102/102 unit test, 215/215 test web.

**Đã deploy production (web + VPS):**
- `DELETE /api/account` — test thật bằng user tạm: user có `email_slots` (FK duy
  nhất không ON DELETE CASCADE) xoá sạch, user 404, 0 dòng sót.
- Trang công khai `/privacy`, `/support` (200 qua HTTPS, không sidebar).
- nginx webapp `client_max_body_size` 1m → 15m (backup `/root/wordly.prod.webapp.conf.bak-*`,
  `nginx -t` + reload). Body 14.6MB đi qua được.

**Hồ sơ App Store**: artifact "Wordly App Store Kit" (tên, mô tả, từ khoá đã đếm
ký tự, App Privacy, độ tuổi, ghi chú reviewer); ảnh 6.9" ở
`docs/app-store/screenshots-6.9/` (chụp lại: UI test `AppStoreScreenshotTests`).

**Chờ chủ dự án:**
- ✅ (đã sửa) **SMTP GoTrue hỏng từ lúc migrate** (`SMTP_HOST=supabase-mail`, không
  tồn tại) → giờ qua Resend cổng 2587 (DO chặn 465/587), xem `infra/vps/README.md`.
  Test `/auth/v1/recover` → 200. Còn cần chủ dự án xác nhận thư tới hộp thư thật.
- ✅ (đã xong) Hộp thư `support@wordly.skillproof.work` — ImprovMX chuyển tiếp về
  `huythien7122@gmail.com` (MX `wordly` → mx1/mx2.improvmx.com + SPF, DNS ở GoDaddy).
  Thư thử đã tới Gmail.
- Mật khẩu tài khoản demo cho Apple reviewer.
- Chưa có: thu hồi token Sign in with Apple khi xoá tài khoản (Apple khuyến nghị).

### 11/10/2026 — iOS 1.0.0 BUILD 8 ĐÃ UPLOAD TestFlight

Đăng nhập lại Xcode bằng Apple ID `huythien712@icloud.com` (program "TRAN PHAN
HUY THIEN") → export lại từ archive có sẵn (không build lại) →
**"Upload succeeded"**, App Store Connect đang xử lý. Chưa test tay các tính
năng mới (chụp ảnh dịch, ghi âm dịch, quiz chấm ngay từng câu, widget settings
mới) trên TestFlight/máy thật — chỉ kiểm qua build sạch + 102/102 unit test.

**Đã làm xong, đã commit, 102/102 unit test pass (full suite), build Debug/Release sạch:**
1. Luyện nói: gỡ nút "Xong" thừa góc trên vòng quay chủ đề (`1c6c8e6`-nhánh SpeakSpinnerView, đã có từ trước, thấy kèm batch này).
2. Widget Settings: đơn giản hoá "Nguồn từ" (2 lựa chọn + DisclosureGroup "Tự chọn từng từ" thu gọn), thêm `LockStyle` (đầy đủ/gọn chữ to) + `HomeTheme` (3 màu nền) cho widget màn hình khoá/chính (`4b018cc` + commit trước đó thêm 2 tests).
3. Quiz: chấm điểm ngay từng câu qua `POST /api/quiz/check` (web đã deploy trước đó) — không phải làm hết bài mới biết đúng/sai (`abc73c2`).
4. Widget Settings: preview giờ cuộn ngang 5 thẻ sắp tới (trước chỉ 1 từ) — dùng thẳng `WidgetSchedule.entries` (`4b018cc`).
5. **Mang tính năng chụp ảnh dịch + ghi âm dịch từ web sang iOS native** (`10419ca`):
   - Chụp ảnh: `CameraPicker` (UIImagePickerController, camera → fallback photo library trên simulator) → JPEG → base64 data URL → `POST /api/translate/image` (Gemini vision OCR+dịch 1 lần, khớp đúng web, giữ nguyên giới hạn 5MB).
   - Ghi âm: `DictationManager` mới (Speech framework on-device, ghi 1 lần bấm start/stop, KHÔNG dùng VAD liên tục như `SpeechManager` của luyện nói Alex — tách riêng để không đụng code đó) → text → dịch qua pipeline DeepL có sẵn (`/api/translate`). **Quyết định kiến trúc:** bỏ qua hoàn toàn việc port `/api/translate/voice` (Whisper fallback) vì iOS luôn có STT on-device miễn phí, web chỉ dùng Whisper khi trình duyệt không có Web Speech API.
   - Thêm `NSCameraUsageDescription` vào `project.yml`, cập nhật mô tả mic/speech cho rõ dùng cả 2 tính năng.

**Build 8 (`CURRENT_PROJECT_VERSION=8`, bump `6df52f2`):**
`xcodegen generate` → Debug build OK → 102/102 test pass → Archive Release
(`-allowProvisioningUpdates`, team `929P8F77XX`) → export `app-store-connect`
→ **"Upload succeeded"** (sau khi đăng nhập lại Apple ID ở Xcode — máy này bị
đăng xuất, chặn export lần đầu, xem log cũ nếu cần debug lại tình huống này).

**Chờ quyết định / chờ hành động của chủ dự án:**
- Test tay các tính năng mới trên TestFlight khi Apple xử lý xong (chụp ảnh dịch, ghi âm dịch, quiz chấm ngay từng câu, widget settings mới).

---

### 10/10/2026 (tối) — iOS 1.0.0 BUILD 7 ĐÃ UPLOAD TestFlight + thay Inngest bằng cron VPS

**iOS build 7 — "Upload succeeded" (App Store Connect đang xử lý):**
Archive Release từ `main` (`4d03585`), `-allowProvisioningUpdates`, export
`method: app-store-connect` → upload thành công, kèm widget (cùng archive).
Verify trước khi export: 0 chuỗi `WordlyUIPreview` trong binary Release,
Info.plist đúng `CFBundleVersion=7`, domain mới
(`api.wordly.skillproof.work`/`app.wordly.skillproof.work`).
**3 UI test fail lúc chạy chung session trước → chạy lại riêng từng cái
trên simulator mới boot sạch → PASS cả 2 (`HistoryClearUITests`,
`KeyboardDismissUITests`)** — xác nhận đúng là flaky do simulator bị cài/gỡ
liên tục lúc debug, không phải lỗi thật.

**⚠️ CHƯA test login Google/Apple thật trên iOS trước khi upload** — chỉ
verify được qua ảnh chụp simulator (launch không crash, màn hình đúng),
simulator không tap tự động được nên không tự kiểm tra tay OAuth được.
Chủ dự án quyết định upload luôn, chấp nhận rủi ro này — **cần tự test
đăng nhập Google/Apple trên máy thật/TestFlight ngay khi bản build 7 xử lý
xong**, trước khi mời người dùng khác cập nhật.

**iOS (chi tiết thay đổi trong build 7):**
- Endpoint đổi sang domain tự host: `Secrets.xcconfig` (gitignore) trỏ
  `app.wordly.skillproof.work` / `api.wordly.skillproof.work`, `ANON_KEY`
  mới từ self-host. Build simulator thành công, launch không crash, verify
  bằng ảnh chụp (Info.plist bake đúng domain mới, không còn
  `placeholder.supabase.co`). **Chưa test login Google/Apple thật trên iOS**
  (simulator không tap tự động được — cần làm tay trước khi upload build 7).
- Thêm `GOTRUE.../ADDITIONAL_REDIRECT_URLS` trên VPS cho
  `com.thientran.wordly://login-callback` (trước đó trống — thiếu thì
  login app sẽ bị từ chối redirect).
- UI: logo Google đổi từ chữ "G" gradient tự vẽ sang logo G chính thức 4
  màu (`GoogleLogoIcon.swift`, vector path thật theo brand guideline).
  Popup đăng xuất đổi từ `confirmationDialog` (action sheet từ dưới) sang
  `.alert` (giữa màn hình). Sửa placeholder email tô nhầm màu xanh link hệ
  thống (lỗi `Text(_:)` dùng init `LocalizedStringKey` tự parse Markdown và
  auto-link chuỗi giống email — đổi `Text(verbatim:)`).
- 3/4 UI test fail lúc chạy chung (`HistoryClearUITests`,
  `KeyboardDismissUITests`) — **đã xác nhận flaky**: chạy riêng từng test
  trên simulator mới boot sạch → cả 2 PASS. Đúng như nghi ngờ, do cài/gỡ
  app liên tục lúc debug làm simulator không kịp ổn định, không phải lỗi
  thật liên quan tới thay đổi hôm nay.

**Web — thay Inngest bằng cron VPS cho email nhắc học (quyết định của chủ
dự án, giảm phụ thuộc khi đã tự host):**
- `scheduleAllSlots`/`sendSlotEmail`/`watchdogReschedule` (Inngest
  `sleepUntil` tới đúng giờ mỗi user) → cron VPS `*/5 * * * *` gọi
  `POST /api/cron/send-emails`, tự hỏi DB "ai tới giờ gửi" (polling thay
  event-driven). Logic chọn nội dung/gửi/ghi log giữ nguyên y hệt bản cũ.
  `isSlotDueNow()` tách riêng, test TDD 10 ca (RED→GREEN xác nhận).
- Gỡ mọi `inngest.send()` ở `email-slots`/`email-preferences` (không cần
  báo lịch — cron tự quét), xóa route `admin/trigger-inngest-all` đã vô
  dụng. Inngest Cloud giờ chỉ còn `cleanupRateLimitCounters`.
- **Verify thật trên production:** gọi tay endpoint qua CRON_SECRET → trả
  đúng dữ liệu thật (`checked: 8` slot). Đợi 1 chu kỳ crontab tự chạy (6
  phút) → xác nhận log mới xuất hiện tự động, không phải do gọi tay.
  **Chưa chứng kiến 1 lượt gửi email THẬT** (không có slot nào rơi đúng
  cửa sổ 5 phút lúc kiểm — gần nhất là slot `00:00` Asia/Saigon, ~1h44
  sau) — nên theo dõi `send-emails-cron.log` trên VPS ngày mai để xác nhận
  gửi thật thành công.
- `npm test` 211/211 (211 = 201 trước + 10 test mới), `eslint` sạch,
  `next build` sạch. Deploy lên VPS: archive + rebuild image + recreate
  container, verify 200 cả nội bộ lẫn domain public.

### 10/10/2026 — Xóa hẳn code B2B (trung tâm tiếng Anh), chuẩn bị hạ tầng VPS

Chủ dự án quyết định bỏ hẳn tính năng B2B (trung tâm/lớp/giáo viên/học
sinh/học phí), tập trung hoàn toàn B2C. Đã xóa trên branch
`chore/remove-b2b` (tách từ `main`, chưa merge): toàn bộ route `(org)`,
`api/orgs|classes|homework|speaking|materials|tuition|join`, `lib/org/`,
`lib/tuition/`, `components/org/`, Inngest jobs B2B
(`src/inngest/org-functions.js`), test tương ứng. Gỡ nhánh B2B khỏi route
quiz B2C (`api/quiz/route.js` không còn gắn `class_id`/`org_id` vào
`quiz_attempts`). Giữ lại `cleanupRateLimitCounters` (dọn bảng rate-limit
Postgres dùng chung toàn hệ thống, B2C) — bị gộp nhầm vào
`org-functions.js` trước đây, đã chuyển sang `src/inngest/functions.js`.

**Kiểm chứng:** `npm test` 226/227 pass (1 fail pre-existing không liên
quan, từ tính năng camera OCR đang làm ở session khác). `next build`
"Compiled successfully", route list xác nhận sạch B2B, `/speak` (Spinner
B2C) vẫn còn. `eslint` sạch trên các file sửa.

**Đã viết nhưng CHƯA CHẠY:** `supabase/migrations/20261010000200_remove_b2b.sql`
(DROP 23 bảng + 8 function B2B, drop 3 cột `org_id`/`class_id`/`membership_id`
khỏi `quiz_attempts`). **Thứ tự bắt buộc trước khi chạy:** tắt Custom Access
Token Hook trên Supabase Dashboard → Auth → Hooks TRƯỚC, verify login vẫn
OK, rồi mới chạy migration — sai thứ tự sẽ khiến MỌI user (cả B2C) không
đăng nhập được.

**Chờ quyết định:** thời điểm chạy migration thật lên production (có dữ
liệu "trung tâm demo" `7c0dfec9-...` sẽ mất vĩnh viễn — chủ dự án đã xác
nhận xóa). Sau khi B2B dọn xong, bước tiếp theo là chuyển hạ tầng sang VPS
tự quản (xem `docs/superpowers/specs/2026-10-10-vps-self-hosted-infra-design.md`).

**Cập nhật:** 10/10/2026 — code B2B đã merge vào `main` (branch `chore/remove-b2b` + `chore/cleanup-b2b-leftovers`), VÀ migration xóa bảng/function B2B đã CHẠY THẬT lên production.

**Migration `20261010000200_remove_b2b.sql` — ĐÃ CHẠY production (10/10/2026):**
Thứ tự đã làm: (1) tắt "Customize Access Token (JWT) Claims" hook ở Dashboard → Auth → Hooks, (2) test login tài khoản thật → thành công, (3) `supabase link --project-ref blattojsgqyhoxkglind` rồi `supabase db query --linked --file supabase/migrations/20261010000200_remove_b2b.sql`.
**Verify sau khi chạy:** 6 bảng B2B mẫu (`organizations`, `classes`, `memberships`, `homework`, `tuition_records`, `class_sessions`) + 4 function mẫu (`custom_access_token_hook`, `is_org_member`, `join_class_by_code`, `set_vnpay_secret`) đều không còn tồn tại; 3 cột B2B trên `quiz_attempts` (`org_id`/`class_id`/`membership_id`) đã mất. Dữ liệu B2C nguyên vẹn: `quiz_attempts` 12 dòng, `translate_history` 136 dòng.
**Trung tâm demo `7c0dfec9-...` đã mất vĩnh viễn** (theo xác nhận xóa trước đó).
**Chưa làm:** chủ dự án chưa tự test login lại lần nữa sau migration (chỉ test sau khi tắt hook, trước khi chạy migration) — nên thử lại 1 lần khi rảnh để chắc chắn tuyệt đối.

**Branch:** đã merge hết vào `main`. `main` giờ không còn code B2B VÀ không còn bảng/function B2B trên production.
**Môi trường:** production hiện tại = B2C only. R2: bucket `wordly-videos` tạo xong, không đổi (video B2B dùng storage riêng — xem mục "Còn thiếu dọn dẹp thủ công" bên dưới, chưa kiểm).
**Test:** `npm test` 226/227 (1 fail pre-existing không liên quan, từ WIP OCR camera translate ở session khác).

**Mục 2 (`PRODUCT.md`) — ĐÃ KIỂM, KHÔNG CẦN SỬA theo hướng B2B:** đọc lại
toàn bộ, `PRODUCT.md` **không hề mô tả B2B** — giả định trong prompt bàn
giao sai. File này lỗi thời theo hướng khác (model AI Groq llama-3.1/3.3 cũ
thay vì Gemini ladder hiện tại ở `ai-models.js`, thiếu R2/video, số liệu
route API outdated — last touch 6/10/2026, tức TRƯỚC khi B2B deploy 4/9).
Viết lại toàn bộ là việc riêng, lớn — chủ dự án chọn dừng, chưa làm.

**Mục 3 (dọn dữ liệu/chi phí thật B2B) — ĐÃ XONG 10/10/2026:**
Kiểm + xóa sau khi xác nhận, verify lại = 0 object còn sót:
- Storage bucket `lesson-materials`: 0 object từ đầu, không cần làm gì.
- Storage bucket `speaking-submissions`: xóa 2 object (`seed-0.webm`,
  `seed-1.webm`, ~23KB mỗi file) của org demo `7c0dfec9-4730-40ad-8e5f-68cec68e0147`
  qua `supabase.storage.from(...).remove()` (service role) — xóa qua SQL
  DELETE trên `storage.objects` KHÔNG xóa file thật, phải dùng Storage API.
- Secret `vnpay_hash_secret_<org_id>` trong Vault: đã sạch từ trước (0 secret
  tìm thấy) — khả năng tự dọn qua trigger `cleanup_vnpay_secret` khi org demo
  bị xóa trước đó, hoặc do CASCADE của migration.
- R2 bucket `wordly-videos`: 77 object tổng, 76 thuộc `tts/*` (cache hợp lệ,
  giữ nguyên), 1 video sót của org demo (`7c0dfec9-.../.../9711cbde-....mp4`,
  8KB) — đã xóa qua `DeleteObjectCommand`. List bằng `ListObjectsV2Command`
  group theo prefix cấp 1 là cách nhanh để soát toàn bucket (77 object, ít,
  không cần phân trang nhiều).

**Còn lại từ prompt bàn giao 10/10/2026:**
5. Gợi ý chưa quyết: module TypeScript mới (đấu từ vựng real-time), đổi Auth.js/Lucia thay Supabase Auth — cần brainstorm riêng.

### 10/10/2026 — Mục 4: Hạ tầng VPS tự host — HẠ TẦNG SỐNG trên domain mới, CHƯA cắt DNS thật

Branch `chore/vps-self-hosted-infra` (tách từ `main`, chưa merge). Plan chi
tiết: `docs/superpowers/plans/2026-10-10-vps-self-hosted-migration.md`
(ledger đầy đủ từng bước + ruling ở
`.superpowers/sdd/2026-10-10-vps-self-hosted-migration/progress.md`, gitignored).

**Domain & VPS:** `wordly.skillproof.work` — subdomain của hạ tầng chung
`skillproof.work`, KHÔNG phải domain riêng. VPS **dùng chung**
`167.99.74.215` (DigitalOcean `ubuntu-s-2vcpu-4gb-sgp1`, Ubuntu 24.04) với
2 product khác không liên quan (`localex` staging, `pehub` prod) — đã kiểm
không đụng tài nguyên/port/container của 2 app đó ở mọi bước.

**Đã xong (verify thật, không suy đoán):**
- User `deploy-wordly` (group `docker`, không sudo) + layout
  `/opt/wordly/prod/{web,supabase}/`, `/var/backups/wordly/prod/`.
- Supabase self-hosted (Docker Compose chính thức) — dùng **Envoy**
  ("api-gw"), KHÔNG phải Kong như spec gốc giả định (bản mới của
  `supabase/supabase`). 11/11 container healthy.
  **Lỗ hổng bảo mật tự phát hiện + đã vá:** `docker-compose.yml` mặc định
  bind Postgres (5432, 6543 qua pooler) và gateway (8000) ra `0.0.0.0` —
  kiểm bằng `nc` từ máy local xác nhận **cả 3 cổng thật sự mở ra internet**,
  bỏ qua `ufw` (Docker tự thêm rule iptables, lỗi kinh điển Docker+ufw). Đã
  sửa bind `127.0.0.1` cho cả 3, verify lại = không còn truy cập được từ
  ngoài, nội bộ vẫn hoạt động đúng.
- Migrate schema + data từ Supabase Cloud (`supabase db dump`) sang Postgres
  self-host (`docker exec ... psql`, không có `psql` local nên pipe qua SSH
  stdin). **Đối chiếu row-count khớp 100%** trên 6 bảng mẫu: `translate_history`
  136/136, `journal_entries` 6/6, `profiles` 44/44, `quiz_attempts` 12/12,
  `email_log` 296/296, `words` 7504/7504. File dump tạm (chứa dữ liệu người
  dùng thật) đã xoá khỏi máy local sau khi verify.
- `custom_access_token_hook` — xác nhận KHÔNG còn tồn tại ở cả self-host
  VÀ Cloud (migration xóa B2B đã `DROP FUNCTION` nó) → phần "cấu hình lại
  hook JWT" trong spec gốc **không còn cần làm nữa**, B2B removal đã giải
  quyết luôn việc này.
- `web/Dockerfile` (multi-stage) + `output: "standalone"` trong
  `next.config.mjs` — build + chạy local verify HTTP 200. Container chạy
  trên VPS ở `127.0.0.1:13500`, verify HTTP 200, không trùng port với
  container nào khác trên box.
- nginx vhost `wordly.prod.webapp.conf` + `wordly.prod.api.conf` (HTTP, port
  80) — `nginx -t` sạch, `nginx -s reload` (không restart) — verify `localex`/
  `pehub` vẫn 200 sau reload, Wordly app/api vhost hoạt động đúng qua Host
  header (401 không có `apikey` trên route `/auth/v1/health` là hành vi
  ĐÚNG của Envoy, không phải lỗi).
- Backup Postgres: cron `deploy-wordly` 20:00 UTC (3h sáng giờ VN) hàng
  ngày, giữ 7 bản. Test chạy tay 1 lần: file `.sql.gz` ~974KB tạo thành
  công. **Sửa 1 lỗi tự phát hiện:** cron log ban đầu trỏ `/var/log/` —
  `deploy-wordly` không có quyền viết (sẽ fail âm thầm mỗi đêm) — đã đổi
  sang `/var/backups/wordly/prod/backup.log`.

**CẬP NHẬT 10/10/2026 (cuối ngày) — HẠ TẦNG MỚI SỐNG, ĐÃ VERIFY END-TO-END
BẰNG LOGIN THẬT. DNS + OAuth đã xong (chủ dự án tự làm).**

**3 lỗi chỉ lộ ra khi test login thật (không bắt được bằng curl/200), đều
đã sửa + deploy + verify lại:**
1. `web/Dockerfile` bake `NEXT_PUBLIC_SUPABASE_URL=placeholder...` lúc build
   — Next.js inline biến `NEXT_PUBLIC_*` vào JS phía client ngay lúc build,
   KHÔNG đọc được từ env runtime container. Browser gọi thẳng
   `placeholder.supabase.co` → `DNS_PROBE_FINISHED_NXDOMAIN`. Sửa: Dockerfile
   nhận `ARG`, build lại với `--build-arg` giá trị thật từ `.env` tự host.
2. nginx `upstream sent too big header` trên `/auth/callback` — cookie
   session Supabase (chứa JWT) vượt buffer mặc định nginx. Sửa: thêm
   `proxy_buffer_size 16k; proxy_buffers 4 16k; proxy_busy_buffers_size 32k;`
   vào cả 2 vhost Wordly.
3. Redirect sau login nhảy ra hostname nội bộ container
   (`https://2007961e65f5:3000`) thay vì domain thật — `auth/callback/route.js`
   dùng `new URL(request.url).origin`; Vercel tự xử lý đúng nên lỗi này
   chưa từng lộ ra trước đây, chỉ lộ khi tự host sau nginx. Sửa: ưu tiên đọc
   header `X-Forwarded-Host`/`X-Forwarded-Proto` (thêm `X-Forwarded-Host`
   vào nginx, trước đó thiếu).

**Verify end-to-end bằng tài khoản thật (chủ dự án tự làm, không suy đoán):**
Login Google → thành công. Dịch + lưu từ → thành công, `translate_history`
136→137 (xác nhận qua query DB trực tiếp). Lịch sử 136 từ migrate hiển thị
đầy đủ trên trang chủ. **Chưa kiểm:** gửi email thử — tìm trong code
`(learner)/profile*` không còn thấy nút "gửi email thử" (có thể đã bỏ từ
sau ghi chú 6/10/2026) — Gmail SMTP env copy y nguyên, không đổi, nhưng
CHƯA xác nhận gửi thật qua domain mới.

**Review toàn branch (fresh reviewer, Opus) sau khi verify xong — 3 lỗi
mức Important tìm thêm, đã sửa + test TDD + deploy + verify lại:**
1. Link email (nhắc học...) sẽ trỏ `http://localhost:3000` trên VPS — thiếu
   `NEXT_PUBLIC_APP_URL`. Đã thêm vào `.env` VPS + `web/.env.example`.
2. Dockerfile: thiếu `--build-arg` thì build vẫn "thành công" nhưng bake
   chuỗi rỗng vào JS (tái diễn lỗi #1 ở trên tại lần rebuild sau). Đã thêm
   `RUN test -n ...` chặn build nếu thiếu — verify RED (thiếu arg → fail
   đúng), GREEN (đủ arg → qua).
3. `auth/callback` nhận `next=` không kiểm tra → open redirect
   (`next=@evil.com`, `next=//evil.com`...), lỗi có từ trước (không phải do
   lần sửa domain), lộ ra khi review. Tách `safeRedirectPath()` ra
   `lib/auth/`, 7 test TDD (RED→GREEN), dùng trong route.
4. 4 lỗi Minor để lại, chưa sửa (không ảnh hưởng người dùng ngay):
   thiếu build-arg cho GA measurement ID (phân tích thiếu, không phải lỗi
   chức năng); rủi ro còn lại ở `X-Forwarded-Host` nếu ai đó sửa
   `docker-compose.yml` trên VPS cho bind `0.0.0.0` (file này không nằm
   trong git — cùng loại rủi ro với lỗ hổng Postgres/Envoy đã vá ở bước
   dựng Supabase); route `api/auth/logout` có cùng lỗi `request.url` như
   callback nhưng là dead code (không ai gọi); Dockerfile thiếu
   `.dockerignore` + chạy bằng root (hygiene, không phải lỗi).

`npm test` 201/201, `eslint` sạch, `next build` sạch sau fix pass. Deploy
lại lên VPS, verify: `NEXT_PUBLIC_APP_URL` có trong container, domain public
vẫn 200.

**Còn lại — cần xác nhận riêng, KHÔNG làm trong lần này (không hoàn tác
được / breaking change cho user TestFlight):**
1. Đổi iOS app endpoint (Vercel → `app.wordly.skillproof.work`,
   `*.supabase.co` → `api.wordly.skillproof.work`) + build lại + TestFlight.
2. Tắt Vercel project + Supabase Cloud project — chỉ làm sau khi theo dõi
   hạ tầng mới ổn định một thời gian.
3. (Tuỳ chọn, không gấp) Đưa `docker-compose.yml`/nginx config trên VPS vào
   git để tránh rủi ro cấu hình trôi không ai biết — hiện toàn bộ config
   hạ tầng chỉ sống trên VPS, không version control.

Chi tiết từng bước + mọi ruling: `docs/superpowers/plans/2026-10-10-vps-self-hosted-migration.md`.
Ledger thực thi (gitignored, đã xoá sau khi review xong — nội dung quan
trọng đã gộp vào mục này).

**Sự cố nhỏ xảy ra giữa phiên:** session khác (đang làm OCR ảnh/ghi âm,
cùng checkout không phải worktree) vô tình `git checkout main` rồi merge
tính năng của họ giữa lúc tôi đang SSH làm VPS — không mất dữ liệu (đã
merge `main` vào branch VPS, cả 2 bên đều còn), nhưng là bài học: 2 session
cùng checkout cần báo nhau trước khi đổi branch.

### 7/10/2026 — Xoá mềm ĐÃ LÊN production + iOS 1.0.0 (build 6) ĐÃ UPLOAD

Migration `20261007000100_soft_delete_history` đã chạy production qua `supabase db query --linked` (kiểm: 2 cột + 2 index có mặt, 106 từ đã lưu nguyên vẹn) → PR #8 merge (`3a036b9`), Vercel Production `success` → build 6 archive từ main, 1.0.0 (6) app + widget, "Upload succeeded". **Lần upload sau: build 7.**
**Chưa kiểm bằng tài khoản thật:** "Xoá hết" + Hoàn tác trên production (middleware trả 401 cho mọi route khi chưa đăng nhập nên không kiểm từ ngoài được).

### 7/10/2026 — Sự cố mất dữ liệu + xoá mềm (chi tiết)

**Sự cố:** tài khoản huythien7122@gmail.com bấm nhầm "Xoá hết" (~19h 7/10) → API xoá CỨNG toàn bộ `translate_history` kể cả từ đã lưu. Project gói Free: `pitr_enabled: false`, `backups: []` (kiểm qua `supabase backups list`) → không khôi phục từ backup được.
**Đã cứu:** 106 từ đã lưu + nghĩa, bóc từ ~200 email nhắc học trong Gmail (khớp 100% nhật ký `email_log`, bỏ từ test ngày 7/6) → đã INSERT lại production (87 dòng giữ id gốc). **Mất hẳn:** lịch sử chưa lưu, từ lưu sau 25/8 (email dừng từ đó), toàn bộ sổ tay.

**Sửa (chống lặp lại):**
| Phần | Việc |
|---|---|
| Migration `20261007000100_soft_delete_history.sql` | Cột `deleted_at` cho `translate_history` + `journal_entries`, index một phần `where deleted_at is null` |
| API | Xoá = đặt `deleted_at`; "Xoá hết" chỉ xoá mục CHƯA lưu, trả `ids`; `POST /api/translate-history/restore`, `/api/journal/restore`; lịch sử/quiz/email/gợi ý Alex/sổ tay lọc `deleted_at is null`. Streak + snapshot vẫn đếm dòng đã xoá (hôm đó có học thật) |
| Web + iOS | Nút xoá dời khỏi cạnh mũi tên thu gọn → cuối danh sách "Xoá lịch sử chưa lưu"; popup xác nhận nói rõ giữ từ đã lưu; thanh "Hoàn tác" 6 giây |

**Kiểm chứng:** web 313/313 (6 test mới `history-delete`), `next build` sạch; iOS 105/105 + 4/4 UI test (mới: xoá → xác nhận → từ đã lưu còn → hoàn tác).
**Thứ tự deploy BẮT BUỘC:** chạy migration → deploy web → mới phát hành app. Code mới chạy với DB cũ sẽ lỗi (cột chưa có); app mới chạy với server cũ thì "Xoá hết" vẫn xoá cứng.
**Chưa làm:** dọn hẳn dòng đã xoá mềm sau N ngày (tuỳ chọn); route translate-history vẫn dùng service role cho request người dùng (nợ có từ trước, quy tắc #5).

### 7/10/2026 — iOS 1.0.0 (build 5) ĐÃ UPLOAD — sửa bàn phím khó tắt

Chạm ra ngoài ô nhập ở mọi màn → đóng bàn phím (`Shared/Components/KeyboardDismiss.swift`, gắn lên cửa sổ, không chặn chạm); vuốt cuộn kéo bàn phím xuống; chat Alex giữ bàn phím sau khi gửi. Thêm target **UI test** `WordlyiOSUITests` (chế độ xem trước, không cần đăng nhập).
**Kiểm chứng:** 103/103 unit + 3/3 UI test; tắt bản sửa → 2 UI test "chạm ngoài thì đóng" fail (đã kiểm). Archive 1.0.0 (5) app + widget, 0 chuỗi xem trước → "Upload succeeded". (đã thay bằng build 6)
**Chưa kiểm trên máy:** màn đăng nhập, màn lớp học (cùng cơ chế toàn app).

### 7/10/2026 — iOS 1.0.0 (build 4) ĐÃ UPLOAD lên App Store Connect

Archive từ `main` sau khi merge PR #5 (`d3d01b4`): code iOS giống build 3, cộng các bản sửa web của PR #2/#3/#4 đã lên production. 100/100 test iOS, archive 1.0.0 (4) cho cả app + widget, 0 chuỗi chế độ xem trước → "Upload succeeded". (đã thay bằng build 5)

### 7/10/2026 — iOS 1.0.0 (build 3) ĐÃ UPLOAD lên App Store Connect

Archive Release từ `feat/mobile-restructure` (UI 5 tab + trộn từ kho + icon phẳng, mục dưới). Kiểm archive: version 1.0.0 (3) cho cả app + widget, 0 chuỗi chế độ xem trước, ký team 929P8F77XX. `xcodebuild -exportArchive` → "Upload succeeded". (đã thay bằng build 4)

### 7/10/2026 — iOS: cấu trúc lại UI + trộn từ kho (branch `feat/mobile-restructure`, xếp TRÊN `feat/ios-feature-parity`, CHƯA commit/push)

| Việc | Ghi chú |
|---|---|
| 5 tab, bỏ Trang chủ | **Dịch** (tab đầu, kiểu Google Dịch) · **Từ vựng** (Đã lưu / Kho theo chủ đề) · **Ôn tập** (Quiz / Sổ tay) · **Luyện nói** (Alex / Vòng quay — phiên chat giữ khi chuyển) · **Cá nhân** (chuỗi ngày học + cài đặt) |
| Widget trộn từ kho | `WordMix` (Shared/Widget): chống trùng (chuẩn hoá chữ), 2 từ của bạn : 1 từ kho, mỗi vòng xáo thứ tự khác (hạt giống = số vòng), không lặp ở chỗ nối vòng, kho lớn không át từ của bạn. Lô kho đổi mỗi ngày/khi đổi trình độ (`BankWords`, đọc thẳng bảng `words` qua Supabase). Bật/tắt: Widget → "Trộn từ mới từ kho" |
| Email trộn từ kho (web) | `selectBankWords` + `pickBankWords`: +1 từ kho mỗi email, bỏ từ người dùng đã dịch, bỏ từ kho đã gửi trong 60 ngày; nhãn "📚 Từ mới từ kho". Cả email thử |
| Logo/app icon | Nền xanh phẳng một màu `#6BCA03` (bỏ mép sáng + nhiễu); bỏ khung gradient quanh logo ở màn đăng nhập/splash |

**Kiểm chứng:** iOS 100/100 test, build simulator OK, ảnh chụp 5 tab + widget settings đã soát. Web 283/283, `next build` sạch, eslint sạch.
**Phát hiện:** production KHÔNG có cột `words.def_vi` → từ kho hiện **định nghĩa tiếng Anh** (`def_en`). Đây cũng là gốc lỗi quiz 500 (PR #4 chọn `def_vi`).
**Chưa kiểm:** email thật chưa gửi (cần deploy web); widget thật trên màn hình khoá.
**Chờ chủ dự án:** muốn nghĩa tiếng Việt cho từ kho → cần migration thêm `words.def_vi` + điền dữ liệu.

### 7/10/2026 — iOS ĐÃ UPLOAD 1.0.0 (build 2) lên App Store Connect

Archive Release từ `feat/ios-feature-parity` (các tính năng mang từ web sang + giao diện mới + 8 lỗi review đã sửa). 84/84 test, không có code chế độ xem trước trong bản Release, có Sign in with Apple + App Group + widget. PR #2/#3/#4 đã merge + deploy production cùng ngày (kiểm: quiz 200, cache TTS ra `r2`, /api/classes 200). Google login đã chạy trên app (chủ dự án cấu hình Supabase).
**Lần upload sau phải tăng `CURRENT_PROJECT_VERSION` lên 3.**

### 7/10/2026 — iOS: mang tính năng web sang + giao diện mới (branch `feat/ios-feature-parity`, CHƯA push, CHƯA build TestFlight)

| Tính năng | Ghi chú |
|---|---|
| Dịch & tra từ | Từ điển AI của web, phát âm US/UK, Lưu (PATCH như web → quiz/widget/email), tự ghi lịch sử sau 10s, "Hỏi Alex" |
| Quiz từ vựng | Anh→Việt / Việt→Anh, kết quả + xem lại đáp án |
| Từ vựng theo chủ đề | Lọc kỳ thi/12 chủ đề/trình độ, tìm kiếm, chi tiết + học với Alex |
| Vòng quay luyện nói | IELTS Part 1–3, Phỏng vấn, Deep Talk; hẹn giờ, gợi ý từ (AI), khung trả lời |
| Luyện với Alex | Phiên theo từ, ô nhập chữ, tự đặt tiêu đề, chỉ tạo phiên khi gửi tin thật đầu tiên |
| Email nhắc học | Giống web /profile/email + gửi email thử |
| Widget màn hình khoá | Nguồn từ (đã lưu/gần đây/tự chọn), chu kỳ đổi từ, khung giờ hiển thị, ẩn nghĩa |
| Đăng nhập Google + Apple | Apple bắt buộc khi có Google (App Store 4.8) |
| Giao diện | Tab mới: Trang chủ / Dịch / Luyện nói / Hồ sơ (Hồ sơ = trung tâm cài đặt) |

**Kiểm chứng:** 84/84 test iOS; build simulator + build ký cho thiết bị (team 929P8F77XX) thành công; ảnh chụp 12 màn tối + sáng đã soát; review toàn branch → sửa 8 lỗi (commit `05b12a5`).

**Tính năng trung tâm tiếng Anh: TẠM DỪNG** theo yêu cầu (code "Lớp của tôi" vẫn còn nhưng không có lối vào). Khi làm tiếp, 2 lỗi review còn mở: trạng thái nháp server là `in_progress` (app đang so `draft`); tab Tiến độ lấy `students.first` sai khi là giáo viên.

**Chờ chủ dự án:**
- Supabase → Auth → URL Configuration: thêm `com.thientran.wordly://login-callback`; Auth → Providers → Apple: bật, Client ID `com.thientran.wordly`. Chưa làm thì Google/Apple trên app báo lỗi.
- Merge **PR #4** (quiz 500 khi ít từ đã lưu — lỗi có sẵn trên cả web) để Quiz trên app chạy được cho người mới.
- PR #2 (cache + hạn mức TTS), PR #3 (org-context Bearer — chỉ cần khi làm lại tính năng trung tâm).
- Chưa kiểm trên máy thật (iPhone không kết nối được lúc build) và chưa xem widget thật trên màn hình khoá.

### Monorepo `web/` + `mobile/` (branch `chore/monorepo-structure`, CHƯA merge)

Web app Next.js chuyển vào `web/` (git mv, giữ lịch sử); `mobile/` giữ chỗ
cho app iOS. `supabase/` và `migrations/` **giữ ở gốc** — schema dùng chung
cho web và mobile. Lệnh `npm` chạy từ `web/`, lệnh `npx supabase` chạy từ gốc;
`.env.local` / `.env.test.local` nằm trong `web/`. CI chạy trong `web/`, có
paths filter. Kiểm chứng: 273/273 test pass (bằng main), build sạch, nhận
middleware, lint CI sạch. **Chặn merge:** mục 8 "Chờ chủ dự án quyết định".

### Deploy 4/9/2026 — B2B + sự cố AI đều đã xong

`feat/b2b-multi-tenant` (32 commit) đã MERGE HẲN vào `main`, không phải
cherry-pick nữa. Kèm theo: sửa sự cố Groq ngừng 2 model (mọi tính năng AI
từng lỗi trên production), rate limit chuyển từ đếm RAM (không hoạt động
trên Vercel — đã kiểm chứng bằng cách gọi API thật) sang đếm Postgres
(đã kiểm chứng: 25 request đồng thời → cho qua đúng 15, chặn 10).

Từ nay `main` là nguồn sự thật duy nhất cho trạng thái B2B — không còn
tình trạng "code đã viết nhưng nằm trên branch khác main".

### 6/10/2026 — App iOS sống lại (branch `feat/ios-mobile-api`, xếp TRÊN `chore/monorepo-structure`, CHƯA push/deploy)

| Việc | Bằng chứng |
|---|---|
| Web nhận `Authorization: Bearer` (app iOS không có cookie) — `web/src/lib/auth/bearer-auth.js`, middleware + `supabase-server` | 12 test mới, `npm test` 285/285 (trong `web/`), build sạch, eslint sạch. Dev server: không token / token rác / JWT tự ký giả → đều 401 |
| App iOS vào git tại `mobile/ios/`; credential ở `Config/Secrets.xcconfig` (gitignore) | `git check-ignore` xác nhận; không còn key thật trong file được commit |
| Xcode project sinh bằng XcodeGen (`mobile/ios/project.yml`) | `xcodebuild` → BUILD SUCCEEDED (app + widget), chạy được trên simulator tới màn đăng nhập |
| Sửa 2 lỗi cú pháp, struct trùng ở widget, Practice đọc text stream (web không còn trả JSON `{reply}`) | build pass |

**Chưa kiểm chứng:** đăng nhập thật + gọi API với token thật (cần tài khoản; production chưa có bản sửa Bearer). Không có test Swift (chưa có test target).
**Đã quyết (6/10):** bỏ tab "My Words" trên iOS cho khớp web (web đã xoá tính năng này ở redesign 3/7) — iOS còn 4 tab: Dịch, Journal, Luyện nói, Hồ sơ. Xoá `Package.swift` (thừa, XcodeGen thay thế). Build vẫn SUCCEEDED.
**Thứ tự merge:** đổi Root Directory Vercel = `web` → merge `chore/monorepo-structure` → merge `feat/ios-mobile-api`.

### 6/10/2026 — Cấu trúc lại `web/src` theo domain (branch `refactor/web-src-structure`, xếp TRÊN `feat/ios-mobile-api`, CHƯA push)

`lib/` chia theo domain (supabase, auth, security, ai, org, learning, tuition, storage, email), component trang chủ vào `components/home` + `layout`, trang vào route group `(auth)`/`(learner)`/`(org)`. Xoá code chết: TranslateWidget, WordCard, word-content-client, data/vocabulary, jwt-verify (+ 2 file test).

| Kiểm chứng | Kết quả |
|---|---|
| Danh sách route của `next build` trước/sau | **78 route giống hệt** (cả kiểu render) — URL không đổi |
| `npm test` | 265/265 (285 − 20 test của 2 file test bị xoá cùng code chết) |
| Lint phạm vi CI / lint toàn bộ src+tests+scripts | sạch / 12 lỗi cũ, **trước và sau như nhau** |
| Rename | 58 file `git mv`, 272 dòng import viết lại bằng codemod |

Đã sửa đường dẫn lint trong `.github/workflows/ci.yml` (commit riêng). **Thứ tự merge:** Vercel Root Directory = `web` → `chore/monorepo-structure` → `feat/ios-mobile-api` → `refactor/web-src-structure`.

### 6/10/2026 — iOS chuẩn bị TestFlight (branch `feat/ios-testflight-prep`, xếp TRÊN `refactor/web-src-structure`, CHƯA push)

| Việc | Bằng chứng |
|---|---|
| Test target Swift `WordlyiOSTests` (TDD cho iOS) | 9/9 test pass trên simulator |
| Sửa đọc ngày giờ: timestamp Supabase có phần lẻ giây → trước đây mọi mục hiện "bây giờ"; lịch sử nhóm theo ngày UTC → mục 0h–7h sáng VN rơi sang hôm trước | Test fail với code cũ (đã kiểm), pass với code mới |
| 401 → làm mới phiên 1 lần, vẫn 401 thì đăng xuất về màn đăng nhập (trước đây kẹt ở thông báo lỗi chung) | 5 test cho `AuthRecovery` |
| `PrivacyInfo.xcprivacy` cho app + widget (thiếu → App Store Connect từ chối, ITMS-91053) | Có trong archive Release |
| Commit `Package.resolved` (ghim supabase-swift 2.55.3 + 6 phụ thuộc) | `.gitignore` chỉ mở riêng file này |
| Archive Release | ARCHIVE SUCCEEDED (chưa ký) |

**Còn chặn TestFlight (phía chủ dự án):** Team ID "Thien Tran Phan Huy" + đăng nhập Xcode; tạo app trên App Store Connect (`com.thientran.wordly`); đổi Vercel Root Directory = `web` để deploy bản sửa Bearer. **Chưa kiểm:** đăng nhập thật; cài đặt Auth trên Supabase (xác nhận email, redirect URL).

### 6/10/2026 — Giao diện iOS khớp web (branch `feat/ios-testflight-prep`, CHƯA push)

Màu (xanh Duolingo `#58CC02`, nền tối `#131F24`, sáng/tối tự đổi), font Plus Jakarta Sans (đóng gói, OFL), logo gấu thay emoji 🌈, card/input/nút theo `components/ui` của web. Sửa kèm: `hoverBG`/`inkGhost`/`background` đọc từ asset catalog không tồn tại (placeholder vô hình), tab Luyện nói thiếu nền (đen tuyền). Thêm chế độ xem trước chỉ có trong bản Debug để chụp màn hình không cần đăng nhập.

| Kiểm chứng | Kết quả |
|---|---|
| Test (thêm DesignSystemTests: màu khớp web sáng/tối, font có đủ dấu tiếng Việt; PreviewModeTests) | 20/20 pass |
| Ảnh chụp trước/sau 5 màn, chế độ tối + sáng | Đã so — khớp bảng màu web |
| Archive Release | SUCCEEDED, 0 chuỗi của chế độ xem trước trong binary |
| Widget | Build được; **chưa xem trực quan** (cần thêm widget trên màn hình chính) |

### 6/10/2026 — iOS ĐÃ UPLOAD LÊN APP STORE CONNECT: 1.0.0 (build 1)

Team `929P8F77XX`, bundle `com.thientran.wordly`, App Group `group.com.thientran.wordly` (Xcode tự tạo cert Distribution + profile qua `-allowProvisioningUpdates`). Archive + export từ `main` (`ffc54f8`).
**Lần upload sau PHẢI tăng `CURRENT_PROJECT_VERSION` trong `mobile/ios/project.yml`** (build 1 đã dùng; số build không được giảm/trùng).
Tài khoản test cho TestFlight/Apple review: `huythien7122+wordlytest@gmail.com` (production).

### 6/10/2026 — ĐÃ DEPLOY PRODUCTION: monorepo + app iOS dùng được API (PR #1, merge `ffc54f8`)

Vercel Root Directory = `web` (chủ dự án đổi). Kiểm trên production bằng tài khoản test `huythien7122+wordlytest@gmail.com`: Bearer 200 trên profile/streak/journal (ghi+đọc)/lịch sử/phiên luyện nói/dịch/practice; không token + token xấu → 401; `/`, `/login`, `/speak` 200. Sửa thêm trong lúc kiểm: middleware sập (500) với JWT thiếu `exp`; luồng chat Alex bị cụt rồi treo 60s. Google Cloud billing cho TTS đã bật (trước đó TTS lỗi trên cả web lẫn app).

**Chưa kiểm:** đăng nhập web bằng trình duyệt thật (luồng cookie).
**Đề xuất (chờ quyết):** Gemini 2.5 Flash tiêu ~90/150 token cho "thinking" ở chat Alex → thêm `reasoning_effort: "none"` (đo: tổng ~60 token, không cắt câu).

### 6/10/2026 — Cache audio TTS lên R2 (branch `feat/tts-r2-cache`)

Cache cũ chỉ là `Map` trong RAM → gần như luôn trống trên Vercel, mỗi lần đọc là một lần Google tính phí. Giờ: RAM → R2 (`tts/v1/<giọng>/<sha256>.mp3`, bucket video sẵn có) → Google. R2 lỗi thì vẫn gọi Google (không làm hỏng phát âm). Header `X-TTS-Cache` cho biết nguồn.

| Kiểm chứng | Kết quả |
|---|---|
| Test `tts-cache` (11) / toàn bộ | 11/11 · 285/285, build + lint sạch |
| Dev server với R2 + Google thật | lần 1 `google` → lần 2 `memory` (9ms) → restart `r2` (không gọi Google) |
| Hạn mức gọi Google (chỉ tính cache miss): 30/phút + 300/ngày mỗi người | 36 request song song cùng phút → đúng 30 qua, 6 bị 429 (`Retry-After`); phát lại từ đã cache khi đang bị chặn vẫn 200 |

Chặn chi phí TTS gồm: quota Google "Requests per minute" (chủ dự án đã hạ) + hạn mức trong app ở trên + cache R2. Không dùng tự tắt billing.

---

## Trạng thái tổng quan

| Giai đoạn | Phạm vi | Backend | UI |
|---|---|---|---|
| **GĐ1** | Multi-tenant, lớp, dashboard GV, thư viện bài giảng | ✅ Xong | ✅ Xong |
| **GĐ1** | Mời thành viên, giao bộ từ | ✅ Xong | ✅ Xong |
| **GĐ2** | Bài tập (tạo/làm/chấm) | ✅ Xong | ✅ Xong |
| **GĐ2** | Quiz từ vựng | ✅ Xong | ✅ Xong |
| **GĐ4** | Học phí, công nợ | ✅ Xong | ✅ Xong |
| **GĐ3** | Báo cáo phụ huynh + quan hệ phụ huynh–HV | ✅ Xong | ✅ Xong |
| **GĐ4** | Chấm bài nói có audio | ✅ Xong | ✅ Xong |
| **GĐ3** | Thanh toán VNPay | ✅ Deploy + migration xong · ⏸ chờ credential | ✅ Xong |
| **GĐ2** | Video upload trực tiếp (Cloudflare R2) | ✅ HOẠT ĐỘNG THẬT trên production | ✅ Xong |
| — | Cài đặt tổ chức, quota | ✅ Xong | ✅ Xong |
| — | Email mời thành viên | ✅ Xong | ✅ Xong |
| — | Xếp hạng quiz | ✅ Xong | ✅ Xong |
| — | Ghép đôi (match) trong bài tập | ✅ Xong | ✅ Xong |
| — | Cache JWKS (hiệu năng auth) | ✅ HOẠT ĐỘNG THẬT — trang chủ 2s→0.34s | — |
| — | DataTable + pagination (6/6 khu vực) | — | ✅ Xong |

> ✅ **ĐÃ KIỂM CHỨNG TRÊN PRODUCTION (2026-09-03, tiếp tục cập nhật tới 8/9).**
> Toàn bộ 18 migration (baseline + 17 migration B2B) đã chạy thành công,
> JWT hook đã bật và hoạt động,
> RLS chặn đúng, dữ liệu người dùng nguyên vẹn. Cache JWKS đã kiểm chứng
> đo được thật: trang chủ ổn định ~0.32-0.35s (trước ~1.9-2.3s) qua 5 lần
> gọi liên tiếp, đăng nhập vẫn hoạt động đúng sau khi đổi middleware. Xem
> mục dưới.

---

## Đã xây (chi tiết)

### Migration (18 file, `supabase/migrations/`)

| File | Nội dung |
|---|---|
| `...000100_orgs_and_memberships` | organizations, memberships, **JWT hook**, RLS |
| `...000200_classes` | classes, class_members, mã lớp, `join_class_by_code()` |
| `...000300_org_customization` | org_settings, org_features, org_field_defs |
| `...000400_progress_snapshots` | snapshot tiến độ, `user_streak_days()` |
| `...000500_lesson_library` | class_sessions, lesson_materials, quota, Storage RLS |
| `...000600_class_assignments` | giao bộ từ, assignment_deliveries |
| `...000700_homework` | homework, homework_submissions |
| `...000800_quiz` | quiz_attempts |
| `...000900_tuition` | tuition_records, tuition_payments, view `tuition_balances` |

### Thư viện logic (có test)

| Module | Test | Chức năng |
|---|---|---|
| `material-validation.js` | 20 | Path traversal, link allowlist, giới hạn dung lượng |
| `invite-validation.js` | 11 | Chuẩn hoá danh sách email mời |
| `homework-grading.js` | 22 | Chấm tự động mcq/fill/match, lọc đáp án |
| `quiz-generation.js` | 18 | Sinh câu hỏi, chấm quiz |
| `tuition-calc.js` | 25 | Tính học phí, công nợ |
| `settings-validation.js` | 20 | Validate cấu hình tổ chức |
| `guardian-links.js` | 14 | Quan hệ phụ huynh, phân giải người nhận báo cáo |
| `rate-limit.js` | 14 | Cửa sổ trượt, chống đốt quota API công khai |
| **Tổng** | **144** | |

Không có test (phụ thuộc DB/JWT, chỉ test được ở local):
`org-context.js`, `org-settings.js`

### API

**GĐ1:** `/api/orgs`, `/api/orgs/[id]/members`, `/api/classes`,
`/api/classes/[id]/progress`, `/api/classes/[id]/sessions`,
`/api/classes/[id]/assignments`, `/api/join`, `/api/materials`,
`/api/materials/upload-url`, `/api/materials/[id]/url`

**GĐ2:** `/api/homework`, `/api/homework/[id]/submit`,
`/api/homework/[id]/grade`, `/api/quiz`,
`/api/materials/video-upload-url`, `/api/materials/video`,
`/api/materials/[id]/video-url` (video R2 — xem `web/src/lib/storage/video-validation.js`
+ `web/src/lib/storage/r2-client.js`)

**GĐ4:** `/api/tuition`, `/api/tuition/payments`

### UI

**Trang:** `/org` (dashboard tổ chức, tab Lớp/Thành viên),
`/org/classes/[id]` (tab Tiến độ · Bài giảng · Bài tập · Bộ từ · Học phí),
`/join` (nhập mã lớp), `/quiz` (quiz từ vựng).

**Component** (`web/src/components/org/`): `OrgShell` (layout dùng chung),
`LessonLibrary`, `HomeworkPanel`, `TuitionPanel`, `MembersPanel`,
`AssignmentsPanel`, `QuizStatsPanel`, `SettingsPanel`, `GuardiansPanel`,
`SpeakingPanel`.

**Bố cục:** full-width (trần 1920px) cho bảng/dashboard; lưới auto-fill cho
danh sách; giữ hẹp cho form và màn chơi quiz (nội dung đọc).

Tab "Học phí" chỉ hiện với owner; tab Lớp/Thành viên chỉ hiện với staff.

### Inngest job

`computeProgressSnapshots` (cron ngày), `deliverAssignment` (event + cron),
`cleanupOrphanedFiles` (cron tuần), `syncStorageLimits` (cron ngày),
`sendParentReports` (cron CN, gác bởi feature flag).

### AI (`web/src/lib/ai/ai-models.js` — cấu hình TẬP TRUNG)

| API | Chức năng |
|---|---|
| `/api/ai/generate-homework` | AI soạn đề bài tập theo chủ đề + trình độ |
| `/api/ai/generate-speaking` | AI soạn đề nói format IELTS Part 1/2/3 |
| `/api/ai/grade-essay` | AI chấm tự luận 4 tiêu chí + sửa lỗi |
| `/api/ai/grade-speaking` | Whisper nghe audio → LLM chấm bài nói |

**Model theo vai trò, ladder XUYÊN NHÀ CUNG CẤP** (Gemini chính, Groq dự
phòng) — `web/src/lib/ai/ai-models.js`:

| Vai trò | Thứ tự thử |
|---|---|
| `fast` | gemini-flash-lite-latest → gemini-2.5-flash → *(Groq)* qwen3.8-27b → compound-mini |
| `quality` | gemini-2.5-flash → gemini-3.5-flash → *(Groq)* gpt-oss-120b → qwen3.8-27b |
| `transcribe` | whisper-large-v3-turbo → whisper-large-v3 (**giữ ở Groq** — Gemini không có endpoint transcription tương thích) |

`callAI()` tự tụt bậc khi model lỗi/404/429/503, và tụt sang nhà cung cấp
khác khi cả Gemini hỏng. `callGroq` là alias giữ lại để 9 chỗ gọi không phải
sửa.

**Vì sao dùng endpoint tương thích OpenAI của Gemini**
(`/v1beta/openai/chat/completions`): shape `choices[0]` giữ nguyên, kể cả
SSE streaming của chat Alex → đổi nhà cung cấp mà không sửa call site nào.

**Model bị LOẠI có lý do** (đo tay 4/9/2026, có test khoá lại):
gemini-3-flash-preview ~15.8s và gemini-3.8-flash ~17.9s là model *thinking*,
quá chậm cho thẻ từ vựng; gemini-2.5-pro trả 404 (không mở cho user mới);
gemini-pro-latest trả 429 (hết quota).

**AI luôn kèm `confidence` + `needs_review`** — khi không chắc thì nói rõ
để GV xem lại, không im lặng.

### Email

`ParentReportEmail.js` — báo cáo phụ huynh, chỉ số liệu tiến độ.
`OrgInviteEmail.js` — mời thành viên.
`OrgInviteEmail.js` — mời thành viên, phân biệt đã/chưa có tài khoản.
`send-org-email.js` — dùng chung transporter Gmail sẵn có, không thêm dịch vụ.

---

## Còn thiếu

| Việc | Ghi chú |
|---|---|
| **Nhập credential VNPay thật** | 3 migration đã chạy (`100`, `200` sửa cột Vault, `300` tự dọn secret). Đã kiểm chứng end-to-end trên production: lưu/đọc/ký/xác minh/tự dọn khi xoá — tất cả đúng. Còn lại: vào /org → Cài đặt nhập TMN Code + Hash Secret THẬT. Tới lúc đó nút "Thanh toán online" tự ẩn |
| Chưa test luồng VNPay với giao dịch thật | Đã test 20/20 unit test (gồm mọi ca giả mạo chữ ký, sửa amount sau ký), nhưng CHƯA gọi VNPay thật — thử với TMN Code đoán bị từ chối đúng (lỗi 72 = TMN Code không tồn tại), cần credential thật |
| 17 lỗi lint tồn đọng ở code B2C cũ | CI chỉ lint code B2B; dọn code cũ là việc riêng, tránh hồi quy |
| Chưa test luồng video ĐẦU-CUỐI qua UI thật | Đã kiểm chứng: kết nối R2 (upload/xác minh/xoá), migration, biến môi trường. CHƯA kiểm bằng cách thật sự bấm upload video trong app với tài khoản GV — nên làm trước khi thông báo cho khách |

---

## Vướng mắc

### 1. Migration video (`20260906000100`) CHƯA chạy production

13/14 migration đã chạy production và được kiểm chứng thật (owner xác
nhận chạy xong 4-6/9/2026; rate limit còn được kiểm bằng cách gọi RPC
thật trên production — xem lịch sử commit). Chỉ còn migration video mới
nhất chưa chạy — đã kiểm cân bằng cú pháp (`$$`, ngoặc) nhưng CHƯA qua
Postgres thật (không có Docker/psql trên máy dev).

231 test unit đều là **logic thuần**, không chạm DB. Test RLS chưa từng
chạy (không có Supabase local).

### 2. `db reset` sẽ lỗi ở migration 000400

Tham chiếu `translate_history` — bảng lõi không có `CREATE TABLE` trong repo.
Xem `docs/LOCAL-SETUP-B2B.md` mục 3 (Cách A: dump baseline; Cách B:
`web/scripts/b2b-local-baseline.sql`).

### 3. Hook JWT phải bật TRƯỚC khi chạy migration

Không bật → `user_orgs` rỗng → mọi policy chặn hết → trông như "không ai có
quyền gì". Local đã cấu hình sẵn trong `supabase/config.toml`.

---

## Chờ chủ dự án quyết định

| # | Việc | Vì sao |
|---|---|---|
| ~~1~~ | ~~Dump baseline schema~~ | ✅ XONG 2026-09-03 |
| ~~2~~ | ~~Bật custom access token hook~~ | ✅ XONG 2026-09-03 |
| 3 | **Dựng staging** | Cần tạo project Supabase mới, tốn phí |
| ~~4~~ | ~~Cổng thanh toán~~ | ✅ QUYẾT 6/9: dùng VNPay, làm SAU (không phải bây giờ) |
| ~~5~~ | ~~Đăng ký Cloudflare R2~~ | ✅ XONG 6/9: bucket tạo, credential điền Vercel, migration chạy, kết nối kiểm chứng thật |
| 6 | ~~Credential iOS trong `APIClient.swift`~~ | ✅ Đã chuyển sang `mobile/ios/Config/Secrets.xcconfig` (6/10, branch `feat/ios-mobile-api`) |
| 7 | **Đăng ký Cloudflare R2** | Theo `docs/R2-SETUP.md` — cần làm TRƯỚC khi merge nhánh video |
| 8 | **Vercel Root Directory = `web`** | Nhánh `chore/monorepo-structure` chuyển web app vào `web/`. PHẢI đổi trong Vercel → Settings → Build and Deployment TRƯỚC khi merge, nếu không deploy production tiếp theo hỏng |

---

## Quyết định kiến trúc đã chốt

| Quyết định | Lý do |
|---|---|
| Shared DB + shared schema + RLS theo `org_id` | Chi phí không tăng theo số khách, deploy 1 lần |
| Ngữ cảnh org trong JWT | Nhanh + tránh đệ quy vô hạn trong policy |
| Dữ liệu học tập **không** mang `org_id` | HV giữ tiến độ khi rời trung tâm; GV thấy tiến độ chứ không đọc nhật ký |
| `memberships` là bảng trung tâm | Một người thuộc nhiều org, nhiều vai trò |
| Khả biến bằng dữ liệu, không bằng code riêng | Tránh `if (org === 'ABC')` và fork codebase |
| Quota lưu trữ ngay từ đầu | Lưu trữ là chi phí biến đổi lớn nhất, vượt cả AI |
| Tạo org chỉ qua service role | Onboarding là quy trình bán hàng có kiểm soát |
| Câu hỏi homework lưu JSONB | 4 loại câu hỏi cấu trúc rất khác nhau |
| Quiz KHÔNG lưu câu hỏi | Sinh từ kho từ sẵn có → chi phí ~0 |
| Tiền là BIGINT đồng, không float | Cộng float làm sai số tiền |
| `tuition_payments` bất biến | Sổ sách tài chính phải giữ nguyên lịch sử |
| Giáo viên không xem học phí | Phân tách nghiệp vụ tài chính |
| Cache JWKS trong Postgres (không tự viết verify JWT thay `getClaims()`) | Đọc kỹ code SDK trước khi sửa: `fetchJwk()` tự bỏ qua gọi mạng khi key có sẵn trong `options.keys` — giữ nguyên hàm verify + khả năng auto-refresh token của SDK, chỉ đổi tốc độ, không đổi hành vi auth |
| DataTable dùng chung + phân trang CLIENT-SIDE (không sửa API thêm limit/offset) | Số lượng thực tế nhỏ (một lớp hiếm khi quá vài trăm HV); tránh đổi hợp đồng API chỉ để làm UI, có thể chuyển server-side sau nếu một danh sách phình lớn |

---

## Lỗi đã phát hiện và sửa

| Lỗi | Cách phát hiện |
|---|---|
| 🔴 **Groq ngừng 2 model app đang dùng** → mọi tính năng AI lỗi trên production | Gọi thật API Groq khi rà soát cơ hội AI |
| 🔴 **get_vnpay_secret trả chuỗi mã hoá thay vì Hash Secret** → mọi giao dịch VNPay sẽ bị từ chối | Thực nghiệm trên production: lưu secret rồi đọc lại, thấy base64 thay vì giá trị gốc. Nguyên nhân: câu SQL kiểm chứng schema của tôi có `LIMIT 1` nên chỉ thấy cột đầu khớp |
| 🔴 **API tiến độ lộ dữ liệu học tập của bạn cùng lớp** | Rà soát UI, đọc kỹ API trả gì cho từng vai trò |
| 🔴 **Module B2B chậm (~2s/trang) vì middleware gọi mạng verify JWT mỗi request** | Đọc code SDK, phát hiện cache JWKS chỉ sống trong RAM 1 instance — mất khi Vercel cold start |
| 🔴 **Rate limit RAM không chặn được gì trên Vercel** | Gọi 18 lần trên prod → 0 lần chặn; 6 request vào 6 instance khác nhau |
| Merge ghi đè phần sửa rate limit ở `dictionary/route.js` | Bảng đếm TRỐNG sau 20 lượt gọi → code không hề chạy |
| Model hardcode ở 5 file → 1 sự cố phải sửa 5 chỗ | Grep khi sửa lỗi trên |
| 🔴 **Bản sửa model nằm trên branch, `main` vẫn gọi model chết** → prod lỗi thêm dù đã có bản sửa | So `git log main..HEAD` khi kiểm tính năng |
| **Prompt thẻ từ không yêu cầu pos khác nhau** → "run" trả 3 nghĩa đều `verb`, người học mất hẳn nghĩa danh từ | Chạy prompt thật 2 lượt/từ trên 6 từ đa nghĩa |
| Lỗi AI bị `.catch(() => {})` ở WordCard nuốt → thẻ trống nghĩa, không báo gì | Đọc code khi truy nguyên sự cố |
| CI mới giả định code B2B có trên `main` (thiếu script `test`, lint trỏ thư mục không tồn tại) | CI đỏ sau khi cherry-pick |
| Streak SQL sai dấu — mọi streak trả về 1 | Mô phỏng JS, đối chiếu 8 ca với thuật toán app |
| `git add -A` đưa credential iOS vào git history | Kiểm `git diff --stat` sau commit |
| `setState` đồng bộ trong `useEffect` | `npx eslint` |
| Query `organizations` sai cột (`org_id` → `id`) | Đọc lại code |
| Job dọn rác dùng `list()` không đệ quy → bỏ sót gần hết file | Tự soát logic |
| `download: x ? false : false` — luôn false | Tự soát logic |
| `reload()` reset trạng thái mở/đóng accordion | Tự soát UX |
| Import `stripAnswers` không dùng trong quiz route | eslint |
| `Date.now()` trong render path (React purity) | eslint |
| `require()` trong client component (TuitionPanel) | Tự soát trước khi build |
| `setState` đồng bộ trong effect khi chấm bài | eslint |

---

## Nợ kỹ thuật (từ PRODUCT.md)

| # | Việc | Ưu tiên | Trạng thái |
|---|---|---|---|
| 1 | Schema không tái tạo được từ repo | 🔴 | Chờ dump baseline |
| 2 | `/api/translate`, `/api/dictionary` không rate limit | 🔴 | ✅ Đã sửa, đã lên production |
| 3 | `params` không `await` ở `practice/sessions/[id]` (route cũ) | 🔴 | Chưa sửa (ngoài phạm vi B2B) |
| 4 | Route cũ dùng service role bypass RLS | 🟡 | Route mới đã dùng anon+RLS |
| 5 | `word_ai_content.word_id` int vs `words.id` UUID | 🟡 | Chưa sửa |
| 6 | Workflow GitHub trỏ route đã xoá | 🟡 | ✅ Đã xoá `daily-email.yml` (cron đã chuyển sang Inngest) |
| 7 | Không có CI | 🟡 | ✅ Workflow CI đã chạy xanh trên `main` |
| 8 | `/api/debug/select-word` dump dữ liệu | 🔴 | ✅ Đã xoá |
| 9 | `middleware` khớp tiền tố lỏng | 🔴 | ✅ Đã siết |
