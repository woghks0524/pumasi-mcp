// 사용법: node tools/check-cards.mjs cards/events.json
import { existsSync, readFileSync } from "node:fs";
const file = process.argv[2], bad = [], events = /events\.json$/.test(file ?? "");
if (!existsSync(file)) { console.error(`- ${file} 파일이 아직 없어요.`); process.exit(1); }
const list = JSON.parse(readFileSync(file, "utf8")), say = (c, why) => bad.push(`${c.id}: ${why}`), text = (v, max) => typeof v === "string" && v.trim() && v.length <= max;
if (list.map((c) => c.id).join() !== Array.from({ length: 24 }, (_, i) => `${events ? "e" : "q"}${String(i + 1).padStart(2, "0")}`).join()) bad.push("카드 24장의 id가 순서대로 있어야 해요.");
for (const c of list) {
  if (events) {
    if (!text(c.title, 16)) say(c, "제목은 16자까지예요."); if (!text(c.text, 70)) say(c, "글은 70자까지예요.");
    if (!Number.isInteger(c.move) || Math.abs(c.move) > 3 || !Number.isInteger(c.leaf) || Math.abs(c.leaf) > 2) say(c, "move나 leaf가 범위 밖이에요.");
    if (!c.move && !c.leaf) say(c, "아무 일도 일어나지 않아요."); if (c.move * c.leaf < 0) say(c, "좋은 일과 아쉬운 일이 섞였어요.");
  } else {
    if (!text(c.question, 60)) say(c, "질문은 60자까지예요."); if (c.choices?.length !== 3 || new Set(c.choices).size !== 3) say(c, "서로 다른 답이 세 개여야 해요.");
    if (![0, 1, 2].includes(c.answer)) say(c, "answer는 0~2예요."); if (!text(c.why, 80)) say(c, "까닭은 80자까지예요.");
  }
}
if (events) { if (list.filter((c) => c.move + c.leaf > 0).length !== 12) bad.push("좋은 일이 12장이어야 해요."); if (Math.abs(list.reduce((a, c) => a + c.move, 0)) > 6) bad.push("move를 모두 더하면 -6~6이어야 해요."); }
else for (const a of [0, 1, 2]) if (list.filter((c) => c.answer === a).length < 5) bad.push(`맞는 답이 ${a}인 카드가 다섯 장보다 적어요.`);
if (new Set(list.map((c) => c.title ?? c.question)).size !== list.length) bad.push("같은 카드가 있어요.");
if (bad.length) { console.error(bad.map((b) => `- ${b}`).join("\n")); process.exit(1); }
console.log("통과");
