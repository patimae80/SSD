---

description: "Todo 관리 기능 구현 작업 목록"
---

# Tasks: Todo 관리

**Input**: Design documents from `/specs/001-todo-management/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, contracts/storage-format.md, quickstart.md

**Tests**: 포함한다. 헌법 원칙 II(테스트 우선)가 인수 시나리오를 구현 전에 테스트로 작성하고
실패를 확인할 것을 요구한다.

**Organization**: 사용자 스토리별로 묶어 각 스토리를 독립적으로 구현·검증할 수 있게 한다.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 병렬 실행 가능 (다른 파일, 미완료 작업에 의존하지 않음)
- **[Story]**: 작업이 속한 사용자 스토리 (US1, US2, US3)
- 모든 작업에 정확한 파일 경로를 적는다

## Path Conventions

- 단일 프로젝트 구조. 경로는 Spec Kit 프로젝트 루트(`SDD/`) 기준이다.
- 문서 참조: `spec.md`, `data-model.md`, `contracts/…`는 모두
  `specs/001-todo-management/` 아래 파일을 가리킨다.
- 필드 인용 `Todo.text`, `TodoList.nextId` 등은 `data-model.md`의 "할 일 (Todo)",
  "할 일 목록 (TodoList)" 표의 해당 필드 정의를 가리킨다.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 테스트와 린트를 실행할 수 있는 프로젝트 뼈대를 만든다

- [X] T001 `node --version`으로 Node.js 22 이상이 설치되어 있는지 확인한다. 없으면 작업을 멈추고 사용자에게 설치를 요청한다 (quickstart.md "사전 준비")
- [X] T002 `package.json`을 만든다: `"private": true`, scripts `test`(`node --test`)와 `lint`(`eslint .`), devDependencies `jsdom`·`eslint`·`@eslint/js`. 이어서 `npm install`을 실행해 `package-lock.json`을 생성한다
- [X] T003 [P] `.gitignore`에 `node_modules/`를 추가한다
- [X] T004 [P] `eslint.config.js`를 만든다: `@eslint/js` recommended 규칙, `src/**/*.js`는 브라우저 클래식 스크립트(sourceType `script`, 전역 `TodoCore`·`TodoApp`·`module`), `tests/**/*.js`와 `eslint.config.js`는 Node.js CommonJS, `node_modules/` 제외 (research.md R10)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 모든 스토리가 공유하는 화면 마크업, 저장 문서 읽기·쓰기, 목록 그리기, 테스트 도우미

**⚠️ CRITICAL**: 이 단계가 끝나야 사용자 스토리 작업을 시작할 수 있다

- [X] T005 `index.html`을 만든다: contracts/ui-contract.md "화면 요소" 표의 모든 요소(`data-testid`, 역할, 접근 가능한 이름)를 넣고, `src/styles.css`와 클래식 스크립트 `src/todo-core.js`, `src/todo-app.js`를 이 순서로 불러온 뒤 `TodoApp.mount(document, window.localStorage)`를 한 번 호출한다 (research.md R3, R11)
- [X] T006 [P] `src/styles.css`를 만든다: `data-done="true"` 항목의 내용에 취소선, `hidden` 요소 숨김, 기본 배치 (contracts/ui-contract.md "완료 항목 표시")
- [X] T007 `tests/helpers/load-app.js`를 만든다: `index.html`을 jsdom(`url: "http://localhost/"`, `runScripts: "outside-only"`)에 올리고, `index.html`의 `<script src>`가 가리키는 파일을 같은 순서로 창 안에서 실행해 앱을 시작한다. 옵션으로 `sdd.todos.v1` 초기값 심기, 이전 창의 저장 내용을 이어받아 "다시 시작" 재현, `window.confirm` 응답 지정, `localStorage.setItem` 실패 유도를 지원한다 (research.md R9)
- [X] T008 [P] `tests/unit/todo-core.test.js`에 해석·직렬화 단위 테스트를 작성한다: 저장값 없음 → 빈 목록, 유효 문서 왕복, contracts/storage-format.md "읽기 규칙" 표의 읽기 불가 사례 전부(`UNREADABLE`). 필드 규칙은 data-model.md의 `Todo.id`, `Todo.text`, `Todo.done`, `TodoList.todos`, `TodoList.nextId` 정의를 따른다
- [X] T009 [P] `tests/acceptance/foundation.test.js`에 공통 화면 테스트를 작성한다: contracts/storage-format.md 형식으로 심은 할 일 3개(완료 1개 포함)가 저장 순서대로 `data-id`·내용·`data-done`과 함께 표시됨(FR-005), 저장값이 없으면 `EMPTY_LIST` 안내가 보임(FR-006), 읽을 수 없는 저장값이면 `UNREADABLE` 안내가 `role="alert"`로 표시되고 저장값이 그대로임(FR-013)
- [X] T010 `node --test tests/unit/todo-core.test.js tests/acceptance/foundation.test.js`를 실행해 T008·T009의 테스트가 구현 부재로 실패하는 것을 확인한다
- [X] T011 `src/todo-core.js`를 만든다: 브라우저에서는 전역 `TodoCore`, Node.js에서는 `module.exports`로 같은 객체를 노출하고, 빈 목록 생성·해석·직렬화를 구현한다. 해석은 data-model.md의 `Todo.id`, `Todo.text`, `Todo.done`, `TodoList.todos`, `TodoList.nextId` 정의와 contracts/storage-format.md를 어기는 값을 `UNREADABLE`로 판정한다 (FR-011, FR-013)
- [X] T012 `src/todo-app.js`를 만든다: 전역 `TodoApp.mount(document, storage)`가 저장소 키 `sdd.todos.v1`을 읽어 목록 또는 빈 목록 안내를 그리고, 읽기 불가이면 `UNREADABLE` 안내만 표시하며 쓰지 않는다. 안내 영역 표시(일반/`alert`)를 구현한다. 이 단계에서 항목은 내용과 `data-done`만 그린다(완료 체크박스는 US2의 T025, 삭제 버튼은 US3의 T031에서 추가). 할 일 내용은 `textContent`로만 넣는다 (research.md R5, contracts/ui-contract.md "동작"의 공통 규칙·"페이지 열기"·"저장 실패"·"안내 문구")
- [X] T013 `npm test`와 `npm run lint`를 실행해 T008·T009의 테스트와 린트가 통과하는 것을 확인한다

**Checkpoint**: 저장된 목록이 화면에 표시된다. 사용자 스토리 구현을 시작할 수 있다

---

## Phase 3: User Story 1 - 할 일 추가와 목록 확인 (Priority: P1) 🎯 MVP

**Goal**: 사용자가 할 일을 추가하고, 추가한 순서대로 확인하며, 다시 열어도 유지된다. 저장된
데이터를 읽을 수 없으면 안내를 받고 확인 후 초기화할 수 있다

**Independent Test**: `node --test tests/acceptance/us1-add-list.test.js` 통과, 그리고
quickstart.md 시나리오 1과 5

### Tests for User Story 1 ⚠️

> 테스트를 먼저 작성하고, 구현 전에 실패하는 것을 확인한다

- [X] T014 [P] [US1] `tests/unit/todo-core.test.js`에 추가 동작 단위 테스트를 더한다: data-model.md "검증 규칙" 1~4(앞뒤 공백 제거, `EMPTY_TEXT`, 코드 포인트 200자 경계와 이모지 포함 `TEXT_TOO_LONG`, 중복 내용 허용), 새 항목이 맨 뒤에 `done: false`로 붙고 `TodoList.nextId`가 1 증가, 거부 시 목록 불변, 입력 목록을 변경하지 않음 (data-model.md `Todo.id`, `Todo.text`, `Todo.done`, `TodoList.todos`, `TodoList.nextId`)
- [X] T015 [P] [US1] `tests/acceptance/us1-add-list.test.js`에 spec.md User Story 1의 인수 시나리오 1~7을 각각 하나의 테스트로 작성한다. 화면 기대값은 contracts/ui-contract.md "추가"·"읽기 불가 상태"·"안내 문구", 저장 기대값은 contracts/storage-format.md를 따른다. 시나리오 5는 새 창으로 "다시 시작"을 재현하고, 시나리오 7은 확인과 취소 두 경우를 모두 다룬다. 추가로 길이 초과 거부(FR-004), 성공 시 입력란 비움·포커스 유지, 추가 중 쓰기 실패 시 `STORAGE_WRITE_FAILED` 표시와 목록 불변, 할 일 100개가 심긴 상태에서 추가하면 101번째로 표시되고 기존 100개의 순서·상태가 그대로임(SC-004)을 테스트한다
- [X] T016 [US1] `node --test tests/unit/todo-core.test.js tests/acceptance/us1-add-list.test.js`를 실행해 T014·T015에서 더한 테스트가 실패하는 것을 확인한다

### Implementation for User Story 1

- [X] T017 [US1] `src/todo-core.js`에 추가 동작을 구현한다: data-model.md "검증 규칙"과 "동작과 결과" 표의 추가 행, `Todo.text`(공백 제거·길이)·`Todo.id`·`Todo.done`·`TodoList.todos`·`TodoList.nextId` 정의를 따른다 (FR-001~004, research.md R7, R8)
- [X] T018 [US1] `src/todo-app.js`에 모든 변경이 공유할 내부 흐름 "저장소 읽기 → `TodoCore` 동작 적용 → 쓰기 → 다시 그리기"(성공 시 안내 영역 비움, 쓰기 실패 시 `STORAGE_WRITE_FAILED` 표시, 화면은 저장소 내용 유지)와 추가 폼 제출 처리를 구현한다: 성공 시 목록 갱신·입력란 비움·포커스 유지·안내 비움, 거부 시 `EMPTY_TEXT`/`TEXT_TOO_LONG` 안내를 `alert`로 표시하고 입력란 내용 유지 (research.md R5, contracts/ui-contract.md "동작"의 공통 규칙·"추가"·"저장 실패", FR-001~004)
- [X] T019 [US1] `src/todo-app.js`에 읽기 불가 상태를 완성한다: 내용 입력과 추가 버튼 `disabled`, 목록과 빈 목록 안내 숨김, 초기화 버튼 표시, 버튼 클릭 시 `window.confirm`으로 `RESET_CONFIRM`을 묻고 확인이면 빈 목록 저장 후 정상 상태로 복귀, 취소면 변화 없음 (contracts/ui-contract.md "읽기 불가 상태", FR-013, FR-014)
- [X] T020 [US1] `npm test`와 `npm run lint`를 실행해 전체 통과를 확인한다

**Checkpoint**: User Story 1이 단독으로 동작한다 (MVP)

---

## Phase 4: User Story 2 - 할 일 완료 처리 (Priority: P2)

**Goal**: 사용자가 할 일을 완료로 표시하거나 미완료로 되돌리고, 그 상태가 유지된다

**Independent Test**: `node --test tests/acceptance/us2-complete.test.js` 통과(초기 목록은
저장 형식으로 심으므로 추가 기능에 의존하지 않는다), 그리고 quickstart.md 시나리오 2

### Tests for User Story 2 ⚠️

- [X] T021 [P] [US2] `tests/unit/todo-core.test.js`에 완료 여부 설정 단위 테스트를 더한다: 대상의 `Todo.done`만 지정한 값으로 바뀜, 같은 값으로 다시 설정해도 오류 없음, 다른 항목과 `TodoList.todos` 순서·`TodoList.nextId` 불변, 없는 `Todo.id`는 `NOT_FOUND`, 입력 목록을 변경하지 않음 (data-model.md "동작과 결과" 표의 완료 여부 설정 행)
- [X] T022 [P] [US2] `tests/acceptance/us2-complete.test.js`에 spec.md User Story 2의 인수 시나리오 1~4를 각각 하나의 테스트로 작성한다. 초기 목록은 contracts/storage-format.md 형식으로 심는다. 추가로 각 항목에 완료 체크박스가 있고 체크 상태가 `done`과 일치함, 저장소에서 이미 삭제된 항목의 체크박스를 누르면 `NOT_FOUND` 안내가 표시되고 목록이 저장소 내용으로 다시 그려짐(FR-012), 오류 안내가 표시된 상태에서 완료 처리에 성공하면 안내 영역이 비워짐, 완료 처리 중 쓰기 실패 시 `STORAGE_WRITE_FAILED` 표시와 화면 불변, 할 일 100개 중 50번째를 완료 처리하면 그 항목만 바뀜(SC-004)을 테스트한다 (contracts/ui-contract.md "동작"의 공통 규칙·"완료 처리와 되돌리기")
- [X] T023 [US2] `node --test tests/unit/todo-core.test.js tests/acceptance/us2-complete.test.js`를 실행해 T021·T022에서 더한 테스트가 실패하는 것을 확인한다

### Implementation for User Story 2

- [X] T024 [US2] `src/todo-core.js`에 완료 여부 설정 동작을 구현한다: data-model.md "동작과 결과" 표의 완료 여부 설정 행과 `Todo.done`, `Todo.id` 정의를 따른다 (FR-007, FR-008, FR-010, FR-012)
- [X] T025 [US2] `src/todo-app.js`에서 각 항목에 완료 체크박스(`data-testid="todo-toggle"`, 체크 상태 = `done`)를 그리고 변경 처리를 구현한다: 체크 상태를 원하는 `done` 값으로 전달, 성공 시 해당 항목의 `data-done`과 체크 상태 갱신, `NOT_FOUND` 시 안내 표시 후 저장소 내용으로 다시 그리기 (contracts/ui-contract.md "완료 처리와 되돌리기")
- [X] T026 [US2] `npm test`와 `npm run lint`를 실행해 전체 통과를 확인한다

**Checkpoint**: User Story 1과 2가 각각 독립적으로 동작한다

---

## Phase 5: User Story 3 - 할 일 삭제 (Priority: P3)

**Goal**: 사용자가 완료 여부와 관계없이 할 일을 삭제하고, 삭제된 할 일은 다시 나타나지 않는다

**Independent Test**: `node --test tests/acceptance/us3-delete.test.js` 통과(초기 목록은 저장
형식으로 심으므로 추가·완료 기능에 의존하지 않는다), 그리고 quickstart.md 시나리오 3과 4

### Tests for User Story 3 ⚠️

- [X] T027 [P] [US3] `tests/unit/todo-core.test.js`에 삭제 단위 테스트를 더한다: 대상만 제거, 나머지의 내용·상태와 `TodoList.todos` 순서 불변, `TodoList.nextId` 불변(삭제된 `Todo.id` 재사용 없음), 없는 `Todo.id`는 `NOT_FOUND`, 입력 목록을 변경하지 않음 (data-model.md "동작과 결과" 표의 삭제 행)
- [X] T028 [P] [US3] `tests/acceptance/us3-delete.test.js`에 spec.md User Story 3의 인수 시나리오 1~4를 각각 하나의 테스트로 작성한다. 초기 목록은 contracts/storage-format.md 형식으로 심는다. 추가로 각 항목에 삭제 버튼이 있음, 삭제가 확인 대화상자 없이 즉시 이루어짐, 저장소에서 이미 삭제된 항목의 삭제 버튼을 누르면 `NOT_FOUND` 안내가 표시되고 목록이 다시 그려짐(FR-012), 오류 안내가 표시된 상태에서 삭제에 성공하면 안내 영역이 비워짐, 삭제 중 쓰기 실패 시 `STORAGE_WRITE_FAILED` 표시와 화면 불변, 할 일 100개 중 50번째를 삭제하면 99개가 순서대로 남음(SC-004)을 테스트한다 (contracts/ui-contract.md "동작"의 공통 규칙·"삭제")
- [X] T029 [US3] `node --test tests/unit/todo-core.test.js tests/acceptance/us3-delete.test.js`를 실행해 T027·T028에서 더한 테스트가 실패하는 것을 확인한다

### Implementation for User Story 3

- [X] T030 [US3] `src/todo-core.js`에 삭제 동작을 구현한다: data-model.md "동작과 결과" 표의 삭제 행과 `Todo.id`, `TodoList.todos`, `TodoList.nextId` 정의를 따른다 (FR-009, FR-010, FR-012)
- [X] T031 [US3] `src/todo-app.js`에서 각 항목에 삭제 버튼(`data-testid="todo-delete"`)을 그리고 클릭 처리를 구현한다: 확인 없이 즉시 삭제, 마지막 항목 삭제 시 빈 목록 안내 표시, `NOT_FOUND` 시 안내 표시 후 저장소 내용으로 다시 그리기 (contracts/ui-contract.md "삭제")
- [X] T032 [US3] `npm test`와 `npm run lint`를 실행해 전체 통과를 확인한다

**Checkpoint**: 세 스토리가 모두 독립적으로 동작한다

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: 여러 스토리에 걸친 검증과 문서 동기화

- [X] T033 `src/todo-core.js`와 `src/todo-app.js`를 정리한다: 중복 제거, 쓰이지 않는 코드 제거. 동작은 바꾸지 않으며 `npm test`가 계속 통과해야 한다 (원칙 II의 Refactor 단계)
- [X] T034 quickstart.md "수동 검증" 시나리오 1~6을 실제 브라우저에서 `index.html`을 파일로 열어 수행하고 결과를 사용자에게 보고한다. 에이전트가 브라우저를 조작할 수 없으면 사용자에게 수행을 요청한다 (SC-001~SC-006, `file://` 동작). 수행 결과(2026-12-09): 헤드리스 Chrome 159에서 `file://`로 열어 시나리오 1~6의 21개 확인 항목을 스크립트로 수행해 모두 통과, 100개 목록에서 추가·완료·삭제는 각 2ms 이하. 화면 모양의 육안 확인, SC-001·SC-002(사람 대상), Chrome 외 브라우저는 확인하지 않음
- [X] T035 구현 중 spec.md, plan.md, data-model.md, contracts/ui-contract.md, contracts/storage-format.md와 다르게 결정한 사항이 있는지 대조하고, 있으면 해당 문서를 같은 변경 안에서 고친다 (헌법 원칙 V)
- [X] T036 `npm test`와 `npm run lint`의 최종 통과를 확인한다: 실패 0건, 건너뛴 테스트 0건 (헌법 원칙 IV)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 선행 조건 없음. T001이 실패하면(Node.js 없음) 전체가 막힌다
- **Foundational (Phase 2)**: Setup 완료 후. 모든 사용자 스토리를 막는다
- **User Stories (Phase 3~5)**: Foundational 완료 후
- **Polish (Phase 6)**: 구현하려는 스토리가 모두 끝난 뒤

### User Story Dependencies

- **User Story 1 (P1)**: Foundational 이후 시작. 다른 스토리에 의존하지 않는다
- **User Story 2 (P2)**: Foundational 이후 시작. 테스트가 초기 목록을 저장 형식으로 심으므로
  US1 없이도 검증된다
- **User Story 3 (P3)**: Foundational 이후 시작. US1·US2 없이도 검증된다

기능상으로는 서로 독립이지만, 세 스토리 모두 `src/todo-core.js`, `src/todo-app.js`,
`tests/unit/todo-core.test.js`를 수정한다. 그래서 스토리 단계는 병렬이 아니라
우선순위 순서(P1 → P2 → P3)로 하나씩 진행한다.

### Within Each User Story

- 테스트 작성 → 실패 확인 → `todo-core.js` 구현 → `todo-app.js` 구현 → 전체 통과 확인
- 실패 확인 작업(T010, T016, T023, T029)을 건너뛰지 않는다

### Parallel Opportunities

- Setup: T003, T004 (T002와 서로 다른 파일)
- Foundational: T006은 T005와 병렬. T008, T009는 서로 병렬(T009는 T007 이후)
- 각 스토리: 단위 테스트 작성과 인수 테스트 작성이 서로 병렬 (T014‖T015, T021‖T022,
  T027‖T028)
- 구현 작업은 같은 두 파일을 순서대로 고치므로 병렬 대상이 아니다

---

## Parallel Example: User Story 1

```bash
# User Story 1의 두 테스트 파일을 동시에 작성:
Task: "tests/unit/todo-core.test.js에 추가 동작 단위 테스트를 더한다 (T014)"
Task: "tests/acceptance/us1-add-list.test.js에 인수 시나리오 1~7을 작성한다 (T015)"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1: Setup
2. Phase 2: Foundational
3. Phase 3: User Story 1
4. **멈추고 검증**: `npm test`, quickstart.md 시나리오 1과 5
5. 이 시점에 "할 일을 적어 두고 다시 본다"는 핵심 가치가 동작한다

### Incremental Delivery

1. Setup + Foundational → 저장된 목록 표시
2. User Story 1 → 검증 (MVP)
3. User Story 2 → 검증
4. User Story 3 → 검증
5. Polish → 수동 검증과 문서 동기화

---

## Notes

- 요구사항 추적: FR-001~004 → T014·T015·T017·T018 / FR-005·006 → T009·T012 /
  FR-007·008 → T021·T022·T024·T025 / FR-009 → T027·T028·T030·T031 /
  FR-010 → T021·T027 / FR-011 → T008·T011·T015·T022·T028 /
  FR-012 → T022·T025·T028·T031 / FR-013 → T009·T012·T015·T019 / FR-014 → T015·T019 /
  SC-004 → T015·T022·T028·T034
- 테스트를 통과시키려고 테스트를 삭제하거나 약화하지 않는다 (헌법 원칙 II)
- 각 단계의 통과 확인 작업 뒤에 커밋한다
