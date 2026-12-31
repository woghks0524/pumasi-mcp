import { basename, extname } from "node:path";
import { HIDDEN, ORDERS, SECRETS } from "./check.mjs";

// 제출을 받아도 되는지 보는 규칙. 게시자 컴퓨터의 MCP와 웹앱이 똑같이 쓴다

/** 막지는 않지만 승인 전에 꼭 읽어 봐야 하는 것. true면 게시자가 없어도 AI가 읽고 정할 수 있고, 나머지는 게시자가 봐야 한다 */
const WATCH = [
  [/\beval\s*\(|new Function\s*\(|(?<!\.)\bexec\s*\(|child_process|subprocess|os\.system|\bexecSync\b/, "글을 명령으로 바꿔 실행하는 코드"],
  [/\bfetch\s*\(|XMLHttpRequest|WebSocket\s*\(|EventSource\s*\(|sendBeacon|axios|requests\.(get|post)|urllib|http\.request|\bimport\s*\(\s*["'`]https?:|\bfrom\s+["']https?:/i, "인터넷에 연결하는 코드"],
  [/https?:\/\/(?!(www\.)?w3\.org|localhost|127\.0\.0\.1|example\.)/i, "인터넷 주소", true],
  [/process\.env|os\.environ|document\.cookie|navigator\.(geolocation|mediaDevices|clipboard|serviceWorker)/, "비밀값이나 기기 기능을 쓰는 코드"],
  [/localStorage|sessionStorage|indexedDB/, "이 기기에 저장하는 코드", true],
  [/<script[^>]+src=\s*["']?(https?:)?\/\/|<iframe|document\.write|javascript:|new Image\b|\.src\s*=|<form[^>]+action=/i, "바깥 것을 불러오거나 내보낼 수 있는 곳"],
  [/<script[^>]+src=|innerHTML|insertAdjacentHTML|dangerouslySetInnerHTML/i, "코드를 끼워 넣을 수 있는 곳", true],
  [/[A-Za-z0-9+/=]{400,}|(\\x[0-9a-f]{2}){20,}/i, "사람이 읽을 수 없게 뭉쳐 놓은 글자"],
];

/** 글 하나를 살핀다. stop은 승인을 막고 watch는 알려만 준다. ask는 watch 가운데 게시자가 직접 봐야 하는 것 */
export function scan(path, text) {
  const stop = [], watch = [], ask = [];
  if (HIDDEN.test(text)) stop.push(`${path}: 눈에 안 보이는 글자`);
  for (const [re, what] of SECRETS) if (re.test(text)) stop.push(`${path}: ${what}로 보이는 것`);
  for (const [re, what] of ORDERS) if (re.test(text)) stop.push(`${path}: ${what}`);
  for (const [re, what, ai] of WATCH) if (re.test(text)) { watch.push(`${path}: ${what}`); if (!ai) ask.push(`${path}: ${what}`); }
  if (/\.(m?js|ts|py|html|css)$/.test(path) && text.split("\n").some((l) => l.length > 1000)) { const x = `${path}: 한 줄이 너무 길어서 읽기 어려운 코드`; watch.push(x); ask.push(x); }
  return { stop, watch, ask };
}

/** 남이 지은 파일 이름은 자료 표시 밖에도 나오므로, 말을 적지 못하게 영어 이름만 짧게 남긴다 */
const shown = (path) => path.replace(/[^\w./-]/g, "?").slice(0, 80);

/**
 * 원본과 달라진 파일을 하나씩 살핀다. changes: [{ path, blob, gone, plain, data }]. plain은 실행 표시나 연결이 아닌 보통 파일인지.
 * stop은 승인을 막고 watch는 알려만 준다. ask는 watch 가운데 게시자가 직접 봐야 하는 것
 */
export function sift(changes, allowed) {
  const stop = [], watch = [], ask = [], files = [];
  for (const { path, blob, gone, plain, data } of changes) {
    const name = shown(path), mine = allowed.has(path);
    if (!mine) stop.push(`${name}: 맡은 범위 밖`);
    if (gone) { stop.push(`${name}: 파일을 지웠어요`); continue; }
    if (!plain) stop.push(`${name}: 보통 파일이 아니에요`);
    if (data.length > 5e6) stop.push(`${name}: 5MB가 넘어요`);
    const text = data.includes(0) ? null : data.toString("utf8");
    if (text) { const s = scan(name, text); stop.push(...s.stop); watch.push(...s.watch); ask.push(...s.ask); } else watch.push(`${name}: 글이 아닌 파일이라 내용을 읽지 못했어요`);
    files.push({ path, blob, data, text, mine });
  }
  const once = (a) => [...new Set(a)];
  return { stop: once(stop), watch: once(watch), ask: once(ask), files, missing: [...allowed].filter((p) => !files.some((f) => f.path === p)) };
}

/** AI가 한 번에 다 읽을 수 있는 글자 수. 넘으면 게시자에게 넘긴다 */
export const ROOM = 150_000;

/** 프로그램으로 볼 수 있는 것부터 가린다. 여기서 걸리면 AI에게 묻지도 승인하지도 않는다. null이면 AI가 읽어 볼 차례 */
export function gate(r) {
  if (r.stop.length) return "stop";
  if (!r.files.length) return "missing";
  if (/돌고 있어요|안 돌았어요/.test(r.tests)) return "wait";
  if (r.tests !== "통과") return "tests";
  if (r.missing.length) return "missing";
  if (r.ask.length || r.files.some((f) => f.text === null) || r.files.reduce((n, f) => n + f.text.length, 0) > ROOM) return "watch";
  return null;
}

/** GitHub는 첨부 이름의 한글을 지우므로 주소에는 영어 이름을 쓰고, 원래 이름은 따로 보여 준다 */
export const assets = (built) => built.map((f, i) => {
  const name = basename(f.path), plain = /^[\w-][\w.-]*$/.test(name) && built.findIndex((x) => basename(x.path).toLowerCase() === name.toLowerCase()) === i;
  return { ...f, name, as: plain ? name : `final-${i + 1}${/^\.\w+$/.test(extname(name)) ? extname(name) : ""}` };
});
