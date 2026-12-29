import { createHash, randomBytes } from "node:crypto";
import { execFile } from "node:child_process";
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

/** 브라우저에서 허락을 받는다. 토큰은 이 컴퓨터에만 두고 웹앱에는 해시만 보낸다. */
let pending;
export async function login(waitMs = 50_000, open = true) {
  const now = await call("me").catch(() => null);
  if (now) return { name: now.name };
  const first = !pending || Date.now() - pending.at > 9 * 60_000;
  if (first) {
    const t = `pm_${randomBytes(32).toString("base64url")}`, hash = createHash("sha256").update(t).digest("hex");
    const res = await fetch(`${base()}/api/mcp/connect`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hash }), signal: AbortSignal.timeout(20_000) });
    const data = await res.json(); if (!res.ok) throw new Error(data.error);
    pending = { t, at: Date.now(), code: data.code, url: `${base()}/connect?c=${hash}` };
    if (open) execFile(...(process.platform === "darwin" ? ["open", [pending.url]] : process.platform === "win32" ? ["rundll32", ["url.dll,FileProtocolHandler", pending.url]] : ["xdg-open", [pending.url]]), () => {});
  }
  // 처음에는 번호부터 바로 알려 준다. 게시자가 브라우저의 번호와 견줄 수 있어야 한다
  for (const end = Date.now() + (first ? 0 : waitMs); Date.now() < end; await new Promise((r) => setTimeout(r, 2000))) {
    const me = await call("me", null, pending.t).catch(() => null);
    if (!me) continue;
    await mkdir(home(), { recursive: true });
    await writeFile(file(), JSON.stringify({ token: pending.t }), { mode: 0o600 });
    pending = undefined;
    return { name: me.name };
  }
  return { code: pending.code, url: pending.url };
}

export async function project(name) {
  const all = await call("projects");
  const hit = all.filter((p) => p.id === name || p.title === name || p.repo === name || p.repo.endsWith(`/${name}`));
  if (hit.length !== 1) throw new Error(`'${name}' 프로젝트를 찾지 못했어요. 내가 올린 프로젝트: ${all.map((p) => `${p.title}(${p.id})`).join(", ") || "없음"}`);
  return hit[0];
}
export const update = (id, action, more) => call(`projects/${id}`, { action, ...more });
