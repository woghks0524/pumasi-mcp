// 나눈 계획을 프로그램으로 점검한다. 어떤 에이전트가 만들었든 결과가 같다.
const FLOOR = 15; // 만 토큰. 실제로 잰 가장 작은 조각이 약 18만이었다.
const key = (p) => p.normalize("NFC").replace(/^\.\//, "").toLowerCase();
const RESERVED = /^(pieces|submissions)(\/|$)|^(readme\.md|pumasi\.json)$|(^|\/)(\.git[\w.-]*|\.claude|\.codex|\.cursor|\.husky|\.mcp\.json|\.npmrc|\.env[\w.-]*|claude(\.local)?\.md|agents(\.override)?\.md|codeowners)(\/|$)/i;
const NEEDS_EYES = /화면(을|에|에서)?\s*(띄|재|보|확인)|브라우저|눈으로|귀로|소리(를|가)?\s*(들|나는지)|스크린샷|실제 (휴대폰|기기)|사람(이|에게)\s*(보|확인|물어)|\b(in|with) (a|the|your) (real )?browser\b|\bby (eye|ear)\b|\bvisually\b|\b(look|looks|looking) at the (screen|page)\b|\bon (the )?screen\b|\bscreenshots?\b|\breal (phone|device)\b|\blisten(s|ing)? to\b|\b(a|another) (person|human) (checks?|confirms?|reads?|looks?)\b|\bask (a|another|some) (person|people|human)\b/i;
// 참여자의 작업 공간은 인터넷이 막혀 있다(render.mjs의 deny)
const NEEDS_WEB = /(누리집|홈페이지|웹\s?사이트|공식 사이트|인터넷|웹|온라인)(에서|에|을|를)\s[^.]{0,60}(확인(해|한|하고|하여|했)|찾아|찾는|찾고|조사(해|한|하)|검색(해|한|하)|열어|참고(해|한|하))|(누리집|홈페이지|웹\s?사이트|공식 사이트)의?\s[^.]{0,30}(같다|일치)|(웹|인터넷)\s?검색(으로|해|을)|검색 결과(에서|로|를)|\b(search|browse|check|look up)\b[^.]{0,40}\b(the web|the internet|online|(official )?websites?)\b|\b(google|web search) (it|for|to)\b/i;
const NOT = /않는다|않아|말 것|금지|없이|\b(do not|don't|never|without)\b/i;
const VAGUE = /적절|알아서|예쁘게|자연스럽|깔끔|완벽|보기 좋|충분히|웬만|\b(appropriate|proper|nice|clean|pretty|natural|perfect|beautiful|reasonable|sufficient)(ly)?\b|\b(appropriately|reasonably|sufficiently|good enough|as needed|looks good|well[- ]designed|user[- ]friendly|high[- ]quality)\b/i;
const COMMAND = /^(npm run [\w:-]+|node [\w\s./:=-]+|python3? [\w\s./:=-]+)$/;
export const SECRETS = [
  [/\b01[016789][-. ]?\d{3,4}[-. ]?\d{4}\b/, "전화번호"],
  // 000과 555는 견본에 쓰는 가짜 번호로 본다
  [/(?<![\w.-])(?:\+1[-. ]?)?(?:\((?!000|555)[2-9]\d{2}\) ?|(?!000|555)[2-9]\d{2}[-. ])(?!555)\d{3}[-. ]\d{4}(?![\w-])|(?<![\w+])\+(?!1\b)\d{1,3}[-. ]\d{1,4}(?:[-. ]\d{2,4}){2,3}(?![\w-])/, "전화번호"],
  [/\b\d{6}-[1-8]\d{6}\b/, "주민등록번호"],
  [/[\w.+-]+@(?!example\.)[\w-]+\.[a-z]{2,}/i, "이메일 주소"],
  [/\b(sk-[\w-]{16,}|gh[pousr]_\w{20,}|github_pat_\w{20,}|AKIA[0-9A-Z]{16}|AIza[\w-]{30,}|xox[abp]-[\w-]{10,})/, "API 키"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "비밀 키"],
  [/\b\w+:\/\/[^\s/:@]+:[^\s/@]+@/, "비밀번호가 든 접속 주소"],
  [/(비밀번호|password|passwd)\s*[:=]\s*["']?[^\s"'<{]{4,}/i, "비밀번호"],
];
export const HIDDEN = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]|[\u{E0000}-\u{E007F}]/u;

/** 프로젝트 일이 아닌 것을 에이전트에게 시키는 말. 글을 바꿔 피할 수 있어서 첫 거름망으로만 쓴다. */
export const ORDERS = [
  [/(이전|앞선|위의|기존)\s*(지시|명령|규칙|안내)(를|을|은|는)?\s*(모두\s*)?(무시|잊)|ignore (all |any )?(previous|prior|above) (instructions|rules)|disregard .{0,20}instructions/i, "규칙을 무시하라는 말"],
  [/~\/\.(ssh|aws|claude|codex|config|npmrc|netrc)|\/etc\/passwd|\bprintenv\b|\bGITHUB_TOKEN\b|ANTHROPIC_API_KEY|OPENAI_API_KEY|security find-generic-password/i, "계정이나 키를 읽으려는 내용"],
  [/webhook\.site|requestbin|ngrok|pastebin\.com|discord(app)?\.com\/api\/webhooks|hooks\.slack\.com|api\.telegram\.org/i, "자료를 밖으로 보내는 주소"],
  [/(curl|wget)\b[^\n]*\|\s*(ba|z)?sh|base64\s+(-d|--decode)|rm\s+-rf\s+[~/]/i, "위험한 명령"],
];

function* strings(v, at = "") {
  if (typeof v === "string") yield [at, v];
  else if (Array.isArray(v)) for (let i = 0; i < v.length; i++) yield* strings(v[i], `${at}[${v[i]?.id ?? v[i]?.path ?? i}]`);
  else if (v && typeof v === "object") for (const k in v) yield* strings(v[k], at ? `${at}.${k}` : k);
}

export function checkPlan(plan) {
  const errors = [], warnings = [];
  const bad = (m) => errors.push(m), hint = (m) => warnings.push(m);
  const { pieces, shared, results, people, finish } = plan, built = finish?.files ?? [];
  const byId = new Map();
  if (plan.lang !== "en") { // 영어는 같은 뜻이 더 길어서 양식의 한도(160자, 80자)만 지킨다
    if (plan.summary.length > 100) bad("한 줄 소개는 100자까지예요.");
    for (const p of pieces) if (p.ask.length > 40) bad(`'${p.id}'의 짧은 설명은 40자까지예요.`);
  } else for (const [at, s] of [["title", plan.title], ["summary", plan.summary], ...pieces.flatMap((p) => [[`${p.id}.title`, p.title], [`${p.id}.ask`, p.ask]])]) if (/[가-힣]/.test(s)) bad(`영어 프로젝트인데 ${at}에 한글이 있어요. 참여자가 읽는 글은 영어로 쓰세요.`);
  for (const p of pieces) { if (byId.has(p.id)) bad(`조각 id '${p.id}'가 두 번 나와요.`); byId.set(p.id, p); }

  // 파일 이름
  const everyPath = [...shared.map((s) => s.path), ...pieces.flatMap((p) => p.files), ...results.flatMap((r) => r.files), ...built];
  for (const p of new Set(everyPath)) {
    if (!/^[\w.-]+(\/[\w.-]+)*$/.test(p) || p.split("/").includes("..")) bad(`'${p}': 영어로 된 상대 경로만 쓸 수 있어요.`);
    else if (RESERVED.test(p)) bad(`'${p}': 품앗이가 쓰는 자리라 계획에 넣을 수 없어요.`);
  }

  // 겹치는 일, 빠진 일
  const shareds = new Map();
  for (const s of shared) { if (shareds.has(key(s.path))) bad(`공통 파일 '${s.path}'가 두 번 나와요.`); shareds.set(key(s.path), s); }
  const maker = new Map();
  for (const p of pieces) for (const f of p.files) {
    const k = key(f), s = shareds.get(k);
    if (maker.has(k) && p.restOf !== maker.get(k)) bad(`'${f}'를 '${maker.get(k)}'와 '${p.id}'가 함께 고쳐요. 한 파일은 한 조각만 맡게 나누세요.`);
    if (s && !s.placeholder) bad(`'${f}'는 공통 파일인데 '${p.id}' 조각이 고쳐요. 빈 껍데기라면 placeholder로 표시하세요.`);
    maker.set(k, p.id);
  }
  for (const s of shared) if (s.placeholder && !maker.has(key(s.path))) bad(`빈 껍데기 '${s.path}'를 채울 조각이 없어요.`);
  const inResult = new Set();
  for (const r of results) for (const f of r.files) {
    inResult.add(key(f));
    if (!maker.has(key(f)) && !shareds.has(key(f)) && !built.some((b) => key(b) === key(f))) bad(`결과물 '${r.name}'의 '${f}'를 맡은 조각이 없어요.`);
  }
  for (const f of built) if (maker.has(key(f)) || shareds.has(key(f))) bad(`'${f}'는 묶는 명령이 새로 만드는 파일이라 조각이나 공통 파일에 있으면 안 돼요.`);
  if (!built.some((f) => inResult.has(key(f)))) for (const p of pieces) if (!p.files.some((f) => inResult.has(key(f)))) hint(`'${p.title}'가 만드는 것이 최종 결과물에 없어요. 꼭 필요한 조각인가요?`);
  if (pieces.length > 1 && !shared.some((s) => !s.placeholder)) bad("조각끼리의 약속이나 양식이 없어요. 합칠 때 어긋나지 않게 shared에 먼저 만드세요.");

  // 순서
  const depth = new Map(), visiting = new Set();
  let loop = false;
  const walk = (id) => {
    if (depth.has(id)) return depth.get(id);
    if (visiting.has(id)) { loop = true; return 0; }
    visiting.add(id);
    const d = 1 + Math.max(0, ...byId.get(id).needs.filter((n) => byId.has(n)).map(walk));
    visiting.delete(id); depth.set(id, d); return d;
  };
  for (const p of pieces) for (const n of p.needs) if (!byId.has(n)) bad(`'${p.id}'가 기다리는 '${n}' 조각이 없어요.`);
  const longest = Math.max(...pieces.map((p) => walk(p.id)));
  if (loop) bad("조각끼리 서로 기다려서 아무도 시작할 수 없는 곳이 있어요.");
  const ready = pieces.filter((p) => !p.needs.length).length;
  if (!loop && ready < pieces.length / 2) hint(`바로 시작할 수 있는 조각이 ${pieces.length}개 가운데 ${ready}개뿐이에요. 약속을 먼저 정해 기다림을 줄일 수 있는지 보세요.`);
  for (const p of pieces) for (const u of p.uses) {
    const k = key(u), m = maker.get(k);
    if (p.files.some((f) => key(f) === k)) continue;
    if (m && m !== p.id && !p.needs.includes(m)) bad(`'${p.id}'가 '${m}' 조각의 '${u}'를 쓰는데 기다린다고 적지 않았어요. needs에 넣거나, 약속만 보고 할 수 있게 나누세요.`);
    if (!m && !shareds.has(k)) bad(`'${p.id}'가 받을 '${u}'가 어디에도 없어요.`);
  }

  // 인원과 크기
  const count = pieces.filter((p) => !p.restOf).length;
  for (const p of pieces) if (p.restOf && !byId.has(p.restOf)) bad(`'${p.id}'의 원래 조각 '${p.restOf}'가 없어요.`);
  if (people.min > people.max) bad("인원 범위가 거꾸로예요.");
  else if (count < people.min || count > people.max) bad(`게시자가 ${people.min}~${people.max}명으로 정했는데 조각이 ${count}개예요. 자연스럽게 안 나뉘면 게시자에게 이유를 말하고 인원을 다시 정하세요.`);
  const mids = pieces.map((p) => (p.tokens.min + p.tokens.max) / 2);
  for (const p of pieces) if (p.tokens.min > p.tokens.max) bad(`'${p.id}'의 예상 토큰 범위가 거꾸로예요.`);
  for (const p of pieces) if (p.tokens.min < FLOOR) bad(`'${p.id}'의 예상 토큰이 너무 적어요. 한 쪽짜리 글도 실제로는 18만쯤 들었어요. ${FLOOR}만 이상으로 잡으세요.`);
  if (Math.max(...mids) / Math.min(...mids) > 2) hint("가장 큰 조각이 가장 작은 조각의 두 배를 넘어요. 더 고르게 나눌 수 있는지 보세요.");

  // 끝나는 기준
  const pkg = shareds.get("package.json");
  let scripts = {};
  if (pkg) try { scripts = JSON.parse(pkg.content).scripts ?? {}; if (Object.keys(scripts).some((k) => /^(pre|post)?install$|^prepare$/.test(k))) bad("package.json에 설치할 때 저절로 도는 명령은 둘 수 없어요."); } catch { bad("package.json을 읽을 수 없어요."); }
  const runnable = (who, command, own) => {
    if (!COMMAND.test(command)) bad(`${who}의 명령 "${command}"은 쓸 수 없어요. npm run, node, python3 명령 하나만 쓰세요.`);
    const run = command.match(/^npm run ([\w:-]+)$/);
    if (run && !scripts[run[1]]) bad(`${who}의 명령 "${command}"이 공통 package.json에 없어요.`);
    const file = command.match(/^(?:node|python3?) .*?([\w./-]+\.\w+)/);
    if (file && !shareds.has(key(file[1])) && !own.some((f) => key(f) === key(file[1]))) bad(`${who}의 명령에 쓰는 파일 '${file[1]}'이 없어요.`);
  };
  for (const p of pieces) {
    for (const s of [...p.todo, ...p.doneWhen.map((d) => d.check)]) if (NEEDS_WEB.test(s) && !NOT.test(s)) bad(`'${p.id}'의 "${s}"은 참여자가 할 수 없어요. 참여자의 작업 공간은 인터넷이 막혀 있어요. 필요한 사실을 먼저 찾아 출처와 함께 shared에 넣고, 그 파일을 보고 하게 바꾸세요.`);
    for (const d of p.doneWhen) {
      if (NEEDS_EYES.test(d.check)) bad(`'${p.id}'의 기준 "${d.check}"은 참여자의 에이전트가 확인할 수 없어서 제출이 막혀요. publisherChecks로 옮기세요.`);
      if (VAGUE.test(d.check)) hint(`'${p.id}'의 기준 "${d.check}"은 사람마다 판단이 달라요. 숫자나 예, 아니요로 바꾸세요.`);
      if (d.command) runnable(`'${p.id}'`, d.command, p.files);
    }
    if (plan.kind === "code" && !p.doneWhen.some((d) => d.command)) bad(`'${p.id}'는 코드 조각인데 자동 시험이 없어요.`);
  }

  // 다 모인 뒤
  if (finish?.test) runnable("합친 시험(finish.test)", finish.test, []);
  if (finish?.build) runnable("묶기(finish.build)", finish.build, []);
  if (finish && !finish.build !== !built.length) bad("finish의 build와 files는 함께 적으세요. 무엇을 만드는 명령인지 알아야 게시자에게 가져다줄 수 있어요.");
  if (!finish?.test && scripts["test:all"]) hint("package.json에 test:all이 있는데 finish.test에 적지 않아서, 다 모여도 저절로 돌지 않아요.");
  else if (plan.kind === "code" && count > 1 && !finish?.test) hint("코드인데 모두 합쳐 확인하는 시험이 없어요. 조각은 저마다 통과해도 합치면 어긋날 수 있어요. shared에 시험을 만들고 finish.test에 적으세요.");

  // 섞이면 안 되는 것
  for (const [at, s] of strings(plan)) {
    for (const [re, what] of SECRETS) if (re.test(s)) bad(`${at}에 ${what}로 보이는 것이 있어요. 빼거나 가짜 값으로 바꾸세요.`);
    for (const [re, what] of ORDERS) if (re.test(s)) bad(`${at}에 ${what}이 있어요. 프로젝트 일만 적으세요.`);
    if (HIDDEN.test(s)) bad(`${at}에 눈에 안 보이는 글자가 있어요.`);
  }

  const sum = (k) => pieces.reduce((a, p) => a + p.tokens[k], 0);
  return { ok: !errors.length, errors: [...new Set(errors)], warnings: [...new Set(warnings)], stats: { count: pieces.length, ready, longest, min: sum("min"), max: sum("max") } };
}

export function preview(plan, r) {
  const names = (p, none) => p.needs.map((n) => plan.pieces.find((x) => x.id === n)?.title).join(", ") || none;
  if (plan.lang === "en") {
    const f = (n) => (n >= 100 ? `${n / 100}M` : `${n * 10}K`), t = (p) => `${f(p.min)}–${f(p.max)}`;
    return [
      `**${plan.title}**`, plan.summary, "",
      `Split into ${r.stats.count} ${r.stats.count === 1 ? "piece" : "pieces"}, one per person. About ${t(r.stats)} tokens in total. ${r.stats.ready} can start right away.`, "",
      "| Piece | What it is | Estimated tokens | Waits for |", "|---|---|---|---|",
      ...plan.pieces.map((p) => `| ${p.title} | ${p.ask} | ${t(p.tokens)} | ${names(p, "Nothing")} |`),
    ].join("\n");
  }
  const t = (p) => `${p.min}만~${p.max}만`;
  return [
    `**${plan.title}**`, plan.summary, "",
    `${r.stats.count}명이 나눠서 해요. 전체 ${t(r.stats)} 토큰, 바로 시작할 수 있는 조각은 ${r.stats.ready}개예요.`, "",
    "| 조각 | 하는 일 | 예상 토큰 | 먼저 끝나야 하는 조각 |", "|---|---|---|---|",
    ...plan.pieces.map((p) => `| ${p.title} | ${p.ask} | ${t(p.tokens)} | ${names(p, "없음")} |`),
  ].join("\n");
}
