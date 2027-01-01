import { readFileSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { devOnlyGuard } from "@/lib/design/dev-guard";
import { pairRatio, MIN_RATIO } from "@/lib/design/contrast";
import { ICON_NAMES, LINE_ICON_NAMES } from "@/components/ui/icon-names";
import Showcase from "./Showcase";

export const metadata = { title: "Wordly · Design Cozy (dev)", robots: { index: false } };

// Trang xem thử design system UI Cozy Journey (plan Phase 1 Task 6).
// Chỉ chạy ở `next dev` — production/test trả 404.
export default function DesignPage() {
  if (!devOnlyGuard(process.env)) notFound();

  // Chỉ dev: đọc thẳng nguồn token (nằm ngoài web/, không import được qua bundler).
  const tokens = JSON.parse(readFileSync(join(process.cwd(), "../design/tokens.json"), "utf8"));
  const swatches = Object.entries(tokens.color).map(([name, hex]) => ({
    name,
    hex,
    onInk: pairRatio(tokens, { fg: "ink", bg: name }),
    onWhite: pairRatio(tokens, { fg: "card", bg: name }),
  }));
  const pairs = tokens.pairs.map((p) => ({ ...p, ratio: pairRatio(tokens, p), min: MIN_RATIO[p.text] }));

  return (
    <Showcase
      swatches={swatches}
      pairs={pairs}
      type={tokens.type}
      radius={tokens.radius}
      icons={ICON_NAMES}
      lineIcons={LINE_ICON_NAMES}
    />
  );
}
