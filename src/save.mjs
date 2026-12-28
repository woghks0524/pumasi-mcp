import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { render } from "./core/render.mjs";

export const home = () => process.env.PUMASI_HOME ?? join(homedir(), ".pumasi");

export async function keep(plan) {
  const body = JSON.stringify(plan, null, 2);
  const id = createHash("sha256").update(body).digest("hex").slice(0, 10);
  await mkdir(join(home(), "checked"), { recursive: true });
  await writeFile(join(home(), "checked", `${id}.json`), body);
  return id;
}
export async function recall(id) {
  if (!/^[0-9a-f]{10}$/.test(id)) throw new Error("점검 번호가 올바르지 않아요.");
  try { return JSON.parse(await readFile(join(home(), "checked", `${id}.json`), "utf8")); }
  catch { throw new Error("그 번호로 점검을 통과한 계획이 없어요. pumasi_check를 먼저 부르세요."); }
}

export async function write(dir, files) {
  for (const [rel, content] of Object.entries(files)) {
    const to = resolve(dir, rel);
    if (!to.startsWith(dir + sep)) throw new Error(`'${rel}'은 폴더 밖이에요.`);
    await mkdir(dirname(to), { recursive: true });
    await writeFile(to, content);
  }
  return dir;
}
/** 돌려 볼 시험 전부. 조각에 매이지 않은 합친 시험도 package.json에서 찾아 넣는다 */
export function commands(plan) {
  const pkg = plan.shared.find((s) => s.path === "package.json"), scripts = pkg ? Object.keys(JSON.parse(pkg.content).scripts ?? {}).filter((k) => /^test/.test(k)) : [];
  return [...new Set([...plan.pieces.flatMap((p) => p.doneWhen.map((d) => d.command).filter(Boolean)), ...scripts.map((k) => `npm run ${k}`), ...[plan.finish?.test, plan.finish?.build].filter(Boolean)])];
}
/** 바로 시작할 수 있는 조각 가운데 가장 큰 것 */
export const sample = (plan) => plan.pieces.filter((p) => !p.needs.length).reduce((a, p) => (p.tokens.max > a.tokens.max ? p : a));

/** 게시자가 모든 조각을 미리 만들지 않도록 안내서를 하나만 넣는다. */
export async function trial(plan) {
  const piece = sample(plan), files = render(plan);
  delete files["pumasi.json"];
  for (const p of plan.pieces) if (p !== piece) { delete files[`pieces/${p.id}.md`]; delete files[`pieces/${p.id}.files`]; delete files[`pieces/${p.id}.run`]; }
  return { piece, dir: await write(await mkdtemp(join(tmpdir(), `pumasi-${plan.slug}-`)), files) };
}

