import { api, gh } from "./gh.mjs";
import { addRest } from "./publish.mjs";
import { inspect, tidy } from "./review.mjs";
import { project, update } from "./site.mjs";

/** 확인한 제출(sha)을 승인하고 원본에 합친다. 게시자가 시킬 때도, 뒤에서 스스로 할 때도 이 길로만 간다 */
export async function approve(p, piece, sha, rest) {
  const num = (x) => ({ piece: piece.key, pr: x });
  if (piece.status === "done") throw new Error("이미 승인한 조각이에요.");
  const old = piece.pr && await api(`repos/${p.repo}/pulls/${piece.pr}`); // 합친 뒤 웹앱에 적다가 멈췄으면 적기만 한다
  const r = old?.merged && old.head.sha === sha ? null : await inspect(p, piece);
  if (r) {
    if (r.pr.sha !== sha) throw new Error("확인한 뒤에 내용이 바뀌었어요. pumasi_review를 다시 하세요.");
    if (r.stop.length) throw new Error(`승인할 수 없어요. 돌려보내서 고치게 하세요.\n- ${r.stop.join("\n- ")}`);
    if (r.tests === "돌고 있어요") throw new Error("자동 시험이 아직 돌고 있어요. 1분쯤 뒤에 다시 하세요.");
    if (r.tests !== "통과" && !rest) throw new Error(`자동 시험이 '${r.tests}'라 승인할 수 없어요. 일이 남은 것이면 rest에 적고, 아니면 돌려보내세요.`);
    if (r.missing.length && !rest) throw new Error(`아직 없는 파일이 있어요: ${r.missing.join(", ")}. 남은 일이면 rest에 적으세요.`);
  }
  const more = rest && await addRest(p, piece.key, rest);
  if (r) {
    if (piece.status !== "submitted" || piece.pr !== r.pr.number) await update(p.id, "submitted", { ...num(r.pr.number), github: piece.github });
    await gh("pr", "ready", String(r.pr.number), "-R", p.repo).catch(() => {}); // 초안으로 만들어진 제출은 그대로는 합칠 수 없다
    await gh("pr", "merge", String(r.pr.number), "-R", p.repo, "--squash", "--admin", "--match-head-commit", sha, "--delete-branch");
    for (const n of r.pr.others) await gh("pr", "close", String(n), "-R", p.repo).catch(() => {});
  }
  await update(p.id, "approve", num(r?.pr.number ?? piece.pr));
  const now = await project(p.id); await tidy(now).catch(() => {});
  return { more, now, left: now.pieces.filter((x) => x.status !== "done") };
}
