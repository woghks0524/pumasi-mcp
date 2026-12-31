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
- 누가 신청하면 품앗이에서 [받기]를 눌러요.
- 제출이 들어오면 내 AI가 뒤에서 읽고, 이상이 없으면 알아서 승인해요. 걱정되는 것이 있을 때만 나에게 알려요. 궁금하면 "품앗이에 들어온 것 보여 줘"라고 해요.
- 마지막 조각을 승인하면 저절로 하나로 합치고 시험해서, 최종 파일을 내 GitHub와 품앗이 화면에 올리고 메일로 알려 줘요.

### 알아 둘 것
- 올리면 내 GitHub에 **누구나 볼 수 있는 공개 저장소**가 생겨요. 올리기 전에 미리보기를 보여 주고 물어봐요.
- 내 컴퓨터의 GitHub 로그인(`gh`)으로 저장소를 만들고, 제출을 가져와 시험을 돌리고, 승인한 것을 합쳐요. 조각을 맡은 사람은 저장소를 자기 GitHub에 복사해서 만들기 때문에 내 저장소에 직접 쓸 수 없어요.
- 알아서 확인하는 일은 Claude Code나 Codex가 켜져 있는 동안 해요. 10~30분마다 들어온 것이 있는지 보고, 제출을 읽을 때 내 Claude나 Codex 사용량을 조금 써요. 읽는 AI는 도구를 쓸 수 없고, 인터넷에 연결하는 코드처럼 조심할 것이 있으면 승인하지 않고 나에게 물어요. 먼저 물어보게 하려면 품앗이의 '내 작업' 맨 아래에서 바꿔요.
- 컴퓨터가 꺼져 있을 때는 휴대폰에서 품앗이를 열어 직접 보고 [승인하기]를 누를 수 있어요. 프로젝트 화면의 [GitHub에서 허락하기]를 한 번 눌러 두어야 해요. 그러면 이 MCP가 원본 보호 규칙에 품앗이 앱을 더해서, 앱이 내가 승인한 제출서를 합칠 수 있게 해요. 원본에 바로 쓰는 것은 계속 막혀요.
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
- When someone asks to take a piece, press Accept on Pumasi.
- When a submission comes in, your AI reads it in the background and approves it if everything looks fine. You only hear about it when something is worrying. Ask "Show me what came in on Pumasi" any time.
- Once you approve the last piece, it combines and tests everything, puts the final files on your GitHub and the project page, and emails you.

### Good to know
- Posting creates a **public repository** on your GitHub account that anyone can see. You get a preview and a question first.
- It uses the GitHub login on your computer (`gh`) to create the repository, bring in submissions to test them, and merge the work you approve. People who take a piece work in their own copy, so they can never write to your repository.
- The background check runs while Claude Code or Codex is open. It looks every 10 to 30 minutes and uses a little of your own Claude or Codex quota to read each submission. That reader has no tools, and anything risky, such as code that connects to the internet, is never approved without you. To be asked first every time, change it at the bottom of My work on Pumasi.
- When your computer is off, you can open Pumasi on your phone, look at the submission yourself and approve it. Press Allow on GitHub on the project page once first. This MCP then adds the Pumasi app to the repository's protection rule, so the app can merge the submissions you approve. Direct writes to the original stay blocked.
- Your Pumasi login and checked plans are stored in `~/.pumasi`.
- It never runs other people's code on your computer. If a submission smuggles in agent settings or instruction files, they are never placed on your computer and approval is blocked.
- The combined test and the final bundling also run on GitHub's own machines. Your agent downloads the result and reviews it.
- The tools answer in Korean, and your agent passes it on in your language.
- Remove it with `claude mcp remove pumasi -s user` or `codex mcp remove pumasi`. Delete the `~/.pumasi` folder to remove what it stored.

## 개발 · Development
`npm test`
