// 네 도구를 잇는 부분. 게시자가 만들며 참여자는 고치지 않는다.
import { mount as pick } from "./pick.js";
import { mount as groups } from "./groups.js";
import { mount as score } from "./score.js";
import { mount as seats } from "./seats.js";
const tools = [["발표자 뽑기", pick], ["모둠 나누기", groups], ["점수판", score], ["자리 바꾸기", seats]];
const box = document.getElementById("names"), tabs = document.getElementById("tabs"), root = document.getElementById("tool");
let now = 0;
const show = () => { root.replaceChildren(); tools[now][1](root, box.value.split("\n").map((s) => s.trim()).filter(Boolean)); [...tabs.children].forEach((b, i) => b.setAttribute("aria-pressed", i === now)); };
tools.forEach(([name], i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = name; b.onclick = () => { now = i; show(); }; tabs.append(b); });
box.addEventListener("change", show);
show();
