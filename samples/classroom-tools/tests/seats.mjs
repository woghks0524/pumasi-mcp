import test from "node:test";
import assert from "node:assert/strict";
import { makeSeats, mount } from "../src/seats.js";
import { names, screen, seq } from "./screen.mjs";
test("줄과 칸, 빈자리는 맨 뒤에만", () => { const s = makeSeats(names, 3, {}, seq(1)); assert.equal(s.length, 3); assert.ok(s.every((r) => r.length === 3)); assert.ok(s.slice(0, 2).flat().every(Boolean)); assert.equal(s[2].filter((x) => x === null).length, 2); assert.deepEqual(s.flat().filter(Boolean).sort(), [...names].sort()); });
test("정해 둔 자리는 지킨다", () => { for (let i = 1; i < 6; i++) { const s = makeSeats(names, 3, { 다온: [0, 1], 사랑: [2, 2] }, seq(i)); assert.equal(s[0][1], "다온"); assert.equal(s[2][2], "사랑"); assert.deepEqual(s.flat().filter(Boolean).sort(), [...names].sort()); assert.ok(s.slice(0, 2).flat().every(Boolean)); } });
test("늘 같은 자리가 아니다", () => assert.ok(new Set([1, 2, 3, 4, 5].map((i) => JSON.stringify(makeSeats(names, 3, {}, seq(i))))).size > 1));
screen(mount, "자리 바꾸기");
