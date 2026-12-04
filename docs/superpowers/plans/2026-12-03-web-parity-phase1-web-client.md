# Web parity — Phần 1: server nhận diện web + lượt dịch theo câu — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Khi `BILLING_ENFORCE=1`, web không bị 426 nữa và dịch câu trên web chỉ trừ 1 lượt mỗi lần soạn như iOS.

**Architecture:** Web gắn `X-Wordly-Client: web` vào mọi request `/api/*` cùng origin (một chỗ: bọc `window.fetch` khi bundle client nạp). Server đổi header đó thành một "build" ảo đủ mới (`WEB_CLIENT_BUILD`), nên `requiresUpdate` và mã giới hạn ảnh/giọng nói chạy như build iOS mới — không sửa `enforce.js`. Ô dịch gửi `quota_key` (UUID mỗi lần soạn).

**Tech Stack:** Next 16, JS thuần, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-03-web-parity-design.md` §1

## Global Constraints

- Không đổi đường dẫn hay hình response API iOS đang dùng.
- Bản iOS không gửi `X-Wordly-Client` → hành vi 426 cho build cũ giữ nguyên.
- Commit tiếng Việt, nêu vì sao, không `Co-Authored-By`, `git add` từng file.

## Review Focus

- Header viết hoa/thường khác (`Web`, ` web `) → vẫn nhận là web (test ở Task 1).
- Request tới origin khác (Datamuse, Supabase) không được gắn header (CORS preflight vỡ) — test ở Task 2.
- `fetch(Request)` và `fetch(url, {headers: Headers})` giữ nguyên header cũ — test ở Task 2.
- Bấm "xoá" rồi gõ câu mới → key mới (một lượt mới), không dùng key cũ mãi — test ở Task 3.
- iOS gửi cả `X-Wordly-Build` lẫn không có client header → build thật được dùng — test ở Task 1.

---

### Task 1: Server đổi `X-Wordly-Client: web` thành build đủ mới

**Files:**
- Modify: `web/src/lib/billing/plan.js`, `web/src/lib/billing/request.js`
- Test: `web/tests/unit/billing-plan.test.mjs`, `web/tests/unit/billing-request.test.mjs` (mới)

**Interfaces:**
- Produces: `WEB_CLIENT_BUILD = "999999"`, `effectiveBuild(buildHeader, clientHeader) -> string|null` trong `plan.js`. `billingForRequest` trả `build = effectiveBuild(x-wordly-build, x-wordly-client)`.

- [ ] Test `effectiveBuild`: `("27", null) → "27"`; `(null, "web") → "999999"`; `(null, " Web ") → "999999"`; `("20", "web") → "999999"`; `(null, "ios") → null`; `requiresUpdate(effectiveBuild(null,"web"), 26, true) === false`.
- [ ] Test `billing-request`: `request.js` import và dùng `effectiveBuild` với header `x-wordly-client` (đọc file nguồn, như các test route khác).
- [ ] Chạy → FAIL. Viết code. Chạy → PASS. Commit.

### Task 2: Web gắn header vào mọi request `/api/*` cùng origin

**Files:**
- Create: `web/src/lib/web-client.js`, `web/src/components/layout/WebClientHeader.js`
- Modify: `web/src/app/layout.js` (render `<WebClientHeader />`)
- Test: `web/tests/unit/web-client.test.mjs`

**Interfaces:**
- Produces: `WEB_CLIENT_HEADER = "X-Wordly-Client"`; `isOwnApi(input, origin) -> boolean` (string tương đối `/api/...`, URL tuyệt đối cùng origin có path `/api/`, hoặc `Request`); `installWebClientHeader(win) -> void` (bọc `win.fetch` một lần, idempotent qua cờ `__wordlyClient`).
- `WebClientHeader.js`: `"use client"`, gọi `installWebClientHeader(window)` ở cấp module (trước mọi effect), render `null`.

- [ ] Test: `isOwnApi("/api/translate", o)` true; `"https://api.datamuse.com/words"` false; `"https://app.x/api/tts"` với origin `https://app.x` true; `"/privacy"` false.
- [ ] Test: fetch giả ghi lại init → sau install, `/api/x` có header `X-Wordly-Client: web`, giữ `Content-Type` cũ (cả khi init.headers là `Headers`); request ngoài không có header; install 2 lần không bọc 2 lớp.
- [ ] FAIL → code → PASS → `npx eslint` các file → commit.

### Task 3: Ô dịch gửi `quota_key`

**Files:**
- Create: `web/src/lib/translate/quota-key.js`
- Modify: `web/src/components/home/InlineTranslate.js` (gửi `quota_key` trong body `/api/translate`; `reset()` trong `clear` và khi đổi chiều dịch)
- Test: `web/tests/unit/translate-quota-key.test.mjs`

**Interfaces:**
- Produces: `createQuotaKeySession(uuid = () => crypto.randomUUID()) -> { current(): string, reset(): void }` — `current()` trả cùng key tới khi `reset()`.

- [ ] Test: hai lần `current()` bằng nhau; sau `reset()` khác; key khớp regex UUID v4 với uuid mặc định.
- [ ] Test (đọc nguồn): `InlineTranslate.js` gửi `quota_key` và gọi `reset` trong `clear`.
- [ ] FAIL → code → PASS → commit.

### Task 4: Kiểm chứng

- [ ] `cd web && npm test` xanh; `npx next build` "Compiled successfully"; `npx eslint` các file đã sửa sạch.
- [ ] Cập nhật `PROGRESS.md` (phần 1 xong + bằng chứng).
