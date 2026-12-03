import test from "node:test";
import assert from "node:assert/strict";
import { pickTab } from "../../src/lib/ui/tabs.js";

const TABS = [{ key: "reminded" }, { key: "saved" }, { key: "new" }];
test("pickTab: tab hợp lệ giữ nguyên, lạ / trống → mặc định", () => {
  assert.equal(pickTab("new", TABS, "saved"), "new");
  assert.equal(pickTab("xyz", TABS, "saved"), "saved");
  assert.equal(pickTab(undefined, TABS, "saved"), "saved");
  assert.equal(pickTab(["new"], TABS, "saved"), "saved");
});
