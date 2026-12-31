import test from "node:test";
import assert from "node:assert/strict";
import { makeGroups, mount } from "../src/groups.js";
import { names, screen, seq } from "./screen.mjs";
for (const [n, size] of [[7, 3], [7, 4], [6, 3], [1, 4], [5, 2]]) test(`${n}명을 ${size}명씩`, () => {
  const list = names.slice(0, n), g = makeGroups(list, size, seq(n)), sizes = g.map((x) => x.length);
  assert.equal(g.length, Math.ceil(n / size)); assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1); assert.deepEqual(g.flat().sort(), [...list].sort());
});
test("늘 같은 모둠이 아니고 받은 배열도 그대로다", () => { const a = [...names]; assert.ok(new Set([1, 2, 3, 4, 5].map((s) => JSON.stringify(makeGroups(a, 3, seq(s))))).size > 1); assert.deepEqual(a, names); });
screen(mount, "모둠 나누기");
