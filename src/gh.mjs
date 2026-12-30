import { execFile } from "node:child_process";
import { mkdir, access } from "node:fs/promises";
import { join } from "node:path";
import { home } from "./save.mjs";

const run = (cmd, args, { cwd, input, buffer, env } = {}) => new Promise((ok, no) => {
  const child = execFile(cmd, args, { cwd, maxBuffer: 50e6, timeout: 90_000, encoding: buffer ? "buffer" : "utf8", env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GH_PROMPT_DISABLED: "1", ...env } }, (e, out, err) => {
    if (!e) return ok(buffer ? out : out.trim());
    if (e.code === "ENOENT") return no(new Error(cmd === "git" ? "Git이 설치되어 있지 않아요. https://git-scm.com 에서 설치해 주세요." : "GitHub CLI(gh)가 설치되어 있지 않아요. https://cli.github.com 에서 설치한 뒤 'gh auth login'을 한 번 해 주세요."));
    no(new Error(`${cmd} ${args.slice(0, 2).join(" ")}: ${String(err).trim().slice(0, 600)}`));
  });
  if (input) child.stdin.end(input);
});
export const gh = (...args) => run("gh", args);
export const api = async (path, method = "GET", body) => {
  const out = await run("gh", ["api", path, "-X", method, ...(body ? ["--input", "-"] : [])], { input: body && JSON.stringify(body) });
  return out ? JSON.parse(out) : null;
};
/** 받아 온 저장소의 설정이나 훅이 이 컴퓨터에서 돌지 않게 막고 부른다 */
export const git = (cwd, args, o) => run("git", ["-c", "core.hooksPath=/dev/null", "-c", "core.symlinks=false", "-c", "core.fsmonitor=false", "-c", "protocol.ext.allow=never", "-c", "core.quotePath=false", ...args], { cwd, ...o });

export async function whoami() {
  await run("git", ["--version"]);
  try { const u = await api("user"); return { login: u.login, as: ["-c", `user.name=${u.login}`, "-c", `user.email=${u.id}+${u.login}@users.noreply.github.com`, "-c", "commit.gpgsign=false"] }; }
  catch (e) { throw /설치되어/.test(e.message) ? e : new Error("이 컴퓨터가 GitHub에 로그인되어 있지 않아요. 터미널에서 'gh auth login'을 한 번 해 주세요."); }
}

/** 확인할 때 쓰는 사본. 작업 폴더 없이 기록만 받아 온다 */
export async function mirror(repo) {
  const dir = join(home(), "mirrors", repo.replace("/", "__") + ".git");
  if (!(await access(dir).then(() => true, () => false))) {
    await mkdir(join(home(), "mirrors"), { recursive: true });
    await git(home(), ["init", "-q", "--bare", dir]);
    await git(dir, ["remote", "add", "origin", `https://github.com/${repo}.git`]);
  }
  await git(dir, ["fetch", "-q", "--prune", "--no-tags", "origin", "+refs/heads/*:refs/heads/*"]);
  return dir;
}
