# Quickstart: Todo 관리

**Date**: 2026-12-09 | **Plan**: [plan.md](./plan.md)

구현이 끝난 뒤 기능이 처음부터 끝까지 동작하는지 확인하는 절차다. 명령은 Spec Kit
프로젝트 루트(`SDD/`)에서 실행한다.

## 사전 준비

- 최신 데스크톱 브라우저 (Chrome, Edge, Firefox, Safari 중 하나)
- Node.js 22 LTS 이상과 npm (자동 테스트·린트용. 앱 실행 자체에는 필요 없음)
  - 2026-12-09 기준 이 기기에는 설치되어 있지 않으므로 먼저 설치해야 한다.

```bash
node --version   # v22 이상
npm install      # jsdom, eslint 설치
```

## 자동 검증

```bash
npm test         # 단위 테스트 + 인수 테스트 전체
npm run lint     # ESLint
```

기대 결과: 두 명령 모두 종료 코드 0, 실패·건너뜀 0건.

스토리 하나만 독립적으로 확인하려면 해당 파일만 실행한다.

```bash
node --test tests/acceptance/foundation.test.js
node --test tests/acceptance/us1-add-list.test.js
node --test tests/acceptance/us2-complete.test.js
node --test tests/acceptance/us3-delete.test.js
```

## 수동 검증 (실제 브라우저)

jsdom이 다루지 못하는 부분(파일로 직접 열기, 실제 표시 속도, 화면 모양)을 확인한다.
화면 요소와 문구의 기준은 [contracts/ui-contract.md](./contracts/ui-contract.md)다.

### 실행

`index.html`을 브라우저에서 파일로 연다. 서버는 필요 없다.

```bash
open index.html   # macOS
```

### 시나리오 1 — 추가와 목록 (User Story 1)

1. 처음 열면 "할 일이 없습니다. 새 할 일을 추가해 보세요."가 보인다.
2. "우유 사기"를 입력하고 Enter → 목록에 미완료로 나타나고 입력란이 비워진다.
3. "책 반납", "운동하기"를 차례로 추가 → 추가한 순서대로 3개가 보인다.
4. 아무것도 입력하지 않고 추가 → "할 일 내용을 입력해 주세요."가 보이고 목록은 3개 그대로.
5. 201자 이상을 붙여 넣고 추가 → 길이 제한 안내가 보이고 목록은 그대로.
6. 탭을 닫고 `index.html`을 다시 연다 → 같은 3개가 같은 순서로 보인다.

### 시나리오 2 — 완료 처리 (User Story 2)

1. "우유 사기"의 체크박스를 켠다 → 그 항목만 취소선과 체크로 구분된다.
2. 나머지 2개는 미완료, 순서는 그대로다.
3. 다시 연다 → "우유 사기"가 여전히 완료 상태다.
4. 체크박스를 끈다 → 다시 미완료로 보인다.

### 시나리오 3 — 삭제 (User Story 3)

1. "책 반납"의 삭제 버튼을 누른다 → 그 항목만 사라지고 나머지 2개는 그대로다.
2. 다시 연다 → "책 반납"은 나타나지 않는다.
3. 남은 항목을 모두 삭제한다 → 빈 목록 안내가 다시 보인다.

### 시나리오 4 — 다른 탭에서 삭제된 할 일 (FR-012)

1. 할 일을 1개 추가한 뒤 같은 `index.html`을 두 번째 탭에서도 연다.
2. 첫 번째 탭에서 그 할 일을 삭제한다.
3. 두 번째 탭(아직 그 항목이 보임)에서 그 항목의 체크박스를 누른다 → "해당 할 일을 찾을
   수 없습니다…" 안내가 보이고 목록에서 그 항목이 사라진다.

### 시나리오 5 — 읽을 수 없는 데이터 (FR-013, FR-014)

1. 개발자 도구 콘솔에서 저장값을 망가뜨린다.

   ```js
   localStorage.setItem("sdd.todos.v1", "{ 깨진 데이터");
   ```

2. 새로 고침 → 데이터를 읽을 수 없다는 안내와 "저장된 데이터 초기화" 버튼이 보이고,
   입력란과 추가 버튼은 비활성이다.
3. 콘솔에서 `localStorage.getItem("sdd.todos.v1")` → 여전히 `"{ 깨진 데이터"` (변경 없음).
4. 초기화 버튼 → 확인 대화상자에서 **취소** → 화면과 저장값 모두 그대로.
5. 초기화 버튼 → **확인** → 빈 목록 안내가 보이고 할 일을 다시 추가할 수 있다.

### 시나리오 6 — 100개에서의 반응 속도 (SC-003, SC-004)

1. 콘솔에서 100개를 심고 새로 고침한다.
   저장 형식은 [contracts/storage-format.md](./contracts/storage-format.md)를 따른다.

   ```js
   localStorage.setItem("sdd.todos.v1", JSON.stringify({
     version: 1,
     nextId: 101,
     todos: Array.from({ length: 100 }, (_, i) => ({ id: i + 1, text: `할 일 ${i + 1}`, done: false })),
   }));
   ```

2. 할 일 추가, 중간 항목 완료 처리, 중간 항목 삭제를 각각 해 본다 → 매번 지연이 느껴지지
   않고 즉시(1초 이내) 화면이 바뀐다.

## 완료 기준

- `npm test`, `npm run lint` 통과
- 수동 시나리오 1~6이 적힌 대로 동작
