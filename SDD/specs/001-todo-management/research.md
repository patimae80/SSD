# Research: Todo 관리

**Date**: 2026-12-09 | **Plan**: [plan.md](./plan.md)

Technical Context의 미정 항목을 모두 결정했다. 남은 NEEDS CLARIFICATION은 없다.

## R1. 사용 형태와 플랫폼

- **Decision**: 서버 없이 브라우저에서 동작하는 단일 페이지 정적 웹 앱.
- **Rationale**: 프로젝트 소유자가 계획 단계에서 직접 선택했다. 명세의 가정(한 명이
  자기 기기에서 혼자 사용, 동기화 없음)과 맞고, 설치 없이 파일을 여는 것만으로 쓸 수
  있다.
- **Alternatives considered**: Python CLI(현재 기기에 설치된 도구만으로 가능하나 선택되지
  않음), Python 웹 앱(서버와 프레임워크가 추가됨), TypeScript/Node.js 앱.

## R2. 언어와 프레임워크

- **Decision**: 프레임워크·빌드 도구·TypeScript 없이 일반 HTML/CSS/JavaScript(ES2020).
- **Rationale**: 화면 1개, 엔티티 1개, 동작 4개(추가·전환·삭제·초기화)뿐이라 상태 관리나
  컴포넌트 체계가 풀어 줄 문제가 없다. 원칙 III(단순성)에 부합한다.
- **Alternatives considered**: React/Vue 등 UI 프레임워크(빌드 단계와 의존성이 생기고
  이 규모에서 얻는 것이 없음), TypeScript(컴파일 단계가 필요해 "파일을 바로 연다"는
  제약과 충돌).

## R3. 스크립트 로딩 방식

- **Decision**: ES 모듈이 아닌 클래식 스크립트 2개를 `<script src>`로 순서대로 불러온다.
  `todo-core.js`는 브라우저에서는 전역 `TodoCore` 객체로, Node.js에서는
  `module.exports`로 같은 함수를 노출한다. `todo-app.js`는 전역 `TodoApp.mount`를
  노출하고, 페이지에서는 로드 시 한 번 호출된다.
- **Rationale**: 주요 브라우저는 `file://`로 연 페이지에서 `<script type="module">`
  로딩을 출처 정책으로 막는다. 모듈을 쓰면 로컬 정적 서버가 필요해져 "서버 없이"라는
  선택과 어긋난다. 클래식 스크립트는 파일을 더블클릭해 여는 것만으로 동작한다.
- **Alternatives considered**: ES 모듈 + 로컬 정적 서버(실행에 서버 명령이 필요해짐),
  번들러로 단일 파일 생성(빌드 단계와 의존성 추가), 모든 코드를 한 파일에(순수 로직을
  브라우저 없이 단위 테스트하기 어려워짐).

## R4. 저장소

- **Decision**: `localStorage`의 키 `sdd.todos.v1` 하나에 전체 목록을 JSON 문서로
  저장한다. 형식은 [contracts/storage-format.md](./contracts/storage-format.md).
- **Rationale**: 브라우저를 닫아도 유지되고(FR-011), 동기 API라 코드가 단순하며, 수백 개
  규모(약 수십 KB)는 용량 한도(보통 수 MB)에 한참 못 미친다.
- **Alternatives considered**: IndexedDB(비동기 API와 스키마 관리가 필요, 이 규모에
  과함), 쿠키(용량이 작고 용도가 다름), `sessionStorage`(탭을 닫으면 사라져 FR-011 위반).

## R5. 저장소와 화면의 일관성

- **Decision**: 메모리에 목록을 따로 들고 있지 않는다. 모든 사용자 동작은
  "저장소에서 읽기 → 규칙 적용 → 저장소에 쓰기 → 화면 다시 그리기" 순서로 처리한다.
  쓰기가 실패하면 화면은 바꾸지 않고 안내를 표시한다.
- **Rationale**: 같은 페이지를 두 탭에 열어 한쪽에서 삭제한 할 일을 다른 쪽에서
  완료·삭제하려는 경우가 FR-012("존재하지 않는 할 일")의 실제 발생 경로다. 매번
  저장소를 읽으면 이 경우가 자연스럽게 감지되고, 한 탭의 오래된 상태가 다른 탭의 변경을
  덮어쓰지 않는다. 100개 규모에서 매 동작 전체 읽기·쓰기·다시 그리기는 SC-003(1초)에
  비해 무시할 만한 비용이다.
- **Alternatives considered**: 메모리 상태 + 변경분만 갱신(더 빠르지만 탭 간 덮어쓰기
  문제가 생기고 코드가 늘어남), `storage` 이벤트로 탭 간 실시간 동기화(명세에 없는 기능).

## R6. 읽을 수 없는 데이터 처리 (FR-013, FR-014)

- **Decision**: 저장된 값이 JSON으로 해석되지 않거나 형식 계약에 맞지 않으면 오류 안내를
  표시하고, 추가·전환·삭제를 모두 비활성화해 어떤 쓰기도 일어나지 않게 한다. 안내와 함께
  "저장된 데이터 초기화" 버튼을 보여 주고, 사용자가 확인 대화상자에서 동의한 경우에만
  빈 목록으로 덮어쓴다.
- **Rationale**: FR-013은 확인 없는 덮어쓰기를 금지한다. 쓰기를 막기만 하고 회복 수단이
  없으면 앱을 영구히 쓸 수 없게 되므로, 확인을 거친 초기화를 명세에 FR-014로 추가했다.
- **Alternatives considered**: 조용히 빈 목록으로 시작(FR-013 위반), 손상된 데이터의
  부분 복구(복잡하고 명세에 없음), 손상 데이터를 다른 키로 백업한 뒤 초기화(명세에 없는
  기능).

## R7. 식별자와 순서

- **Decision**: 할 일마다 정수 `id`를 부여한다. 저장 문서의 `nextId`를 사용하고 1씩
  올리며, 삭제된 `id`는 재사용하지 않는다. 표시 순서는 저장 배열의 순서(추가 순)다.
- **Rationale**: 내용 중복을 허용하므로(명세 Edge Cases) 내용으로는 구분할 수 없다.
  배열 위치를 식별자로 쓰면 삭제 후 다른 항목을 가리키게 된다. `id`를 재사용하지 않아야
  다른 탭에서 삭제된 항목을 "존재하지 않음"으로 정확히 판정할 수 있다(FR-012).
- **Alternatives considered**: 배열 인덱스(삭제 시 어긋남), UUID(이 규모에 불필요하게
  길고 테스트 기댓값을 쓰기 불편함), 타임스탬프(같은 밀리초에 충돌 가능).

## R8. 내용 길이 계산

- **Decision**: 앞뒤 공백을 제거한 뒤 유니코드 코드 포인트 수로 센다
  (`Array.from(text).length`). 1 이상 200 이하만 허용한다.
- **Rationale**: JavaScript의 `length`는 UTF-16 단위라 이모지 한 글자가 2로 계산되어
  사용자가 보는 글자 수와 어긋난다. 한글 완성형은 어느 방식이든 1로 센다.
- **Alternatives considered**: `String.length`(이모지에서 오차), 자소 단위
  분할(`Intl.Segmenter`, 가장 정확하나 이 요구에는 과함).

## R9. 테스트 전략

- **Decision**: Node.js 내장 테스트 러너를 쓴다. 두 층으로 나눈다.
  - 단위 테스트: `todo-core.js`를 `require`해 검증·추가·전환·삭제·직렬화 규칙을 검증.
  - 인수 테스트: jsdom에 `index.html` 마크업을 올리고(`url`은 `http://localhost/`,
    `runScripts: "outside-only"`), `index.html`이 불러오는 것과 같은 스크립트 파일을 같은
    순서로 창 안에서 실행한 뒤, 입력·클릭 이벤트를 보내고 화면 내용과 `localStorage`를
    확인한다. "종료 후 다시 시작" 시나리오는 같은 저장 내용으로 새 jsdom 창을 만들어
    재현한다.
- **Rationale**: 내장 러너는 의존성이 없다. jsdom은 `localStorage`를 제공하므로 저장소를
  흉내 낼 가짜 구현이 필요 없고, 실제 마크업과 실제 스크립트를 그대로 검증한다. 스토리별
  테스트 파일로 원칙 II의 독립 테스트 요건을 충족한다.
- **Alternatives considered**: Vitest/Jest(의존성이 크고 내장 러너로 충분), Playwright
  (실제 브라우저라 가장 충실하지만 브라우저 바이너리 설치가 필요), 수동 테스트만(원칙 II
  위반).
- **주의**: jsdom은 화면 배치와 실제 렌더링 시간을 다루지 않는다. SC-003/SC-004의 1초
  기준과 `file://`로 여는 동작은 [quickstart.md](./quickstart.md)의 수동 확인 절차로
  검증한다.

## R10. 린트

- **Decision**: ESLint의 권장 규칙 집합(`@eslint/js` recommended)을 그대로 쓰고,
  `src/`는 브라우저 스크립트, `tests/`는 Node.js CommonJS 환경으로 설정한다.
- **Rationale**: 원칙 IV의 린트 게이트를 최소 설정으로 충족한다.
- **Alternatives considered**: 스타일 규칙 집합이나 포매터 추가(이 규모에 불필요),
  린트 생략(헌법 위반).

## R11. 접근성과 표시

- **Decision**: 목록은 `<ul>`, 완료 전환은 항목마다 `<input type="checkbox">`, 삭제는
  `<button>`으로 만든다. 안내 문구는 `role="status"`(일반 안내)와 `role="alert"`(오류)
  영역에 표시한다. 완료 항목은 취소선과 함께 체크 상태로 구분한다.
- **Rationale**: 기본 HTML 요소만으로 키보드 조작과 화면 낭독기 지원이 되고(SC-001),
  역할·상태가 표준 속성으로 드러나 인수 테스트가 구현 세부가 아닌 화면 계약에 기대게
  된다.
- **Alternatives considered**: `<div>` + 클릭 핸들러(접근성 속성을 직접 구현해야 함).
