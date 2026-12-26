#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { planShape } from "./plan.mjs";
import { checkPlan, preview } from "./check.mjs";
import { keep, recall, save, saved, trial } from "./save.mjs";

const guide = readFileSync(new URL("./guide.md", import.meta.url), "utf8");
const say = (text, isError = false) => ({ content: [{ type: "text", text }], ...(isError && { isError }) });

const server = new McpServer({ name: "pumasi", version: "0.1.0" }, {
  instructions: "큰 프로젝트를 여러 사람이 한 조각씩 맡을 수 있게 나누는 도구입니다. 사용자가 '품앗이에 올려 줘', '여러 명이 나눠서 하게 해 줘'라고 하면 pumasi_guide를 먼저 읽고, 계획을 만들어 pumasi_check로 점검한 뒤, 미리보기를 보여 주고 사용자가 좋다고 하면 pumasi_save를 부르세요. 지금은 이 컴퓨터에 준비만 하고 인터넷에는 올리지 않습니다.",
});

server.registerTool("pumasi_guide", { title: "나누는 법 읽기", description: "프로젝트를 조각으로 나누는 순서와 기준. 계획을 만들기 전에 반드시 먼저 읽는다.", annotations: { readOnlyHint: true } }, async () => say(guide));

server.registerTool("pumasi_check", {
  title: "나눈 계획 점검", inputSchema: planShape, annotations: { readOnlyHint: true },
  description: "계획에 겹치는 일, 빠진 일, 서로 막히는 순서, 참여자가 확인할 수 없는 기준, 개인정보가 있는지 프로그램으로 점검한다. 통과하면 점검 번호와 게시자에게 보여 줄 미리보기를 준다. 통과할 때까지 고쳐서 다시 부른다.",
}, async (plan) => {
  const r = checkPlan(plan);
  const tips = r.warnings.length ? `\n\n살펴볼 점(통과를 막지는 않음):\n${r.warnings.map((w) => `- ${w}`).join("\n")}` : "";
  if (!r.ok) return say(`통과하지 못했어요. 고칠 것 ${r.errors.length}가지:\n${r.errors.map((e) => `- ${e}`).join("\n")}${tips}`, true);
  const id = await keep(plan);
  return say(`통과했어요. 점검 번호: ${id}${tips}\n\n안내서의 '미리 해 보기'를 pumasi_trial로 한 뒤, 아래를 게시자에게 보여 주고 이대로 할지 물으세요.\n\n---\n${preview(plan, r)}`);
});

server.registerTool("pumasi_trial", {
  title: "미리 해 볼 폴더", inputSchema: { check_id: z.string().describe("pumasi_check가 준 점검 번호") },
  description: "점검을 통과한 계획으로 임시 폴더를 만든다. 시험 명령이 도는지, 도구가 고른 조각 하나를 실제로 끝낼 수 있는지 여기서 해 본다. 나머지 조각은 참여자의 몫이라 해 보지 않는다. 게시자에게 보여 주기 전에 부른다.",
}, async ({ check_id }) => {
  try {
    const plan = await recall(check_id), cmds = [...new Set(plan.pieces.flatMap((p) => p.doneWhen.map((d) => d.command).filter(Boolean)))];
    const { piece, dir } = await trial(plan);
    return say(`임시 폴더: ${dir}\n해 볼 조각은 '${piece.title}'(pieces/${piece.id}.md) 하나예요. 이 조각만 끝내고 멈추세요. 나머지는 비어 있어서 시험에 실패하는 것이 정상이에요.${cmds.length ? `\n돌려 볼 시험:\n${cmds.map((c) => `- ${c}`).join("\n")}` : ""}`);
  } catch (e) { return say(e.message, true); }
});

server.registerTool("pumasi_save", {
  title: "계획 저장", inputSchema: { check_id: z.string().describe("pumasi_check가 준 점검 번호") },
  description: "점검을 통과한 계획을 이 컴퓨터에 프로젝트 폴더로 만든다. 게시자가 미리보기를 보고 좋다고 답한 뒤에만 부른다. 아직 인터넷에는 올리지 않는다.",
}, async ({ check_id }) => {
  try {
    const plan = await recall(check_id);
    const dir = await save(plan);
    return say(`'${plan.title}' 준비를 마쳤어요. 폴더: ${dir}\n아직 인터넷에 올라가지는 않았어요.`);
  } catch (e) { return say(e.message, true); }
});

server.registerTool("pumasi_list", { title: "준비한 프로젝트", description: "이 컴퓨터에 준비해 둔 품앗이 프로젝트 목록.", annotations: { readOnlyHint: true } }, async () => {
  const all = await saved();
  return say(all.length ? all.map((p) => `- ${p.title} (${p.count}조각): ${p.dir}`).join("\n") : "준비해 둔 프로젝트가 없어요.");
});

await server.connect(new StdioServerTransport());
