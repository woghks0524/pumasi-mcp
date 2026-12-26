/**
 * 모든 품앗이 저장소에 똑같이 들어가는 자동 제출 설정.
 *  - submit: 제출된 코드를 실행하지 않는다. 바뀐 파일의 이름만 원본의 허용 목록과 견주고 제출서를 만든다.
 *  - test: 제출된 코드를 실행한다. 그래서 아무 권한도 주지 않은 별도 기계에서 돌린다.
 * 허용 목록과 시험 명령은 언제나 제출된 쪽이 아니라 원본(main)에서 읽는다.
 */
export const workflow = (site) => `name: 제출 받기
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
      - uses: actions/checkout@v4
        with: { fetch-depth: 0 }
      - name: 범위를 확인하고 제출서 만들기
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
          if [ -z "$sub" ]; then echo "아직 제출 전이에요."; exit 0; fi
          if [ "$(echo "$sub" | wc -l)" -ne 1 ]; then echo "::error::한 번에 한 조각만 제출할 수 있어요."; exit 1; fi
          id=$(basename "$sub" .md)
          if ! git show "origin/main:pieces/$id.files" > /tmp/allowed; then echo "::error::없는 조각이에요."; exit 1; fi
          echo "$sub" >> /tmp/allowed
          extra=$(grep -vxFf /tmp/allowed /tmp/changed || true)
          if [ -n "$extra" ]; then mark="[범위 확인 필요] "; note="맡은 범위 밖의 파일이 바뀌었어요."; else mark=""; note="맡은 파일만 바뀌었어요."; echo "piece=$id" >> "$GITHUB_OUTPUT"; fi
          { echo "**자동 확인:** $note"; if [ -n "$extra" ]; then echo; echo '\`\`\`'; echo "$extra"; echo '\`\`\`'; fi; echo; echo '---'; echo; head -c 6000 "$sub"; } > /tmp/body.md
          num=$(gh pr list --head "$BRANCH" --state open --json number --jq '.[0].number // empty')
          if [ -n "$num" ]; then gh pr edit "$num" --title "\${mark}제출: $id" --body-file /tmp/body.md
          else gh pr create --base main --head "$BRANCH" --title "\${mark}제출: $id" --body-file /tmp/body.md; num=$(gh pr list --head "$BRANCH" --state open --json number --jq '.[0].number'); fi
          # 웹앱에 알린다. 알리지 못해도 제출은 된 것이다.
          token=$(curl -sS -H "Authorization: bearer $ACTIONS_ID_TOKEN_REQUEST_TOKEN" "$ACTIONS_ID_TOKEN_REQUEST_URL&audience=$SITE" | jq -r .value)
          curl -sS --max-time 20 -X POST "$SITE/api/submit" -H "Authorization: Bearer $token" -H 'Content-Type: application/json' -d "{\\"piece\\":\\"$id\\",\\"pr\\":$num}" || echo "웹앱에 알리지 못했어요."
  test:
    needs: submit
    if: needs.submit.outputs.piece != ''
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v4
        with: { fetch-depth: 0, persist-credentials: false }
      - name: 정해 둔 시험 돌리기
        env:
          PIECE: \${{ needs.submit.outputs.piece }}
        run: |
          set -euo pipefail
          git show "origin/main:pieces/$PIECE.run" > /tmp/run
          if [ ! -s /tmp/run ]; then echo "자동 시험이 없는 조각이에요."; exit 0; fi
          if [ -f package.json ]; then npm install --ignore-scripts --no-audit --no-fund; fi
          while IFS= read -r cmd; do echo "::group::$cmd"; $cmd < /dev/null; echo "::endgroup::"; done < /tmp/run
`;
