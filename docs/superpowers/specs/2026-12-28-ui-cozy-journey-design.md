# UI mới "Cozy Journey" cho web + iOS (design, 28/12/2026)

> Trạng thái: **ĐÃ DUYỆT 28/12/2026** (quyết định ở §9). Chưa code; bắt đầu phase 0 sau khi xong đợt audit NFR.
> Mockup đã duyệt: `docs/design-proposals/wordly-cozy-journey.html` (file tự chứa, mở thẳng bằng trình duyệt).
> Liên quan: `2026-10-16-pro-paywall-design.md` (luật Pro), `2026-12-03-web-parity-design.md` (web ngang iOS + SePay),
> PROGRESS 28/12 (nhắc gia hạn Pro web).

---

## 0. Tóm tắt

- Đổi toàn bộ giao diện web + iOS sang phong cách **Cozy Journey**: tông xanh lá theo logo, chữ nâu, bo tròn,
  bóng đặc cùng tông, font **Baloo 2** (tiêu đề) + **Nunito** (nội dung), bộ icon và nhân vật SVG riêng.
- Điều hướng mới gồm 5 tab: **Dịch · Hành trình · Ôn tập · Thi đấu · Tôi**. Hiện tại là
  Dịch · Từ vựng · Ôn tập · Luyện nói · Cá nhân.
- Mọi tính năng đang có vẫn giữ, chỉ đổi chỗ (bảng đối chiếu ở §6). Widget iOS giữ nguyên chức năng.
- **Logic thanh toán giữ nguyên 100%**: SePay, StoreKit 2, webhook, `is_pro`, hạn mức, nhắc gia hạn.
  Chỉ vẽ lại các màn Pro và thêm chỗ khoá ở màn mới.
- Phần cần backend mới: mục tiêu + con đường, tin nhắn ôn do AI sinh (có cache), lưu **chữ** các lần nói
  để so trước/sau (không lưu âm thanh), XP/chuỗi ngày/Lv, giải tuần/Elo/đấu 1-1.
- Đã chốt (§9): Alex **vẫn tắt** (bước nói ở Hành trình chạy theo kịch bản, không gọi AI). **Mọi tính năng mới
  miễn phí** giai đoạn đầu, hạn mức Pro có sẵn giữ nguyên. Đưa lại chuỗi ngày + XP + Lv. Mọi bảng dữ liệu riêng của người dùng đều bật RLS theo `user_id`.
- Làm theo 7 phase (§8). Phase 1–2 chỉ đổi giao diện, không cần backend mới. Sau phase 2 đã ship được
  bản giao diện mới đủ tính năng cũ. Phần Thi đấu cần một spec riêng trước khi code.

---

## 1. Vì sao, phạm vi

### Vì sao

Chủ dự án đã duyệt hướng thiết kế Cozy Journey cho đối tượng học sinh, sinh viên, người đi làm học
tiếng Anh giao tiếp. Hướng này giữ màn Dịch làm trang đầu (thói quen "tra rồi lưu" là lõi sản phẩm),
rồi thêm lý do để quay lại mỗi ngày: con đường theo tình huống thật, ôn bằng tin nhắn từ nhân vật,
thi đấu nhẹ nhàng.

### Mục tiêu

1. Một design system dùng chung cho web và iOS: cùng token, cùng icon, cùng tên component.
2. IA mới 5 tab, mọi tính năng cũ đều có chỗ và không bị kém đi.
3. Màn Pro mới hợp vibe cozy. Luật Free/Pro và luồng thanh toán không đổi.
4. Backend cho các tính năng mới, bảng mới đều có RLS, chi phí AI có cache và hạn mức ngay từ đầu.

### Không làm (non-goals)

- Đổi đường dẫn hay hình dạng response của API đang có. API là hợp đồng với iOS bản cũ, nên chỉ được **thêm**.
- Đổi giá, gói, thời hạn Pro, cổng thanh toán, cách cấp và gia hạn Pro.
- Web push, widget trên web, quảng cáo trên web (như spec web-parity).
- Cửa hàng, vỏ sò, trang trí nhà (mockup đã bỏ).
- iPad, Android.

### Không được xảy ra (anti-goals)

- Mất một tính năng đang có, hoặc tính năng phải bấm sâu hơn mà không có lý do (xem §6).
- Rò dữ liệu chéo người dùng ở bảng mới. Đặc biệt: đối thủ thi đấu chỉ thấy tên hiển thị, nhân vật
  đại diện, danh hiệu và hạng. Không thấy email, từ đã lưu, câu đã nói.
- Đụng vào luồng tiền: `create_web_pro_order`, `apply_sepay_transfer`, `/api/billing/*`, StoreKit.
- App iOS nhắc tới thanh toán web hay chuyển khoản (App Store 3.1.1).
- Tính năng AI mới gọi model mỗi lần mở màn mà không có cache và hạn mức.

---

## 2. Hiện trạng (kiểm kê 28/12)

Chi tiết ở §6. Tóm tắt những gì ảnh hưởng tới thiết kế:

| Mảng | Web (`web/`) | iOS (`mobile/ios/`) |
|---|---|---|
| Điều hướng | Sidebar 240px (`components/layout/AppSidebar.js`), hamburger trên mobile, icon lucide | `TabView` 5 tab (`App/ContentView.swift`), SF Symbols |
| Token | `web/src/app/globals.css` `@theme`, kiểu Duolingo (`--electric #58CC02`), mặc định tối | `Shared/Theme/DesignSystem.swift` mirror web, mặc định **tối** |
| Font | Plus Jakarta Sans (`next/font`) | Plus Jakarta Sans 5 weight, bundle trong `Resources/Fonts` |
| Widget | Không có (chỉ trang Nguồn từ) | `WordlyWidget` 5 kiểu, theme + ảnh nền riêng, deep link `wordly://word?…` |
| SRS | Thang cố định `EMAIL_INTERVALS=[1,3,7,14,30,90]` trên `translate_history.due_at/review_count/state`. Quiz sai thì chuyển `relearning`. `ts-fsrs` là code chết | Không có SRS trên máy, đọc từ server |
| Alex | `/practice` còn chạy nhưng ẩn khỏi menu | `AppRouter.alexPracticeEnabled = false` từ 11/10 |
| Streak | API còn, UI đã bỏ | Đã bỏ 15/10 (`ProfileNoStreakUITests` kiểm) |
| Pro | `/pro`, `/pro/checkout/[id]`, `PaywallModal`, `RenewalBanner` | `PaywallView`, `ProStore`, `ProRenewal`, StoreKit 2 |
| Test | 93 file `node --test`, không có e2e | ~45 file unit, 21 file UI test (chế độ `-WordlyUIPreview`) |

Dữ liệu sẵn có dùng lại được:

- `profiles.learning_goal` (`daily|toeic|ielts|business|travel`) và `profiles.skill_level` (A1–C2).
- `words.level`, nhưng chưa rõ có phải CEFR hay không (mặc định `'intermediate'`). Bảng `words` **không có nghĩa tiếng Việt**.
- Stack Supabase tự host trên Contabo **có container Realtime** (`infra/vps/supabase/docker-compose.yml`).

---

## 3. Design system

### 3.1 Nguồn sự thật duy nhất

Token khai báo một lần trong `design/tokens.json` (mới), rồi sinh ra mã cho hai nền tảng:

```
design/tokens.json ──(web/scripts/gen-tokens.mjs)──► web/src/app/tokens.css     (CSS variables + @theme)
                    └────────────────────────────────► mobile/ios/WordlyiOS/Shared/Theme/Tokens.generated.swift
design/icons/*.svg ──(web/scripts/gen-icons.mjs)───► web/public/icons/sprite.svg  + web/src/components/ui/icon-names.js
                    └────────────────────────────────► mobile/ios/WordlyiOS/Resources/Icons.xcassets/<tên>.imageset/<tên>.pdf
```

File sinh ra được commit vào repo. Test kiểm file sinh ra luôn khớp nguồn (§8, phase 1), nên không ai
sửa tay một bên được.

### 3.2 Màu

Lấy từ mockup. `peach` trong mockup thực ra là xanh lá, spec đổi tên theo vai trò cho dễ hiểu.

| Token | Sáng (mockup) | Tên trong mockup | Vai trò |
|---|---|---|---|
| `bg` | `#F7FAEE` | `--bg` "Kem lá" | Nền app |
| `card` | `#FFFFFF` | `--card` | Thẻ, sheet, tab bar |
| `ink` | `#4A3A35` | `--ink` "Nâu" | Chữ chính (thay đen) |
| `ink-soft` | `#8C7B74` | `--soft` | Chữ phụ |
| `ink-ghost` | `#BFAFA6` | `--ghost` | Placeholder, tab chưa chọn |
| `line` / `line-2` | `#E7EEDA` / `#D9E4C8` | `--line` / `--line2` | Viền, gạch đứt / **bóng đặc** |
| `leaf` / `leaf-600` / `leaf-100` | `#7BC950` / `#4E9E32` / `#E4F5D6` | `--peach*` | Hành động chính, tab đang chọn, Dịch |
| `honey` | `#F2A93B` | — | Màu linh vật |
| `coral` / `-600` / `-100` | `#FF9F80` / `#E8795A` / `#FFE7DC` | `--coral*` "Đào" | Sai, quên, cảnh báo nhẹ |
| `mint` / `-600` / `-100` | `#5FCB9A` / `#36A877` / `#E0F6EA` | `--mint*` "Bạc hà" | Đúng, tiến bộ |
| `sky` / `-600` / `-100` | `#8EC5FF` / `#5A9FE8` / `#E6F2FF` | `--sky*` "Trời" | Nghe, nói, nhắn tin |
| `butter` / `-600` / `-100` | `#FFD66B` / `#E8B53A` / `#FFF3CC` | `--butter*` "Bơ" | Sao, thưởng, **Pro** |
| `lilac` / `-600` / `-100` | `#C9B4FF` / `#9F85EB` / `#F1EBFF` | `--lilac*` "Oải hương" | Thi đấu, ổ khoá |
| `rose` | `#FFB4C2` | `--rose` | Trang trí |
| `stroke` | `#5A4038` | — | Nét icon |

**Độ tương phản: phải sửa so với mockup.** Chữ trắng trên `leaf #7BC950` chỉ đạt khoảng 2,0:1. Trên
`sky #8EC5FF` và `mint` cũng dưới 2,2:1. Không đạt WCAG AA, khó đọc ngoài nắng. Đã duyệt (§9-D1):

- **Nút chính:** nền `leaf-600 #4E9E32`, bóng `leaf-700 #3E8227`, chữ trắng **≥ 18px đậm** (khoảng 3,4:1,
  đạt AA cho chữ lớn). Màu `leaf #7BC950` giữ cho mảng trang trí, thanh tiến độ, icon.
- **Nút màu phụ** (sky / mint / lilac / butter): nền màu gốc, **chữ `ink`** (≥ 5:1), giống nút
  `b-butter` trong mockup.
- Chữ trên nền trắng hoặc `bg`: chỉ dùng `ink`, `ink-soft` (khoảng 4,1:1, chỉ cho chữ phụ ≥ 13px đậm),
  hoặc các màu `-600` khi chữ ≥ 15px đậm. `ink-ghost` chỉ cho placeholder và trang trí.
- Test tương phản tự động (§8, phase 1) chạy trên mọi cặp chữ/nền khai báo trong `tokens.json`.

**Chỉ có giao diện sáng (chủ dự án chốt 29/12, §9-D3, thay quyết định 28/12).** Bỏ chế độ tối và lựa chọn Sáng/Tối:

- **Web:** bỏ nút đổi giao diện và mọi style `dark:`/`[data-theme=dark]`. Khai `color-scheme: light` để
  form và thanh cuộn của trình duyệt không tự chuyển tối. Giá trị giao diện cũ đã lưu (cookie/localStorage) bị bỏ qua.
- **iOS:** `.preferredColorScheme(.light)` ở gốc app, mọi sheet và `ForceUpdateView`. Widget dùng màu cố định của
  bảng sáng. Bỏ `@AppStorage` giao diện cũ và mục Giao diện trong cài đặt.
- Máy đặt chế độ tối thì app vẫn hiện sáng. Người trước đây chọn Tối sẽ thấy sáng, không cần thông báo riêng.
- `tokens.json` chỉ có một bảng màu. Test tương phản chạy trên bảng sáng.
- Spike e (29/12) đo bảng tối "rừng đêm" xong thì bị bỏ, không cần token `on-accent` riêng.

### 3.3 Chữ

| Vai trò | Font | Cỡ / dòng (px) | Dùng cho |
|---|---|---|---|
| `display` | Baloo 2 ExtraBold 800 | 38/56 | Từ đang tra (`.word`) |
| `title-1` | Baloo 2 800 | 28/42 | Tiêu đề màn ("Tra gì nè?", "Tin nhắn") |
| `title-2` | Baloo 2 800 | 20/30 | Nghĩa chính, tiêu đề sheet |
| `title-3` | Baloo 2 800 | 17/26 | Tiêu đề mục, nút |
| `body` | Nunito 800 | 14–15/21 | Nội dung |
| `body-soft` | Nunito 700 | 12.5–13/18 | Mô tả phụ |
| `label` | Nunito 900, chữ hoa, giãn 0.7px | 11.5 | Nhãn nhóm ("SẮC THÁI CÂU") |

- Cả hai font có bộ ký tự tiếng Việt và giấy phép OFL.
- **Web:** `next/font/google` với `subsets: ['latin','vietnamese']`, chỉ tải weight 600/700/800/900.
  Bỏ Plus Jakarta Sans.
- **iOS:** bundle file TTF (Baloo2 600/700/800, Nunito 700/800/900) vào `Resources/Fonts`, khai báo `UIAppFonts`.
  Dùng `Font.custom(name, size:, relativeTo:)` để vẫn theo **Dynamic Type**. Widget extension dùng chung font như hiện nay.
- **Chiều cao dòng tối thiểu (spike a, 29/12):** Baloo 2 **≥ 1,55** cỡ chữ, Nunito **≥ 1,4**. Hộp chữ tự nhiên
  của Baloo cao 1,6 lần cỡ chữ. Dòng thấp hơn mà chữ bị cắt (dấu ba chấm, khung cố định) thì mất dấu chồng
  và **đổi nghĩa**: "Kiểm" → "Kiếm", "Ổn" → "Ốn", "Ỗ" → "Ô" (thấy cả trên Chrome và iOS). Bảng trên đã nâng theo.
  iOS để line spacing mặc định (không ép `lineHeight`) thì không bị cắt. Muốn ôm sát thì dùng margin âm quanh
  khối chữ, không hạ line-height.
- Test phase 1 kiểm `lineHeight / size` của mọi token Baloo ≥ 1,55 và Nunito ≥ 1,4.

### 3.4 Hình khối, bóng, chuyển động

- **Bo góc:** `r-sm 14` (nút icon), `r-md 18` (nút, ô chọn), `r-lg 24` (thẻ), `r-xl 28` (thẻ từ, sheet), `pill 999`.
- **Bóng đặc** (thay viền đen, tạo chiều sâu): `0 3px 0 line-2` cho chip, `0 4–6px 0 line-2` cho thẻ,
  `0 5px 0 <màu>-600` cho nút. Khi bấm, nút lún xuống: `translateY(4px)` và bỏ bóng.
- **Khoảng cách:** thang 4 (4, 8, 12, 16, 20, 24). Lề màn hình 16.
- **Chuyển động:** linh vật nhấp nhô (`bob 2.6s`), toast trượt lên, nhịp mic. Tất cả **tắt khi bật Giảm
  chuyển động** (`prefers-reduced-motion` trên web, `accessibilityReduceMotion` trên iOS).

### 3.5 Component

Tên dùng chung cho cả hai nền tảng: web ở `web/src/components/ui/<Tên>.js`, iOS ở
`Shared/Components/<Tên>.swift`. Bảng dưới liệt kê component, class tương ứng trong mockup và
component hiện có sẽ được thay.

| Component | Mockup | Thay cho (web / iOS) | Ghi chú |
|---|---|---|---|
| `CozyButton` (primary, secondary-color, white, ghost; size md/lg; icon) | `.btn .b-*` | `ui/Button` / `ElectricButtonStyle`, `GhostButtonStyle` | Trạng thái nhấn lún, disabled, loading. Vùng chạm ≥ 44pt |
| `IconButton` | `.ibtn` | — | Bắt buộc có `aria-label` / `accessibilityLabel` |
| `Card` | `.card` | `ui/Card` / `WordlyCard` | |
| `Chip`, `Pill`, `FilterChips` | `.chip .pill .fchips` | `ui/Badge`, `HubTabs` / `FilterChip`, `ChipBar`, `HubPicker` | |
| `CefrTag` | `.cefr .c-*` | `LevelBadge` | A = nâu nhạt, B1 = sky, B2 = lilac, C = butter |
| `TopHud` (avatar + Lv, chuỗi ngày, hộp thư) | `.hud` | — | Ở mọi tab trừ màn toàn màn hình |
| `TabBar` (iOS, web < 768px) / `TopNav` (web ≥ 768px) | `.tabbar` / `.dnav` | `AppSidebar` / `TabView` | |
| `LangSwitch` | `.lang` | ô đổi chiều hiện có | |
| `TranslateInput` + `ToolRow` (Dán / Nói / Ảnh, bộ đếm) | `.inbox .tools` | `InlineTranslate` / `TranslateView` | Giữ toàn bộ logic, chỉ vẽ lại |
| `WordCard` (CEFR, IPA US/UK, nghĩa, "Dễ nhầm", cụm hay dùng) | `.wcard` | `WordDefinitions` / `DictionaryCard` | |
| `SpeechBubble` (linh vật nói) | `.say` `.mtip` | — | |
| `ChatBubble` (them/me/typing/voice), `FixHint` | `.b .typing .vmsg .fix` | `MessageBubble` | Dùng chung cho Nhắn tin, Nói theo tình huống, Tin nhắn đến |
| `ReplyOption`, `WordChoice`, `Composer` | `.ropt .wch .compose` | — | |
| `ProgressBar`, `MemoryBar` (5 vạch), `FluencyRing` | `.bar .mem .ring` | `ProgressRing` | |
| `ThreadRow` | `.thread` | — | |
| `WordRow` | `.wr` | hàng ở `SavedWords` | |
| `StopBubble`, `PathMap`, `StepTiles`, `BottomSheet` | `.stop .town .steps .sheet` | `FitContentSheet` | |
| `IdCard`, `VoiceCompare`, `StatGrid` | `.idcard .voice .pstat` | — | |
| `LeagueTable`, `ModeRow`, `DuelHeader`, `RoundDots`, `TimerBar` | `.lg .mode .vs .rounds .tbar` | — | |
| `Toast` | `.toast` | `ToastView` | Có hoàn tác khi xoá |
| `ProBadge`, `ProCounterLine`, `LockedOverlay` | (mới, §5) | `Badge tone="pro"`, `ProCounterLine` | |
| `ListState` (đang tải / trống / lỗi) | — | `ui/ListState` / `LoadableView` | Có hình linh vật cho mỗi trạng thái |
| `Modal`/`Sheet` | `.sheet` | `ui/Modal` | Esc và `aria-label` nút X đã sửa ở #100: **giữ** hành vi đó (có test). Mọi hộp thoại đóng cùng một cách |

### 3.6 Bộ icon và nhân vật

**Quy cách** (theo mockup): lưới 48×48, nét `#5A4038` dày 2.4 bo tròn, khối pastel, một điểm sáng trắng.
Có hai loại:

- **Icon màu** (`k-*`, `p-*`, `c-*`, `f-*`): giữ màu gốc.
- **Icon nét** (`k-swap`, `k-copy`, `k-close`, `k-arrow`, `k-plus`, `k-share`): dùng `currentColor` để nhuộm theo ngữ cảnh.

**Danh sách** (đúng 59 symbol trong mockup):

- **Điều hướng:** `k-translate`, `k-path`, `k-inbox`, `k-trophy`, `k-user`
- **HUD:** `k-flame`, `k-star`, `k-star-off`, `k-bolt`
- **Công cụ:** `k-paste`, `k-mic`, `k-camera`, `k-speaker`, `k-bookmark`, `k-chat`, `k-bulb`, `k-warning`,
  `k-sparkle`, `k-lock`, `k-timer`, `k-duel`, `k-medal`, `k-crown`, `k-gift`, `k-book`, `k-scan`, `k-check`,
  `k-cross`, `k-target`, `k-pencil`, `k-headphones`, `k-wave`
- **Nét:** `k-swap`, `k-copy`, `k-close`, `k-arrow`, `k-plus`, `k-share`
- **Địa điểm:** `p-cafe`, `p-plane`, `p-noodle`, `p-hotel`, `p-office`, `p-shop`, `p-hello`, `p-interview`, `p-meeting`, `p-class`, `p-present`
- **Nhân vật:** `c-mochi` (linh vật, vẫy tay ôm sổ), `c-mochi-cheer`, `c-alex`, `c-hana` (chị Lan/Hana/Thảo), `c-minh`, `c-bun` (thỏ), `c-cat` (mèo)
- **Cờ:** `f-us`, `f-uk`, `f-vn`

**Cần vẽ thêm** (vì có màn mà mockup chưa vẽ):

- `k-settings`, `k-bell` (nhắc ôn), `k-widget`, `k-search`, `k-trash`, `k-undo`, `k-history`, `k-pin`
- `k-image` (thư viện ảnh), `k-logout`, `k-moon`/`k-sun`
- `k-pro` (huy hiệu Pro: lá + sao, màu butter)
- `k-qr` (thanh toán web), `k-refresh` (khôi phục mua), `k-spinner` (vòng quay chủ đề)

Một số icon hệ thống (`chevron`, mũi tên quay lại, dấu tích trong ô chọn) dùng icon nét cùng quy cách.

**Web: SVG sprite.**
- `gen-icons.mjs` gom `design/icons/*.svg` thành `<symbol id=…>` trong `/icons/sprite.svg`.
- `<defs>` dùng chung như `clipPath#cc` cho cờ được đổi tên theo từng icon để không trùng id.
- Component `<Icon name="k-translate" size={24} title?>` render `<svg><use href="/icons/sprite.svg#k-translate"/></svg>`.
  Có `title` thì là icon có nghĩa (`role="img"`). Không có thì là icon trang trí (`aria-hidden`).
- Sprite được cache lâu (đường dẫn có hash nội dung, `immutable`).
- Bỏ `lucide-react` sau khi không còn chỗ nào dùng (ESLint chặn import mới từ phase 2).

**iOS: PDF vector asset.**
- Mỗi icon là một imageset trong `Icons.xcassets`, `preserves-vector-representation: true`.
- Icon màu: `template-rendering-intent: original`. Icon nét: `template`, nhuộm bằng `foregroundStyle`.
- Script dùng `rsvg-convert -f pdf --dpi-x 72 --dpi-y 72` (bắt buộc đặt dpi: mặc định 90 làm icon ra 36pt thay vì 48pt).
  Ghi rõ lệnh trong README. Spike b (29/12): PDF khớp SVG trên Chrome (lệch ≤ 0,02% điểm ảnh), nét bo và
  `clipPath` của cờ đúng, Xcode biên dịch đủ 59 icon, tổng khoảng 720 KB.
- Swift có `enum WordlyIcon: String, CaseIterable` sinh tự động, cùng `Image(wordly: .translate)`.
- Widget extension được thêm `Icons.xcassets` vào target. Chỉ thêm icon widget cần để không tăng dung lượng extension.
- **Thay SF Symbols ở mọi màn.** Riêng một số chỗ hệ thống giữ SF Symbols: nút chia sẻ hệ thống,
  `chevron` của List, bàn phím.

**Cờ:** cờ VN/US/UK chỉ dùng để chỉ ngôn ngữ, giọng đọc. Luôn đi kèm chữ ("Tiếng Anh", "Giọng Mỹ").

---

## 4. Từng màn

Mỗi màn ghi: mục đích, bố cục, trạng thái, dữ liệu/API (★ = cần backend mới), Free/Pro.

### 4.0 Khung chung

- **iOS:** `TabView` tuỳ biến (`TabBar` của mockup), 5 tab: Dịch (mặc định) · Hành trình · Ôn tập · Thi đấu · Tôi.
  Có badge chấm đỏ ở Ôn tập khi có tin chưa trả lời.
- **Web ≥ 768px:** `TopNav` như mockup desktop (logo linh vật + 5 mục + chip chuỗi ngày + hộp thư).
  **< 768px:** tab bar dưới giống iOS, thay hamburger.
- **TopHud:** avatar linh vật + `Lv`, chip chuỗi ngày, chip hộp thư (số tin mới). Bấm chip hộp thư để sang Ôn tập.
  `Lv` và chuỗi ngày đưa lại (§9-D2), bật từ phase 5. Phase 2–4 HUD chỉ có hộp thư.
- **Khách (web):** thấy Dịch. Tab khác hiện màn mời đăng nhập có linh vật. `/speak` vẫn mở công khai
  (§4.3, "Luyện nói tự do").
- **Đường dẫn web** (§9-D8: để tính sau): phase 2 **giữ nguyên URL hiện có** (`/vocabulary`, `/profile`, …).
  Trang hoàn toàn mới (Hành trình, Thi đấu) dùng đường dẫn tạm `/journey`, `/arena`. Mọi đường dẫn khai báo ở
  một file hằng (`lib/routes.js`), nên sau này đổi tên chỉ sửa một chỗ + thêm redirect.
- **Deep link iOS:** giữ `wordly://word?…` (widget) và `wordly://pro`. Thêm `wordly://inbox/<id>` và `wordly://journey/<stop>`.

### 4.1 ⓪ Chọn mục tiêu

- **Khi nào:** lần đầu vào app sau khi đăng nhập, nếu `profiles.journey_goal` còn trống.
  - Người dùng cũ: tự suy mục tiêu từ `learning_goal` (`business→work`, `travel→travel`, `toeic|ielts→study`,
    `daily|null→daily`). Màn này chỉ hiện **một lần** kèm câu "Mình đoán bạn học để… đúng không?".
  - iOS thứ tự mới: 4 màn giới thiệu (vẽ lại) → đăng nhập → **Chọn mục tiêu** → `SetupFlowView`
    3 bước (lưu từ đầu tiên → nhắc ôn → widget, vẽ lại, **giữ nguyên**) → Dịch.
  - Web: sau đăng ký/đăng nhập lần đầu → Chọn mục tiêu → Dịch.
- **Bố cục:** 2 chấm bước, linh vật + bong bóng, câu hỏi "Bạn học tiếng Anh để…?", 4 lựa chọn (Đi học/thi cử,
  Phỏng vấn & đi làm, Du lịch, Giao tiếp hằng ngày), 3 mức trình độ, nút "Bắt đầu".
- **Trình độ → `skill_level`:** Mới bắt đầu = A2, Nói được chút = B1, Khá tự tin = B2.
  Người đã có `skill_level` thì chọn sẵn mức gần nhất. Không ghi đè nếu họ không đổi.
- **Dữ liệu:** ★ cột `profiles.journey_goal text check (study|work|travel|daily)`.
  Giữ `learning_goal` vì kho từ theo kỳ thi (`lib/learning/exam-goals.js`) còn dùng.
  Ghi qua `PUT /api/profile` hiện có, thêm trường tuỳ chọn (iOS cũ bỏ qua được).
- **Đổi lại:** Tôi → Mục tiêu.
- **Free/Pro:** như nhau.

### 4.2 ①②③ Dịch (trang đầu)

Giữ toàn bộ logic của `InlineTranslate.js` / `TranslateView.swift`: debounce, `quota_key`, ghi lịch sử,
chống race, cache, giới hạn ≤ 6 từ / 60 ký tự khi lưu, 426/402 → paywall. **Chỉ thay lớp trình bày**,
trừ phần ★.

**① Đang gõ**

- **Đầu màn:** "Wordly Dịch / Tra gì nè?" + linh vật.
- **`LangSwitch`:** cờ + tên ngôn ngữ, nút đổi chiều.
- **`TranslateInput`:**
  - Chữ cỡ lớn, con trỏ màu lá, nút xoá (hiện có).
  - Gợi ý khi gõ: từ + nghĩa ngắn + `CefrTag`. ★ Bảng `words` không có nghĩa tiếng Việt, nên lấy nghĩa
    từ `translation_cache` nếu có, không có thì chỉ hiện từ. CEFR lấy từ `words.level` khi giá trị là
    A1–C2, không thì ẩn. Không gọi AI cho gợi ý.
  - Thanh công cụ Dán / Nói / Ảnh. Ảnh gồm cả chụp và thư viện, iOS giữ `CameraPicker`. Bộ đếm `n/…`
    (giữ giới hạn ký tự hiện tại; mockup ghi 500, không đổi số).
- **Thẻ mục tiêu ngày** "Lưu 3 từ mới hôm nay" + XP: XP hiện từ phase 5 (§9-D2). Trước đó thẻ chỉ có thanh tiến độ.
- **`RenewalBanner`** (Pro web sắp hết hạn) nằm trên thẻ mục tiêu. Giữ logic `lib/billing/renewal-reminder.js`.
- **"Vừa tra":** các chip lịch sử gần nhất. "Xem hết" mở **sheet Lịch sử** với đủ chức năng cũ:
  mở lại, xoá, xoá hết, hoàn tác.
- **Hết lượt** (Free, `ProCounterLine`): dòng "Còn n lượt dịch câu" khi ≤ 2. Nút Ảnh/Nói có `k-lock` khi hết lượt,
  bấm vào mở paywall đúng mã (`pro.gate(.image/.voice)` trên iOS, `showsLimits`/`remainingOf` trên web).

**② Kết quả từ**

- **Thanh mini:** chiều dịch + từ + nút đóng.
- **`WordCard`:**
  - Từ, nghĩa chính, `CefrTag` + tên mức ("Trung cấp").
  - IPA **US và UK**, mỗi cái có nút phát (giữ `/api/tts`, `en-US/en-GB-Neural2-D`), từ loại.
  - Nghĩa đánh số kèm ví dụ (giữ `/api/dictionary`).
  - ★ Ô **"Dễ nhầm"** và ★ **cụm hay dùng**: trường mới trong kết quả từ điển (§7.3). Không có dữ liệu thì ẩn, không để khung trống.
- **Linh vật gợi ý nối sang chặng** ("Từ này hay gặp ở chặng Sân bay"): chỉ hiện khi từ hoặc cụm khớp
  `journey_phrases` (★ §7.2). Bấm để mở chặng đó.
- **Thanh hành động dính đáy:**
  - **Lưu từ** (toast "Đã lưu vào Sổ từ +1").
  - **Hỏi Alex**: **không làm** (§9-D4, Alex vẫn tắt). Ẩn nút; sau này bật lại chỉ cần cờ `alexPracticeEnabled`.
  - **Sao chép.**
  - Đã lưu thì nút chuyển thành "Đã lưu ✓", bấm để bỏ lưu (giữ hành vi hiện tại).
- **Lần lưu đầu tiên:** iOS giữ `PushReminderOfferSheet` (mời bật nhắc 20:00), vẽ lại theo vibe mới. Paywall mềm ngày 1/ngày 7 giữ nguyên.
- **Tra từ mới hết lượt** (Free 5/ngày): `WordCard` ở trạng thái khoá. Hiện từ + IPA (đã có), phần nghĩa mờ, `LockedOverlay` "Mở khoá với Pro".
  Đúng như "khoá thẻ từ điển" hiện có. Tra lại từ cũ không tính lượt.

**③ Dịch câu**

- **Thẻ câu:** câu gốc, bản dịch, nút phát / sao chép / **chia sẻ** (mới, dùng share sheet hệ thống, không cần backend).
- ★ **Giải mã câu:** tách câu thành 2–4 cụm, mỗi cụm có giải thích ngắn và nút **Lưu**. Lưu cụm đi qua
  `POST /api/translate-history` như lưu từ, cụm > 6 từ thì không cho lưu.
- ★ **Sắc thái câu:** thang Thân mật ↔ Trang trọng và 1–2 cách nói khác có nhãn (thân mật / Anh-Anh / gửi sếp).
- Hai phần ★ chỉ tải khi người dùng mở mục "Giải mã câu" (mặc định thu gọn, có nút "Giải mã").
  Không tự gọi AI cho mỗi câu, để tiết kiệm chi phí. Free/Pro: §5.5.

**Desktop web (≥ 1100px):** 3 cột như mockup: ô nhập + công cụ + linh vật gợi ý · kết quả (bản dịch,
giải mã, sắc thái, hoặc `WordCard`) · cột phụ (mục tiêu ngày, "n tin nhắn mới", giải tuần, lịch sử gần đây).
768–1100px: 2 cột, cột phụ chuyển xuống dưới.

**Khách (web):** dịch và tra từ như hiện nay (công khai, có rate limit). Bấm Lưu mở màn mời đăng nhập. Giữ `GuestBanner`.

### 4.3 ④⑤⑥ Hành trình

- **④ Bản đồ:**
  - Nền thị trấn có con đường uốn lượn. Điểm dừng = `StopBubble`: 3 sao khi xong, sáng màu butter khi là điểm hiện tại, `k-lock` khi chưa mở.
  - Có quà giữa đường. Linh vật đứng ở điểm hiện tại.
  - Nút trên cùng "Con đường: Đi làm ▾" để đổi con đường.
  - Sheet dưới: tên chặng, số cụm, 3 bước (Học cụm → Nhắn tin → Nói theo tình huống), nút "Tiếp tục".
- **Bước 1 "Học cụm"** (mockup chưa vẽ):
  - Danh sách 8–10 cụm của chặng. Mỗi cụm có nghĩa, ví dụ, nút phát và nút Lưu (vào Sổ từ, tính hạn mức 30 từ của Free như lưu thường).
  - Cuối bước là 3 câu kiểm tra nhanh (tái dùng component quiz).
- **⑤ Bước 2 "Nhắn tin":**
  - Chat 6 lượt với một nhân vật, dùng ngay các cụm vừa học. Độ khó tăng dần qua 3 kiểu nhập: chọn từ → gõ → nói.
  - Có vòng "trôi chảy" và gợi ý "Bạn muốn nói: …".
  - Kịch bản viết sẵn cho từng chặng (★ `journey_chat_scripts`) nên **không gọi AI** khi chơi.
  - Chấm câu gõ/nói bằng so khớp mềm (bỏ dấu câu, chữ hoa, chấp nhận vài biến thể khai báo sẵn), có bản JS thuần để test.
- **⑥ Bước 3 "Nói theo tình huống"** (mockup vẽ là "Nói với Alex"; §9-D4 giữ Alex tắt nên **không gọi AI**):
  - Giữ bố cục mockup: nhân vật của chặng (không phải Alex), 3 mục tiêu (mỗi mục = 1 sao), đồng hồ,
    chip gợi ý, nút mic lớn, nút gợi ý / gõ chữ ở hai bên.
  - Hội thoại theo **kịch bản nhánh viết sẵn** (★ `journey_speak_scripts`): mỗi lượt nhân vật có các câu đáp
    chấp nhận + từ khoá bắt buộc cho từng mục tiêu. Nhận giọng nói trên máy như hiện nay (iOS `SpeechManager`,
    web Web Speech + VAD), so khớp mềm như bước 2. Đạt mục tiêu nào thì sáng sao đó.
  - Sửa nhẹ nhàng: không khớp thì hiện "Nói đúng hơn: … → …" lấy từ câu mẫu gần nhất (hàm thuần, không AI),
    không trừ điểm. Không có mic thì cho gõ.
  - Lời nhân vật đọc bằng `/api/tts` (có cache).
  - Đủ 3 sao thì mở chặng sau và ★ lưu **chữ** + chỉ số của câu đầu tiên/gần nhất cho trang Tôi (§4.5).
    Không lưu âm thanh.
  - Sau này nếu bật Alex: chỉ thay nguồn lượt nói bằng `/api/practice` chế độ `roleplay`, giữ nguyên màn.
- **Luyện nói tự do:** giữ vòng quay chủ đề (IELTS Part 1–3, Phỏng vấn, Deep Talk, đồng hồ, gợi ý từ AI,
  lịch sử quay). Vào từ thẻ "Luyện nói tự do" cố định trên bản đồ (góc dưới, icon `k-spinner`).
  Web giữ `/speak` công khai cho khách.
- **Phiên Alex cũ** (`practice_sessions`, đổi tên, xoá, tiếp tục) vẫn ẩn như hiện nay (§9-D4).
  Không xoá code, không xoá dữ liệu.
- **Dữ liệu:** ★ §7.2. **Free/Pro:** §5.5.

### 4.4 ⑦⑧⑨ Ôn tập: Tin nhắn đến + Sổ từ

**⑦ Hộp thư**

- Đầu màn: "Tin nhắn", "3 tin mới · khoảng 4 phút", nút **Sổ từ**.
- Thẻ "Hôm nay đã trả lời 2/5" (chuỗi ngày hiện từ phase 5, §9-D2).
- Danh sách `ThreadRow`: nhân vật, vai trò, thời gian, xem trước, nhãn dạng bài (Nghe, Điền cụm, Sửa câu, Nói, Đã trả lời),
  chấm đỏ khi chưa trả lời. Tin đã trả lời mờ đi.
- **Menu đầu màn** (giữ tính năng cũ):
  - **"Ôn nhanh 10 câu"**: quiz hiện có, `en_to_vi`/`vi_to_en`, báo đúng/sai từng câu, ôn lại câu sai.
  - **"Ôn từ đã được nhắc"**: quiz trên từ "Đã nhắc".
- **Trống:** linh vật + "Chưa có ai nhắn. Lưu vài từ ở màn Dịch, vài ngày nữa sẽ có người nhắn bạn ôn."
  Nút "Ôn nhanh" vẫn bấm được khi có ≥ 4 từ.

**⑧ Mở một tin**

- Chat 3–5 lượt (khoảng 1 phút). Mỗi tin có 1–2 từ/cụm **đến hạn** theo SRS hiện có.
- **Dạng bài:**
  - **Nghe**: tin thoại TTS, có nút nghe chậm. Chữ hiện sau khi nghe xong. Chọn câu đáp.
  - **Điền cụm**: chọn hoặc gõ cụm còn thiếu.
  - **Sửa câu**: chọn chỗ sai và cách sửa.
  - **Nói**: đọc câu trả lời, nhận giọng nói rồi so khớp mềm. Không có mic thì cho gõ thay, không chặn.
- **Đúng:** dải xanh "Chuẩn!" + nghĩa + "Gặp lại cụm này sau N ngày" (N tính từ thang SRS).
- **Sai:** dải coral, hiện đáp án, từ chuyển `relearning` (như quiz sai hiện nay).
- **Server chấm:** client không tự quyết đúng/sai (như `/api/quiz/check`).
- **SRS:** đúng thì lên một nấc thang `EMAIL_INTERVALS`, sai thì `relearning`. Dùng lại
  `computeScheduleUpdate` và logic quiz, **không đổi thang**.
- **Dữ liệu:** ★ §7.4.

**⑨ Sổ từ** (gộp tab "Từ vựng" cũ và Sổ tay câu hay)

- Ba đoạn: **Từ của tôi** · **Kho từ** · **Câu hay**.
- **Từ của tôi** (trước là "Đã lưu" + "Đã nhắc"):
  - Ô tìm kiếm. Chip lọc: Tất cả / Đến hạn · n / Theo tình huống / Mới lưu / **Đã nhắc 7 ngày** / **Đã ghim**.
  - Nhóm "Sắp được nhắn để ôn" và "Đã nhớ chắc".
  - `WordRow`: từ, nghĩa, `MemoryBar`, nhãn lần ôn tới ("hôm nay" coral / "sau 12 ngày" mint), nút phát.
  - `MemoryBar` 5 vạch = vị trí trên thang 6 nấc: `min(review_count, 5)` vạch đầy, `relearning` = 1 vạch.
    Hàm thuần có test.
  - Free: thanh `n/30` + nhắc nâng cấp khi đạt 80% (giữ). Nút "Ôn n từ này" (giữ).
  - **Chi tiết từ** (sheet): phát âm, sao chép, ghim/bỏ ghim (nguồn từ widget/push), xoá có hoàn tác,
    nút "Nhớ rồi / Còn khó / Nhắc thưa hơn" (giữ `PATCH /api/learning/schedule`).
  - Deep link widget `wordly://word?…` mở đúng sheet chi tiết này.
- **Kho từ** (trước là "Chủ đề"/"Từ mới"): lọc theo kỳ thi / chủ đề / trình độ (lọc trong `Sheet`), tìm kiếm,
  chi tiết, "Lưu từ này". Giữ `/api/words/by-topic`.
- **Câu hay** (trước là Sổ tay câu hay): thêm nhanh, nhóm theo ngày, xoá có hoàn tác. Giữ `/api/journal` + `/restore`.

### 4.5 ⑩ Tôi

- **`IdCard` (danh thiếp):**
  - Linh vật, tên, danh hiệu, CEFR, hạng thi đấu, chuỗi ngày, 3 huy hiệu, nút bút để đổi danh hiệu/huy hiệu/khung.
  - Ghi chú "Đối thủ thấy thẻ này khi thi đấu".
  - Trước phase 5 (XP, chuỗi ngày, Lv) và phase 6 (Thi đấu), thẻ chỉ hiện tên, CEFR, mục tiêu, huy hiệu chặng đã qua.
- **★ "Giọng nói của bạn"** (`VoiceCompare`; §9-D6: **chỉ lưu chữ, không lưu âm thanh**):
  - Mỗi chặng giữ 2 bản: lần đầu và lần gần nhất của câu đầu tiên ở bước 3, gồm **chữ nhận được** + chỉ số.
  - Hiện hai câu cạnh nhau, chỗ khác nhau được tô màu. Nút phát đọc **câu mẫu** bằng TTS để so,
    không phát lại giọng người dùng (mockup có nút nghe trước/sau → đổi thành xem trước/sau).
  - Thanh Độ khớp câu mẫu / Trôi chảy với % thay đổi (§7.5).
  - Nút xoá từng bản, xoá hết khi xoá tài khoản.
- **`StatGrid`:** CEFR (từ đâu lên), số cụm đã nói, số từ nhớ chắc (`review_count ≥ 4`), số trận thắng.
- **Danh sách cài đặt bên dưới** (giữ đủ chức năng, vẽ lại bằng `SettingRow`):
  1. **Mục tiêu**: đổi con đường + trình độ. Sửa tên ở `IdCard`.
  2. **Wordly Pro**: thẻ trạng thái (§5.4).
  3. **Học & nhắc**:
     - Nhắc ôn: khung giờ, mốc :00/:30, ngày trong tuần, Free 1 / Pro 10.
     - Nguồn từ + từ ghim (`x/30`).
     - **Widget** (iOS): kiểu màn khoá / màn chính, xem trước, tần suất đổi, giờ hiển thị, ẩn nghĩa,
       theme (Free 6 theme, Pro đủ + màu riêng + ảnh nền riêng), hướng dẫn thêm widget.
     - Giọng đọc mặc định US/UK (★ tuỳ chọn mới, lưu ở máy).
  4. **Tài khoản**: đổi mật khẩu, đăng xuất, nhãn nhà cung cấp đăng nhập, xoá tài khoản (cảnh báo khi còn gói Apple, đăng nhập lại Apple trước khi xoá).
  5. **Thông tin**: Điều khoản, Quyền riêng tư, tuỳ chọn quảng cáo (UMP, iOS), Hỗ trợ, phiên bản, "Có gì mới".

### 4.6 ⑪⑫⑬ Thi đấu

Giữ đúng luật mockup:

- **Sảnh ⑪:**
  - Thẻ giải tuần: tên giải, còn n ngày, top 5 lên hạng, hạng + điểm.
  - Bảng xếp hạng rút gọn quanh mình, có vạch "vùng lên hạng".
  - 3 chế độ: **Đấu nhanh 1-1** (số người online), **Thách bạn bè** (link, 24 giờ), **Đấu theo đội** (khoá, "mở thứ Bảy").
- **Trận ⑫:**
  - Hai người chơi, điểm, danh hiệu. 10 vạch vòng đấu. Thanh thời gian ("trả lời nhanh +bonus").
  - Thẻ câu hỏi: nghe → chọn câu đáp, điền cụm, chọn câu tự nhiên nhất. 4 lựa chọn.
  - Thấy đối thủ đã trả lời (không thấy đáp án của họ trước khi mình chọn).
- **Kết quả ⑬:**
  - Thắng/thua, tỉ số, +điểm hạng (Elo), +XP tuần, tốc độ trung bình.
  - "n câu sai → sẽ được nhắn để ôn": tạo tin trong hộp thư (§4.4) với cụm từ kho chung.
  - Nút "Về sảnh" và "Tái đấu".
- **Không có đối thủ online:** đấu với bản ghi lượt chơi thật (ghost), như mockup.
- **Khách (web):** xem sảnh, bấm chơi thì mời đăng nhập.
- **Dữ liệu và kỹ thuật:** ★ §7.6. Cần **spec riêng** trước khi code (§8, phase 6).

---

## 5. Gói Pro trong UI mới

### 5.1 Giữ nguyên (không được đổi)

| Mảng | Giữ nguyên |
|---|---|
| Web SePay | `POST /api/billing/web-orders`, `GET /api/billing/web-orders/[id]`, webhook `/api/billing/sepay` (Apikey, ≤ 16KB, chống trùng `sepay_id`), nội dung `SEVQR WDLxxxxxxxx`, đơn chờ 30 phút, hỏi trạng thái 3 giây/lần, trả trước 1/12 tháng, cộng dồn từ `max(now, hạn cũ)` |
| iOS StoreKit 2 | `wordly.pro.monthly` / `wordly.pro.yearly`, `appAccountToken = user_id`, `POST /api/billing/sync`, `Transaction.updates`, khôi phục `AppStore.sync`, `showManageSubscriptions`, giá hiển thị lấy từ StoreKit |
| Apple ASSN V2 | `/api/billing/notifications` |
| Trạng thái | `GET /api/billing/status`, `getEntitlement`/`mergeWebPro` (mốc xa hơn thắng), `is_pro()` SQL, ân hạn = vẫn Pro |
| Hạn mức Free | `FREE_LIMITS`: 30 từ lưu, 5 dịch câu/ngày, 5 tra từ mới/ngày, 1 ảnh/ngày, 1 giọng nói/ngày, 1 khung giờ nhắc (Pro 10). Theme widget: 6 miễn phí. Pro có trần chống lạm dụng 200/30/50. Đặt lại 0:00 giờ VN. Chỉ trừ khi thành công |
| Phản hồi | 402 `{error, code, limit, abuse?}` → paywall theo mã. `abuse:true` thì chỉ báo, không mời mua. 503 `billing_unavailable` (DB billing lỗi) → báo "thử lại sau", **không** mở paywall. 426 cho iOS quá cũ. Web gửi `X-Wordly-Client: web` |
| Nhắc gia hạn | `renewal-reminder.js` (3 ngày, chỉ Pro web, mỗi mốc hạn gửi một lần), cron 5 phút, email Resend + push `wordly://pro` |
| Luật App Store | iOS không nhắc web/chuyển khoản (3.1.1). Giá gia hạn nổi bật nhất, ghi rõ tự gia hạn (3.1.2). Có Khôi phục, Điều khoản, Quyền riêng tư |
| Nguyên tắc sản phẩm | Khoe tính năng Pro chứ không ẩn. Không khoá dữ liệu đã có. Paywall đúng ngữ cảnh + mềm ngày 1/ngày 7 (tối đa 2 lần). Pro không có quảng cáo |

Thay đổi duy nhất ở tầng logic: **thêm** mã hạn mức mới cho tính năng mới (§5.5), sau khi chủ dự án chốt.
Mỗi mã mới phải thêm đồng thời vào:
- migration mới: sửa `CHECK (kind IN (…))` của bảng `quota_limits` và thêm dòng `free_limit` (DB là nơi quyết định hạn mức từ #107);
- `FREE_LIMITS` (`lib/billing/plan.js`, test đối chiếu với `quota_limits` có sẵn phải xanh);
- `paywallCopy` (web), `PaywallReason` (iOS), có test cả ba.

### 5.2 P1 Paywall (sheet, dùng chung mọi chỗ khoá)

- **Đầu:** `c-mochi-cheer` + bong bóng theo mã. Ví dụ `saved_words`: "Sổ từ đầy 30 từ rồi! Lên Pro để lưu
  không giới hạn nha". Câu chữ theo bảng `paywallCopy`/`PaywallReason` hiện có, chỉnh giọng cho ấm hơn và
  không gây áp lực, ví dụ không dùng "Đừng bỏ lỡ!".
- **Lợi ích:** 4–5 dòng icon màu (bookmark ∞, translate, camera + mic, bell 10 khung giờ, widget theme, không quảng cáo).
  Dòng liên quan tới mã vừa chạm lên đầu.
- **Hai thẻ gói:**
  - Năm (chọn sẵn, nhãn "Tiết kiệm X%", "≈ Y/tháng") và Tháng. Viền và bóng màu butter khi chọn.
  - Giá: iOS lấy `displayPrice` từ StoreKit, web lấy `WEB_PRO_PRICE_*`.
- **Nút chính** "Tiếp tục".
  - iOS: mua bằng StoreKit.
  - Web: tạo đơn rồi sang P3.
- **Chữ nhỏ:**
  - iOS: "Tự gia hạn, huỷ bất cứ lúc nào trong Cài đặt Apple ID" + Khôi phục mua + Điều khoản + Quyền riêng tư.
  - Web: "Trả trước, không tự gia hạn".
- **`abuse:true`:** sheet báo "Hôm nay bạn đã dùng rất nhiều, mai quay lại nha", không có gói.
- **Đang Pro mà mở paywall** (chế độ quản lý): không có nút mua. iOS có "Quản lý gói". Web có "Gia hạn thêm".

### 5.3 P2 So sánh Free / Pro

- **Web:** trang `/pro` (vẽ lại `ProPlans`/`PlanCard`) có bảng so sánh dưới thẻ gói.
- **iOS:** paywall có link "Xem so sánh" mở bảng trong sheet.
- **Bảng:** 2 cột Free | Pro, icon `k-check` mint / số hạn mức.

| Tính năng | Free | Pro |
|---|---|---|
| Lưu từ vào Sổ từ | 30 | Không giới hạn |
| Dịch câu | 5/ngày | Không giới hạn* |
| Tra từ mới (thẻ từ điển) | 5/ngày | Không giới hạn* |
| Dịch ảnh / giọng nói | 1/ngày mỗi loại | Không giới hạn* |
| Khung giờ nhắc ôn | 1 | 10 |
| Theme widget (iOS) | 6 theme | Đủ theme + màu + ảnh riêng |
| Quảng cáo (iOS) | Có | Không |
| Giải mã câu, tin nhắn ôn, Hành trình, so trước/sau khi nói (§9-D5) | Miễn phí (có trần chung) | Như Free, chưa khác biệt |

\* Có trần chống lạm dụng, ghi ở chú thích nhỏ (giữ như hiện nay).

### 5.4 Trạng thái Pro

| Trạng thái | Điều kiện (từ `/api/billing/status`) | Ở đâu, hiển thị gì |
|---|---|---|
| **Free** | `!pro` | Tôi: thẻ Pro mời nâng cấp (nền butter-100, `k-pro`, "Mở khoá Sổ từ không giới hạn…"). `ProBadge` không hiện |
| **Vừa mua xong** | chuyển sang `pro` trong phiên | Màn ăn mừng: `c-mochi-cheer`, confetti (tắt khi Giảm chuyển động), "Chào mừng tới Wordly Pro!", hạn dùng. Web: sau khi trang checkout nhận `paid`. iOS: sau khi `sync` thành công |
| **Đang Pro** | `pro`, không sắp hết | Tôi: thẻ Pro "Đang dùng Pro đến dd/MM/yyyy", nguồn (App Store / web / quà). `ProBadge` cạnh tên trên `IdCard`. iOS: "Quản lý gói". Web: "Gia hạn thêm" |
| **Sắp hết hạn** | `source=web`, còn ≤ 3 ngày, không có gói Apple/gift che phủ (logic `renewalNotice` hiện có) | Web: `RenewalBanner` trên màn Dịch (thẻ butter, linh vật cầm lịch, "Pro còn 2 ngày (dd/MM) · Gia hạn") + dòng cam ở thẻ Pro. iOS: dòng "Pro hết hạn sau N ngày (dd/MM)" ở thẻ Pro, **không** có nút/chữ về web. Push `wordly://pro` mở Tôi và cuộn tới thẻ Pro |
| **Ân hạn Apple** | `in_grace` | Thẻ Pro: "Apple chưa trừ được tiền gia hạn. Bạn vẫn dùng Pro tới dd/MM", nút "Cập nhật thanh toán" (`showManageSubscriptions`). Không chặn tính năng |
| **Hết hạn** | từng Pro, nay `!pro` | Thẻ Pro: "Pro đã hết hạn dd/MM. Dữ liệu của bạn vẫn còn nguyên" + nút Gia hạn. Từ đã lưu > 30 vẫn xem, ôn, xoá được, chỉ không lưu thêm (đúng luật "không khoá dữ liệu") |

### 5.5 Khoá Pro ở từng màn mới

Quy ước hiển thị:

- **Còn lượt:** `ProCounterLine` "Còn n lượt hôm nay" khi ≤ 2.
- **Hết lượt:** nút/thẻ hiện `k-lock` (lilac). Bấm vào mở P1 đúng mã. Không ẩn nút.
- **Tính năng chỉ Pro:** `ProBadge` nhỏ cạnh tên tính năng.

**§9-D5: giai đoạn đầu mọi tính năng mới đều miễn phí.** Hạn mức Pro có sẵn giữ nguyên. Tính năng mới tốn AI
chỉ có **trần chống lạm dụng như nhau cho mọi người**: không trả 402, không mở paywall, chỉ báo "Hôm nay đủ rồi,
mai tiếp nhé". Khi cần khoá về sau chỉ thêm mã vào `FREE_LIMITS`, màn đã có sẵn chỗ hiện `k-lock`.

| Màn | Chỗ khoá | Mã | Trạng thái |
|---|---|---|---|
| Dịch ① | Dán dịch câu, Ảnh, Nói | `advanced_translate`, `image`, `voice` | Có sẵn, vẽ lại |
| Dịch ② | Thẻ từ điển khi hết lượt tra từ mới | `dictionary` | Có sẵn, vẽ lại |
| Dịch ②③, Hành trình B1, Sổ từ | Lưu từ/cụm thứ 31 | `saved_words` | Có sẵn |
| Dịch ③ | Giải mã câu + Sắc thái | — | Miễn phí. Trần 50 lần/ngày/người (có cache dùng chung). Sau này có thể thêm mã `sentence_analysis` |
| Hành trình | Mọi con đường, mọi chặng | — | Miễn phí. Nội dung viết sẵn, không tốn AI |
| Hành trình B3 | Nói theo tình huống | — | Miễn phí, không gọi AI (Alex vẫn tắt, §9-D4) |
| Ôn tập ⑦⑧ | Số tin ôn/ngày | — | Miễn phí, tối đa 5 tin/ngày cho mọi người (giữ nhịp + chi phí sinh kịch bản). Quiz nhanh không giới hạn như cũ, nên **ôn tập không bao giờ bị khoá** |
| Tôi | Chữ các lần nói trước/sau | — | Miễn phí, mọi chặng |
| Tôi → Nhắc ôn | Khung giờ thứ 2+ | `push_slots` | Có sẵn |
| Tôi → Widget | Theme ngoài 6, màu riêng, ảnh riêng | (`ThemeAccess` trên máy) | Có sẵn |
| Thi đấu | Không khoá | — | Thi đấu miễn phí cho mọi người (cần đông người chơi). Pro chỉ có khung thẻ trang trí riêng (không ảnh hưởng điểm) |

---

## 6. Bảng đối chiếu tính năng: hiện có → UI mới

Ký hiệu: = giữ nguyên logic, vẽ lại · + có cải thiện · ★ cần backend mới.
Cột "Chỗ mới" ghi đường đi trong UI mới.

### 6.1 Dịch và tra từ

| Tính năng | Hiện có (web / iOS) | Chỗ mới | |
|---|---|---|---|
| Dịch EN↔VI (DeepL ≤ 3 từ, Gemini câu dài, `translation_cache`, `quota_key`) | `/` `InlineTranslate` / tab Dịch | Dịch ① | = |
| Đổi chiều, Dán, xoá, bộ đếm ký tự | cả hai | Dịch ①, `LangSwitch` + `ToolRow` | = |
| Gợi ý khi gõ | web Datamuse / iOS gợi ý | Dịch ① | + nghĩa (khi có cache) + CEFR |
| Dịch ảnh (chụp/thư viện → `/api/translate/image`) | `<input capture>` / `CameraPicker` | Dịch ① nút Ảnh | = |
| Đọc chính tả (Web Speech, dự phòng `/api/translate/voice` + VAD / `SFSpeechRecognizer` trên máy, đếm ngược, mức âm, dừng) | cả hai | Dịch ① nút Nói | = |
| Thẻ từ điển: IPA US + UK, từ loại, nghĩa đánh số + ví dụ | `WordDefinitions` / `DictionaryCard` | Dịch ② `WordCard` | + CEFR, ★ "Dễ nhầm", ★ cụm hay dùng |
| Phát âm TTS US / UK / VI (cache R2), dự phòng `AVSpeechSynthesizer` | cả hai | Dịch ②, Sổ từ, mọi `k-speaker` | = |
| Sao chép | cả hai | Dịch ②③ | = |
| Chia sẻ bản dịch | không có | Dịch ③ | + |
| Lưu từ (≤ 6 từ / 60 ký tự), bỏ lưu | cả hai | Dịch ② "Lưu từ", Dịch ③ lưu cụm | + lưu từng cụm |
| Lịch sử dịch: mở lại, xoá, xoá hết, hoàn tác (xoá mềm) | `TranslateHistory` / `HistoryView` nhúng | Dịch ① "Vừa tra" + sheet Lịch sử | = |
| Hỏi Alex từ một từ (`WORD_SYSTEM_PROMPT`) | ẩn ở cả hai | Không làm, giữ ẩn | = (§9-D4) |
| Giải mã câu, sắc thái, cách nói khác | không có | Dịch ③ | ★ mới |
| Khách dùng dịch + tra từ, `GuestBanner` | web | Dịch | = |

### 6.2 Từ vựng, ôn tập, nhắc

| Tính năng | Hiện có (web / iOS) | Chỗ mới | |
|---|---|---|---|
| Đã lưu: danh sách, `n/30`, nhắc 80%, "Ôn n từ này", "sắp lên widget" | `/vocabulary` / tab Từ vựng | Ôn tập → Sổ từ → Từ của tôi | + `MemoryBar`, lần ôn tới |
| Đã nhắc 7 ngày (`/api/suggestion-log`), nhóm theo ngày, "ôn bằng quiz" | cả hai | Sổ từ → chip "Đã nhắc 7 ngày" | = |
| Chi tiết từ: TTS, copy, ghim, xoá | cả hai | Sổ từ → sheet chi tiết | = |
| Đánh giá Dễ/Khó/Nhắc thưa hơn (`PATCH /api/learning/schedule`) | web | Sổ từ → sheet chi tiết | = (iOS có thêm) |
| Kho từ theo kỳ thi / chủ đề / trình độ, tìm, lưu | Từ mới / Chủ đề | Sổ từ → Kho từ | = |
| Quiz 10 câu `en_to_vi`/`vi_to_en`, chấm từng câu, ôn lại câu sai, hẹn ôn từ sai | Ôn tập → Quiz | Ôn tập → menu "Ôn nhanh 10 câu" + Sổ từ "Ôn n từ này" | = |
| Sổ tay câu hay: thêm nhanh, nhóm ngày, xoá + hoàn tác | Ôn tập → Sổ tay | Sổ từ → Câu hay | = |
| SRS thang cố định + `relearning` | server | Tin nhắn đến dùng **đúng thang này** | = |
| Ôn bằng tin nhắn nhân vật (Nghe/Điền/Sửa/Nói) | không có | Ôn tập ⑦⑧ | ★ mới |
| Push nhắc ôn (FCM): bật/tắt, khung giờ :00/:30, ngày, múi giờ, Free 1/Pro 10 | `/profile/reminders` / `PushSettingsView` | Tôi → Học & nhắc → Nhắc ôn | = |
| Nội dung push | "từ cần ôn" | "Anh Minh vừa nhắn bạn" khi có tin ôn, không có thì giữ nội dung cũ; mở `wordly://inbox/<id>` | + |
| Mời bật nhắc sau lần lưu đầu (20:00) | iOS `PushReminderOfferSheet` | Dịch ② sau lần lưu đầu | = |
| Nguồn từ + từ ghim (`/api/word-source`) | `/profile/word-source` / `WordSourceView` | Tôi → Học & nhắc → Nguồn từ | = |

### 6.3 Widget (iOS), giữ đầy đủ theo yêu cầu chủ dự án

| Tính năng | Hiện có | Chỗ mới | |
|---|---|---|---|
| `WordlyWidget`: `accessoryRectangular/Circular/Inline`, `systemSmall/Medium` | extension | Không đổi chức năng | = |
| Lịch từ qua App Group + `/api/widget/schedule` (`/api/widget/log-shown` đã xoá ở đợt NFR) | cả hai | Không đổi | = |
| Theme widget (6 miễn phí), màu riêng, **ảnh nền riêng** (`WidgetBackgroundEditorView`, `PhotosPicker`), thử theme (`ThemeTryOnSheet`) | Cá nhân → Widget | Tôi → Học & nhắc → Widget | = (vẽ lại khung màn cài đặt) |
| Theme mặc định "wordly" | tông Duolingo | **+ thêm theme "Cozy"** theo token mới, đặt làm mặc định cho người **chưa từng chọn** theme. Người đã chọn thì giữ | + |
| Deep link `wordly://word?…` mở popup từ | tab Từ vựng | Ôn tập → Sổ từ → sheet chi tiết | = |
| Hướng dẫn thêm widget, `WidgetNudgeSheet`, bước widget trong `SetupFlowView` | iOS | Giữ, vẽ lại | = |

### 6.4 Luyện nói

| Tính năng | Hiện có | Chỗ mới | |
|---|---|---|---|
| Vòng quay IELTS P1–3 / Phỏng vấn / Deep Talk, đồng hồ, gợi ý từ AI, lịch sử quay | `/speak` / `SpeakSpinnerView` | Hành trình → "Luyện nói tự do"; web `/speak` công khai | = |
| Chat Alex (hands-free VAD, TTS, phiên, đổi tên, xoá, tiếp tục) | ẩn ở cả hai | Vẫn ẩn. Hành trình B3 thay bằng nói theo kịch bản, không AI | = (§9-D4) |
| Nhắn tin luyện cụm theo tình huống | không có | Hành trình B2 | ★ mới |

### 6.5 Tài khoản, hệ thống

| Tính năng | Hiện có | Chỗ mới | |
|---|---|---|---|
| Đăng nhập email + mật khẩu, mã OTP đăng ký, quên mật khẩu bằng mã, Google, Apple (iOS) | cả hai | Màn Auth (vẽ lại) | = |
| Đồng ý điều khoản (`TermsGate`, `/api/consent`) | cả hai | = | = |
| Giới thiệu 4 màn, `SetupFlowView` 3 bước, "Có gì mới" | iOS | Giữ, vẽ lại; thêm **Chọn mục tiêu** | + |
| Sửa hồ sơ: tên, trình độ, mục tiêu | Cá nhân | Tôi → `IdCard` (tên) + Mục tiêu | = |
| Sáng / Tối | cả hai | **Bỏ**, chỉ còn giao diện sáng (§9-D3) | − |
| Đổi mật khẩu, đăng xuất, xoá tài khoản (cảnh báo gói Apple, đăng nhập lại Apple) | cả hai | Tôi → Tài khoản | = |
| Điều khoản, Quyền riêng tư, Hỗ trợ, phiên bản, tuỳ chọn quảng cáo UMP | cả hai | Tôi → Thông tin | = |
| Quảng cáo app-open (Free, giới hạn ngày, ATT, UMP) | iOS | Không đổi | = |
| Bắt cập nhật (426 / `min_build`) `ForceUpdateView` | iOS | Vẽ lại | = |
| Chuỗi ngày (streak) | đã bỏ UI **và API** (`/api/stats/streak` đã xoá ở đợt NFR) | HUD + Ôn tập + `IdCard` (phase 5) | + đưa lại (§9-D2), API mới theo §7.6 |
| Admin `/admin`, email báo cáo ngày | web | Không đổi (ngoài phạm vi) | = |

### 6.6 Pro

| Tính năng | Hiện có | Chỗ mới | |
|---|---|---|---|
| Paywall theo mã, `abuse`, chế độ quản lý | `PaywallModal` / `PaywallView` | P1 | = logic, vẽ lại |
| Trang `/pro`, chọn gói | web | P2 + thẻ gói | + bảng so sánh |
| Checkout SePay: QR, STK, nội dung CK, nút chép, tự cập nhật | `/pro/checkout/[id]` | P3 (vẽ lại, linh vật chờ, `k-qr`) | = |
| Mua/khôi phục/quản lý StoreKit | iOS | P1 + Tôi → thẻ Pro | = |
| Thẻ Pro, nhắc gia hạn (banner web, dòng iOS, email, push) | cả hai | §5.4 | = |
| Bộ đếm lượt, ổ khoá ảnh/giọng nói, khoá thẻ từ điển, thanh `n/30` | cả hai | §5.5 | = |
| Paywall mềm ngày 1 / ngày 7 | iOS | Giữ | = |

**Kiểm tra "không mất tính năng":** mỗi dòng trong §6 thành một mục trong checklist kiểm thủ công
(§8.3) và có ít nhất một test tự động (unit hoặc UI preview) ở phase chuyển tính năng đó.

---

## 7. Dữ liệu và backend mới

Nguyên tắc chung:

- Bảng **riêng người dùng**: có `user_id uuid not null references auth.users on delete cascade`, bật RLS,
  policy `auth.uid() = user_id` cho select/insert/update/delete theo đúng nhu cầu. Có test RLS trong
  `web/tests/rls/` (người A không đọc/ghi được của người B). Tài khoản test: `test1@` / `test2@wordly.local`
  (seed ở `web/scripts/lib/seed-sql.mjs`). CI đã chạy test RLS.
- Mọi bảng riêng người dùng mới phải thêm vào `EXPORT_TABLES` (`lib/privacy/account-export.js`) để người
  dùng xuất được dữ liệu của mình, có test trong `account-export.test.mjs`.
- Bảng **nội dung dùng chung** (con đường, kịch bản): bật RLS, chỉ cho `authenticated` đọc, ghi bằng
  migration hoặc service role. Đọc qua `createSharedClient()`.
- **Không** dùng service role cho request người dùng. Job tạo tin ôn chạy ở cron dùng `createAdminClient()`
  và phải thêm route vào `ADMIN_ALLOWED`.
- **API chỉ thêm, không đổi.** Route mới mặc định protected.
- Migration chạy local trước, có bản mô phỏng JS cho logic SQL. **Không chạy lên production khi chưa được đồng ý.**

### 7.1 Mục tiêu

- `alter table profiles add column journey_goal text check (journey_goal in ('study','work','travel','daily'))`.
- Bảng `profiles` cấp quyền theo cột (`20261228010500_profiles_column_grants.sql`). Migration phải thêm
  `GRANT UPDATE (journey_goal) ON public.profiles TO authenticated`, nếu không client sửa sẽ bị từ chối.
- `PUT /api/profile`: thêm `journey_goal` vào `allowedFields` (có validate giá trị).
- Hàm thuần `inferJourneyGoal(learning_goal)` có test.

### 7.2 Hành trình

| Bảng | Loại | Cột chính |
|---|---|---|
| `journey_paths` | dùng chung | `id` (`study|work|travel|daily`), `title`, `order` |
| `journey_stops` | dùng chung | `id`, `path_id`, `order`, `icon` (`p-*`), `title`, `cefr`, `speak_goals jsonb` (3 mục tiêu), `speak_scenario` |
| `journey_phrases` | dùng chung | `id`, `stop_id`, `phrase`, `meaning_vi`, `example`, `note`, `normalized` (để khớp với từ đã tra) |
| `journey_chat_scripts` | dùng chung | `stop_id`, `character`, `turns jsonb` (lượt nhân vật + đáp án chấp nhận + lựa chọn sai) |
| `journey_speak_scripts` | dùng chung | `stop_id`, `character`, `turns jsonb` (lời nhân vật + câu đáp chấp nhận + từ khoá theo mục tiêu + câu mẫu để sửa) |
| `journey_progress` | **riêng**, RLS | `user_id`, `stop_id`, `step` (1–3), `stars` (0–3), `completed_at`, PK (`user_id`, `stop_id`) |

- **Nội dung** (§9-D10): 4 con đường × 4–5 chặng × 8–10 cụm ≈ 180 cụm + 18 kịch bản nhắn tin + 18 kịch bản nói.
  **AI đề xuất và soạn luôn**, không chờ duyệt từng phần. Tiêu chí: tình huống **đa dạng**, **thân thuộc** với
  học sinh, sinh viên, người đi làm Việt Nam, cụm **phổ biến** người bản xứ dùng thật (không sách vở, không hiếm).
  Test nội dung tự động kiểm chất lượng tối thiểu (phase 4). Lưu JSON trong repo (`supabase/seed/journey/*.json`)
  → migration nạp vào. Không sinh khi chạy, nên không tốn AI.
- **API mới:**
  - `GET /api/journey`: con đường + tiến độ của mình.
  - `GET /api/journey/stops/[id]`: cụm + kịch bản.
  - `POST /api/journey/stops/[id]/progress`: server kiểm bước trước đã xong. Bước 3: client gửi chữ nhận được từng lượt, **server chấm lại** theo `journey_speak_scripts` và tự tính sao, client không gửi số sao.
- **Không có Alex roleplay** ở đợt này (§9-D4). Nếu sau bật lại: `/api/practice` thêm `mode:"roleplay"`,
  prompt ghép từ `speak_scenario` + `speak_goals`, giữ nguyên màn.

### 7.3 Từ điển mở rộng ("Dễ nhầm", cụm hay dùng)

- Thêm trường tuỳ chọn `confusables[]`, `collocations[]`, `cefr` vào kết quả `/api/dictionary`. Client cũ bỏ qua trường lạ.
- **Từ mới** (cache miss): prompt sinh luôn các trường này. **Từ đã có trong cache**: không tạo lại toàn bộ.
  Sinh phần thêm vào bảng dùng chung `word_dictionary_extras (word, lang, payload, version)` lúc có
  người xem lần đầu, **không tính lượt tra từ**. Cần chặn bằng rate limit toàn cục để không bùng chi phí.
- Không được để client ghi đè cache. Lỗi A4 trong `docs/reviews/2026-12-28-nfr-review.md` là ví dụ cần tránh lặp lại.

### 7.4 Tin nhắn ôn

| Bảng | Loại | Cột chính |
|---|---|---|
| `review_scripts` | dùng chung (cache) | `key` = hash(cụm đã chuẩn hoá, sắp xếp + `kind` + `cefr` + `version`), `kind` (`listen|fill|fix|say`), `character`, `turns jsonb`, `created_at` |
| `review_messages` | **riêng**, RLS | `id`, `user_id`, `script_key`, `entry_ids uuid[]` (từ `translate_history` của chính user), `character`, `kind`, `status` (`unread|answered|expired`), `result jsonb`, `created_at`, `answered_at` |

- **Tạo tin:** trong cron 5 phút hiện có (`/api/cron/send-emails`), thêm job `review_inbox`.
  - Mỗi ngày tạo tối đa 5 tin/người theo khung giờ nhắc, như nhau cho Free và Pro (§9-D5).
  - Chọn từ đến hạn bằng logic chọn từ hiện có (`select-push-word.js`: `relearning` + ít được nhắc nhất).
  - Không trùng từ trong 12 giờ (như cũ).
  - Rồi push "Tên nhân vật vừa nhắn bạn".
- **Sinh kịch bản:**
  - Có `review_scripts` sẵn thì dùng lại.
  - Không có thì AI sinh (Groq 8B, JSON có schema, kiểm hợp lệ) và lưu cache.
  - AI lỗi thì dùng **mẫu không AI** (câu khung có chỗ điền cụm), nên ôn tập không bao giờ phụ thuộc AI.
- **Quyền riêng tư:** cache dùng chung chỉ chứa cụm từ (đã lưu ≤ 60 ký tự) và khoá băm. Giống
  `translation_cache` hiện có: người khác chỉ trúng cache khi tự lưu đúng cụm đó.
  **Không** đưa tên, email hay câu dài của người dùng vào kịch bản.
- **API mới:**
  - `GET /api/review/inbox`
  - `GET /api/review/messages/[id]`
  - `POST /api/review/messages/[id]/answer`: server chấm, cập nhật SRS bằng `computeScheduleUpdate`/logic quiz, trả kết quả.
- **Nghe:** audio là TTS của từng lượt, đi qua cache TTS R2 hiện có.

### 7.5 Giọng nói của bạn (chỉ lưu chữ, §9-D6)

- **Không lưu âm thanh** ở đâu cả: không R2, không gửi lên server. Âm thanh chỉ đi qua bộ nhận giọng như hiện nay.
- **Bảng `speech_attempts`** (riêng, RLS): `user_id`, `stop_id`, `slot` (`first|latest`), `transcript` (≤ 300 ký tự),
  `target` (câu mẫu), `metrics jsonb`, `created_at`. Unique (`user_id`, `stop_id`, `slot`).
- **Chỉ số:**
  - Độ khớp câu mẫu: tỉ lệ từ trùng sau chuẩn hoá (hàm thuần, server tính lại từ chữ).
  - Trôi chảy: số từ/phút + số lần ngập ngừng, lấy từ mốc thời gian của bộ nhận giọng trên máy. Server chỉ kiểm khoảng hợp lệ.
    - **Ngập ngừng = khoảng lặng > 0,5 giây giữa hai từ.** Không đếm "um/uh": bộ nhận giọng bỏ hoặc đọc sai thành từ khác ("um" → "him").
    - Số từ/phút chỉ dùng để **so sánh** hai lần của cùng người (đổi đúng chiều nhưng bị nén, xem spike d), không hiện như con số tuyệt đối.
  - Spike d (29/12, macOS, nhận giọng trên máy, giọng tổng hợp `say`): chạy 5 lần cùng file ra **giống hệt**; tốc độ đặt 120→240
    đo được 216→306 từ/phút (đúng chiều, bị nén); chèn 1/2/3 khoảng lặng 0,9 giây đếm đúng 1/2/3; đổi 4 giọng lệch ±7%.
    Máy ảo iOS không chạy được nhận giọng. **Phase 4 phải thử lại bằng giọng người thật trên iPhone thật** trước khi hiện %.
  - Đây là **chỉ số tương đối** giữa hai lần của chính người đó, không phải điểm phát âm chuẩn. Nếu spike (d)
    cho thấy không ổn định thì chỉ hiện chữ trước/sau, không hiện %.
- **Xoá:** nút xoá từng bản. Xoá tài khoản thì cascade theo `user_id` (có test).
- **Pháp lý:** không có dữ liệu âm thanh nên không thêm nhãn Audio Data. Kiểm `/privacy` và App Privacy đã có mục
  nội dung người dùng (chữ đã lưu) chưa; thiếu thì thêm một dòng, chủ dự án duyệt câu chữ.

### 7.6 XP, chuỗi ngày, Lv (đã duyệt, phase 5) và Thi đấu (spec riêng, phase 6)

- **`xp_events`** (riêng, RLS): `user_id`, `source` (`save|review|journey|duel`), `amount`, `created_at`.
  - Ghi ở server khi xảy ra hành động. Client không gửi số XP.
  - Chuỗi ngày tính từ đây (gaps-and-islands, mô phỏng JS như hàm streak cũ).
  - `Lv` tính từ tổng XP bằng hàm thuần (bảng ngưỡng cố định), có test.
  - Giọng điệu người lớn: không đếm ngược, không doạ mất chuỗi (đối tượng học sinh, sinh viên, người đi làm).
- **Giải tuần:**
  - `leagues`, `league_members` (nhóm 30 người).
  - Bảng xếp hạng lấy qua hàm `security definer` chỉ trả `display_name`, `avatar`, `title`, `xp_week`, `rank`.
- **Đấu 1-1:**
  - `player_ratings` (Elo), `duel_matches`, `duel_rounds`.
  - Câu hỏi lấy từ `journey_phrases` + kho từ theo CEFR, **không** lấy từ riêng của ai.
  - Server phát câu, giữ đáp án, chấm, giới hạn thời gian phía server.
  - Kênh Supabase Realtime theo trận, chỉ hai người chơi được vào.
  - Ghost: phát lại lượt chơi thật đã lưu (ẩn danh hoá).
- **Thách bạn bè:** mã link ngẫu nhiên, hết hạn 24 giờ, cùng bộ câu.
- **Đấu đội:** để sau, chỉ hiện "sắp có".
- **Hồ sơ công khai:** `public_profiles` (`display_name`, `avatar_character`, `title`, `badges`, `frame`).
  Người dùng tự chọn tên hiển thị, mặc định là tên viết tắt. Có công tắc ẩn khỏi bảng xếp hạng.

---

## 8. Kế hoạch triển khai

Luôn áp dụng: nhánh `feat/ui-cozy-<phase>`, TDD (RED → kiểm fail → GREEN → kiểm pass → REFACTOR),
`git add <đường dẫn>`, không deploy, không chạy migration production, không TestFlight khi chưa được
yêu cầu. iOS chạy test **tuần tự trên đúng một máy ảo** (`-parallel-testing-enabled NO`).

**Cờ bật/tắt:**
- **Web:** env `UI_V2` (+ danh sách tài khoản thử `UI_V2_TEST_USERS`) để giao diện mới chạy song song với
  giao diện cũ trên production tới khi đủ phase 2.
- **iOS:** không giữ hai giao diện. Chỉ build bản mới khi phase 2 xong, nên các phase 1–2 làm trên một nhánh dài
  `feat/ui-cozy-ios`, merge từng phần vào nhánh này.

### 8.1 Các phase

**Phase 0: Spike và chốt quyết định** (không code production)

- Các mục §9 đã chốt 28/12.
- Spike (mỗi cái: câu hỏi, cách thử, kết quả):
  - (a) Baloo 2 có cắt dấu tiếng Việt chồng không, trên web và iOS.
  - (b) Script SVG → PDF giữ đúng nét bo và `clipPath` của cờ.
  - (c) Realtime trên Contabo chịu được kênh theo trận, có RLS kênh.
  - (d) Chỉ số giọng nói trên máy có ổn định không (§7.5).
  - (e) Ảnh chụp bảng màu tối (đã làm, sau đó chủ dự án bỏ hẳn chế độ tối).
- Xong khi: có báo cáo spike + quyết định ghi vào PROGRESS.

**Phase 1: Nền tảng** (token, font, icon, component)

- TDD:
  - `tokens.test.mjs`: `tokens.json` hợp lệ. File CSS/Swift sinh ra **khớp từng byte** với chạy lại script.
  - `contrast.test.mjs`: hàm thuần tính tỉ lệ WCAG. Mọi cặp chữ/nền khai báo đạt ngưỡng (4.5 chữ thường, 3 chữ lớn).
    `ui-contrast.test.mjs` hiện có vẫn khẳng định `electric = #58CC02`: sửa kỳ vọng theo token mới (§9-D1), dùng lại `parseColor`.
  - `icons.test.mjs`: mỗi file có `viewBox="0 0 48 48"`, id duy nhất, không trùng id `<defs>`.
    `icon-names.js` khớp danh sách. Không còn tham chiếu tới icon không tồn tại (quét `name="…"` trong `src`).
  - iOS: `DesignSystemTests` sửa theo token mới, `IconCatalogTests` (mọi case của `WordlyIcon` có asset),
    font đăng ký thành công.
  - Component: test logic thuần (ví dụ `memoryBars(review_count,state)`, chọn biến thể nút).
- Hồi quy: chưa đổi màn nào. Toàn bộ test cũ phải xanh.
- Xong khi: `npm test` xanh, `npx next build` "Compiled successfully", eslint sạch trên file sửa,
  `xcodegen generate` + `xcodebuild … build` thành công (app + widget), iOS test xanh.
  Trang `/dev/design` (chỉ chạy ở dev) và màn preview iOS `-WordlyUIPreview design` hiện đủ token, icon, component để chủ dự án xem.

**Phase 2: Vỏ app mới, mọi tính năng cũ ở chỗ mới** (chưa cần backend mới, trừ `journey_goal`)

- Tab bar/TopNav 5 tab. Hành trình và Thi đấu hiện màn "sắp có" có linh vật. Luyện nói tự do đặt tạm ở Hành trình.
- Dịch ①②③ (chưa có phần ★). Sheet Lịch sử. Sổ từ 3 đoạn. Ôn tập (quiz + hộp thư trống).
- Tôi (cài đặt đủ, `IdCard` bản đơn giản). Chọn mục tiêu + migration `journey_goal`.
- Toàn bộ màn Pro (§5.2–5.5 phần "Có sẵn"). Màn Auth, giới thiệu, `SetupFlowView`, `ForceUpdateView`, Widget settings vẽ lại.
- Theme widget "Cozy". Giữ URL cũ (§9-D8), gom đường dẫn vào `lib/routes.js`.
- TDD:
  - `inferJourneyGoal`, ánh xạ trình độ, bảng đường dẫn (mọi tab trỏ đúng URL hiện có), chọn trạng thái thẻ Pro
    (Free / Đang Pro / Sắp hết / Ân hạn / Hết hạn) dưới dạng hàm thuần **web + iOS**.
  - `paywallCopy`/`PaywallReason` đủ mã.
  - RLS: `journey_goal` chỉ chính chủ sửa (test RLS profiles có sẵn mở rộng).
  - iOS UI test preview cho từng màn mới: Free, Pro, hết lượt, trống. Máy đặt chế độ tối thì app vẫn sáng.
- Hồi quy:
  - Toàn bộ test billing (plan, enforce, sepay, web-pro, renewal-reminder, routes, status, store, apple, pro-ui) **không được sửa kỳ vọng**.
    Nếu một test billing phải đổi kỳ vọng thì dừng lại hỏi chủ dự án.
  - Test API hiện có giữ nguyên.
  - `ProfileNoStreakUITests` giữ nguyên ở phase 2–4 (chưa hiện streak). Phase 5 mới thay.
  - Chạy checklist §8.3 đầy đủ.
- Xong khi: tiêu chí chung + checklist §8.3 tick hết trên web (Supabase local, `dev-local.sh`) và iOS
  (máy ảo, StoreKit config `Wordly.storekit`), có ảnh chụp từng màn để chủ dự án duyệt.
  **Đây là điểm ship được** (web bật `UI_V2`, iOS build mới), khi chủ dự án ra lệnh.

**Phase 3: Tin nhắn đến**

- Bảng §7.4, job `review_inbox`, API inbox/answer, màn ⑦⑧, push mới + deep link, trần 5 tin/ngày (không có mã Pro).
- TDD:
  - Chọn từ cho tin (hàm thuần, không trùng 12 giờ).
  - Khoá cache kịch bản (chuẩn hoá, sắp xếp ổn định).
  - Kiểm schema JSON từ AI, có ca AI trả rác → dùng mẫu.
  - Chấm 4 dạng bài, so khớp mềm.
  - Cập nhật SRS khi đúng/sai (đối chiếu với quiz hiện có).
  - Trần 5 tin/ngày, như nhau Free/Pro, không trả 402.
  - RLS: A không đọc/trả lời được tin của B, không gắn được `entry_ids` của B (server kiểm).
  - Route mới trong `ADMIN_ALLOWED` chỉ cho cron.
- Hồi quy: push nhắc ôn cũ vẫn chạy khi không có tin (người chưa cập nhật app). Quiz và Đã nhắc không đổi.
  Job `renewal` trong cùng cron không bị ảnh hưởng (lỗi tách riêng như hiện nay).
- Xong khi: tiêu chí chung. Tạo tin thật trên local bằng tài khoản `dev-free`/`dev-pro`, trả lời đủ 4 dạng,
  SRS đổi đúng trong DB. Ghi chi phí ước tính Groq/ngày.

**Phase 4: Hành trình** (không Alex)

- Bảng §7.2, AI soạn nội dung 4 con đường (§9-D10), màn ④⑤⑥ + Học cụm, bước 3 nói theo kịch bản,
  "Dễ nhầm"/cụm (§7.3), linh vật nối sang chặng, Giải mã câu + Sắc thái (Dịch ③, miễn phí + trần 50/ngày).
- TDD:
  - Mở khoá chặng (không nhảy cóc).
  - Sao bước 3 do server chấm lại từ chữ, client gửi số sao bị bỏ qua.
  - So khớp câu bước 2 và bước 3, chọn câu mẫu gần nhất để gợi ý sửa.
  - Khớp từ đã tra ↔ `journey_phrases`.
  - Cache phân tích câu.
  - RLS `journey_progress`.
  - Nội dung seed hợp lệ: đủ trường, mỗi chặng đủ 3 mục tiêu nói và mỗi mục tiêu ≥ 2 câu đáp chấp nhận,
    cụm không trùng, CEFR hợp với chặng, nghĩa tiếng Việt không rỗng.
- Hồi quy: `/api/practice` không đổi (Alex vẫn ẩn). Dịch câu và hạn mức `advanced_translate` không đổi.
  Không có lời gọi Groq mới ngoài Giải mã câu và từ điển mở rộng.
- Xong khi: tiêu chí chung. Đi hết một con đường trên local (web + iOS) bằng giọng nói thật trên máy Mac/iPhone. Đọc lướt toàn bộ nội dung một lượt, sửa câu gượng.

**Phase 5: Tôi đầy đủ + XP/chuỗi ngày/Lv** (§9-D2 đã duyệt)

- `IdCard` đủ (danh hiệu, huy hiệu), `speech_attempts` (chỉ chữ), `StatGrid`, `xp_events`, Lv, chuỗi ngày ở HUD/Ôn tập/`IdCard`.
- TDD:
  - Streak (mô phỏng JS gaps-and-islands).
  - XP chỉ ghi ở server.
  - Lv từ tổng XP.
  - Độ khớp câu mẫu (server tính lại), giới hạn độ dài transcript.
  - Xoá tài khoản xoá `speech_attempts`, `xp_events`.
  - RLS `speech_attempts`, `xp_events`.
  - Thay `ProfileNoStreakUITests` bằng test chuỗi ngày hiện đúng (người mới = 0, không có đếm ngược).
- Hồi quy: xoá tài khoản (cả gói Apple), checklist Tôi.
- Xong khi: tiêu chí chung + (nếu phải thêm) chủ dự án duyệt dòng bổ sung trong Quyền riêng tư.

**Phase 6: Thi đấu** (giải tuần trước, 1-1 sau)

- Viết spec riêng `…-arena-design.md` (luật, chống gian lận, Realtime, ghost, quy mô) → duyệt → plan.
- TDD:
  - Elo.
  - Chia nhóm giải tuần.
  - Chấm điểm + bonus tốc độ ở server.
  - Hàm bảng xếp hạng chỉ trả cột công khai.
  - RLS trận (chỉ hai người chơi).
  - Test tải nhỏ cho Realtime.

### 8.2 Tiêu chí xong chung (mọi phase)

```bash
cd web && npm test               # xanh (RLS cần Supabase local: npm run test:rls)
cd web && npx next build         # "Compiled successfully"
cd web && npx eslint <file đã sửa>
cd mobile/ios && xcodegen generate && xcodebuild -project WordlyiOS.xcodeproj -scheme WordlyiOS \
  -destination 'generic/platform=iOS Simulator' build                  # app + widget build được
cd mobile/ios && xcodebuild … -destination 'platform=iOS Simulator,name=Wordly-Test' \
  -parallel-testing-enabled NO test                                    # một máy ảo, tuần tự
```

- Migration mới chạy sạch trên Supabase local (`supabase db reset`). Nếu không chạy được Postgres thì nói rõ là **chưa kiểm**.
- CI đã chạy lint toàn bộ với baseline: lỗi mới ngoài baseline làm CI đỏ. Lỗi có từ trước thì ghi "có từ trước".
  Không nhận là mình gây ra, không lặng lẽ sửa ngoài phạm vi.
- Cập nhật `PROGRESS.md` kèm bằng chứng.

### 8.3 Checklist kiểm thủ công (chạy hết ở phase 2, chạy phần liên quan ở các phase sau)

Web (`dev-local.sh`, cả khổ 1280×800 và iPhone 13, chỉ giao diện sáng, kiểm thêm máy đặt chế độ tối thì app vẫn sáng) và iOS (máy ảo):

1. Khách: dịch từ + câu, tra từ, nghe US/UK, bấm Lưu → mời đăng nhập, `/speak`.
2. Đăng ký (ô điều khoản, mã 6 số) → Chọn mục tiêu → (iOS) SetupFlow 3 bước → Dịch.
   Quên mật khẩu bằng mã. Google. Apple (iOS).
3. Dịch: từ, câu, ảnh (chụp + thư viện), giọng nói, dán, đổi chiều, sao chép, chia sẻ, lưu, bỏ lưu,
   lịch sử (mở lại, xoá, hoàn tác, xoá hết).
4. Free hết lượt: dịch câu thứ 6, ảnh thứ 2, giọng nói thứ 2, tra từ mới thứ 6, lưu từ thứ 31, khung giờ nhắc thứ 2,
   theme widget Pro. Mỗi chỗ mở **đúng** paywall. `abuse` chỉ báo.
5. Sổ từ: lọc, tìm, Đã nhắc, chi tiết, ghim, Dễ/Khó, xoá + hoàn tác, Kho từ + lưu, Câu hay + hoàn tác,
   "Ôn n từ này", quiz hai chiều + ôn câu sai.
6. Nhắc ôn: thêm/sửa/xoá khung giờ, nhận push trên iPhone thật (nếu có), bấm push mở đúng màn.
7. Widget (iOS): thêm widget, đổi theme, ảnh nền riêng (Pro), bấm widget mở đúng từ trong Sổ từ.
8. Pro web: mua gói năm trên local → QR → webhook giả lập đúng định dạng SePay → màn ăn mừng → Tôi "Đang dùng Pro đến…".
   Giả lập còn 2 ngày → banner + dòng cam. Hết hạn → Free, dữ liệu > 30 từ vẫn xem được.
9. Pro iOS: mua tháng/năm bằng StoreKit config, khôi phục, quản lý gói. Trạng thái ân hạn (preview `-WordlyProPlan`).
   Không có chữ nào về web/chuyển khoản.
10. Tôi: sửa tên, đổi mục tiêu/trình độ, đổi mật khẩu, đăng xuất, xoá tài khoản (có gói Apple → cảnh báo).
11. Bàn phím + trình đọc màn hình: tab qua 5 mục, Esc đóng hộp thoại, VoiceOver đọc được icon có nghĩa, Dynamic Type cỡ lớn không vỡ.
12. iOS cũ (build 27) gọi API sau khi deploy backend mới vẫn chạy (không đổi hợp đồng).

---

## 9. Quyết định (chủ dự án chốt 28/12/2026)

| # | Câu hỏi | Chốt |
|---|---|---|
| D1 | Tương phản: nút chính `#4E9E32` chữ trắng ≥ 18px, nút màu phụ chữ nâu | **Duyệt** |
| D2 | Đưa lại chuỗi ngày + XP + Lv | **Có.** Làm ở phase 5 (sau Tin nhắn đến). Phase 2–4 HUD chỉ có hộp thư |
| D3 | Giao diện tối | **Bỏ**: chỉ giao diện sáng (đổi 29/12, trước đó duyệt bảng tối 28/12) |
| D4 | Bật lại Alex | **Không.** Bước 3 Hành trình nói theo kịch bản, không AI. "Hỏi Alex" ẩn |
| D5 | Hạn mức Free cho tính năng mới | **Miễn phí hết, tạm thời.** Chỉ có trần chống lạm dụng chung. Hạn mức Pro cũ giữ nguyên |
| D6 | Lưu ghi âm giọng nói | **Không, chỉ lưu chữ** (`speech_attempts`) |
| D7 | Thi đấu: spec riêng, làm cuối | Chưa trả lời, tạm theo đề xuất |
| D8 | URL web mới | **Để tính sau.** Phase 2 giữ URL hiện có, gom vào `lib/routes.js` |
| D9 | Theme widget "Cozy" mặc định cho người chưa từng chọn | **Duyệt** |
| D10 | Ai soạn nội dung 4 con đường | **AI đề xuất và làm luôn**: đa dạng, thân thuộc, phổ biến. Test nội dung tự động thay bước duyệt tay |

---

## 10. Rủi ro

- **Khối lượng lớn:** phase 2 chạm gần như mọi màn của hai nền tảng. Giảm rủi ro bằng cách không đổi
  logic (chỉ đổi lớp trình bày), test hồi quy billing không được sửa kỳ vọng, checklist §8.3.
- **Chi phí AI tăng** (và chưa có Pro bù vì tính năng mới miễn phí): phân tích câu, tin ôn, từ điển mở rộng.
  Mọi chỗ đều có cache dùng chung + trần chống lạm dụng + mẫu dự phòng không AI. Mỗi phase ghi ước tính chi phí/ngày vào PROGRESS.
- **Dữ liệu giọng nói:** không lưu âm thanh, chỉ lưu chữ ngắn của câu nói theo kịch bản, xoá được.
- **Khoá lại về sau:** tính năng đang miễn phí mà sau này khoá Pro dễ gây cảm giác bị lấy mất. Khi khoá nên báo trước
  trong app và giữ quyền lợi đã có (ví dụ tiến độ Hành trình không bị khoá ngược).
- **Đối tượng người dùng:** memory dự án ghi "tránh cơ chế trẻ con". Vibe cozy đã được duyệt, nhưng
  câu chữ giữ giọng bạn bè người lớn. Không dùng "bé ơi", không đếm ngược gây áp lực, linh vật chỉ gợi ý, không chặn đường.
- **Dung lượng app/widget:** font + khoảng 75 PDF icon (59 có sẵn + khoảng 16 vẽ thêm). Kiểm cỡ `.ipa` trước/sau ở phase 1. Widget chỉ nạp icon cần dùng.
- **Hiệu năng web:** 2 font × 4 weight. Chỉ tải weight dùng thật, `display: swap`, sprite cache lâu.
