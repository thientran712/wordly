# Plan: UI Cozy Journey, Phase 1: Nền tảng (token, font, icon, component)

> Spec: `docs/superpowers/specs/2026-12-28-ui-cozy-journey-design.md` (§3, §8.1 Phase 1).
> Trạng thái: **ĐÃ DUYỆT 30/12/2026** (cả plan và Q1–Q5). Phase 0 đã duyệt 30/12 (commit `ece622c`).

## Mục tiêu

Dựng nền cho UI mới trên web + iOS. **Chưa đổi màn nào**: người dùng production không thấy gì khác.
Xong phase này thì chủ dự án xem được toàn bộ màu, chữ, icon, component ở `/dev/design` (web) và
`-WordlyUIPreview design` (iOS).

## Quyết định cần chủ dự án duyệt (khác hoặc chi tiết hơn spec)

| # | Vấn đề | Đề xuất |
|---|---|---|
| Q1 | Màn cũ dùng các biến `--ink`, `--line`, `--electric`… (web) và `WordlyColors.ink`… (iOS). Token mới trùng tên. Spec yêu cầu chạy song song hai giao diện bằng cờ `UI_V2` tới hết Phase 2. | Token mới mang tiền tố riêng: CSS `--cz-ink`, class Tailwind `bg-cz-leaf`, Swift `Cozy.Color.ink`. Phase 2 xoá bảng cũ rồi mới cân nhắc bỏ tiền tố. |
| Q2 | Spec bảo sửa `ui-contrast.test.mjs` theo màu mới. Nhưng test đó kiểm bảng màu **cũ**, và màn cũ vẫn chạy tới Phase 2. | Phase 1 **giữ nguyên** test cũ. Viết `contrast.test.mjs` mới cho `tokens.json`. Test cũ bỏ cùng bảng màu cũ ở Phase 2. |
| Q3 | Nếu nạp Baloo 2 + Nunito ở `layout.js` gốc thì mọi trang production tải thêm font không dùng. | Phase 1 chỉ nạp font trong layout của `/dev/design`. Phase 2 chuyển lên layout gốc khi bật `UI_V2`. |
| Q4 | Spec liệt kê khoảng 18 icon "cần vẽ thêm" (settings, bell, search, trash…). | Mình vẽ theo đúng quy cách mockup (lưới 48, nét `#5A4038` 2.4, khối pastel). Chủ dự án duyệt trên `/dev/design`. Icon nào chưa ưng thì sửa trước Phase 2. |
| Q5 | Danh sách component ở §3.5 rất dài, nhiều cái chỉ một màn dùng (PathMap, LeagueTable…). | Phase 1 chỉ làm component **dùng chung**: Icon, CozyButton, IconButton, Card, Chip/Pill/FilterChips, CefrTag, ProgressBar, MemoryBar, ProBadge, SpeechBubble, Toast, ListState, BottomSheet. Component riêng từng màn làm ở phase của màn đó. |

## Nhánh

- Web: `feat/ui-cozy-p1-web` (tách từ `main`, kèm commit spec). Không đổi màn nào nên merge vào `main` được
  khi chủ dự án cho phép. Merge không cần deploy.
- iOS: `feat/ui-cozy-ios` (nhánh dài theo spec §8). Phase 1 iOS là phần đầu của nhánh này.
- `design/` (nguồn token + icon) nằm ở nhánh web, nhánh iOS rebase theo.

## Cấu trúc file

```
design/tokens.json                 nguồn màu, chữ, bo góc, bóng, khoảng cách, cặp tương phản
design/icons/*.svg                 59 icon từ mockup + khoảng 18 icon mới
web/scripts/gen-tokens.mjs         → web/src/app/tokens.css, mobile/ios/.../Theme/Tokens.generated.swift
web/scripts/gen-icons.mjs          → web/public/icons/sprite.svg, web/src/components/ui/icon-names.js,
                                     mobile/ios/.../Resources/Icons.xcassets/*, WordlyIcon.generated.swift
web/src/lib/design/*.js            logic thuần (đọc token, kiểm tương phản, sinh code, chọn biến thể)
web/src/components/ui/cozy/*.js    component mới (tách thư mục để không lẫn component cũ)
web/src/app/dev/design/            trang xem thử, chỉ chạy ở dev
mobile/ios/WordlyiOS/Shared/Components/Cozy/*.swift
```

Lệnh sinh: `cd web && node scripts/gen-tokens.mjs && node scripts/gen-icons.mjs`. Các script này có hàm
thuần trong `lib/design/` để test gọi trực tiếp.

---

## Task 1: `tokens.json` + script sinh token (web)

**Test trước** `web/tests/unit/tokens.test.mjs`:
1. `tokens.json` đúng schema: mỗi màu là hex 6 số. Có đủ các nhóm `color`, `type`, `radius`, `shadow`, `space`.
   Có đủ các token ở spec §3.2–3.4 (so với danh sách cứng trong test).
2. Chiều cao dòng: mọi token chữ Baloo có `lineHeight/size ≥ 1.55`, Nunito `≥ 1.4`.
   Có ca âm: token giả 38/38 phải bị hàm kiểm từ chối.
3. `renderCss(tokens)` và `renderSwift(tokens)` chạy lại ra **đúng từng byte** như `tokens.css`
   và `Tokens.generated.swift` đã commit.
4. CSS sinh ra không đè biến cũ: không có `--ink`, `--line`… trần, chỉ có `--cz-*`.

**Code:** `lib/design/tokens.js` (validate, renderCss, renderSwift), `scripts/gen-tokens.mjs`.
`tokens.css` được import trong `globals.css`. Chỉ thêm biến mới, không đổi giá trị cũ nào.

## Task 2: Kiểm tương phản tự động

**Test trước** `web/tests/unit/contrast.test.mjs` (dùng lại `parseColor`/`contrastRatio` ở `lib/ui/contrast.js`):
1. Mọi cặp trong `tokens.json > pairs` đạt ngưỡng theo loại chữ: thường 4.5, lớn (≥ 18px đậm hoặc ≥ 24px) 3.
2. Ca bắt buộc theo §9-D1:
   - chữ trắng trên `leaf-600` đạt mức chữ lớn;
   - chữ `ink` trên `sky`/`mint`/`lilac`/`butter` ≥ 4.5;
   - `ink-soft` trên `card`/`bg` ≥ 4.
3. Ca âm: chữ trắng trên `leaf #7BC950` phải **không đạt**, để chứng minh test bắt được lỗi.

`ui-contrast.test.mjs` cũ giữ nguyên (Q2).

## Task 3: Font web

**Test trước** `web/tests/unit/cozy-fonts.test.mjs`. Đọc file cấu hình font (`lib/design/fonts.js` xuất
tham số `next/font`) và kiểm:
- có subset `vietnamese`;
- chỉ có weight 600–900;
- tên biến CSS khớp `tokens.json`.

**Code:** `app/dev/design/layout.js` nạp `Baloo_2` + `Nunito` qua `next/font/google` (Q3). Đọc
`web/node_modules/next/dist/docs/` phần font trước khi viết (Next 16).

## Task 4: Icon: nguồn SVG + sprite web

1. Tách 59 `<symbol>` từ mockup ra `design/icons/<id>.svg`. Viết script một lần, không commit script tách.
2. Vẽ khoảng 18 icon mới (Q4): `k-settings`, `k-bell`, `k-widget`, `k-search`, `k-trash`, `k-undo`,
   `k-history`, `k-pin`, `k-image`, `k-logout`, `k-pro`, `k-qr`, `k-refresh`, `k-spinner`,
   `k-chevron`, `k-back`, `k-checkbox`. Bỏ `k-moon`/`k-sun` vì đã bỏ chế độ tối.

**Test trước** `web/tests/unit/icons.test.mjs`:
- mỗi file có `viewBox="0 0 48 48"`;
- tên file khớp quy ước `k-|p-|c-|f-`;
- id trong `<defs>` sau khi sinh sprite là duy nhất toàn sprite (ca cờ dùng chung `clipPath#cc`);
- icon nét (`k-swap`, `k-copy`, `k-close`, `k-arrow`, `k-plus`, `k-share`, `k-chevron`, `k-back`) chỉ dùng `currentColor`;
- `icon-names.js` khớp thư mục;
- sprite đã commit khớp từng byte với chạy lại script;
- quét `src/`: mọi `<Icon name="…">` trỏ tới icon có thật.

**Code:** `lib/design/icons.js` (gộp sprite, đổi tên id `<defs>`), `scripts/gen-icons.mjs`,
`components/ui/cozy/Icon.js`:
- có `title` thì là icon có nghĩa (`role="img"`);
- không có `title` thì là trang trí (`aria-hidden`).

Sprite phục vụ từ `public/icons/` với tham số hash nội dung (`?v=<hash>`).
Header cache `immutable` cấu hình trong `next.config` (đọc docs Next 16).

## Task 5: Component web dùng chung

Mỗi component có một hàm thuần chọn class/thuộc tính ở `lib/design/variants.js`. Test hàm đó trước:

| Hàm thuần (test) | Component |
|---|---|
| `buttonVariant({tone,size,disabled,loading})`: class đúng, primary dùng `leaf-600`, nút màu phụ chữ `ink`, size lg ≥ 44px, loading → `aria-busy` + disabled | `CozyButton` |
| `iconButtonProps`: thiếu `label` → ném lỗi | `IconButton` |
| `cefrTone(level)`: A1/A2 nâu nhạt, B1 sky, B2 lilac, C1/C2 butter; giá trị lạ → trung tính | `CefrTag` |
| `memoryBars(review_count, state)`: 0–5 vạch, `relearning` giảm vạch, giới hạn biên | `MemoryBar` |
| `progressWidth(value,max)`: kẹp 0–100%, max = 0 không chia cho 0 | `ProgressBar` |
| `reducedMotionClass` | linh vật `bob`, Toast trượt |

Thêm `Card`, `Chip`/`Pill`/`FilterChips`, `ProBadge`, `SpeechBubble`, `Toast` (có nút hoàn tác),
`ListState` (đang tải/trống/lỗi có linh vật). `BottomSheet` bọc lại `useDialog` hiện có để giữ hành vi Esc, bẫy focus
và `aria-label` đã sửa ở #100; test `dialog` cũ giữ nguyên.

## Task 6: Trang `/dev/design`

- `app/dev/design/page.js`: `notFound()` khi `NODE_ENV !== 'development'`. **Test trước** hàm
  `devOnlyGuard(env)` cho cả ca production và test.
- Hiện: bảng màu kèm tỉ lệ tương phản, thang chữ (có câu thử "Kiểm Ổn Ỗ Ữ Ặ"), lưới đủ icon
  kèm tên, mọi biến thể component.
- Kiểm bằng mắt trên Chrome khổ 1280 và iPhone 13 (Claude in Chrome), có ảnh chụp cho chủ dự án.

## Task 7: iOS: token + font

1. Tải file TTF Baloo 2 (600/700/800) và Nunito (700/800/900) từ repo `google/fonts` (OFL). Nếu chỉ có
   bản biến thiên thì cắt thành file tĩnh bằng `fonttools varLib.instancer`, ghi lệnh vào README.
   Thêm vào `Resources/Fonts` và `UIAppFonts` (app + widget) trong `project.yml`. Plus Jakarta **giữ lại**
   tới Phase 2 vì màn cũ còn dùng.
2. **Test trước** (`WordlyiOSTests`):
   - `CozyTokensTests`: vài màu khớp `tokens.json` (đọc file JSON đính kèm bundle test);
   - `CozyFontTests`: 6 tên PostScript đăng ký được (`UIFont(name:) != nil`);
   - `Font.cozy(.title1)` theo Dynamic Type (`relativeTo`).
3. `DesignSystemTests` cũ giữ nguyên (Q2).

## Task 8: iOS: icon

1. `gen-icons.mjs` sinh thêm `Icons.xcassets/<tên>.imageset/<tên>.pdf`:
   - lệnh `rsvg-convert -f pdf --dpi-x 72 --dpi-y 72`;
   - `preserves-vector-representation`;
   - icon nét dùng `template`, icon màu dùng `original`.
   - Sinh luôn `WordlyIcon.generated.swift` (`enum WordlyIcon: String, CaseIterable`).
2. **Test trước:**
   - test Node: `Contents.json` đúng `template-rendering-intent` theo loại icon; danh sách case Swift khớp thư mục.
   - `IconCatalogTests` (Swift): mọi case có `UIImage(named:)`.
3. Widget: chỉ thêm các icon widget cần. Phase 1 chưa thêm, vì widget chưa đổi.

## Task 9: iOS: component + màn preview

- `Shared/Components/Cozy/`: `CozyButton` (ButtonStyle, lún khi nhấn), `CozyIconButton`
  (bắt buộc `accessibilityLabel`), `CozyCard`, `CozyChip`, `CefrTag`, `MemoryBar`, `CozyProgressBar`,
  `ProBadge`, `SpeechBubble`, `CozyToast`.
- Logic thuần (`memoryBars`, `cefrTone`, chọn biến thể) viết bằng Swift. Test đối chiếu cùng bảng ca với web.
- `-WordlyUIPreview design`: màn xem đủ token/icon/component.
  **Test trước** `PreviewModeTests` (đọc được case `design`).
  UI test `DesignPreviewUITests` mở màn và thấy vài phần tử chính.
- Hoạt ảnh tắt khi bật Giảm chuyển động (`accessibilityReduceMotion`).

## Task 10: Kiểm chứng + PROGRESS

```bash
cd web && npm test && npx next build && npx eslint <file đã sửa>
cd mobile/ios && xcodegen generate && xcodebuild -project WordlyiOS.xcodeproj -scheme WordlyiOS \
  -destination 'generic/platform=iOS Simulator' build
cd mobile/ios && xcodebuild … -destination 'platform=iOS Simulator,name=Wordly-Test' \
  -parallel-testing-enabled NO test
```

- Chụp ảnh `/dev/design` (web) và màn preview (iOS) cho chủ dự án duyệt.
- Cập nhật PROGRESS kèm bằng chứng: số test, build, lint.
- Ghi rõ phần chưa kiểm được.

## Thứ tự và điểm dừng

1. Task 1→6 (web), sau đó **dừng gửi ảnh `/dev/design`** để duyệt màu, chữ, icon mới.
2. Task 7→9 (iOS), sau đó gửi ảnh màn preview.
3. Task 10. Commit theo từng task (tiếng Việt, nêu vì sao). Chỉ push/PR khi chủ dự án bảo.

## Rủi ro

- **Icon tự vẽ không ăn ý với bộ mockup.** Xử lý: điểm dừng 1, sửa trước khi sang iOS.
- **Baloo 2 trên Google Fonts có thể chỉ có bản biến thiên.** Cần `fonttools`; nếu máy chưa có thì cài vào venv riêng trong scratchpad.
- **Test "khớp từng byte" giòn theo xuống dòng/phiên bản Node.** Script sinh phải tất định: sắp xếp khoá, `\n`, không ghi thời gian.
- **Dung lượng ổ hệ thống** (30/12 còn khoảng 28 GB sau khi dọn). Build Xcode + `node_modules` worktree tốn vài GB, nên kiểm `df -h` trước Task 7.
