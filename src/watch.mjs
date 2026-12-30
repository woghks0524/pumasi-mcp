import { mkdir, readFile, rm, stat, utimes, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { approve } from "./approve.mjs";
import { complete, sound } from "./finish.mjs";
import { api, git } from "./gh.mjs";
import { judge, question, ROOM } from "./judge.mjs";
import { inspect, tidy } from "./review.mjs";
import { home } from "./save.mjs";
import { call, project as fresh, update } from "./site.mjs";

const MIN = 60_000;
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
/** 게시자가 보면 승인할 수 있는 까닭. 나머지는 고쳐야 한다 */
const CAN = ["watch", "ai", "noai"];
const tries = new Map(); // AI가 답하지 못한 횟수

/** 제출 하나를 끝까지 처리한다. 승인했거나 게시자에게 넘겼으면 true, 다음에 다시 볼 것이면 false */
export async function settle(p, piece, host, ask = judge) {
  if (!p.auto && !piece.worry?.ok) return true;
  const old = piece.pr && await api(`repos/${p.repo}/pulls/${piece.pr}`).catch(() => null);
  if (old?.merged) { await done(await approve(p, piece, old.head.sha)); return true; } // 합친 뒤 적다가 멈춘 것
  const told = (head) => piece.worry?.head === head && !piece.worry.ok && piece.worry.kind !== "tests"; // 이미 게시자에게 넘겼다. 시험은 고쳐서 다시 돌렸을 수 있어 또 본다
  if (piece.head && told(piece.head)) return true;
  const r = await inspect(p, piece, 2 * MIN), head = piece.head ?? r.pr.sha, passed = piece.worry?.ok && piece.worry.head === head;
  if (told(head)) return true;
  const tell = (kind, why = "") => update(p.id, "worry", { piece: piece.key, github: piece.github, head, kind, why }).then(() => true);
  const no = gate(r);
  if (no === "wait") return Date.now() - Date.parse(piece.updated_at) > 120 * MIN ? tell("tests") : false;
  if (no && !(passed && CAN.includes(no))) return tell(no);
  if (!passed) {
    const card = await git(r.dir, ["show", `main:pieces/${piece.key}.md`]);
    const records = await Promise.all(p.pieces.filter((x) => x.status === "done").map(async (x) => ({ title: x.title, text: (await git(r.dir, ["show", `main:submissions/${x.key}.md`]).catch(() => "")).slice(0, 4000) })));
    const said = await ask(question({ piece, card, files: r.files, watch: r.watch, records: records.filter((x) => x.text), lang: p.lang }), host);
    if (!said) { const n = (tries.get(head) ?? 0) + 1; tries.set(head, n); return n < 3 ? false : tell("noai"); }
    if (!said.ok) return tell("ai", said.why);
  }
  // 읽는 사이에 게시자가 돌려보내거나 설정을 껐거나 새로 제출했으면 그만둔다. 확인한 바로 그 내용(sha)만 합쳐진다
  const now = await fresh(p.id), same = now.pieces.find((x) => x.key === piece.key);
  if (same.status !== "submitted" || same.github !== piece.github || same.head !== piece.head || !(now.auto || passed)) return false;
  await done(await approve(now, same, r.pr.sha));
  return true;
}
const done = ({ left, now }) => (left.length ? null : finish(now, 25_000));

/** 다 모였으면 최종 파일까지 내준다. 합친 결과에 문제가 있으면 게시자에게 한 번 알린다 */
async function finish(p, waitMs) {
  const r = await complete(p, waitMs);
  if (!r.waiting && !sound(r) && p.stuck !== r.sha) await update(p.id, "stuck", { sha: r.sha });
}

/** 내가 올린 프로젝트를 한 바퀴 돈다. 다음에 몇 분 뒤에 볼지 돌려준다 */
export async function round(host, ask, beat = async () => {}) {
  const all = await call("projects?watch=1");
  let next = 30;
  for (const p of all) {
    if (p.pieces.some((x) => x.status === "doing" || x.status === "submitted")) next = Math.min(next, 10);
    await tidy(p).catch(() => {});
    for (const piece of p.pieces.filter((x) => x.status === "submitted")) {
      await beat();
      if (!(await settle(p, piece, host, ask).catch(() => false))) next = 2;
    }
    const now = p.pieces.every((x) => x.status === "done") && !p.final;
    if (now) await finish(p, 0).catch(() => {});
    if (now && !p.stuck) next = Math.min(next, 10);
  }
  return next;
}

const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };
/** AI 창을 여러 개 열면 이 도구도 여러 개 켜진다. 한 번에 하나만, 정한 때에만 돈다 */
export async function turn(work) {
  const at = join(home(), "watch.next"), lock = join(home(), "watch.lock");
  await mkdir(home(), { recursive: true });
  if (Date.now() < Number(await readFile(at, "utf8").catch(() => 0))) return false;
  const held = await stat(lock).catch(() => null);
  if (held) {
    if (Date.now() - held.mtimeMs < 15 * MIN && alive(Number(await readFile(lock, "utf8").catch(() => 0)) || process.pid)) return false;
    await rm(lock, { force: true }); // 돌다가 꺼진 것
  }
  try { await writeFile(lock, String(process.pid), { flag: "wx" }); } catch { return false; }
  let next = 30;
  try { next = await work(() => utimes(lock, new Date(), new Date()).catch(() => {})); } catch { /* 로그인 전이거나 인터넷이 끊긴 것. 나중에 다시 한다 */ }
  await writeFile(at, String(Date.now() + next * MIN)); await rm(lock, { force: true });
  return true;
}
/** 바로 다시 보게 한다 */
export const soon = () => rm(join(home(), "watch.next"), { force: true });

/** 이 도구가 켜져 있는 동안 뒤에서 돈다. AI 창을 닫으면 함께 끝난다 */
export function watch(host) {
  if (process.env.PUMASI_WATCH === "off") return;
  let busy = false;
  const tick = async () => { if (busy) return; busy = true; try { await turn((beat) => round(host(), judge, beat)); } catch { /* 다음에 다시 */ } finally { busy = false; } };
  const ms = Number(process.env.PUMASI_WATCH_MS) || 0; // 시험할 때만 줄인다
  setTimeout(tick, ms || 10_000).unref(); setInterval(tick, ms || MIN).unref();
}
