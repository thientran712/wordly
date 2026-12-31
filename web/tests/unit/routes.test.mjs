import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROUTES, TABS, tabForPath } from "../../src/lib/routes.js";
import { ICON_NAMES } from "../../src/components/ui/icon-names.js";

// Spec §4.0 + §9-D8: Phase 2 giữ URL hiện có, mọi đường dẫn khai báo một chỗ.
const APP = fileURLToPath(new URL("../../src/app/", import.meta.url));

// Trang có sẵn (app router, bỏ route group) → URL
function existingPages(dir = APP, prefix = "") {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (!statSync(full).isDirectory()) continue;
    if (name === "api" || name === "dev") continue;
    const seg = name.startsWith("(") ? "" : `/${name}`;
    if (existsSync(join(full, "page.js"))) out.push(prefix + seg || "/");
    out.push(...existingPages(full, prefix + seg));
  }
  return out;
}

test("5 tab đúng thứ tự, trỏ đúng URL hiện có (/journey, /arena là trang mới)", () => {
  assert.deepEqual(TABS.map((t) => [t.key, t.href]), [
    ["translate", "/"],
    ["journey", "/journey"],
    ["review", "/review"],
    ["arena", "/arena"],
    ["me", "/profile"],
  ]);
  for (const t of TABS) {
    assert.ok(t.label && t.label.length > 1, t.key);
    assert.ok(ICON_NAMES.includes(t.icon), `icon ${t.icon} không có trong sprite`);
  }
});

test("mọi URL tĩnh trong ROUTES là trang có thật (trừ trang mới của v2)", () => {
  const pages = new Set(existingPages().concat(["/"]));
  const fresh = new Set(["/journey", "/arena"]);
  for (const [key, href] of Object.entries(ROUTES)) {
    if (typeof href !== "string" || fresh.has(href)) continue;
    assert.ok(pages.has(href), `${key} = ${href} không có page.js`);
  }
});

test("mọi trang hiện có đều có tên trong ROUTES (không sót URL cũ)", () => {
  const known = new Set(Object.values(ROUTES).filter((v) => typeof v === "string"));
  for (const p of existingPages()) {
    if (p.includes("[")) continue; // trang động: dùng hàm, kiểm riêng
    assert.ok(known.has(p), `thiếu ${p} trong ROUTES`);
  }
  assert.equal(ROUTES.proCheckout("abc"), "/pro/checkout/abc");
  assert.equal(ROUTES.proCheckout("a/b"), "/pro/checkout/a%2Fb");
});

test("tabForPath: trang con thuộc đúng tab", () => {
  assert.equal(tabForPath("/"), "translate");
  assert.equal(tabForPath("/journey"), "journey");
  assert.equal(tabForPath("/speak"), "journey");
  assert.equal(tabForPath("/review"), "review");
  assert.equal(tabForPath("/vocabulary"), "review");
  assert.equal(tabForPath("/arena"), "arena");
  assert.equal(tabForPath("/profile"), "me");
  assert.equal(tabForPath("/profile/reminders"), "me");
  assert.equal(tabForPath("/pro"), "me");
  assert.equal(tabForPath("/pro/checkout/x"), "me");
  assert.equal(tabForPath("/login"), null);
  assert.equal(tabForPath("/privacy"), null);
});

test("component v2 không viết cứng đường dẫn — lấy từ ROUTES", () => {
  const root = fileURLToPath(new URL("../../src/components/v2/", import.meta.url));
  if (!existsSync(root)) return;
  const walk = (d) => readdirSync(d).flatMap((n) => {
    const f = join(d, n);
    return statSync(f).isDirectory() ? walk(f) : f.endsWith(".js") ? [f] : [];
  });
  for (const f of walk(root)) {
    const src = readFileSync(f, "utf8");
    const bad = src.match(/(href|push|replace)\s*[=(:]\s*\{?\s*["'`]\/[a-z]/g);
    assert.equal(bad, null, `${f}: ${bad}`);
  }
});
