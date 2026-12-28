import { z } from "zod";

const text = (d) => z.string().trim().min(1).describe(d);
const path = z.string().trim().min(1).describe("저장소 안의 상대 경로. 영어 이름");

export const planShape = {
  slug: z.string().regex(/^[a-z][a-z0-9-]{2,40}$/).describe("영어 소문자 프로젝트 이름. 예: classroom-timer"),
  lang: z.enum(["ko", "en"]).default("ko").describe("게시자와 이야기하는 언어. 영어면 en. 계획의 글도 이 언어로 쓴다. 저장소 안내와 조각 안내서가 이 언어로 나온다"),
  title: text("프로젝트 이름"),
  summary: z.string().trim().min(1).max(160).describe("참여자가 볼 한 줄 소개. 무엇을 만드는지만 대강. 한국어 100자, 영어 160자까지"),
  kind: z.enum(["code", "document", "research", "other"]),
  people: z.object({ min: z.number().int().min(1), max: z.number().int().max(50) }).describe("게시자가 정한 인원. 조각 수가 이 안에 들어야 한다"),
  results: z.array(z.object({ name: text("최종 결과물"), files: z.array(path).min(1) })).min(1).describe("다 끝나면 손에 남는 것 전부. 조각보다 먼저 정한다"),
  finish: z.object({
    test: z.string().trim().min(1).optional().describe("조각을 모두 합친 것을 확인하는 시험 명령. 예: npm run test:all"),
    build: z.string().trim().min(1).optional().describe("흩어진 파일을 최종 파일로 묶는 명령. 예: node tools/build.mjs"),
    files: z.array(path).default([]).describe("build가 새로 만드는 파일. 예: final/book.html"),
  }).optional().describe("모든 조각이 끝나면 GitHub의 빈 기계에서 저절로 돌릴 것. 명령에 쓰는 파일은 shared에 둔다"),
  shared: z.array(z.object({
    path, purpose: text("무엇을 위한 파일인지"), content: text("파일 내용 전체"),
    placeholder: z.boolean().default(false).describe("조각 하나가 나중에 채울 빈 껍데기면 true"),
  })).describe("게시자 쪽이 먼저 만들어 두는 파일: 조각끼리의 약속, 양식, 견본, 잇는 코드, 자동 시험"),
  pieces: z.array(z.object({
    id: z.string().regex(/^[a-z][a-z0-9-]{1,30}$/),
    title: text("조각 이름"),
    ask: z.string().trim().min(1).max(80).describe("참여자가 볼 짧은 설명. 한국어 40자, 영어 80자까지"),
    files: z.array(path).min(1).describe("이 조각만 만들거나 채우는 파일"),
    todo: z.array(text("할 일")).min(1),
    notTodo: z.array(text("하지 않는 일")).min(1),
    uses: z.array(path).describe("읽고 시작할 파일. shared 또는 needs에 적은 조각의 파일"),
    doneWhen: z.array(z.object({
      check: text("끝나는 기준. 누가 봐도 같은 판단이 나오게"),
      command: z.string().trim().optional().describe("자동 시험이 있으면 명령. 예: npm run test:timer"),
    })).min(1).describe("참여자의 에이전트가 클라우드 작업 공간에서 스스로 확인할 수 있는 것만"),
    publisherChecks: z.array(text("화면, 소리처럼 게시자 쪽이 직접 봐야 하는 것")).default([]),
    needs: z.array(z.string()).default([]).describe("먼저 끝나야 하는 조각 id"),
    restOf: z.string().optional().describe("승인할 때 남은 일로 다시 올린 조각이면 원래 조각 id. 처음 나눌 때는 쓰지 않는다"),
    tokens: z.object({ min: z.number().int().positive(), max: z.number().int().positive() }).describe("예상 토큰. 만 단위. 35는 35만"),
  })).min(1),
};
export const planSchema = z.object(planShape);
