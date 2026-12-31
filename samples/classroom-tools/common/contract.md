# 조각끼리의 약속

교실 앞 화면에 띄우는 작은 도구 네 개다. 도구마다 파일 하나이고 서로를 부르지 않는다. 바깥 라이브러리, 인터넷 주소, 저장 기능은 쓰지 않는다.

## 모든 도구에 똑같이
- `mount(root, names)`: 빈 `root` 안에 도구 화면을 만든다. `names`는 학생 이름 배열이다. 이름이 바뀌면 `root`를 비우고 다시 부른다.
- 맨 위에 도구 이름을 `h2`로 쓴다. 이름: 발표자 뽑기, 모둠 나누기, 점수판, 자리 바꾸기.
- 결과가 나오는 곳에는 `aria-live="polite"`를 붙인다.
- 이름은 `textContent`로만 넣는다.
- 모양은 `src/common.css`의 `.big`(큰 글자), `.row`(가로로 늘어놓기), `.card`(네모 칸)를 쓴다.
- `random`은 0 이상 1 미만의 수를 돌려주는 함수이고 기본값은 `Math.random`이다. 섞을 때는 이것만 쓴다.
- 받은 배열은 바꾸지 않는다.

## 발표자 뽑기 `src/pick.js`
`createPicker(names, random)`은 `{ next, left, reset }`을 돌려준다.
- `next()`: 아직 안 뽑힌 사람 가운데 한 명. 모두 뽑혔으면 `null`.
- `left()`: 남은 사람 수. `reset()`: 처음으로.

## 모둠 나누기 `src/groups.js`
`makeGroups(names, size, random)`은 이름 배열의 배열을 돌려준다.
- 모둠 수는 사람 수를 `size`로 나누어 올림한 값이다. 모둠끼리 사람 수는 한 명까지만 차이 난다.

## 점수판 `src/score.js`
`createScore(teams)`는 `{ add, undo, list }`를 돌려준다. `mount`에서는 1모둠~4모둠을 쓰고 `names`는 쓰지 않는다.
- `add(team, points)`: 점수를 더한다. 음수도 된다. 없는 모둠이면 아무 일도 없다.
- `undo()`: 마지막 점수를 되돌린다. 되돌릴 것이 없으면 아무 일도 없다.
- `list()`: `{ team, points, rank }`를 점수가 높은 순서로. 점수가 같으면 등수도 같고 처음 순서를 지킨다. 공동 1등이 둘이면 다음은 3등이다.

## 자리 바꾸기 `src/seats.js`
`makeSeats(names, cols, fixed, random)`은 줄의 배열을 돌려준다.
- 줄 수는 사람 수를 `cols`로 나누어 올림한 값이고, 줄마다 길이는 `cols`다. 빈자리는 `null`이며 맨 뒷줄에만 둔다.
- `fixed`는 `{ 이름: [줄, 칸] }`이고 0부터 센다. 여기 적힌 사람은 그 자리에 둔다. 기본값은 `{}`.
