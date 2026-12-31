// 품앗이에 올릴 만한 프로젝트 견본 10개. 조각끼리의 약속, 견본, 시험은 폴더마다 실제 파일로 있다.
import { readFileSync } from "node:fs";
import { planSchema } from "../src/core/plan.mjs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8").replace(/^\uFEFF/, "");
const done = (command, ...checks) => [{ check: "정해 둔 확인을 모두 통과한다", command }, ...checks.map((check) => ({ check }))];
const others = "다른 사람이 맡은 파일이나 공통 파일 고치기";
/** shared는 [경로, 쓰임, 빈 껍데기인가]. tools/check.mjs는 여러 견본이 함께 쓴다 */
const plan = (slug, title, summary, kind, [min, max], shared, results, pieces) => planSchema.parse({
  slug, title, summary, kind, people: { min, max }, results: results.map(([name, ...files]) => ({ name, files })),
  shared: shared.map(([path, purpose, placeholder = false]) => ({ path, purpose, placeholder, content: read(path === "tools/check.mjs" ? "_common/check.mjs" : `${slug}/${path}`) })),
  pieces: pieces.map(({ not = [], tokens: [a, b], ...p }) => ({ ...p, notTodo: [others, ...not], tokens: { min: a, max: b } })),
});
const contract = ["common/contract.md", "조각끼리의 약속"], rules = ["common/rules.json", "제목과 글자 수 기준"], check = ["tools/check.mjs", "글의 짜임을 확인하는 프로그램"];
const doc = ["common/contract.md", "common/rules.json"];

const tool = (id, title, ask, todo, tokens) => ({ id, title, ask, files: [`src/${id}.js`], todo: [`약속의 '${title}'에 적힌 함수 만들기`, ...todo], not: ["다른 도구 만들기", "이름을 저장하는 기능 만들기"], uses: ["common/contract.md", "src/common.css"], doneWhen: done(`node tests/${id}.mjs`, "바깥 라이브러리와 인터넷 주소를 쓰지 않는다"), publisherChecks: ["교실 뒤에서도 결과 글자가 읽힌다", "휴대폰 너비에서 옆으로 넘치지 않는다"], tokens });
const page = (id, title, ask, todo) => ({ id, title, ask, files: [`${id === "home" ? "index" : id}.html`], todo, not: ["사진이나 스크립트 넣기", "책방 정보를 새로 지어내기"], uses: ["common/contract.md", "common/shop.json", "common/menu.html", "common/pages.json", "common/style.css"], doneWhen: done(`node tests/page.mjs ${id === "home" ? "index" : id}.html`, "common/shop.json에 없는 정보가 없다"), publisherChecks: ["네 쪽을 이어 눌러 보았을 때 모양이 한 사이트처럼 보인다"], tokens: [18, 32] });
const script = (id, title, ask, sample, todo) => ({ id, title, ask, files: [`scripts/${id}.py`], todo: [`약속의 '${title}'에 적힌 함수 만들기`, ...todo], not: ["설치가 필요한 라이브러리 쓰기", "읽은 파일을 고치기"], uses: ["common/contract.md", "tests/helper.py", ...sample], doneWhen: done(`python3 tests/check_${id}.py`), publisherChecks: ["만들어진 파일을 엑셀이나 인쇄 미리보기에서 열어 본다"], tokens: [18, 32] });
const quiz = (id, title, ask, range) => ({ id, title, ask, files: [`quiz/${id}.json`], todo: [`${range}에서 20문제 쓰기`, "문제마다 까닭을 쓰고, 맞춤법 규칙에 맞는지 한 문제씩 다시 따져 보기"], not: ["다른 갈래의 문제 쓰기", "책이나 시험의 문제 옮기기"], uses: ["common/contract.md", "common/sample.json"], doneWhen: done(`node tools/check-quiz.mjs quiz/${id}.json`, "답이 둘이 될 수 있는 문제가 없다"), publisherChecks: ["국어사전으로 답 다섯 개를 골라 확인한다"], tokens: [20, 40] });
const chapter = (dir, tokens, not) => (id, file, title, ask, ...todo) => ({ id, title, ask, files: [`${dir}/${file}.md`], todo: [`'${title}' 장을 정해진 제목 순서로 쓰기`, ...todo], not, uses: doc, doneWhen: done(`node tools/check.mjs ${dir}/${file}.md`, "약속에서 쓰지 말라고 한 내용이 없다"), publisherChecks: ["처음 읽는 사람 눈으로 읽고 어려운 곳이 없는지 본다"], tokens });
const guide = chapter("docs", [18, 32], ["다른 장에서 다루는 내용 자세히 쓰기"]), lesson = chapter("chapters", [20, 38], ["다른 장에서 다루는 내용 다시 설명하기", "제품 이름이나 요금 쓰기"]);
const letter = (id, title) => ({ id: `letter-${id}`, title: `${title}로 옮기기`, ask: `가정통신문 세 편을 ${title}로`, files: [`letters/${id}.md`], todo: [`세 편을 ${title}로 옮기기`, "옮긴 글을 다시 한국어로 풀어 보며 뜻이 달라진 곳 고치기"], not: ["원문에 없는 설명 더하기"], uses: ["common/source.md", "common/contract.md", "common/glossary.md", "common/keep.json"], doneWhen: done(`node tools/check-letter.mjs letters/${id}.md`, "제출 기록에 까다로웠던 곳을 적었다"), publisherChecks: [`${title}를 아는 분이 읽고 어색한 곳을 짚어 준다`], tokens: [18, 32] });
const part = (id, title, ask, ...todo) => ({ id, title, ask, files: [`report/${id}.json`, `report/${id}.md`], todo: [...todo, "센 숫자를 바탕으로 보고서 한 쪽 쓰기"], not: ["다른 질문 분석하기", "자료에 없는 까닭 단정하기"], uses: [...doc, "data/survey.csv"], doneWhen: [{ check: "숫자가 자료와 같다", command: `node tools/check-numbers.mjs report/${id}.json` }, { check: "보고서의 짜임이 기준에 맞는다", command: `node tools/check.mjs report/${id}.md` }, { check: "보고서의 숫자가 숫자 파일과 같다" }], publisherChecks: ["원인을 단정하는 문장이 없는지 읽어 본다"], tokens: [20, 38] });
const story = (id, season, title, ask, seed) => ({ id, title, ask, files: [`stories/${id}.md`, `art/${id}.svg`], todo: [`${season} 이야기 쓰기. 실마리: ${seed}`, "이야기에서 가장 마음에 남는 장면을 그림 한 장으로 그리기"], not: ["마을의 약속 바꾸기", "다른 편의 사건 말하기"], uses: doc, doneWhen: [{ check: "이야기의 짜임이 기준에 맞는다", command: `node tools/check.mjs stories/${id}.md` }, { check: "그림이 기준에 맞는다", command: `node tools/check-art.mjs art/${id}.svg` }, { check: "하늬와 두루가 스스로 문제를 푼다" }], publisherChecks: ["다섯 편을 이어 읽었을 때 인물의 말과 행동이 한 사람 같다", "그림이 이야기 장면과 맞는다"], tokens: [25, 48] });

const T = ["pick", "groups", "score", "seats"], P = ["index", "books", "events", "visit"], S = ["attendance", "merge", "nametag", "tally"];
export const plans = [
  plan("classroom-tools", "교실 도구 상자", "발표자 뽑기, 모둠 나누기처럼 교실에서 자주 쓰는 도구를 한곳에 모아요.", "code", [3, 5],
    [contract, ["package.json", "시험에 쓰는 도구"], ["index.html", "앱을 여는 화면"], ["src/main.js", "네 도구를 잇는 코드"], ["src/common.css", "함께 쓰는 모양"], ["tests/screen.mjs", "네 시험이 함께 쓰는 부분"], ...T.flatMap((t) => [[`src/${t}.js`, "빈 껍데기", true], [`tests/${t}.mjs`, "자동 시험"]])],
    [["교실 도구 웹앱", "index.html", "src/main.js", "src/common.css", ...T.map((t) => `src/${t}.js`)]],
    [tool("pick", "발표자 뽑기", "한 번 뽑힌 사람은 다시 안 나오는 뽑기", ["뽑힌 이름을 크게 보여 주고 남은 사람 수 알려 주기"], [18, 35]), tool("groups", "모둠 나누기", "몇 명씩 할지 고르면 고르게 나누기", ["한 모둠의 사람 수를 2~6명에서 고르게 하기"], [18, 35]), tool("score", "점수판", "모둠 점수를 더하고 되돌리는 점수판", ["모둠마다 더하기와 빼기 버튼, 전체 되돌리기 버튼 만들기"], [18, 35]), tool("seats", "자리 바꾸기", "정해 둔 자리는 지키며 자리 섞기", ["한 줄에 몇 칸인지 고르게 하고, 이름을 누르면 그 자리를 붙잡아 두기"], [20, 40])]),
  plan("bookshop-site", "동네 책방 홈페이지", "작은 책방을 소개하는 네 쪽짜리 홈페이지를 만들어요.", "code", [3, 5],
    [contract, ["common/shop.json", "책방 정보"], ["common/menu.html", "모든 쪽의 메뉴"], ["common/pages.json", "쪽마다 있어야 할 것"], ["common/style.css", "함께 쓰는 모양"], ["tests/page.mjs", "쪽을 확인하는 시험"], ...P.map((p) => [`${p}.html`, "빈 껍데기", true])],
    [["책방 홈페이지", "common/style.css", ...P.map((p) => `${p}.html`)]],
    [page("home", "첫 화면", "책방의 첫인상과 여는 시간", ["책방을 한눈에 알 수 있는 소개, 여는 시간, 추천 책 두 권 쓰기"]), page("books", "책 소개", "책 여섯 권을 갈래별로 소개", ["그림책, 여행, 이야기로 나누어 책 여섯 권 소개하기"]), page("events", "모임", "책방에서 여는 모임 세 가지", ["모임 세 가지의 때, 사람 수, 돈 알려 주기", "전화로 신청하는 방법 쓰기"]), page("visit", "오시는 길", "찾아오는 방법과 자주 묻는 것", ["주소와 오는 방법 세 가지 쓰기", "공통 정보로 답할 수 있는 자주 묻는 것 세 가지 쓰기"])]),
  plan("office-scripts", "반복 업무 줄이는 스크립트", "출석, 명단, 이름표, 설문처럼 손이 많이 가는 엑셀 일을 대신해요.", "code", [3, 5],
    [contract, ["tests/helper.py", "네 시험이 함께 쓰는 부분"], ["sample/attendance.csv", "출석 견본"], ["sample/old.csv", "옛 명단 견본"], ["sample/new.csv", "새 명단 견본"], ["sample/survey.csv", "설문 견본"], ...S.flatMap((s) => [[`scripts/${s}.py`, "빈 껍데기", true], [`tests/check_${s}.py`, "자동 시험"]])],
    [["업무 스크립트 네 개", ...S.map((s) => `scripts/${s}.py`)]],
    [script("attendance", "출석 모으기", "날마다 적은 출석을 사람별로 모으기", ["sample/attendance.csv"], ["횟수를 모아 새 CSV로 쓰기"]), script("merge", "명단 합치기", "옛 명단과 새 명단을 하나로", ["sample/old.csv", "sample/new.csv"], ["두 명단을 합쳐 새 CSV로 쓰기"]), script("nametag", "이름표 만들기", "명단으로 인쇄할 이름표 만들기", ["sample/old.csv"], ["A4 한 장에 이름표 열 개가 들어가게 꾸미기"]), script("tally", "설문 세기", "설문 답을 세어 백분율까지", ["sample/survey.csv"], ["질문마다 세어 새 CSV로 쓰기"])]),
  plan("spelling-quiz", "맞춤법 문제 은행", "초등 5~6학년이 풀 맞춤법 문제 100개와 풀이를 모아요.", "document", [4, 6],
    [contract, ["common/sample.json", "문제 견본"], ["tools/check-quiz.mjs", "문제 모양을 확인하는 프로그램"]],
    [["맞춤법 문제 100개", ...["doe", "spacing", "final", "similar", "sound"].map((q) => `quiz/${q}.json`)]],
    [quiz("doe", "되와 돼, 안과 않", "가장 많이 틀리는 두 가지", "'되/돼'와 '안/않'"), quiz("spacing", "띄어쓰기", "붙일까 띄울까", "띄어쓰기(의존 명사, 조사, 단위)"), quiz("final", "받침", "낫다, 낮다, 낳다처럼 받침 고르기", "받침이 헷갈리는 낱말"), quiz("similar", "비슷한 낱말", "가르치다와 가리키다 구별하기", "모양이나 소리가 비슷해 바꿔 쓰는 낱말"), quiz("sound", "소리와 다른 글자", "소리 나는 대로 쓰면 틀리는 말", "소리와 적는 법이 다른 낱말")]),
  plan("school-start-guide", "초등 입학 준비 책자", "처음 학교에 가는 아이의 보호자를 위한 다섯 장짜리 안내 책자예요.", "document", [4, 6],
    [contract, rules, check], [["입학 준비 책자", ...["01-before", "02-things", "03-day", "04-meal", "05-friends"].map((d) => `docs/${d}.md`)]],
    [guide("before", "01-before", "입학 전 한 달", "잠, 밥, 옷 입기처럼 미리 익힐 것", "생활 습관을 주마다 하나씩 준비하게 하기"), guide("things", "02-things", "준비물 챙기기", "무엇을 사고 무엇을 기다릴지", "미리 살 것과 학교 안내를 기다릴 것 나누기"), guide("day", "03-day", "학교의 하루", "등교부터 집에 올 때까지", "하루의 흐름을 아이 눈높이로 보여 주기"), guide("meal", "04-meal", "급식과 화장실", "아이가 가장 걱정하는 두 가지", "도움을 부탁하는 말을 연습하게 하기"), guide("friends", "05-friends", "친구와 마음", "학교 가기 싫다고 할 때는", "보호자가 할 수 있는 말의 예 들기")]),
  plan("ai-first-steps", "선생님을 위한 AI 첫걸음", "생성형 AI를 처음 쓰는 교사를 위한 두 시간 연수 교재예요.", "document", [5, 8],
    [contract, rules, check], [["연수 교재 여섯 장", ...["01-what", "02-ask", "03-lesson", "04-writing", "05-check", "06-students"].map((d) => `chapters/${d}.md`)]],
    [lesson("what", "01-what", "무엇을 잘하고 못하나", "AI에게 맡길 일과 맡기지 않을 일", "잘하는 일과 못하는 일을 학교 일로 예 들기"), lesson("ask", "02-ask", "잘 물어보는 법", "원하는 답이 나오게 부탁하기", "같은 부탁을 고쳐 가는 보기 하나 만들기"), lesson("lesson", "03-lesson", "수업 자료 만들기", "활동지와 질문을 함께 만들기", "한 차시 활동지를 만드는 과정 보여 주기"), lesson("writing", "04-writing", "문서와 가정통신문 쓰기", "초안을 받고 내 말로 고치기", "가짜 정보로 안내문 초안을 만들고 고치는 과정 보여 주기"), lesson("check", "05-check", "틀린 답 알아보기", "그럴듯한 거짓을 걸러 내기", "확인하는 차례를 점검표로 만들기"), lesson("students", "06-students", "학생과 함께 쓸 때", "생각을 대신하지 않게 쓰는 법", "학생이 먼저 생각하고 AI는 나중에 쓰는 수업 흐름 만들기")]),
  plan("letter-translation", "가정통신문 다섯 언어로", "한국어가 서툰 보호자를 위해 가정통신문 세 편을 다섯 언어로 옮겨요.", "document", [4, 6],
    [["common/source.md", "한국어 원문"], contract, ["common/glossary.md", "낱말 뜻"], ["common/keep.json", "그대로 둘 날짜와 숫자"], ["tools/check-letter.mjs", "원문과 짜임을 견주는 프로그램"]],
    [["다섯 언어 가정통신문", ...["en", "zh", "vi", "ja", "ru"].map((l) => `letters/${l}.md`)]], [letter("en", "영어"), letter("zh", "중국어"), letter("vi", "베트남어"), letter("ja", "일본어"), letter("ru", "러시아어")]),
  plan("lunch-survey", "급식 설문 분석", "학생 120명의 급식 설문을 나누어 분석하고 보고서로 묶어요. 연습용 가짜 자료예요.", "research", [4, 6],
    [contract, rules, ["data/survey.csv", "설문 자료(가짜)"], check, ["tools/check-numbers.mjs", "숫자를 다시 세어 견주는 프로그램"]],
    [["급식 설문 보고서", "report/summary.md", ...["satisfaction", "reasons", "menus", "grades"].flatMap((r) => [`report/${r}.json`, `report/${r}.md`])]],
    [part("satisfaction", "만족도", "얼마나 만족하는지", "만족도의 평균과 점수별 사람 수 세기"), part("reasons", "남기는 까닭", "왜 남기는지", "까닭마다 사람 수와 백분율 세기"), part("menus", "먹고 싶은 음식", "더 자주 먹고 싶은 것", "음식마다 사람 수를 세고 빈칸은 따로 두기"), part("grades", "학년별 차이", "3학년과 6학년은 다를까", "학년마다 평균과 가장 많은 까닭 구하기"),
      { id: "summary", title: "한 장 요약", ask: "네 보고서를 묶어 학교에 제안하기", files: ["report/summary.md"], todo: ["네 보고서에서 가장 중요한 세 가지 고르기", "숫자를 근거로 제안 두세 가지 쓰기"], not: ["새로 분석하기"], uses: [...doc, ...["satisfaction", "reasons", "menus", "grades"].flatMap((r) => [`report/${r}.json`, `report/${r}.md`])], needs: ["satisfaction", "reasons", "menus", "grades"], doneWhen: done("node tools/check.mjs report/summary.md", "모든 숫자가 네 숫자 파일에 있다"), publisherChecks: ["제안이 학교에서 해 볼 수 있는 일인지 본다"], tokens: [18, 32] }]),
  plan("eco-boardgame", "환경 보드게임 '초록 마을'", "교실에서 인쇄해 바로 할 수 있는 30분짜리 환경 보드게임을 만들어요.", "other", [3, 5],
    [contract, rules, check, ["tools/check-cards.mjs", "카드를 확인하는 프로그램"], ["tools/check-board.mjs", "게임판을 확인하는 프로그램"]],
    [["게임판", "board.svg"], ["카드", "cards/events.json", "cards/quiz.json"], ["설명서", "rulebook.md"]],
    [{ id: "board", title: "게임판", ask: "30칸짜리 가로 A4 게임판 그리기", files: ["board.svg"], todo: ["칸마다 `<g data-step=\"번호\" data-kind=\"plain, event, quiz 가운데 하나\">`로 그리기", "1칸에서 30칸까지 길이 이어져 보이게 그리기"], not: ["칸의 수나 종류 바꾸기"], uses: ["common/contract.md"], doneWhen: done("node tools/check-board.mjs board.svg"), publisherChecks: ["A4로 인쇄해 말을 올려 본다", "칸 번호가 읽히고 길이 헷갈리지 않는다"], tokens: [22, 42] },
      { id: "events", title: "사건 카드", ask: "마을에서 생기는 일 24장", files: ["cards/events.json"], todo: ["좋은 일 12장과 아쉬운 일 12장 쓰기"], not: ["퀴즈 만들기", "규칙 바꾸기"], uses: ["common/contract.md"], doneWhen: done("node tools/check-cards.mjs cards/events.json", "겁주거나 탓하는 말이 없다"), publisherChecks: ["아이들이 읽고 웃을 만한지 본다"], tokens: [18, 32] },
      { id: "quiz", title: "퀴즈 카드", ask: "환경 퀴즈 24장", files: ["cards/quiz.json"], todo: ["교실과 집에서 할 수 있는 일로 퀴즈 24장 쓰기", "답이 둘이 될 수 있는지 한 장씩 따져 보기"], not: ["숫자가 들어간 사실 묻기"], uses: ["common/contract.md"], doneWhen: done("node tools/check-cards.mjs cards/quiz.json", "맞는 답이 하나뿐이다"), publisherChecks: ["답이 맞는지 다섯 장을 골라 확인한다"], tokens: [18, 35] },
      { id: "rulebook", title: "놀이 설명서", ask: "처음 하는 아이도 알 수 있는 설명서", files: ["rulebook.md"], todo: ["약속의 규칙을 아이가 읽을 말로 풀어 쓰기", "헷갈리기 쉬운 때 다섯 가지 답해 주기"], not: ["약속에 없는 규칙 더하기"], uses: doc, doneWhen: done("node tools/check.mjs rulebook.md", "약속의 규칙이 모두 들어 있다"), publisherChecks: ["설명서만 읽은 아이들이 스스로 해 보게 한다"], tokens: [18, 32] }]),
  plan("village-stories", "솔바람 마을 동화집", "같은 마을에서 벌어지는 이야기 다섯 편을 그림과 함께 써요.", "other", [4, 6],
    [contract, rules, check, ["tools/check-art.mjs", "그림을 확인하는 프로그램"]],
    [["동화 다섯 편과 그림", ...["spring", "summer", "autumn", "winter", "again"].flatMap((s) => [`stories/${s}.md`, `art/${s}.svg`])]],
    [story("spring", "봄", "사라진 도서 버스", "늘 오던 버스가 오지 않은 날", "수요일마다 오던 도서 버스가 오지 않는다"), story("summer", "여름", "등대의 고장 난 불빛", "깜빡이는 등대의 수수께끼", "등대 불빛이 밤마다 다르게 깜빡인다"), story("autumn", "가을", "빵집의 비밀 손님", "아침마다 빵 하나가 없어진다", "빵집에서 아침마다 빵이 하나씩 없어지고 동전이 놓여 있다"), story("winter", "겨울", "눈 속의 발자국", "첫눈에 찍힌 낯선 발자국", "첫눈 온 아침, 언덕에서 뚝 끊긴 발자국을 찾는다"), story("again", "다시 봄", "소나무 아래 편지", "오래된 편지의 주인 찾기", "소나무 아래에서 받는 이가 지워진 오래된 편지가 나온다")]),
];
