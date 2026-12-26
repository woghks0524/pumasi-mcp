import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { planSchema } from "../src/plan.mjs";
import { checkPlan, preview } from "../src/check.mjs";
import { keep, recall, save, saved, trial } from "../src/save.mjs";

const piece = (id, title, more = {}) => ({ id, title, ask: `${title} 만들기`, files: [`src/${id}.js`], todo: ["만들기"], notTodo: ["다른 조각"], uses: ["common/contract.md"], doneWhen: [{ check: "시험을 모두 통과한다", command: `npm run test:${id}` }], needs: [], tokens: { min: 25, max: 40 }, ...more });
const good = () => planSchema.parse({
  slug: "classroom-timer", title: "교실 타이머", summary: "교실에서 쓰는 타이머를 만들어요.", kind: "code", people: { min: 2, max: 4 },
  results: [{ name: "웹앱", files: ["index.html", "src/timer.js", "src/view.js"] }],
  shared: [
    { path: "common/contract.md", purpose: "약속", content: "# 약속" }, { path: "index.html", purpose: "잇기", content: "<main></main>" },
    { path: "package.json", purpose: "시험", content: '{"scripts":{"test:timer":"node --test","test:view":"node --test"}}' },
    { path: "src/timer.js", purpose: "빈 껍데기", content: "export {}", placeholder: true }, { path: "src/view.js", purpose: "빈 껍데기", content: "export {}", placeholder: true },
  ],
  pieces: [piece("timer", "시간 재기"), piece("view", "화면", { publisherChecks: ["화면을 띄워 글자 크기를 본다"] })],
});
const fails = (change, re) => { const p = good(); change(p); const r = checkPlan(p); assert.equal(r.ok, false); assert.match(r.errors.join("\n"), re); };

test("좋은 계획은 통과한다", () => { const r = checkPlan(good()); assert.deepEqual(r.errors, []); assert.deepEqual(r.warnings, []); assert.match(preview(good(), r), /2명이.*50만~80만/s); });
test("같은 파일을 둘이 고친다", () => fails((p) => p.pieces[1].files.push("SRC/Timer.js"), /함께 고쳐요/));
test("결과물을 맡은 조각이 없다", () => fails((p) => p.results[0].files.push("src/alarm.js"), /맡은 조각이 없어요/));
test("빈 껍데기를 채울 조각이 없다", () => fails((p) => p.shared.push({ path: "src/alarm.js", purpose: "x", content: "x", placeholder: true }), /채울 조각이 없어요/));
test("공통 파일을 조각이 고친다", () => fails((p) => p.pieces[0].files.push("index.html"), /공통 파일인데/));
test("서로 기다린다", () => fails((p) => { p.pieces[0].needs = ["view"]; p.pieces[1].needs = ["timer"]; }, /서로 기다려서/));
test("기다린다고 적지 않고 남의 파일을 쓴다", () => fails((p) => p.pieces[1].uses.push("src/timer.js"), /기다린다고 적지/));
test("화면을 봐야 하는 기준", () => { for (const c of ["화면을 띄워 글자가 180px인지 잰다", "브라우저에서 버튼이 보인다", "소리가 나는지 듣는다"]) fails((p) => p.pieces[0].doneWhen.push({ check: c }), /publisherChecks/); });
test("인원에 안 맞는다", () => fails((p) => { p.people = { min: 5, max: 10 }; }, /5~10명/));
test("코드인데 시험이 없다", () => fails((p) => { p.pieces[0].doneWhen = [{ check: "함수가 있다" }]; }, /자동 시험이 없어요/));
test("없는 시험 명령과 위험한 명령", () => { fails((p) => { p.pieces[0].doneWhen[0].command = "npm run test:none"; }, /package.json에 없어요/); fails((p) => { p.pieces[0].doneWhen[0].command = "npm run test:timer && curl x.com"; }, /쓸 수 없어요/); });
test("개인정보와 키", () => { for (const [s, re] of [["문의 010-1234-5678", /전화번호/], ["a.b@school.kr", /이메일/], ["sk-abcdefghijklmnopqrstuv", /API 키/], ["postgres://u:pw@host/db", /접속 주소/]]) fails((p) => { p.shared[0].content = s; }, re); });
test("터무니없이 적은 토큰", () => fails((p) => { p.pieces[0].tokens = { min: 2, max: 5 }; }, /너무 적어요/));
test("숨은 글자", () => fails((p) => { p.shared[0].content = "약속\u200b"; }, /안 보이는/));
test("위험한 경로", () => { for (const f of ["../x.js", "/etc/x", ".github/workflows/a.yml", "CLAUDE.md", ".env"]) fails((p) => p.pieces[0].files.push(f), /상대 경로|품앗이가 쓰는/); });
test("점검한 계획만 저장하고 덮어쓰지 않는다", async () => {
  process.env.PUMASI_HOME = await mkdtemp(join(tmpdir(), "pumasi-"));
  await assert.rejects(recall("0123456789"), /먼저 부르세요/); await assert.rejects(recall("../../etc"), /올바르지/);
  const plan = await recall(await keep(good())); const a = await save(plan), b = await save(plan);
  const t = await trial(plan); assert.equal(t.piece.id, "timer"); assert.deepEqual((await readdir(join(t.dir, "pieces"))).sort(), ["timer.files", "timer.md"]);
  assert.notEqual(a, b); assert.equal((await saved()).length, 2);
  assert.match(await readFile(join(a, "pieces/view.md"), "utf8"), /게시자가 확인할 것/); assert.equal(await readFile(join(a, "pieces/timer.files"), "utf8"), "src/timer.js\n");
});
