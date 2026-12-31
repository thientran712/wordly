# Plan: UI Cozy Journey, Phase 2: Vỏ app mới, mọi tính năng cũ ở chỗ mới

> Spec: `docs/superpowers/specs/2026-12-28-ui-cozy-journey-design.md` (§4, §5, §6, §7.1, §8.1 Phase 2, §8.3).
> Nền: Phase 1 (PR #109 web, #110 iOS draft). Trạng thái: **ĐÃ DUYỆT 31/12/2026** (plan + Q1–Q7).

## Mục tiêu

Mọi tính năng đang có chạy trong vỏ 5 tab mới (Dịch · Hành trình · Ôn tập · Thi đấu · Tôi), vẽ bằng token/
component Cozy. **Chỉ đổi lớp trình bày**, logic + API giữ nguyên, trừ một thứ backend mới: `profiles.journey_goal`.
Xong phase này là **điểm ship được** (web bật `UI_V2`, iOS build mới) — chỉ khi chủ dự án ra lệnh.

Không làm ở phase này: ★ của Dịch (Giải mã câu, Sắc thái, "Dễ nhầm", cụm, nối chặng), hộp thư tin nhắn (Phase 3),
Hành trình thật (Phase 4), XP/chuỗi ngày/Lv (Phase 5), Thi đấu (Phase 6).

## Quyết định cần chủ dự án duyệt

| # | Vấn đề | Đề xuất |
|---|---|---|
| Q1 | Spec: web chạy song song UI cũ/mới bằng `UI_V2` + `UI_V2_TEST_USERS`. Chưa rõ cờ quyết ở đâu, khách thì sao. | Một hàm thuần `uiVersion({ flag, testUsers, email })` → `"v1" \| "v2"`. `UI_V2` = `off` (mặc định) / `test` (chỉ email trong `UI_V2_TEST_USERS`) / `all`. Khách chỉ thấy v2 khi `all`. Đọc ở server (layout gốc + từng `page.js`), mỗi `page.js` chọn component cũ hoặc mới. Component mới ở `components/v2/<màn>/`, **không sửa** component cũ. |
| Q2 | Phase 2 chạm gần hết màn hai nền tảng — một lần duyệt cuối thì sửa lại rất đắt. | Chia 6 lát (A–F bên dưới), mỗi lát có ảnh. **Dừng duyệt ảnh sau lát A+B** (vỏ + Dịch, chốt cảm giác chung). Các lát C–F làm liền, gửi ảnh từng lát nhưng không dừng chờ; sửa góp ý cuối phase. |
| Q3 | iOS có 20 file UI test, nhiều test đi theo đường cũ (tab "Từ vựng", "Cá nhân"…). Vỏ mới làm chúng vỡ dù tính năng còn. | Được sửa **đường đi** (bấm tab nào, nút nằm đâu) và giữ `accessibilityIdentifier` cũ khi còn ý nghĩa. **Không sửa kỳ vọng** (cái được kiểm). Test billing/hạn mức (`ImageVoiceLimitUITests`, test Pro, `ProfileNoStreakUITests`) không đổi kỳ vọng; phải đổi thì dừng hỏi. Mỗi test đổi đường đi ghi vào PROGRESS. |
| Q4 | Xoá bảng màu/component cũ khi nào. | iOS: thay thẳng (spec: không giữ hai giao diện), xoá màu `WordlyColors` cũ cuối lát F khi không còn chỗ dùng. Web: giữ cũ tới khi `UI_V2=all` chạy ổn ≥ 1 tuần trên production → PR xoá riêng (Phase 2.5). |
| Q5 | Chế độ tối. | Bỏ nút Sáng/Tối. iOS `.preferredColorScheme(.light)` ở gốc + widget; web v2 đặt `color-scheme: light`. Có test: máy đặt tối thì app vẫn sáng. |
| Q6 | `OnboardingUITests/testNewAccountWalksSetupThenMainScreen` fail có từ trước. | Lát A tìm nguyên nhân (≤ 1 giờ). Lỗi test → sửa test; lỗi app → báo trước khi sửa. Lát F vẽ lại onboarding nên cần nền xanh để bắt hồi quy. |
| Q7 | Docker Desktop đang lỗi → không chạy Supabase local, không chạy test RLS, không đăng nhập web local. | Chủ dự án mở lại Docker Desktop trước lát A. Không có thì migration `journey_goal` + test RLS ghi **chưa kiểm**, chờ CI (CI có chạy RLS thật). |

## Nhánh

- Web: `feat/ui-cozy-p2-web` (worktree `../wordly-wt/ui-cozy-p2-web`), tách từ `feat/ui-cozy-p1-web`; rebase lên `main` khi #109 merge.
  Merge vào `main` được giữa chừng vì có cờ (mặc định `off` = production không đổi) — chỉ khi chủ dự án cho.
- iOS: tiếp trên `feat/ui-cozy-ios` (nhánh dài, spec §8). Không build TestFlight.
- Migration `journey_goal`: chỉ chạy local. Production cần chủ dự án đồng ý riêng.

## Cấu trúc file mới

```
web/src/lib/ui/ui-version.js           cờ UI_V2 (hàm thuần)
web/src/lib/routes.js                  mọi đường dẫn + 5 tab (spec §4.0, §9-D8)
web/src/lib/profile/journey-goal.js    inferJourneyGoal, skillFromLevel, levelFromSkill, validate
web/src/lib/billing/pro-card.js        proCardState(status, now) → free|pro|expiring|grace|expired
web/src/components/v2/{shell,translate,review,vocab,me,pro,auth,goal}/
supabase/migrations/20261231000000_journey_goal.sql
mobile/ios/WordlyiOS/App/CozyTabBar.swift, MainShellView.swift
mobile/ios/WordlyiOS/Features/Goal/        GoalPickerView + JourneyGoal.swift (logic thuần)
mobile/ios/WordlyiOS/Features/Pro/ProCardState.swift
```

Logic thuần dùng chung web/iOS (giống Phase 1): bảng ca ở `design/phase2-cases.json` (suy mục tiêu, trình độ,
trạng thái thẻ Pro); test JS và Swift cùng đọc.

---

## Lát A — Nền: cờ, đường dẫn, mục tiêu, vỏ 5 tab

**A1. Cờ + đường dẫn (web).** Test trước `ui-version.test.mjs` (off/test/all, email hoa/thường, khoảng trắng,
khách), `routes.test.mjs` (5 tab trỏ đúng URL hiện có: Dịch `/`, Hành trình `/journey`, Ôn tập `/review`,
Thi đấu `/arena`, Tôi `/profile`; mọi `href` trong `components/v2` lấy từ `routes.js` — quét file; URL cũ
`/vocabulary`, `/speak`, `/pro`… còn trong bảng). `/journey`, `/arena` mới: protected (không thêm `PUBLIC_API_PATHS`),
`/speak` vẫn công khai. Khi `UI_V2=off`, `/journey`, `/arena` trả 404 (test).

**A2. `journey_goal` (DB + API + logic).**
- RED: `journey-goal.test.mjs` — `inferJourneyGoal` (`business→work`, `travel→travel`, `toeic|ielts→study`,
  `daily|null|lạ→daily`), trình độ ↔ `skill_level` (Mới bắt đầu=A2, Nói được chút=B1, Khá tự tin=B2; `skill_level`
  sẵn có → mức gần nhất), validate chỉ nhận 4 giá trị.
- RED: test route `PUT /api/profile` nhận `journey_goal` hợp lệ, từ chối giá trị lạ (400), body không có trường
  này thì không đổi (iOS cũ).
- RED: RLS (`user-routes-rls` mở rộng): A sửa được `journey_goal` của mình, không sửa được của B; giá trị ngoài CHECK bị DB từ chối.
- GREEN: migration `ALTER TABLE profiles ADD COLUMN journey_goal text CHECK (…)` + `GRANT UPDATE (journey_goal)`;
  thêm vào `allowedFields`; `GET /api/profile` trả thêm trường. Kiểm `account-export` đã gồm `profiles` (cột mới tự vào).
- iOS: `JourneyGoalTests` đọc `design/phase2-cases.json`; `Models.swift` thêm trường tuỳ chọn.

**A3. Vỏ.**
- Web v2: `AppShell` — `TopNav` ≥ 768px (logo linh vật + 5 mục + chip hộp thư tắt tới Phase 3), tab bar dưới < 768px
  (thay hamburger/`AppSidebar`). Font Baloo/Nunito chuyển lên layout gốc **chỉ khi v2**. Tab Hành trình: màn "sắp có"
  + thẻ "Luyện nói tự do" → `/speak`. Tab Thi đấu: "sắp có". Khách bấm tab cần đăng nhập → màn mời đăng nhập có linh vật.
- iOS: `CozyTabBar` 5 tab thay `TabView` chuẩn, `AppRouter.Tab` thành `translate, journey, review, arena, me`
  (map giá trị cũ cho deep link). Hành trình = "sắp có" + thẻ Luyện nói tự do (mở `SpeakSpinnerView`). `.light` ở gốc.
- Test: `AppRouterTests` (deep link `wordly://word?…` → Ôn tập › Sổ từ › đúng từ; `wordly://pro` → Tôi + cuộn thẻ Pro),
  UI test `ShellUITests` (đủ 5 tab có nhãn VoiceOver; máy tối → nền vẫn `bg` sáng).
- Q6: điều tra onboarding test fail.

## Lát B — Dịch ①②③ (chưa có ★)

- Web `components/v2/translate/`: tách phần trình bày khỏi `InlineTranslate.js` (862 dòng) — **không chép logic**:
  đưa state/gọi API ra hook `useTranslate` (dùng chung cho v1 và v2), v1 dùng hook đó với giao diện cũ.
  Test hiện có của dịch phải xanh nguyên kỳ vọng trước và sau khi tách (bước refactor riêng, commit riêng).
- Đầu màn + `LangSwitch` + `TranslateInput` (gợi ý: từ + `CefrTag` khi `words.level` ∈ A1–C2; nghĩa chỉ khi có trong
  `translation_cache` — nếu cần query mới thì là ★ và để Phase 4, phase này chỉ hiện từ + CEFR), `ToolRow` Dán/Nói/Ảnh
  có `k-lock` khi hết lượt, `ProCounterLine` khi ≤ 2, thẻ mục tiêu ngày "Lưu 3 từ mới hôm nay" (chỉ thanh tiến độ),
  `RenewalBanner` vẽ lại, chip "Vừa tra" + sheet Lịch sử (mở lại, xoá, xoá hết, hoàn tác).
- ② `WordCard`: IPA US/UK + phát, từ loại, nghĩa đánh số + ví dụ, CEFR; thanh hành động đáy Lưu / Sao chép /
  "Đã lưu ✓" bỏ lưu; trạng thái khoá khi hết lượt tra từ (`LockedOverlay`). Ẩn "Hỏi Alex".
- ③ Thẻ câu: phát / sao chép / **chia sẻ** (Web Share API, không có thì sao chép; iOS `ShareLink`).
- Desktop ≥ 1100px 3 cột, 768–1100 2 cột (cột phụ phase này: mục tiêu ngày + lịch sử gần đây).
- Khách: giữ `GuestBanner`, Lưu → mời đăng nhập.
- TDD: hàm thuần `dailyGoalProgress(savedToday)`, `cefrFromLevel(level)`, `toolState(status, key)` (mở / còn n / khoá)
  dùng chung `showsLimits`/`remainingOf` có sẵn; iOS tương ứng trong `TranslateLogic`. UI test preview: Free còn lượt,
  Free hết lượt (ảnh/giọng/từ điển khoá), Pro, khách (web).
- **Dừng gửi ảnh duyệt A+B** (web 1280 + iPhone 13, iOS `Wordly-Test`).

## Lát C — Ôn tập + Sổ từ

- Ôn tập ⑦ (phase này): đầu màn + menu "Ôn nhanh 10 câu", "Ôn từ đã được nhắc"; hộp thư **trạng thái trống**
  (linh vật + câu spec; nút Ôn nhanh bật khi ≥ 4 từ). Quiz hiện có vẽ lại, logic giữ.
- Sổ từ 3 đoạn: Từ của tôi (tìm, chip lọc Tất cả / Đến hạn·n / Mới lưu / Đã nhắc 7 ngày / Đã ghim; nhóm "Sắp được
  nhắn để ôn" / "Đã nhớ chắc"; `WordRow` + `MemoryBar` + nhãn lần ôn tới; `n/30` + nhắc 80%; "Ôn n từ này"),
  sheet chi tiết (phát, sao chép, ghim, xoá + hoàn tác, Nhớ rồi/Còn khó/Nhắc thưa hơn), Kho từ (lọc trong sheet),
  Câu hay (thêm nhanh, nhóm ngày, xoá + hoàn tác). "Theo tình huống" để Phase 4 (cần `journey_phrases`).
- TDD: `vocabFilter(words, chip, now)`, `vocabGroups`, `nextReviewLabel(next_review_at, now)` ("hôm nay"/"sau n ngày"),
  `remindedWithin7Days` — web + iOS, đối chiếu bảng ca chung. `MemoryBar` dùng `memoryBars` Phase 1.
- iOS: `widgetWord` deep link mở sheet chi tiết trong Sổ từ (sửa `WidgetDeepLinkUITests` chỉ phần đường đi).

## Lát D — Tôi + cài đặt

- `IdCard` bản đơn giản (linh vật, tên + sửa tên, CEFR, mục tiêu, `CozyProBadge`). Không streak (giữ `ProfileNoStreakUITests`).
- `SettingRow` Cozy: Mục tiêu (mở lại màn chọn mục tiêu), Wordly Pro (thẻ trạng thái — lát E), Học & nhắc (Nhắc ôn,
  Nguồn từ + ghim, Widget iOS, **giọng đọc mặc định US/UK** — lưu ở máy: `localStorage` / `UserDefaults`, dùng ở mọi nút phát),
  Tài khoản (đổi mật khẩu, đăng xuất, nhà cung cấp, xoá tài khoản + cảnh báo gói Apple), Thông tin (Điều khoản, Quyền
  riêng tư, UMP iOS, Hỗ trợ, phiên bản, Có gì mới, xuất dữ liệu, Cài đặt cookie web).
- Web: `/profile/reminders`, `/profile/word-source` vẽ lại (giữ URL).
- TDD: `ttsVoicePreference` (mặc định US, đọc giá trị lạ → US); các UI test settings hiện có xanh (chỉ đổi đường đi).

## Lát E — Pro (§5.2–5.5 phần "Có sẵn")

- `proCardState(status, now)` web + iOS: Free / Đang Pro / Sắp hết (dùng `renewalNotice` có sẵn) / Ân hạn / Hết hạn —
  test trước, bảng ca chung. "Hết hạn" cần biết "từng Pro": nếu `/api/billing/status` chưa có trường này thì **dừng hỏi**
  (thêm trường API = thay đổi hợp đồng, dù chỉ thêm).
- P1 Paywall sheet (web `PaywallModal` v2, iOS `PaywallView` vẽ lại): linh vật + bong bóng theo mã, lợi ích (dòng của
  mã lên đầu), 2 thẻ gói (năm chọn sẵn), chữ nhỏ đúng nền tảng, `abuse` chỉ báo, chế độ quản lý. Câu chữ ấm hơn: sửa
  `paywallCopy`/`PaywallReason` → **đây là sửa kỳ vọng test billing** (`pro-ui` có test câu chữ) → gửi bảng câu cũ/mới
  để chủ dự án duyệt trước khi đổi test.
- P2 `/pro` + bảng so sánh; iOS link "Xem so sánh". P3 checkout SePay vẽ lại (logic `checkoutPhase` giữ).
  Màn ăn mừng (confetti tắt khi Giảm chuyển động).
- Hồi quy: toàn bộ test billing (plan, enforce, sepay, web-pro, renewal-reminder, routes, status, store, apple, pro-ui)
  không đổi kỳ vọng (trừ câu chữ đã duyệt ở trên). iOS không có chữ nào về web/chuyển khoản (test quét chuỗi).

## Lát F — Auth, giới thiệu, Setup, ForceUpdate, Widget

- Web: login/signup/forgot/reset + `SignupCodeStep` + `TermsGate` vẽ lại. Sau đăng nhập lần đầu: `journey_goal` trống
  → Chọn mục tiêu → Dịch.
- iOS: 4 màn giới thiệu → đăng nhập → **Chọn mục tiêu** → `SetupFlowView` (giữ 3 bước, vẽ lại) → Dịch.
  Người dùng cũ: màn chọn mục tiêu hiện **một lần** với câu "Mình đoán bạn học để…" (giá trị suy sẵn).
  `ForceUpdateView`, `PushReminderOfferSheet`, `WidgetNudgeSheet`, `TermsConsentView` vẽ lại.
- Widget: theme "Cozy" theo token; mặc định cho người **chưa từng chọn** (§9-D9) — test `WidgetThemes`:
  chưa chọn → Cozy, đã chọn "wordly" → giữ. Widget chỉ nạp icon cần dùng.
- TDD: `goalGateNeeded(profile)` (trống → cần; có → không), thứ tự màn onboarding (bảng trạng thái).
- Xoá `WordlyColors` cũ trên iOS khi không còn chỗ dùng (grep = 0).

## Kiểm chứng cuối phase (spec §8.2 + §8.3)

- `npm test` xanh, `npm run test:rls` (cần Docker), `npx next build`, eslint file sửa; build iOS app + widget;
  iOS test tuần tự trên `Wordly-Test`, `-parallel-testing-enabled NO`.
- `supabase db reset` local chạy sạch migration mới (không chạy được → ghi **chưa kiểm**).
- Checklist §8.3 mục 1–12 trên web (`dev-local.sh`, 1280×800 + iPhone 13, `UI_V2=all`) và iOS simulator
  (StoreKit `Wordly.storekit`). Mục nào không làm được trên máy ảo (push thật, Apple Sign In) ghi rõ.
- Mỗi dòng §6 có ≥ 1 test tự động hoặc mục checklist — bảng đối chiếu để trong PROGRESS.
- Ảnh từng màn (Free, Pro, hết lượt, trống) gửi chủ dự án. Cập nhật PROGRESS kèm bằng chứng.
- Không deploy, không migration production, không TestFlight.

## Rủi ro

- **Khối lượng:** ước chừng ~40–60 file mới mỗi nền tảng. Giảm bằng: tách hook logic trước (commit refactor riêng,
  test cũ xanh), không viết lại logic, test billing khoá kỳ vọng.
- **Web chạy hai giao diện:** route/API không đổi, chỉ `page.js` rẽ nhánh; v1 không bị sửa ngoài việc dùng hook tách ra.
- **iOS cũ (build 27) sau khi deploy backend:** chỉ thêm cột + trường tuỳ chọn → không vỡ (checklist mục 12).
- **Docker hỏng** chặn test RLS + kiểm tay web khi đăng nhập (Q7).
