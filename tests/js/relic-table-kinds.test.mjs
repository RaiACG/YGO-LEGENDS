import fs from "node:fs";
import { expect, test } from "vitest";
import { relicTableKinds } from "../../android/web/src/ai/smart_policy.js";

// The list replaced reading the case labels from the function's own source, which formatting broke: the hand's "On the
// field" forecast then counted every relic of the duel table twice.
test("relicTableKinds lists exactly the relics the duel table counts", () => {
  const source = fs.readFileSync("android/web/src/ai/smart_policy.js", "utf8");
  const from = source.search(/\n\s*function relicDefense\(/);
  const to = source.search(/\n\s*function controlledAttack\(/);
  expect(from).toBeGreaterThan(0);
  expect(to).toBeGreaterThan(from);
  const labels = [...source.slice(from, to).matchAll(/case\s+["'](\w+)["']/g)];
  expect(new Set(labels.map((m) => m[1]))).toEqual(relicTableKinds());
});
