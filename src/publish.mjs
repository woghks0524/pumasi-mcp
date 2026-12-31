import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkPlan } from "./core/check.mjs";
import { render, SITE } from "./core/render.mjs";
import { api, gh, git, mirror, whoami } from "./gh.mjs";
import { scan } from "./review.mjs";
import { write } from "./save.mjs";
import { call, update } from "./site.mjs";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const RULES = {
  name: "품앗이 원본 보호", target: "branch", enforcement: "active",
  conditions: { ref_name: { include: ["~DEFAULT_BRANCH"], exclude: [] } },
  rules: [{ type: "deletion" }, { type: "non_fast_forward" }, { type: "pull_request", parameters: { required_approving_review_count: 1, dismiss_stale_reviews_on_push: true, require_code_owner_review: true, require_last_push_approval: false, required_review_thread_resolution: false } }],
  bypass_actors: [{ actor_id: 5, actor_type: "RepositoryRole", bypass_mode: "pull_request" }],
};
/** GitHub나 웹앱이 방금 바뀐 내용을 아직 못 볼 때가 있어 몇 번 다시 해 본다 */
async function settle(fn) {
  for (let i = 0; ; i++) try { return await fn(); } catch (e) { if (i >= 5 || (e.status && e.status !== 409)) throw e; await wait(3000); }
}

export async function publish(plan) {
  const me = await whoami();
  await call("me"); // 로그인부터 확인한다. 저장소만 만들어지고 등록이 안 되는 일을 막는다
  // 같은 이름의 저장소가 있으면 같은 계획일 때만 이어서 하고, 아니면 다음 번호를 쓴다
  let repo, exists = false;
  for (let i = 1; ; i++) {
    repo = `${me.login}/pumasi-${plan.slug}${i > 1 ? `-${i}` : ""}`;
    const found = await api(`repos/${repo}`).catch((e) => { if (/404/.test(e.message)) return null; throw e; });
    if (!found) break;
    const theirs = await api(`repos/${repo}/contents/pumasi.json`).then((f) => Buffer.from(f.content, "base64").toString("utf8")).catch(() => null);
    if (theirs === render(plan)["pumasi.json"]) { exists = true; break; }
    if (i > 20) throw new Error("같은 이름의 저장소가 너무 많아요. slug를 바꿔 주세요.");
  }
  if (!exists) {
    const dir = await mkdtemp(join(tmpdir(), "pumasi-push-"));
    try {
      await write(dir, render(plan, { owner: me.login }));
      await git(dir, ["init", "-q", "-b", "main"]);
      await git(dir, ["add", "-A", "-f"]);
      await git(dir, [...me.as, "commit", "-q", "-m", `${plan.lang === "en" ? "Start Pumasi" : "품앗이 시작"}: ${plan.title}`]);
      await gh("repo", "create", repo, "--public", "--source", dir, "--push", "--disable-wiki", "--description", `${plan.title} (${plan.lang === "en" ? "Pumasi" : "품앗이"})`);
    } finally { await rm(dir, { recursive: true, force: true }); }
  }
  await api(`repos/${repo}/actions/permissions/workflow`, "PUT", { default_workflow_permissions: "read", can_approve_pull_request_reviews: true });
  const rules = await api(`repos/${repo}/rulesets`);
  if (!rules.some((r) => r.name === RULES.name)) await api(`repos/${repo}/rulesets`, "POST", RULES);
  const { id } = await settle(() => call("projects", { plan, repo }));
  return { repo, url: `${SITE}/p/${id}` };
}

/** 저장소에 올라가 있는 지금 계획 */
export async function currentPlan(repo) {
  const dir = await mirror(repo), at = async (ref) => (await git(dir, ["show", ref], { buffer: true })).toString("utf8");
  const plan = JSON.parse(await at("main:pumasi.json"));
  // 공통 파일의 내용은 pumasi.json에 없으므로 원본에서 되살린다. 빈 껍데기는 조각이 채웠을 수 있어 첫 기록의 것을 쓴다
  const first = (await git(dir, ["rev-list", "--max-parents=0", "main"])).split("\n")[0];
  for (const s of plan.shared) s.content = await at(`${s.placeholder ? first : "main"}:${s.path}`);
  return plan;
}

/** 게시자 쪽이 원본을 고친다. 원본은 잠겨 있으므로 제출과 같은 길로 넣는다 */
async function land(repo, branch, files, { commit, title, body }) {
  const me = await whoami(), dir = await mkdtemp(join(tmpdir(), "pumasi-land-"));
  try {
    await git(tmpdir(), ["clone", "-q", "--depth", "1", `https://github.com/${repo}.git`, dir]);
    await write(dir, files);
    await git(dir, ["checkout", "-q", "-B", branch]);
    await git(dir, ["add", "-f", "--", ...Object.keys(files)]);
    await git(dir, [...me.as, "commit", "-q", "-m", commit]);
    await git(dir, ["push", "-q", "-f", "origin", branch]);
  } finally { await rm(dir, { recursive: true, force: true }); }
  const url = await gh("pr", "create", "-R", repo, "--base", "main", "--head", branch, "--title", title, "--body", body);
  await settle(() => gh("pr", "merge", url, "--squash", "--admin", "--delete-branch"));
}

/** 남은 일을 새 조각으로 더한다 */
export async function addRest(project, pieceId, rest) {
  const plan = await currentPlan(project.repo), from = plan.pieces.find((p) => p.id === pieceId);
  const done = plan.pieces.find((p) => p.restOf === pieceId && p.title === rest.title); // 중간에 멈췄다가 다시 부른 경우
  if (done) { await settle(() => update(project.id, "plan", { plan })); return done; }
  if (rest.files.some((f) => !from.files.includes(f))) throw new Error("남은 일의 파일은 원래 조각의 파일 안에 있어야 해요.");
  const id = `${pieceId.replace(/-rest\d*$/, "")}-rest`, n = plan.pieces.filter((p) => p.id === id || p.id.startsWith(id)).length;
  const next = { ...from, id: n ? `${id}${n + 1}` : id, title: rest.title, ask: rest.ask, todo: rest.todo, files: rest.files, tokens: rest.tokens, needs: [...from.needs, pieceId], restOf: pieceId, uses: [...new Set([...from.uses, ...from.files.filter((f) => !rest.files.includes(f))])] };
  if (rest.doneWhen) next.doneWhen = rest.doneWhen;
  plan.pieces.splice(plan.pieces.indexOf(from) + 1, 0, next);
  for (const p of plan.pieces) if (p !== next && p.needs.includes(pieceId)) p.needs.push(next.id);
  const checked = checkPlan(plan), en = plan.lang === "en";
  if (!checked.ok) throw new Error(`남은 일이 점검을 통과하지 못했어요.\n- ${checked.errors.join("\n- ")}`);

  const files = render(plan, { owner: project.repo.split("/")[0] });
  await land(project.repo, `pumasi/${next.id}`, Object.fromEntries(Object.entries(files).filter(([p]) => p === "pumasi.json" || p.startsWith("pieces/"))), {
    commit: `${en ? "Remaining work" : "남은 일 다시 올리기"}: ${next.title}`, title: `${en ? "Remaining work" : "남은 일"}: ${next.title}`,
    body: en ? "Adds the work left over after approval as a new piece." : "승인하면서 남은 일을 새 조각으로 더해요.",
  });
  await settle(() => update(project.id, "plan", { plan }));
  return next;
}

/** 이미 끝난 조각의 파일을 새 조각으로 다시 맡긴다. 그 파일을 마지막에 맡은 조각에 이어 붙인다 */
export async function again(project, work) {
  const plan = await currentPlan(project.repo), last = plan.pieces.filter((p) => p.files.includes(work.files[0])).at(-1);
  if (!last) throw new Error(`'${work.files[0]}'를 맡았던 조각이 없어요. 공통 파일이면 pumasi_fix로 고치세요.`);
  const now = project.pieces.find((p) => p.key === last.id);
  if (now?.status !== "done" && last.title !== work.title) throw new Error(`'${last.title}'가 아직 끝나지 않았어요. 승인하거나 돌려보낸 뒤에 하세요.`);
  if (now?.status !== "done") { await settle(() => update(project.id, "plan", { plan })); return last; }
  const using = project.pieces.filter((p) => p.needs?.includes(last.id) && ["asked", "doing", "submitted"].includes(p.status));
  if (using.length) throw new Error(`'${last.title}'를 이어받아 만들고 있는 조각이 있어요: ${using.map((p) => p.title).join(", ")}. 승인하거나 거둔 뒤에 다시 맡기세요.`);
  return addRest(project, last.id, work);
}

/** 게시자 쪽의 작은 고침. 공통 파일과 끝난 조각의 파일에서 글의 일부만 바꾼다 */
export async function fix(project, edits, why) {
  const plan = await currentPlan(project.repo), dir = await mirror(project.repo), files = {};
  const shared = new Map(plan.shared.filter((s) => !s.placeholder).map((s) => [s.path, s])), made = new Set(plan.pieces.flatMap((p) => p.files));
  const busy = new Map(plan.pieces.filter((p) => project.pieces.find((x) => x.key === p.id)?.status !== "done").flatMap((p) => p.files.map((f) => [f, p.title])));
  for (const { path, find, replace } of edits) {
    if (!shared.has(path) && !made.has(path)) throw new Error(`'${path}'는 고칠 수 있는 파일이 아니에요. 조각 파일과 공통 파일만 고칠 수 있어요.`);
    if (busy.has(path)) throw new Error(`'${path}'는 아직 끝나지 않은 '${busy.get(path)}' 조각의 파일이에요. 맡은 사람이 고치게 하세요.`);
    const now = files[path] ?? (await git(dir, ["show", `main:${path}`], { buffer: true })).toString("utf8"), n = now.split(find).length - 1;
    if (n !== 1) throw new Error(n ? `'${path}'에 바꿀 글이 ${n}번 나와요. 앞뒤를 더 넣어 한 곳만 가리키세요.` : `'${path}'에 바꿀 글이 없어요. 이미 고쳤거나 글이 달라요.`);
    files[path] = now.replace(find, () => replace);
    if (shared.has(path)) files[path] = `${files[path].trim()}\n`; // 공통 파일은 웹앱이 견주는 모습(앞뒤 빈 곳 없이 줄바꿈 하나로 끝남)과 같아야 한다
  }
  const bad = Object.entries(files).flatMap(([path, text]) => scan(path, text).stop);
  for (const [path, text] of Object.entries(files)) if (shared.has(path)) shared.get(path).content = text;
  const checked = checkPlan(plan);
  if (bad.length || !checked.ok) throw new Error(`고친 내용에 문제가 있어요.\n- ${[...bad, ...checked.errors].join("\n- ")}`);
  const en = plan.lang === "en";
  await land(project.repo, `pumasi/fix-${Date.now()}`, files, { commit: `${en ? "Fix" : "고침"}: ${why}`, title: `${en ? "Fix" : "고침"}: ${why}`, body: en ? "A small fix by the publisher." : "게시자 쪽에서 고쳤어요." });
  if (Object.keys(files).some((p) => shared.has(p))) await settle(() => update(project.id, "plan", { plan }));
  return Object.keys(files);
}
