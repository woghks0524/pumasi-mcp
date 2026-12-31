// 사용법: node tools/check-numbers.mjs report/menus.json   (자료에서 다시 세어 견준다)
import { existsSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { isDeepStrictEqual } from "node:util";
const file = process.argv[2], bad = [];
if (!existsSync(file)) { console.error(`- ${file} 파일이 아직 없어요.`); process.exit(1); }
const [head, ...lines] = readFileSync(new URL("../data/survey.csv", import.meta.url), "utf8").trim().split("\n").map((l) => l.split(","));
const rows = lines.map((l) => Object.fromEntries(l.map((v, i) => [head[i], v])));
const count = (list) => list.reduce((a, v) => ({ ...a, [v]: (a[v] ?? 0) + 1 }), {});
const average = (list) => Math.round((list.reduce((a, r) => a + Number(r.satisfaction), 0) / list.length) * 100) / 100;
const top = (list) => { const c = count(list.map((r) => r.left_reason)), most = Math.max(...Object.values(c)); return Object.keys(c).filter((k) => c[k] === most); };
const got = JSON.parse(readFileSync(file, "utf8")), grades = [3, 4, 5, 6];
const want = {
  "satisfaction.json": () => ({ n: rows.length, average: average(rows), counts: count(rows.map((r) => r.satisfaction)) }),
  "reasons.json": () => ({ n: rows.length, counts: count(rows.map((r) => r.left_reason)) }),
  "menus.json": () => { const said = rows.map((r) => r.want_menu).filter(Boolean); return { n: said.length, blank: rows.length - said.length, counts: count(said) }; },
  "grades.json": () => Object.fromEntries(grades.map((g) => { const l = rows.filter((r) => Number(r.grade) === g), t = top(l); return [g, { n: l.length, average: average(l), top_reason: t.includes(got[g]?.top_reason) ? got[g].top_reason : t[0] }]; })),
}[basename(file)]?.();
if (!want) bad.push("약속에 없는 파일이에요.");
else if (!isDeepStrictEqual(got, want)) bad.push("자료에서 다시 센 숫자와 달라요. 항목 이름과 세는 방법을 확인하세요.");
if (bad.length) { console.error(bad.map((b) => `- ${b}`).join("\n")); process.exit(1); }
console.log("통과");
