# 품앗이 MCP · Pumasi MCP

[한국어](#한국어) · [English](#english) · https://pumasi-ai.vercel.app

## 한국어

큰 프로젝트를 여러 사람이 한 조각씩 맡아, 각자 자기 AI로 함께 만들게 해 주는 MCP예요. **프로젝트를 올리는 사람만** 설치하면 돼요. 조각을 맡는 사람은 이 MCP가 필요 없어요. GitHub 계정과 Claude, Codex, Gemini 중 하나만 있으면 돼요.

### 필요한 것
- [Node.js](https://nodejs.org) 20 이상, [Git](https://git-scm.com)
- [GitHub CLI](https://cli.github.com). 설치한 뒤 터미널에서 `gh auth login`을 한 번 해요.

### 설치
Claude Code:
```sh
claude mcp add pumasi -s user -- npx -y github:woghks0524/pumasi-mcp
```
Codex:
```sh
codex mcp add pumasi -- npx -y github:woghks0524/pumasi-mcp
```
Gemini (Antigravity CLI):
```sh
agy mcp add pumasi -- npx -y github:woghks0524/pumasi-mcp
```
새 대화를 열고 "품앗이에 로그인해 줘"라고 말하면 브라우저가 열려요. 번호가 같은지 보고 [연결하기]를 눌러요. MCP를 설치한 그 컴퓨터의 브라우저에서 눌러야 연결돼요. 남이 보낸 연결 주소는 누르지 마세요.

### 쓰는 법
- 이야기하다가 "이거 5~10명이 나눠서 하게 품앗이에 올려 줘"
- 신청이나 제출이 들어오면 "품앗이에 들어온 것 보여 줘"
- 마지막 조각을 승인하면 저절로 하나로 합치고 시험해서, 최종 파일을 내 GitHub와 품앗이 화면에 올리고 메일로 알려 줘요.

### 알아 둘 것
- 올리면 내 GitHub에 **누구나 볼 수 있는 공개 저장소**가 생겨요. 올리기 전에 미리보기를 보여 주고 물어봐요.
- 내 컴퓨터의 GitHub 로그인(`gh`)으로 저장소를 만들고, 제출을 가져와 시험을 돌리고, 승인한 것을 합쳐요. 조각을 맡은 사람은 저장소를 자기 GitHub에 복사해서 만들기 때문에 내 저장소에 직접 쓸 수 없어요.
- 품앗이 로그인 정보와 점검한 계획은 `~/.pumasi`에 저장돼요.
- 다른 사람이 낸 코드는 내 컴퓨터에서 실행하지 않아요. 제출물에 에이전트 설정이나 지시 파일이 끼어 있으면 내 컴퓨터에 두지 않고 승인도 막아요.
- 다 모인 것을 합쳐서 시험하고 묶는 일도 GitHub의 빈 기계에서 하고, 내 에이전트는 결과를 받아 읽고 확인해요.
- 지우기: `claude mcp remove pumasi -s user` 또는 `codex mcp remove pumasi`. 저장된 것까지 지우려면 `~/.pumasi` 폴더도 지워요.

## English

Split a big project into pieces so several people can build it together, each with their own AI. **Only the person posting a project** needs this MCP. People who take a piece don’t need it, just a GitHub account and one of Claude, Codex or Gemini.

### What you need
- [Node.js](https://nodejs.org) 20 or later and [Git](https://git-scm.com)
- [GitHub CLI](https://cli.github.com). After installing it, run `gh auth login` once.

### Install
Claude Code:
```sh
claude mcp add pumasi -s user -- npx -y github:woghks0524/pumasi-mcp
```
Codex:
```sh
codex mcp add pumasi -- npx -y github:woghks0524/pumasi-mcp
```
Gemini (Antigravity CLI):
```sh
agy mcp add pumasi -- npx -y github:woghks0524/pumasi-mcp
```
Open a new chat and say "Log in to Pumasi". Your browser opens. Check that the numbers match and press Connect. Do this in a browser on the same computer where you installed the MCP. Never press Connect on a link someone sent you.

### How to use it
- While chatting: "Post this on Pumasi so 5 to 10 people can share the work."
- When requests or submissions come in: "Show me what came in on Pumasi."
- Once you approve the last piece, it combines and tests everything, puts the final files on your GitHub and the project page, and emails you.

### Good to know
- Posting creates a **public repository** on your GitHub account that anyone can see. You get a preview and a question first.
- It uses the GitHub login on your computer (`gh`) to create the repository, bring in submissions to test them, and merge the work you approve. People who take a piece work in their own copy, so they can never write to your repository.
- Your Pumasi login and checked plans are stored in `~/.pumasi`.
- It never runs other people's code on your computer. If a submission smuggles in agent settings or instruction files, they are never placed on your computer and approval is blocked.
- The combined test and the final bundling also run on GitHub's own machines. Your agent downloads the result and reviews it.
- The tools answer in Korean, and your agent passes it on in your language.
- Remove it with `claude mcp remove pumasi -s user` or `codex mcp remove pumasi`. Delete the `~/.pumasi` folder to remove what it stored.

## 개발 · Development
`npm test`
