// Website tự nhận là "web" với API của chính nó (spec 2026-12-03 §1): server
// đổi header này thành build đủ mới nên không trả 426 "cập nhật app".
// Bọc window.fetch MỘT chỗ thay vì sửa từng lời gọi fetch rải khắp UI.
export const WEB_CLIENT_HEADER = "X-Wordly-Client";
// 402 (hết lượt miễn phí) từ API → sự kiện toàn trang, PaywallModal nghe và mở.
// Mọi trang tự có paywall mà không phải xử lý 402 từng chỗ.
export const LIMIT_EVENT = "wordly:limit";

function urlOf(input) {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input?.url ?? "";
}

/** /api/* cùng origin. Request ra ngoài (Datamuse, Supabase) không được gắn: header lạ gây CORS preflight. */
export function isOwnApi(input, origin) {
  try {
    const u = new URL(urlOf(input), origin);
    return u.origin === origin && u.pathname.startsWith("/api/");
  } catch {
    return false;
  }
}

export function installWebClientHeader(win) {
  if (!win?.fetch || win.fetch.__wordlyClient) return;
  const original = win.fetch;
  const wrapped = (input, init) => {
    if (!isOwnApi(input, win.location?.origin)) return original(input, init);
    const base = init?.headers ?? (typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined);
    const headers = new Headers(base);
    headers.set(WEB_CLIENT_HEADER, "web");
    return original(input, { ...init, headers }).then((res) => {
      if (res?.status === 402 && typeof win.dispatchEvent === "function" && typeof CustomEvent !== "undefined") {
        res.clone().json()
          .then((detail) => win.dispatchEvent(new CustomEvent(LIMIT_EVENT, { detail })))
          .catch(() => {});
      }
      return res;
    });
  };
  wrapped.__wordlyClient = true;
  win.fetch = wrapped;
}
