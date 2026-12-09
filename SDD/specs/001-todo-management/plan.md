# Implementation Plan: Todo 관리

**Branch**: `001-todo-management` | **Date**: 2026-12-09 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-todo-management/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

한 명의 사용자가 할 일을 추가하고, 완료/미완료로 전환하고, 삭제하며, 그 결과가 다시
열어도 유지되는 Todo 목록을 만든다.

기술 접근: 서버 없이 브라우저에서 `index.html`을 직접 열어 쓰는 정적 웹 앱으로 구현한다.
프레임워크와 빌드 단계 없이 일반 HTML/CSS/JavaScript만 사용하고, 데이터는 브라우저의
`localStorage`에 JSON으로 저장한다. 할 일 규칙(검증·추가·전환·삭제·직렬화)은 DOM과
무관한 순수 로직 파일로 분리해 단위 테스트하고, 인수 시나리오는 jsdom으로 실제
`index.html`과 스크립트를 올려 화면 수준에서 테스트한다.

## Technical Context

**Language/Version**: JavaScript (ES2020, 브라우저 클래식 스크립트), HTML5, CSS3. 개발
도구 실행용 Node.js 22 LTS 이상

**Primary Dependencies**: 실행 시 의존성 없음. 개발 의존성은 jsdom(인수 테스트용 DOM),
ESLint(린트, 공식 규칙 패키지 `@eslint/js` 포함) 두 가지

**Storage**: 브라우저 `localStorage`, 키 `sdd.todos.v1`에 JSON 문서 1개
([contracts/storage-format.md](./contracts/storage-format.md))

**Testing**: Node.js 내장 테스트 러너(`node --test`) + `node:assert`. 인수 테스트는 jsdom

**Target Platform**: 최신 데스크톱 브라우저(Chrome, Edge, Firefox, Safari의 현재 버전).
`index.html`을 파일로 직접 열어(`file://`) 동작해야 함

**Project Type**: 서버 없는 단일 페이지 정적 웹 앱

**Performance Goals**: 할 일 100개 목록에서 추가·전환·삭제 후 1초 안에 화면 갱신
(SC-003, SC-004)

**Constraints**: 서버·네트워크 요청 없음(오프라인 동작), 빌드 단계 없음, 실행 시 외부
라이브러리 없음, 내용 1~200자(FR-004)

**Scale/Scope**: 사용자 1명, 할 일 수백 개 이내, 화면 1개

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 게이트 | 설계 전 | 설계 후 |
|------|--------|---------|---------|
| I. 명세 우선 | `spec.md`가 있고 `[NEEDS CLARIFICATION]`이 없다. 명세에 없는 동작을 계획에 넣지 않는다 | PASS | PASS (아래 주 1) |
| II. 테스트 우선 | 세 사용자 스토리의 인수 시나리오 15개와 FR-012를 구현 전에 실패하는 테스트로 작성할 수 있다. 스토리별로 독립 테스트 가능하다 | PASS | PASS |
| III. 단순성 | 명세 요구를 충족하는 가장 단순한 설계다. 새 외부 의존성은 Complexity Tracking에 기록한다 | PASS (주 2) | PASS (주 2) |
| IV. 품질 게이트 | 병합 전 `npm test`와 `npm run lint`가 통과해야 한다. 오류를 조용히 무시하지 않는다 | PASS | PASS (주 3) |
| V. 추적성 | 계약과 데이터 모델의 각 규칙이 FR 번호로 추적된다 | PASS | PASS |
| 추가 제약 | 산출물은 한국어. 기술 스택 결정 근거를 기록한다. 비밀 정보 없음 | PASS | PASS |

- 주 1: 설계 중 "읽을 수 없는 데이터를 만난 뒤 사용자가 어떻게 계속 쓰는가"가 명세에
  없음을 확인했다. 원칙 I에 따라 코드가 아니라 명세를 먼저 고쳐 FR-014(사용자 확인 후
  초기화)와 User Story 1의 인수 시나리오 6·7을 추가했다.
- 주 2: 개발 의존성 2개(jsdom, ESLint)와 개발 도구용 Node.js 도입은 Complexity
  Tracking에 근거를 기록했다. 실행 시 의존성은 0개다.
- 주 3: 타입 검사는 일반 JavaScript 스택이라 해당 없음. 저장 실패·읽기 실패는 모두
  화면 안내로 보고한다([contracts/ui-contract.md](./contracts/ui-contract.md)의 안내 문구 표).

**게이트 결과**: 위반 없음. Phase 0과 Phase 1 이후 재평가 모두 통과.

## Project Structure

### Documentation (this feature)

```text
specs/001-todo-management/
├── plan.md              # 이 파일
├── research.md          # Phase 0: 기술 결정과 근거
├── data-model.md        # Phase 1: 엔티티, 검증 규칙, 상태 전이
├── quickstart.md        # Phase 1: 실행·검증 안내
├── contracts/
│   ├── ui-contract.md       # 화면 요소와 안내 문구 계약
│   └── storage-format.md    # localStorage 저장 형식 계약
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks 가 생성 (이 명령에서는 만들지 않음)
```

### Source Code (repository root)

경로는 Spec Kit 프로젝트 루트(`SDD/`) 기준이다.

```text
index.html               # 화면 마크업. 아래 두 스크립트를 순서대로 불러온다
src/
├── todo-core.js         # 순수 로직: 내용 검증, 추가/전환/삭제, 저장 문서 직렬화·해석
├── todo-app.js          # 저장소 읽기·쓰기, 화면 그리기, 이벤트 연결
└── styles.css           # 완료 항목 구분 등 최소한의 스타일

tests/
├── helpers/
│   └── load-app.js      # jsdom에 index.html과 스크립트를 올리는 공통 도우미
├── unit/
│   └── todo-core.test.js
└── acceptance/
    ├── foundation.test.js         # 저장된 목록 표시, 빈 목록, 읽기 불가 안내 (공통)
    ├── us1-add-list.test.js       # User Story 1 인수 시나리오 (FR-013, FR-014 포함)
    ├── us2-complete.test.js       # User Story 2 인수 시나리오 (FR-012 포함)
    └── us3-delete.test.js         # User Story 3 인수 시나리오 (FR-012 포함)

package.json             # scripts: test, lint / devDependencies: jsdom, eslint, @eslint/js
package-lock.json
.gitignore               # node_modules/ 등
eslint.config.js
```

**Structure Decision**: 단일 프로젝트 구조를 쓴다. 화면이 하나뿐이고 서버가 없으므로
frontend/backend 분리나 models/services 같은 계층 디렉터리는 두지 않는다. 소스는
"DOM을 모르는 규칙"(`todo-core.js`)과 "화면·저장소 연결"(`todo-app.js`) 두 파일로만
나눈다. 이 분리는 규칙을 브라우저 없이 단위 테스트하기 위한 것이다. 테스트는 사용자
스토리별 파일로 나눠 각 스토리를 독립적으로 실행·검증할 수 있게 한다.

## Complexity Tracking

위반은 없으나, 헌법 원칙 III이 새 외부 의존성 도입 시 기록을 요구하므로 남긴다.

| 도입 항목 | 필요한 이유 | 더 단순한 대안을 기각한 이유 |
|-----------|-------------|------------------------------|
| Node.js (개발 도구 전용) | 원칙 II·IV가 요구하는 자동 테스트와 린트를 실행할 환경이 필요하다. 현재 기기에 미설치라 설치가 선행되어야 한다 | 브라우저에서 수동 확인만 하는 방식은 "구현 전 실패하는 테스트"와 병합 게이트를 충족하지 못한다 |
| jsdom (devDependency) | 인수 시나리오가 "목록에 표시된다", "안내가 표시된다"처럼 화면 결과를 요구하므로 DOM 수준 검증이 필요하다 | 순수 로직만 테스트하면 화면 연결 부분이 검증되지 않는다. 실제 브라우저 자동화 도구(Playwright 등)는 브라우저 바이너리 설치까지 필요해 더 무겁다 |
| ESLint (devDependency) | 원칙 IV의 린트 게이트 | 린트 없이 진행하면 헌법 위반이다. 자체 검사 스크립트를 만드는 것은 더 복잡하다 |
