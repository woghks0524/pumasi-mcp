// 사용법: node tools/check-board.mjs board.svg
import { existsSync, readFileSync } from "node:fs";
const file = process.argv[2], bad = [];
if (!existsSync(file)) { console.error(`- ${file} 파일이 아직 없어요.`); process.exit(1); }
const svg = readFileSync(file, "utf8"), kind = (n) => ([4, 9, 14, 19, 24, 28].includes(n) ? "event" : [2, 7, 12, 17, 22, 27].includes(n) ? "quiz" : "plain");
if (!/<svg[^>]*viewBox="0 0 1123 794"/.test(svg)) bad.push("가로 A4(viewBox=\"0 0 1123 794\")여야 해요.");
if (!/<title>[^<]+<\/title>/.test(svg)) bad.push("<title>이 없어요.");
if (/<image|<script|<foreignObject|href=["']http|url\(["']?http/i.test(svg)) bad.push("바깥 그림이나 스크립트를 쓸 수 없어요.");
const cells = [...svg.matchAll(/<g\b[^>]*data-step="(\d+)"[^>]*>/g)].map((m) => [Number(m[1]), /data-kind="(\w+)"/.exec(m[0])?.[1]]);
if (cells.map(([n]) => n).sort((a, b) => a - b).join() !== Array.from({ length: 30 }, (_, i) => i + 1).join()) bad.push("data-step이 1부터 30까지 하나씩 있어야 해요.");
for (const [n, k] of cells) if (k !== kind(n)) bad.push(`${n}칸은 data-kind="${kind(n)}"이어야 해요.`);
for (const c of ["#f4f8ee", "#ffd98a", "#a9d8f0"]) if (!svg.toLowerCase().includes(c)) bad.push(`약속한 색 ${c}를 쓰지 않았어요.`);
if (bad.length) { console.error(bad.map((b) => `- ${b}`).join("\n")); process.exit(1); }
console.log("통과");
