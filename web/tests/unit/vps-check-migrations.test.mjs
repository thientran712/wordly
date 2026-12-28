// infra/vps/web/check-migrations.sh — deploy-sha.sh dừng deploy khi commit có
// migration chưa chạy trên DB (rà soát NFR 28/12/2026, mục 15). Prod không có
// supabase_migrations (migration chạy tay) → bảng public.schema_versions do
// migrate.sh ghi sau mỗi lần chạy.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../../../infra/vps/web/check-migrations.sh", import.meta.url));
const git = (dir, ...a) => execFileSync("git", ["-C", dir, ...a], { encoding: "utf8" }).trim();

function repo(files) {
  const dir = mkdtempSync(join(tmpdir(), "mig-"));
  git(dir, "init", "-q");
  mkdirSync(join(dir, "supabase/migrations"), { recursive: true });
  for (const f of files) writeFileSync(join(dir, "supabase/migrations", f), "select 1;\n");
  writeFileSync(join(dir, "README"), "x");
  git(dir, "add", ".");
  git(dir, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "c");
  return { dir: join(dir, ".git"), sha: git(dir, "rev-parse", "HEAD") };
}
const run = (r, versions, extraEnv = {}) => spawnSync("bash", [SCRIPT, r.dir, r.sha], {
  encoding: "utf8",
  env: { ...process.env, DB_VERSIONS_CMD: `printf '%s\\n' ${versions.join(" ")}`, ...extraEnv },
});

test("mọi migration của commit đã ghi trong schema_versions → exit 0", () => {
  const r = repo(["20261228000100_a.sql", "20261228000200_b.sql"]);
  const p = run(r, ["20261228000100", "20261228000200", "20990101000000"]);
  assert.equal(p.status, 0, p.stderr);
});

test("thiếu migration → exit 4, nêu đúng version thiếu", () => {
  const r = repo(["20261228000100_a.sql", "20261228000200_b.sql", "20261228040000_c.sql"]);
  const p = run(r, ["20261228000100"]);
  assert.equal(p.status, 4);
  assert.match(p.stderr, /20261228000200/);
  assert.match(p.stderr, /20261228040000/);
  assert.doesNotMatch(p.stderr, /20261228000100/);
});

test("không đọc được bảng (chưa chạy migration schema_versions, DB down) → exit 4, không deploy mò", () => {
  const r = repo(["20261228000100_a.sql"]);
  const p = run(r, [], { DB_VERSIONS_CMD: "exit 1" });
  assert.equal(p.status, 4);
});

test("deploy-sha.sh gọi check-migrations.sh TRƯỚC khi build/swap", () => {
  const s = readFileSync(fileURLToPath(new URL("../../../infra/vps/web/deploy-sha.sh", import.meta.url)), "utf8");
  const i = s.indexOf("check-migrations.sh");
  assert.ok(i > 0);
  assert.ok(i < s.indexOf("docker build") && i < s.indexOf("swap.sh"));
});

// Backfill phải phủ MỌI migration đã chạy trên prod lúc viết (tới 20261228000200)
// — sót một cái thì deploy đầu tiên sau đó bị chặn oan. Migration của branch
// khác merge sau KHÔNG được backfill: chúng phải chạy qua migrate.sh.
test("migration schema_versions backfill đủ mọi version trước nó và tự ghi chính nó", () => {
  const dirM = fileURLToPath(new URL("../../../supabase/migrations/", import.meta.url));
  const own = "20261228040000";
  const sql = readFileSync(join(dirM, readdirSync(dirM).find((f) => f.startsWith(own))), "utf8");
  const before = readdirSync(dirM).map((f) => f.slice(0, 14)).filter((v) => v <= "20261228000200");
  for (const v of [...before, own]) assert.match(sql, new RegExp(`'${v}'`), `thiếu ${v}`);
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
});
