// 사용법: node tools/check.mjs docs/01.md   (기준은 common/rules.json)
import { existsSync, readFileSync } from "node:fs";
const file = process.argv[2], rules = JSON.parse(readFileSync(new URL("../common/rules.json", import.meta.url), "utf8")), bad = [];
const rule = rules[file];
if (!rule) bad.push(`'${file}'은 기준에 없는 파일이에요.`);
else if (!existsSync(file)) bad.push(`${file} 파일이 아직 없어요.`);
else {
  const text = readFileSync(file, "utf8"), size = text.replace(/\s/g, "").length;
  if (size < rule.min || size > rule.max) bad.push(`빈칸을 뺀 글자 수가 ${size}자예요. ${rule.min}~${rule.max}자여야 해요.`);
  const found = [...text.matchAll(/^#{1,2} (.+)$/gm)].map((m) => m[1].trim());
  if (found.join("|") !== rule.headings.join("|")) bad.push(`제목의 이름과 순서가 달라요.\n  있어야 할 제목: ${rule.headings.join(" / ")}\n  지금 제목: ${found.join(" / ") || "없음"}`);
  for (const part of text.split(/^## .+$/m).slice(1)) if (part.replace(/\s/g, "").length < 60) { bad.push("내용이 60자도 안 되는 부분이 있어요."); break; }
  if (/TODO|○○|\?\?\?|작성 예정/.test(text)) bad.push("아직 채우지 않은 자리가 있어요.");
}
if (bad.length) { console.error(bad.map((b) => `- ${b}`).join("\n")); process.exit(1); }
console.log("통과");
