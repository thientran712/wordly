// Seeds spinner_deep_talk with 100 self-reflection / philosophy-of-life
// conversation questions across 5 categories, for the new "Deep Talk" tab.
// Safe to re-run: skips entirely if the table already has rows.
//
// Run: node scripts/seed-deep-talk.mjs

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { CATEGORY_MAP } from "./data/spinner-deep-talk.mjs";

const env = readFileSync(new URL("../.env.local", import.meta.url), "utf-8");
const getEnv = (key) => env.match(new RegExp(`^${key}=(.+)$`, "m"))?.[1]?.trim();
const supabase = createClient(getEnv("NEXT_PUBLIC_SUPABASE_URL"), getEnv("SUPABASE_SERVICE_ROLE_KEY"));

async function main() {
  const { count } = await supabase.from("spinner_deep_talk").select("*", { count: "exact", head: true });
  if (count > 0) {
    console.log(`spinner_deep_talk already has ${count} rows, skipping.`);
    return;
  }

  const rows = Object.entries(CATEGORY_MAP).flatMap(([category, questions]) =>
    questions.map((text) => ({ text, category }))
  );

  console.log(`Inserting ${rows.length} Deep Talk questions...`);
  const { error } = await supabase.from("spinner_deep_talk").insert(rows);
  if (error) { console.error("Insert failed:", error.message); process.exit(1); }

  console.log("Done. Breakdown:", Object.fromEntries(
    Object.entries(CATEGORY_MAP).map(([k, v]) => [k, v.length])
  ));
}

main().catch((e) => { console.error(e); process.exit(1); });
