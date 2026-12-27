import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkPlan } from "./core/check.mjs";
import { render, SITE } from "./core/render.mjs";
import { api, gh, git, mirror, whoami } from "./gh.mjs";
import { write } from "./save.mjs";
import { call, update } from "./site.mjs";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const RULES = {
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
  const dir = await mirror(repo), at = async (p) => (await git(dir, ["show", `main:${p}`], { buffer: true })).toString("utf8");
  const plan = JSON.parse(await at("pumasi.json"));
  // 견본과 약속의 내용은 pumasi.json에 없으므로 원본에서 되살린다. 빈 껍데기는 첫 기록의 것을 쓴다
  const first = (await git(dir, ["rev-list", "--max-parents=0", "main"])).split("\n")[0];
  for (const s of plan.shared) s.content = (await git(dir, ["show", `${first}:${s.path}`], { buffer: true })).toString("utf8");
  return plan;
}

/** 남은 일을 새 조각으로 더한다. 원본은 잠겨 있으므로 제출과 같은 길로 넣는다 */
export async function addRest(project, pieceId, rest) {
  const plan = await currentPlan(project.repo), from = plan.pieces.find((p) => p.id === pieceId);
  const done = plan.pieces.find((p) => p.restOf === pieceId);
  if (done) { await settle(() => update(project.id, "plan", { plan })); return done; }
  if (rest.files.some((f) => !from.files.includes(f))) throw new Error("남은 일의 파일은 원래 조각의 파일 안에 있어야 해요.");
  const id = `${pieceId.replace(/-rest\d*$/, "")}-rest`, n = plan.pieces.filter((p) => p.id === id || p.id.startsWith(id)).length;
  const next = { ...from, id: n ? `${id}${n + 1}` : id, title: rest.title, ask: rest.ask, todo: rest.todo, files: rest.files, tokens: rest.tokens, needs: [...from.needs, pieceId], restOf: pieceId, uses: [...new Set([...from.uses, ...from.files.filter((f) => !rest.files.includes(f))])] };
  if (rest.doneWhen) next.doneWhen = rest.doneWhen;
  plan.pieces.splice(plan.pieces.indexOf(from) + 1, 0, next);
  for (const p of plan.pieces) if (p !== next && p.needs.includes(pieceId)) p.needs.push(next.id);
  const checked = checkPlan(plan), en = plan.lang === "en";
  if (!checked.ok) throw new Error(`남은 일이 점검을 통과하지 못했어요.\n- ${checked.errors.join("\n- ")}`);

  const me = await whoami(), dir = await mkdtemp(join(tmpdir(), "pumasi-rest-")), branch = `pumasi/${next.id}`;
  try {
    await git(tmpdir(), ["clone", "-q", "--depth", "1", `https://github.com/${project.repo}.git`, dir]);
    const files = render(plan, { owner: project.repo.split("/")[0] });
    await write(dir, Object.fromEntries(Object.entries(files).filter(([p]) => p === "pumasi.json" || p.startsWith("pieces/"))));
    await git(dir, ["checkout", "-q", "-B", branch]);
    await git(dir, ["add", "pumasi.json", "pieces"]);
    await git(dir, [...me.as, "commit", "-q", "-m", `${en ? "Remaining work" : "남은 일 다시 올리기"}: ${next.title}`]);
    await git(dir, ["push", "-q", "-f", "origin", branch]);
  } finally { await rm(dir, { recursive: true, force: true }); }
  const url = await gh("pr", "create", "-R", project.repo, "--base", "main", "--head", branch, "--title", `${en ? "Remaining work" : "남은 일"}: ${next.title}`, "--body", en ? "Adds the work left over after approval as a new piece." : "승인하면서 남은 일을 새 조각으로 더해요.");
  await settle(() => gh("pr", "merge", url, "--squash", "--admin", "--delete-branch"));
  await settle(() => update(project.id, "plan", { plan }));
  return next;
}
