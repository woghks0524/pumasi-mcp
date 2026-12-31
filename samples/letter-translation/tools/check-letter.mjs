// 사용법: node tools/check-letter.mjs letters/en.md
import { existsSync, readFileSync } from "node:fs";
const file = process.argv[2], read = (p) => readFileSync(new URL(`../common/${p}`, import.meta.url), "utf8"), bad = [];
if (!existsSync(file)) { console.error(`- ${file} 파일이 아직 없어요.`); process.exit(1); }
const source = read("source.md"), text = readFileSync(file, "utf8");
const shape = (s) => s.split("\n").map((l) => (/^# /.test(l) ? "제목" : /^- /.test(l) ? "목록" : l.trim() ? "글" : "")).filter(Boolean).join(" ");
if (shape(text) !== shape(source)) bad.push(`글의 짜임이 원문과 달라요.\n  원문: ${shape(source)}\n  지금: ${shape(text)}`);
const times = (s, w) => s.split(w).length - 1;
for (const w of JSON.parse(read("keep.json"))) if (times(text, w) !== times(source, w)) bad.push(`'${w}'가 ${times(source, w)}번 나와야 하는데 ${times(text, w)}번 나와요.`);
if (/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(text)) bad.push("한글이 남아 있어요.");
if (bad.length) { console.error(bad.map((b) => `- ${b}`).join("\n")); process.exit(1); }
console.log("통과");
