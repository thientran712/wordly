// Route API không trả nguyên error.message (Postgres/PostgREST/nhà cung cấp AI)
// cho client — lộ tên bảng/cột/ràng buộc (rà soát NFR 28/12). Log server đầy đủ,
// client nhận câu tiếng Việt chung; GIỮ mã HTTP + trường `error` iOS đọc
// (APIClient.swift: obj["error"] as? String).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { dbErrorResponse, DB_ERROR_MESSAGE } from "../../src/lib/security/db-error.js";

test("dbErrorResponse: 500 + câu chung, không lộ message gốc, log server có message gốc", async () => {
  const logs = [];
  const orig = console.error;
  console.error = (...a) => logs.push(a.join(" "));
  try {
    const res = dbErrorResponse({ message: 'relation "secret_table" does not exist', code: "42P01" }, "journal GET");
    assert.equal(res.status, 500);
    const body = await res.json();
    assert.deepEqual(Object.keys(body), ["error"]);
    assert.equal(body.error, DB_ERROR_MESSAGE);
    assert.doesNotMatch(body.error, /secret_table/);
    assert.ok(logs.some((l) => l.includes("journal GET") && l.includes("secret_table") && l.includes("42P01")));
  } finally {
    console.error = orig;
  }
});

test("dbErrorResponse: giữ status + câu riêng khi truyền", async () => {
  const orig = console.error;
  console.error = () => {};
  try {
    const res = dbErrorResponse(new Error("x"), "ctx", { status: 404, message: "Không tìm thấy" });
    assert.equal(res.status, 404);
    assert.equal((await res.json()).error, "Không tìm thấy");
  } finally {
    console.error = orig;
  }
});

test("dbErrorResponse: err null/chuỗi không làm vỡ", async () => {
  const orig = console.error;
  console.error = () => {};
  try {
    assert.equal(dbErrorResponse(null, "ctx").status, 500);
    assert.equal(dbErrorResponse("boom", "ctx").status, 500);
  } finally {
    console.error = orig;
  }
});

const API = fileURLToPath(new URL("../../src/app/api/", import.meta.url));
function routes(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return routes(p);
    return n === "route.js" ? [p] : [];
  });
}

test("không route nào trả thẳng *.message trong Response.json({ error: ... })", () => {
  const offenders = [];
  for (const file of routes(API)) {
    const s = readFileSync(file, "utf8");
    // Response.json({ error: <bất kỳ> .message ... }) — kể cả template string
    const re = /Response\.json\(\s*\{\s*error:\s*[^}]*?\b[\w.?]+\.message\b/g;
    for (const m of s.matchAll(re)) offenders.push(`${file.slice(API.length)}: ${m[0].replace(/\s+/g, " ")}`);
  }
  assert.deepEqual(offenders, []);
});
