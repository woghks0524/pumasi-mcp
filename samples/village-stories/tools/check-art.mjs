// 사용법: node tools/check-art.mjs art/spring.svg
import { existsSync, readFileSync } from "node:fs";
const file = process.argv[2], bad = [], colors = ["#f7f1e3", "#2f5d62", "#e8b04a", "#7fb7be", "#c8553d", "#3b3a36"];
if (!existsSync(file)) { console.error(`- ${file} 파일이 아직 없어요.`); process.exit(1); }
const svg = readFileSync(file, "utf8");
if (!/<svg[^>]*viewBox="0 0 800 600"/.test(svg)) bad.push("viewBox가 0 0 800 600이어야 해요.");
if (!/<title>[^<]{10,}<\/title>/.test(svg)) bad.push("장면을 설명하는 <title>이 10자 이상 있어야 해요.");
if (/<image|<script|<text|<foreignObject|href=["']http|url\(["']?http/i.test(svg)) bad.push("글자, 바깥 그림, 스크립트를 쓸 수 없어요.");
const used = new Set((svg.match(/#[0-9a-f]{3,8}\b/gi) ?? []).map((c) => c.toLowerCase()));
for (const c of used) if (!colors.includes(c)) bad.push(`약속에 없는 색 ${c}를 썼어요.`);
if (used.size < 4) bad.push("약속한 색을 네 가지 이상 써 주세요.");
if ((svg.match(/<(path|circle|ellipse|rect|polygon|polyline|line)\b/g) ?? []).length < 20) bad.push("도형이 20개보다 적어요.");
if (bad.length) { console.error(bad.map((b) => `- ${b}`).join("\n")); process.exit(1); }
console.log("통과");
