import { createHash, randomBytes } from "node:crypto";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { SITE } from "./core/render.mjs";
import { home } from "./save.mjs";

const base = () => process.env.PUMASI_SITE ?? SITE; // 시험할 때만 바꾼다
const file = () => join(home(), "auth.json");
const token = async () => { try { return JSON.parse(await readFile(file(), "utf8")).token; } catch { return null; } };

export async function call(path, body, auth) {
  const t = auth ?? (await token());
  if (!t) throw new Error("품앗이에 로그인하지 않았어요. pumasi_login을 먼저 부르세요.");
  const res = await fetch(`${base()}/api/mcp/${path}`, { method: body ? "POST" : "GET", headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(60_000) })
    .catch(() => { throw new Error("품앗이 웹앱에 연결하지 못했어요. 인터넷을 확인해 주세요."); });
  const data = await res.json().catch(() => ({ error: `품앗이 웹앱이 잠시 답하지 않아요(${res.status}).` }));
  if (res.status === 401) throw new Error("품앗이 로그인이 끝났어요. pumasi_login을 다시 부르세요.");
  if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status });
  return data;
}

const send = async (method, path, body, t) => { const res = await fetch(`${base()}/api/mcp/${path}`, { method, headers: { "Content-Type": "application/json", ...(t && { Authorization: `Bearer ${t}` }) }, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) }), data = await res.json(); if (!res.ok) throw new Error(data.error); return data; };
/**
 * 브라우저에서 허락을 받는다. 토큰은 이 컴퓨터에만 두고 웹앱에는 해시만 보낸다.
 * 허락하면 브라우저가 확인 값을 이 컴퓨터(127.0.0.1)로 가져오고, 그 값을 내야 토큰이 통한다.
 * 그래서 다른 사람이 보낸 연결 주소를 눌러도 그 사람의 컴퓨터는 연결되지 않는다.
 */
let pending;
async function begin() {
  const t = `pm_${randomBytes(32).toString("base64url")}`, hash = createHash("sha256").update(t).digest("hex"), me = { at: Date.now(), url: `${base()}/connect?c=${hash}` };
  me.door = createServer(async (req, res) => {
    const k = /^\/\?k=([0-9a-f]{64})$/.exec(req.url ?? "")?.[1];
    if (req.method !== "GET" || !k) return res.writeHead(404).end();
    const who = await send("PUT", "connect", { proof: k }, t).catch(() => null);
    if (who) {
      await mkdir(home(), { recursive: true });
      await writeFile(file(), JSON.stringify({ token: t }), { mode: 0o600 });
      me.name = who.name; me.door.close();
    }
    res.writeHead(302, { Location: `${base()}/connect?${who ? "ok" : "old"}=1`, "Referrer-Policy": "no-referrer", Connection: "close" }).end();
  });
  await new Promise((ok, no) => me.door.once("error", no).listen(0, "127.0.0.1", ok));
  me.door.unref();
  try { me.code = (await send("POST", "connect", { hash, port: me.door.address().port })).code; } catch (e) { me.door.close(); throw e; }
  return me;
}
export async function login(waitMs = 50_000, open = true) {
  const now = await call("me").catch(() => null);
  if (now) return { name: now.name };
  const first = !pending || pending.name || Date.now() - pending.at > 9 * 60_000;
  if (first) {
    pending?.door.close();
    pending = undefined; pending = await begin();
    if (open) execFile(...(process.platform === "darwin" ? ["open", [pending.url]] : process.platform === "win32" ? ["rundll32", ["url.dll,FileProtocolHandler", pending.url]] : ["xdg-open", [pending.url]]), () => {});
  }
  // 처음에는 번호부터 바로 알려 준다. 게시자가 브라우저의 번호와 견줄 수 있어야 한다
  for (const end = Date.now() + (first ? 0 : waitMs); Date.now() < end && !pending.name; ) await new Promise((r) => setTimeout(r, 300));
  return pending.name ? { name: pending.name } : { code: pending.code, url: pending.url };
}

export async function project(name) {
  const all = await call("projects");
  const hit = all.filter((p) => p.id === name || p.title === name || p.repo === name || p.repo.endsWith(`/${name}`));
  if (hit.length !== 1) throw new Error(`'${name}' 프로젝트를 찾지 못했어요. 내가 올린 프로젝트: ${all.map((p) => `${p.title}(${p.id})`).join(", ") || "없음"}`);
  return hit[0];
}
export const update = (id, action, more) => call(`projects/${id}`, { action, ...more });
