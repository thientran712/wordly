# Wordly iOS App

Native SwiftUI app replicating all features of the Wordly web app, plus Lock Screen widget.

## Prerequisites
- macOS 14+ with Xcode 15+
- Apple Developer Account ($99/yr) — required for App Groups + WidgetKit on device
- iOS 17+ device or simulator

## Setup

```bash
brew install xcodegen
cp Config/Secrets.example.xcconfig Config/Secrets.xcconfig   # điền giá trị thật
xcodegen generate                                             # sinh WordlyiOS.xcodeproj
open WordlyiOS.xcodeproj
```

- `Config/Secrets.xcconfig` (gitignore) chứa URL web, URL + publishable key Supabase,
  `DEVELOPMENT_TEAM`. Build chèn chúng vào Info.plist, app đọc qua `WordlyConfig`.
  Thiếu giá trị → app dừng ngay khi khởi động với thông báo rõ ràng.
- `project.yml` là nguồn sự thật của project (target, Info.plist, entitlements, package
  supabase-swift). `.xcodeproj` là file sinh ra — sửa `project.yml` rồi chạy lại
  `xcodegen generate`, không sửa trong Xcode.
- Bundle ID / App Group nằm trong `Config/Base.xcconfig`.
- **Môi trường:** `Release` (TestFlight/App Store) luôn production (`Config/Release.xcconfig` → giá trị
  trong `Secrets.xcconfig`). `Debug` (chạy từ Xcode, test) mặc định trỏ **local** trên Mac
  (`Config/Debug.xcconfig`): Supabase `http://127.0.0.1:54321` + web `http://127.0.0.1:49697` —
  cần `npx supabase start` + `web/scripts/dev-local.sh` (tài khoản test: `supabase/README.md`).
  Khoá anon local là giá trị demo công khai của Supabase CLI nên được commit.
  - Debug dùng production (khi cần thật): thêm `WORDLY_DEBUG_BACKEND = prod` vào `Secrets.xcconfig`,
    hoặc một lần `xcodebuild ... WORDLY_DEBUG_BACKEND=prod`.
  - Máy thật (không phải simulator): `WORDLY_LOCAL_HOST = <IP LAN của Mac>` trong `Secrets.xcconfig`.
  - ATS không cần ngoại lệ cho HTTP tới IP/`.local` (iOS bỏ qua ATS với địa chỉ IP); production vẫn HTTPS.
- Quảng cáo mở app (AdMob): `Base.xcconfig` mặc định ID **test** của Google (`WORDLY_ADMOB_APP_ID`,
  `WORDLY_AD_UNIT_APP_OPEN`) — Debug luôn dùng test. ID thật chỉ đặt cho Release trong
  `Secrets.xcconfig` (`...[config=Release] = ...`, xem `Secrets.example.xcconfig`).
- Build dòng lệnh: `xcodebuild -project WordlyiOS.xcodeproj -scheme WordlyiOS -destination 'generic/platform=iOS Simulator' build`
- Test (target `WordlyiOSTests`, chạy trên simulator): `xcodebuild -project WordlyiOS.xcodeproj -scheme WordlyiOS -destination 'platform=iOS Simulator,name=<tên máy ảo>' test`.
  Logic thuần (đọc ngày giờ, xử lý 401…) đặt ở `WordlyiOS/Core/` để test được.
- `WordlyiOS.xcodeproj/…/swiftpm/Package.resolved` là lockfile SPM — **được commit** (phần còn lại
  của `.xcodeproj` thì không). Muốn nâng supabase-swift: Xcode → File → Packages → Update, rồi commit file này.
- **Giao diện khớp web:** màu ở `Shared/Theme/DesignSystem.swift` lấy từ `web/src/app/globals.css`
  (tự đổi sáng/tối), font Plus Jakarta Sans ở `Resources/Fonts` (OFL), logo ở `Resources/Brand.xcassets`.
  Web đổi màu → sửa `DesignSystem.swift` + `DesignSystemTests`. Dùng `WordlyColors.*` / `WordlyFonts.*`,
  không viết `Color(hex:)` hay `.system(size:)` trong màn hình.
- **Font Cozy (UI Cozy Journey, spec 2026-12-28 §3.3):** Baloo 2 (600/700/800) + Nunito (700/800/900) trong
  `Resources/Fonts` (OFL: `OFL-Baloo2.txt`, `OFL-Nunito.txt`). google/fonts chỉ có bản biến thiên nên cắt thành file tĩnh:
  ```bash
  curl -LO "https://raw.githubusercontent.com/google/fonts/main/ofl/baloo2/Baloo2%5Bwght%5D.ttf"
  curl -LO "https://raw.githubusercontent.com/google/fonts/main/ofl/nunito/Nunito%5Bwght%5D.ttf"
  for w in 600:SemiBold 700:Bold 800:ExtraBold; do
    fonttools varLib.instancer "Baloo2[wght].ttf" wght=${w%%:*} --update-name-table -o Baloo2-${w##*:}.ttf; done
  for w in 700:Bold 800:ExtraBold 900:Black; do
    fonttools varLib.instancer "Nunito[wght].ttf" wght=${w%%:*} --update-name-table -o Nunito-${w##*:}.ttf; done
  ```
  Dùng `Text(…).cozyText(.title1)` hoặc `.font(.cozy(.body))` (`Shared/Theme/CozyFont.swift`), màu `Cozy.Color.*`
  (`Tokens.generated.swift`, sinh từ `design/tokens.json`: `cd web && node scripts/gen-tokens.mjs`, đừng sửa tay).
  Plus Jakarta giữ tới Phase 2 vì màn cũ còn dùng.
- **Icon Cozy:** `Resources/Icons.xcassets` (PDF vector) + `Shared/Theme/WordlyIcon.generated.swift` sinh từ
  `design/icons/*.svg` bởi `cd web && node scripts/gen-icons.mjs` (cần `brew install librsvg`). Đừng sửa tay;
  thêm icon thì thêm SVG rồi chạy lại. Icon nét (`k-close`, `k-back`…) là template, nhuộm theo `foregroundStyle`.
  Hiển thị bằng `CozyIcon(icon: .kSearch, size: 24)`, **không** `Image("k-…")`: SwiftUI vẽ thẳng PDF vector bị lem
  nét trắng (k-undo, k-wave), nên `CozyIconBitmap` nhờ UIKit vẽ ra bitmap đúng cỡ × scale màn hình.
- **Component Cozy** (`Shared/Components/Cozy/`): `CozyButtonStyle`, `CozyIconButton` (bắt buộc nhãn), `CozyCard`,
  `CozyChip`/`CozyPill`/`CozyFilterChips`, `CefrTag`, `MemoryBar`, `CozyProgressBar`, `CozyProBadge`, `SpeechBubble`,
  `CozyToast`. Logic chọn biến thể ở `Shared/Theme/CozyVariants.swift`, cùng bảng ca `design/variant-cases.json`
  với web. Hoạt ảnh tắt khi bật Giảm chuyển động. Xem đủ ở `-WordlyUIPreview design` (chỉ Debug).
- **Xem trước giao diện (chỉ bản Debug):** chạy với launch argument `-WordlyUIPreview <translate|journal|practice|profile|design>`
  → bỏ qua đăng nhập, API trả dữ liệu mẫu (`Core/Debug/PreviewMode.swift`). Thêm `-wordly-theme light` để xem chế độ sáng.
  Không có trong bản Release/TestFlight.
- `PrivacyInfo.xcprivacy` (app + widget): khai báo dữ liệu thu thập + lý do dùng UserDefaults.
  Thêm API "required reason" hoặc thu thập dữ liệu mới → phải cập nhật, nếu không App Store Connect từ chối bản build.

### Xác thực với web API
App gửi `Authorization: Bearer <access_token>` (không có cookie). Middleware web
nhận token này khi request không có cookie session, verify bằng cùng `getClaims()`.

## Architecture

```
WordlyiOS/
├── App/                    WordlyApp + ContentView + MainTabView
├── Core/
│   ├── Network/            APIClient (calls web /api/* endpoints)
│   │   └── Models.swift    All Codable data models
│   ├── Auth/               AuthManager (Supabase Auth)
│   └── Storage/            AppGroupStorage (UserDefaults shared w/ widget)
├── Features/
│   ├── Auth/               LoginView, SignupView, ForgotPasswordView
│   ├── Translate/          TranslateView + ViewModel (DeepL + DictionaryAPI)
│   ├── History/            HistoryView + ViewModel (paginated, grouped by date)
│   ├── Journal/            JournalView + ViewModel (quick-add, grouped entries)
│   ├── Practice/           PracticeView + PracticeViewModel + SpeechManager (STT/VAD)
│   └── Profile/            ProfileView + ProfileViewModel + ChangePasswordView
└── Shared/
    ├── Components/         TTSManager (Google TTS via web API)
    └── Theme/              DesignSystem (colors, typography, modifiers)

WordlyWidget/               WidgetKit extension
├── WordlyWidget.swift      Timeline provider + all widget views
└── WidgetWordEntry.swift   Shared Codable model
```

## Key Design Decisions

### API calls go through the web app
iOS **does not** embed API keys directly. Instead it calls:
- `POST /api/translate` → web app calls DeepL
- `POST /api/tts` → web app calls Google TTS
- `POST /api/practice` → web app calls Groq

This keeps keys secure and means both web + iOS share identical backend logic.


### Widget data flow
```
Main App → AppGroupStorage (UserDefaults group.com.*.wordly) → WordlyWidget
```
Every time the app opens the History tab, it syncs the latest 50 EN→VI words to UserDefaults.
The Widget reads these and creates a timeline showing 1 different word per hour.

## Tính năng (7/10/2026)

| Tính năng | Ghi chú |
|---|---|
| Đăng nhập email / Google / Apple | Google qua OAuth Supabase; Apple native (id token + nonce) |
| Dịch & tra từ | Từ điển AI của web, phát âm US/UK/VI, Lưu từ, lịch sử |
| Quiz từ vựng | Từ đã lưu (thiếu thì kho từ chung) |
| Từ vựng theo chủ đề | Kỳ thi, 12 chủ đề, trình độ, tìm kiếm |
| Luyện nói với Alex | Giọng nói + gõ chữ, phiên theo từ |
| Vòng quay luyện nói | IELTS / Phỏng vấn / Deep Talk, hẹn giờ, khung trả lời |
| Sổ tay câu hay | Journal |
| Email nhắc học | Tần suất, khung giờ, gửi thử |
| Widget màn hình khoá + màn hình chính | Nguồn từ, chu kỳ, khung giờ, ẩn nghĩa (Hồ sơ → Widget) |
| Lớp của tôi (trung tâm) | Đã có code, **tạm ẩn** |

## Push notification (Firebase Cloud Messaging)

- Tải `GoogleService-Info.plist` (Firebase console → Project settings → app iOS `com.thientran.wordly`) vào `WordlyiOS/App/`, rồi chạy `xcodegen generate`.
- File này **gitignore** (repo public). Thiếu file thì app vẫn build + chạy, chỉ không có thông báo đẩy (`PushLogic.hasFirebaseConfig`).
- Entitlement `aps-environment`: Debug = `development`, Release/TestFlight = `production` (biến `WORDLY_APS_ENVIRONMENT` trong `project.yml`).
- Server gửi qua FCM HTTP v1 — xem `web/src/lib/push/` và spec `docs/superpowers/specs/2026-10-13-push-notification-design.md`.
