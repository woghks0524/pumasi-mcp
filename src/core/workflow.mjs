/**
 * 모든 품앗이 저장소에 똑같이 들어가는 자동 제출 설정.
 *  - submit: 제출된 코드를 실행하지 않는다. 바뀐 파일의 이름만 원본의 허용 목록과 견주고 제출서를 만든다.
 *  - test: 제출된 코드를 실행한다. 그래서 아무 권한도 주지 않은 별도 기계에서 돌린다.
 *    게시자가 그 사이에 시험을 고쳤을 수 있어서 지금 원본과 합친 모습으로 시험한다.
 * 다 모이면 finish.yml이 합친 시험과 묶기를 돌린다. 여기도 아무 권한이 없다.
 * 허용 목록과 시험 명령은 언제나 제출된 쪽이 아니라 원본(main)에서 읽는다.
 */
const TEXT = {
  ko: { name: "제출 받기", scope: "범위를 확인하고 제출서 만들기", notYet: "아직 제출 전이에요.", onlyOne: "한 번에 한 조각만 제출할 수 있어요.", noPiece: "없는 조각이에요.", mark: "[범위 확인 필요] ", outside: "맡은 범위 밖의 파일이 바뀌었어요.", inside: "맡은 파일만 바뀌었어요.", auto: "자동 확인", title: "제출", untold: "웹앱에 알리지 못했어요.", tests: "정해 둔 시험 돌리기", noTests: "자동 시험이 없는 조각이에요.", finish: "다 모인 뒤 확인하기", ready: "조각이 다 모였는지 보기", wait: "아직 끝나지 않은 조각이 있어요", all: "합친 시험 돌리기", build: "최종 파일 만들기", noFile: "만들기로 한 파일이 없어요" },
  en: { name: "Receive submission", scope: "Check the scope and open the submission", notYet: "Not submitted yet.", onlyOne: "Only one piece can be submitted at a time.", noPiece: "There is no such piece.", mark: "[Out of scope] ", outside: "Files outside this piece were changed.", inside: "Only the files of this piece were changed.", auto: "Automatic check", title: "Submission", untold: "Could not notify the web app.", tests: "Run the agreed tests", noTests: "This piece has no automatic tests.", finish: "Final check", ready: "See if every piece is in", wait: "Some pieces are not finished yet", all: "Run the combined test", build: "Build the final files", noFile: "An expected file was not made" },
};
/** 제출서 제목. 게시자의 MCP가 이 모양으로 제출을 찾는다 */
export const isSubmission = (title, id) => Object.values(TEXT).some((t) => title === `${t.title}: ${id}` || title === `${t.mark}${t.title}: ${id}`);

const fill = (site, t) => `name: ${t.name}
on:
  push:
    branches-ignore: [main, 'pumasi/**', 'backup/**']
permissions: {}
concurrency:
  group: submit-\${{ github.ref }}
jobs:
  submit:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
      id-token: write
    outputs:
      piece: \${{ steps.scope.outputs.piece }}
    steps:
      - uses: actions/checkout@v5
        with: { fetch-depth: 0 }
      - name: ${t.scope}
        id: scope
        env:
          GH_TOKEN: \${{ github.token }}
          BRANCH: \${{ github.ref_name }}
          SITE: ${site}
        run: |
          set -euo pipefail
          git config core.quotePath false
          git diff --name-only --no-renames origin/main...HEAD > /tmp/changed
          sub=$(grep -E '^submissions/[a-z0-9-]+\\.md$' /tmp/changed || true)
          if [ -z "$sub" ]; then echo "${t.notYet}"; exit 0; fi
          if [ "$(echo "$sub" | wc -l)" -ne 1 ]; then echo "::error::${t.onlyOne}"; exit 1; fi
          id=$(basename "$sub" .md)
          if ! git show "origin/main:pieces/$id.files" > /tmp/allowed; then echo "::error::${t.noPiece}"; exit 1; fi
          echo "$sub" >> /tmp/allowed
          extra=$(grep -vxFf /tmp/allowed /tmp/changed || true)
          if [ -n "$extra" ]; then mark="${t.mark}"; note="${t.outside}"; else mark=""; note="${t.inside}"; echo "piece=$id" >> "$GITHUB_OUTPUT"; fi
          { echo "**${t.auto}:** $note"; if [ -n "$extra" ]; then echo; echo '\`\`\`'; echo "$extra"; echo '\`\`\`'; fi; echo; echo '---'; echo; head -c 6000 "$sub"; } > /tmp/body.md
          find_pr() { gh pr list --head "$BRANCH" --state open --json number --jq '.[0].number // empty'; }
          num=$(find_pr)
          if [ -z "$num" ]; then gh pr create --base main --head "$BRANCH" --title "\${mark}${t.title}: $id" --body-file /tmp/body.md || sleep 5; num=$(find_pr); fi
          gh api -X PATCH "repos/$GITHUB_REPOSITORY/pulls/$num" -f title="\${mark}${t.title}: $id" -F body=@/tmp/body.md --silent
          token=$(curl -sS -H "Authorization: bearer $ACTIONS_ID_TOKEN_REQUEST_TOKEN" "$ACTIONS_ID_TOKEN_REQUEST_URL&audience=$SITE" | jq -r .value)
          curl -sS --max-time 20 -X POST "$SITE/api/submit" -H "Authorization: Bearer $token" -H 'Content-Type: application/json' -d "{\\"piece\\":\\"$id\\",\\"pr\\":$num}" || echo "${t.untold}"
  test:
    needs: submit
    if: needs.submit.outputs.piece != ''
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v5
        with: { fetch-depth: 0, persist-credentials: false }
      - name: ${t.tests}
        env:
          PIECE: \${{ needs.submit.outputs.piece }}
        run: |
          set -euo pipefail
          git -c user.name=pumasi -c user.email=pumasi@example.com merge -q --no-edit origin/main
          git show "origin/main:pieces/$PIECE.run" > /tmp/run
          if [ ! -s /tmp/run ]; then echo "${t.noTests}"; exit 0; fi
          if [ -f package.json ]; then npm install --ignore-scripts --no-audit --no-fund; fi
          while IFS= read -r cmd; do echo "::group::$cmd"; $cmd < /dev/null; echo "::endgroup::"; done < /tmp/run
`;
export const workflow = (site, lang = "ko") => fill(site, TEXT[lang]);

const runs = (name, t) => `    needs: ready
    if: needs.ready.outputs.${name} == 'yes'
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v5
        with: { persist-credentials: false }
      - name: ${t}
        run: |
          set -euo pipefail
          if [ -f package.json ]; then npm install --ignore-scripts --no-audit --no-fund; fi
          cmd=$(cat pieces/_finish.${name})
          $cmd < /dev/null`;
/** 원본(main)에 조각이 다 모였을 때만 도는 확인. 게시자의 MCP가 결과를 가져간다 */
export const finishing = (lang = "ko") => { const t = TEXT[lang]; return `name: ${t.finish}
on:
  push:
    branches: [main]
permissions: {}
concurrency:
  group: finish
  cancel-in-progress: true
jobs:
  ready:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    outputs:
      test: \${{ steps.see.outputs.test }}
      build: \${{ steps.see.outputs.build }}
    steps:
      - uses: actions/checkout@v5
        with: { persist-credentials: false }
      - name: ${t.ready}
        id: see
        run: |
          set -euo pipefail
          for id in $(jq -r '.pieces[].id' pumasi.json); do
            if [ ! -f "submissions/$id.md" ]; then echo "${t.wait}: $id"; exit 0; fi
          done
          for k in test build; do if [ -s "pieces/_finish.$k" ]; then echo "$k=yes" >> "$GITHUB_OUTPUT"; fi; done
  all-test:
${runs("test", t.all)}
  build:
${runs("build", t.build)}
          mkdir -p /tmp/final
          while IFS= read -r f; do
            if [ ! -f "$f" ]; then echo "::error::${t.noFile}: $f"; exit 1; fi
            cp --parents "$f" /tmp/final/
          done < pieces/_finish.files
      - uses: actions/upload-artifact@v6
        with: { name: final, path: /tmp/final, if-no-files-found: error, retention-days: 30 }
`; };
