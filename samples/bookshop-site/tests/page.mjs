// 사용법: node tests/page.mjs books.html
import { readFileSync } from "node:fs";
const file = process.argv[2], read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const page = JSON.parse(read("common/pages.json"))[file], html = read(file), bad = [], flat = (s) => s.replace(/\s+/g, " ").trim();
const need = (ok, why) => { if (!ok) bad.push(why); };
need(/<html[^>]*lang="ko"/.test(html), "html에 lang=\"ko\"가 없어요.");
need(/<meta[^>]*name="viewport"/.test(html), "휴대폰용 viewport가 없어요.");
need(html.includes(`<title>${page.h1 === "달빛책방" ? "첫 화면" : page.h1} | 달빛책방</title>`), "title이 약속과 달라요.");
const h1 = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)];
need(h1.length === 1 && flat(h1[0][1]) === page.h1, `h1은 '${page.h1}' 하나여야 해요.`);
need(/<link[^>]*href="common\/style\.css"/.test(html), "common/style.css를 쓰지 않았어요.");
need(flat(html).replace(/> </g, "><").includes(flat(read("common/menu.html")).replace(/> </g, "><")), "메뉴가 common/menu.html과 달라요.");
need(!/<style|\sstyle=|<script|<img|https?:\/\//i.test(html), "쓰지 않기로 한 것(style, script, img, 바깥 주소)이 있어요.");
for (const id of page.ids) need(html.includes(`id="${id}"`), `id가 '${id}'인 부분이 없어요.`);
for (const w of page.words) need(html.includes(w), `'${w}'가 없어요.`);
if (bad.length) { console.error(bad.map((b) => `- ${b}`).join("\n")); process.exit(1); }
console.log("통과");
