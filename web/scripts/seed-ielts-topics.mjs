// Replaces spinner_topics entirely with real IELTS Speaking Part 1/2/3
// questions (category = "part1" | "part2" | "part3"), so the "Chủ đề" tab
// spins IELTS Speaking practice instead of the old general/roast/pitch topics.
//
// Run: node scripts/seed-ielts-topics.mjs

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { PART1, PART2, PART3 } from "./data/spinner-ielts-topics.mjs";

const env = readFileSync(new URL("../.env.local", import.meta.url), "utf-8");
const getEnv = (key) => env.match(new RegExp(`^${key}=(.+)$`, "m"))?.[1]?.trim();
const supabase = createClient(getEnv("NEXT_PUBLIC_SUPABASE_URL"), getEnv("SUPABASE_SERVICE_ROLE_KEY"));

async function main() {
  console.log("Deleting existing spinner_topics rows...");
  const { error: delError } = await supabase.from("spinner_topics").delete().neq("id", 0);
  if (delError) { console.error("Delete failed:", delError.message); process.exit(1); }

  const rows = [
    ...PART1.map((text) => ({ text, difficulty: "medium", category: "part1", language: "en" })),
    ...PART2.map((text) => ({ text, difficulty: "medium", category: "part2", language: "en" })),
    ...PART3.map((text) => ({ text, difficulty: "medium", category: "part3", language: "en" })),
  ];

  console.log(`Inserting ${rows.length} IELTS Speaking questions...`);
  const { error } = await supabase.from("spinner_topics").insert(rows);
  if (error) { console.error("Insert failed:", error.message); process.exit(1); }

  console.log(`Done. Part 1: ${PART1.length}, Part 2: ${PART2.length}, Part 3: ${PART3.length}, total: ${rows.length}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
