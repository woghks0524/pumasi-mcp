// 사용법: node tools/check-quiz.mjs quiz/spacing.json
import { existsSync, readFileSync } from "node:fs";
const file = process.argv[2], bad = [], say = (i, why) => bad.push(`${i + 1}번: ${why}`);
if (!existsSync(file)) { console.error(`- ${file} 파일이 아직 없어요.`); process.exit(1); }
let list = []; try { list = JSON.parse(readFileSync(file, "utf8")); } catch (e) { bad.push(`JSON이 아니에요: ${e.message}`); }
if (list.length !== 20) bad.push(`문제가 ${list.length}개예요. 20개여야 해요.`);
list.forEach((q, i) => {
  if (Object.keys(q).sort().join() !== "answer,choices,level,question,why") say(i, "항목 이름이 약속과 달라요.");
  if (typeof q.question !== "string" || !q.question.trim() || q.question.length > 60) say(i, "질문은 1~60자여야 해요.");
  if (!Array.isArray(q.choices) || q.choices.length !== 4 || new Set(q.choices).size !== 4) say(i, "서로 다른 답이 네 개여야 해요.");
  if (![0, 1, 2, 3].includes(q.answer)) say(i, "answer는 0~3이어야 해요.");
  if (typeof q.why !== "string" || q.why.length < 10 || q.why.length > 90) say(i, "까닭은 10~90자여야 해요.");
});
if (new Set(list.map((q) => q.question)).size !== list.length) bad.push("같은 질문이 있어요.");
for (const a of [0, 1, 2, 3]) if (list.filter((q) => q.answer === a).length < 3) bad.push(`맞는 답이 ${a}인 문제가 세 개보다 적어요.`);
if ([1, 2, 3].map((l) => list.filter((q) => q.level === l).length).join() !== "6,8,6") bad.push("쉬움 6, 보통 8, 어려움 6문제여야 해요.");
if (bad.length) { console.error(bad.map((b) => `- ${b}`).join("\n")); process.exit(1); }
console.log("통과");
