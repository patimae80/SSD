"use strict";

// User Story 1 - 할 일 추가와 목록 확인 (spec.md)
// 기준: contracts/ui-contract.md "추가"·"읽기 불가 상태"·"안내 문구", contracts/storage-format.md

const { describe, test } = require("node:test");
const assert = require("node:assert/strict");

const { loadApp, storageDoc, manyTodos, MESSAGES } = require("../helpers/load-app.js");

const BROKEN = "{ 깨진 데이터";

describe("User Story 1 인수 시나리오", () => {
  test("1. 할 일이 없으면 할 일이 없다는 안내가 표시된다", () => {
    const app = loadApp();

    assert.equal(app.isVisible("empty-message"), true);
    assert.equal(app.q("empty-message").textContent, MESSAGES.EMPTY_LIST);
    assert.equal(app.items().length, 0);
  });

  test("2. 빈 목록에 '우유 사기'를 추가하면 미완료 상태로 표시된다", () => {
    const app = loadApp();

    app.add("우유 사기");

    assert.deepEqual(app.shown(), [{ id: 1, text: "우유 사기", done: false }]);
    assert.equal(app.isVisible("empty-message"), false);
    assert.deepEqual(app.saved(), storageDoc([{ id: 1, text: "우유 사기", done: false }]));
  });

  test("3. 2개가 있을 때 추가하면 3개가 추가한 순서대로 표시되고 새 할 일이 맨 마지막이다", () => {
    const existing = [
      { id: 1, text: "우유 사기", done: false },
      { id: 2, text: "책 반납", done: true },
    ];
    const app = loadApp({ stored: storageDoc(existing) });

    app.add("운동하기");

    const expected = [...existing, { id: 3, text: "운동하기", done: false }];
    assert.deepEqual(app.shown(), expected);
    assert.deepEqual(app.saved(), storageDoc(expected));
  });

  for (const [name, text] of [
    ["내용 없음", ""],
    ["공백만", "   "],
  ]) {
    test(`4. ${name}: 추가되지 않고 내용을 입력하라는 안내가 표시된다`, () => {
      const app = loadApp();

      app.add(text);

      assert.equal(app.items().length, 0);
      assert.deepEqual(app.message(), { text: MESSAGES.EMPTY_TEXT, role: "alert" });
      assert.equal(app.raw(), null);
    });
  }

  test("5. 3개가 있을 때 종료 후 다시 시작하면 같은 3개가 같은 순서와 상태로 표시된다", () => {
    const first = loadApp({
      stored: storageDoc([{ id: 1, text: "우유 사기", done: true }]),
    });
    first.add("책 반납");
    first.add("운동하기");
    const before = first.shown();
    assert.equal(before.length, 3);

    const second = first.reopen();

    assert.deepEqual(second.shown(), before);
    assert.deepEqual(second.shown(), [
      { id: 1, text: "우유 사기", done: true },
      { id: 2, text: "책 반납", done: false },
      { id: 3, text: "운동하기", done: false },
    ]);
  });

  test("6. 데이터를 읽을 수 없으면 안내가 표시되고, 추가할 수 없으며, 저장된 데이터는 그대로다", () => {
    const app = loadApp({ stored: BROKEN });

    assert.deepEqual(app.message(), { text: MESSAGES.UNREADABLE, role: "alert" });
    assert.equal(app.q("new-todo-input").disabled, true);
    assert.equal(app.q("add-button").disabled, true);
    assert.equal(app.isVisible("todo-list"), false);
    assert.equal(app.isVisible("empty-message"), false);
    assert.equal(app.isVisible("reset-button"), true);

    app.add("우유 사기");

    assert.equal(app.items().length, 0);
    assert.equal(app.raw(), BROKEN);
  });

  test("7. 초기화를 선택하고 확인하면 빈 목록으로 시작해 다시 추가할 수 있다", () => {
    const app = loadApp({ stored: BROKEN, confirmAnswer: true });

    app.q("reset-button").click();

    assert.deepEqual(app.confirmCalls, [MESSAGES.RESET_CONFIRM]);
    assert.deepEqual(app.saved(), storageDoc([]));
    assert.equal(app.message().text, "");
    assert.equal(app.isVisible("reset-button"), false);
    assert.equal(app.isVisible("todo-list"), true);
    assert.equal(app.isVisible("empty-message"), true);
    assert.equal(app.q("new-todo-input").disabled, false);
    assert.equal(app.q("add-button").disabled, false);

    app.add("우유 사기");

    assert.deepEqual(app.shown(), [{ id: 1, text: "우유 사기", done: false }]);
  });

  test("7. 초기화 확인을 취소하면 아무것도 바뀌지 않는다", () => {
    const app = loadApp({ stored: BROKEN, confirmAnswer: false });

    app.q("reset-button").click();

    assert.deepEqual(app.confirmCalls, [MESSAGES.RESET_CONFIRM]);
    assert.equal(app.raw(), BROKEN);
    assert.deepEqual(app.message(), { text: MESSAGES.UNREADABLE, role: "alert" });
    assert.equal(app.isVisible("reset-button"), true);
    assert.equal(app.q("new-todo-input").disabled, true);
  });
});

describe("User Story 1 추가 검증", () => {
  test("정상 상태에서는 초기화 버튼이 보이지 않는다", () => {
    assert.equal(loadApp().isVisible("reset-button"), false);
    const app = loadApp({ stored: storageDoc(manyTodos(2)) });
    assert.equal(app.isVisible("reset-button"), false);
  });

  test("추가에 성공하면 입력란이 비워지고 포커스가 입력란에 남는다", () => {
    const app = loadApp();

    app.add("우유 사기");

    const input = app.q("new-todo-input");
    assert.equal(input.value, "");
    assert.equal(app.document.activeElement, input);
  });

  test("추가에 성공하면 이전 오류 안내가 비워진다", () => {
    const app = loadApp();
    app.add("");
    assert.equal(app.message().role, "alert");

    app.add("우유 사기");

    assert.deepEqual(app.message(), { text: "", role: "status" });
  });

  test("앞뒤 공백은 제거되어 표시·저장된다", () => {
    const app = loadApp();

    app.add("   우유 사기  ");

    assert.equal(app.item(1).text, "우유 사기");
    assert.equal(app.saved().todos[0].text, "우유 사기");
  });

  test("200자는 추가된다", () => {
    const app = loadApp();

    app.add("가".repeat(200));

    assert.equal(app.items().length, 1);
    assert.equal(app.message().text, "");
  });

  test("201자는 추가되지 않고 길이 제한 안내가 표시되며 입력 내용은 남는다 (FR-004)", () => {
    const existing = storageDoc(manyTodos(1));
    const app = loadApp({ stored: existing });
    const tooLong = "가".repeat(201);

    app.add(tooLong);

    assert.deepEqual(app.message(), { text: MESSAGES.TEXT_TOO_LONG, role: "alert" });
    assert.equal(app.items().length, 1);
    assert.deepEqual(app.saved(), existing);
    assert.equal(app.q("new-todo-input").value, tooLong);
  });

  test("이미 있는 내용과 같은 할 일도 별개로 추가된다", () => {
    const app = loadApp();

    app.add("우유 사기");
    app.add("우유 사기");

    assert.deepEqual(app.shown(), [
      { id: 1, text: "우유 사기", done: false },
      { id: 2, text: "우유 사기", done: false },
    ]);
  });

  test("폼 제출이 페이지 이동을 일으키지 않는다", () => {
    const app = loadApp();

    app.add("우유 사기");

    assert.deepEqual(app.pageErrors, []);
  });

  test("추가 중 저장에 실패하면 안내가 표시되고 목록은 그대로다", () => {
    const existing = storageDoc(manyTodos(2));
    const app = loadApp({ stored: existing });
    const restore = app.failWrites();

    app.add("운동하기");
    restore();

    assert.deepEqual(app.message(), { text: MESSAGES.STORAGE_WRITE_FAILED, role: "alert" });
    assert.deepEqual(app.shown(), existing.todos);
    assert.deepEqual(app.saved(), existing);
  });

  test("초기화 중 저장에 실패하면 읽기 불가 상태가 유지되고 저장 실패를 알린다", () => {
    const app = loadApp({ stored: BROKEN, confirmAnswer: true });
    const restore = app.failWrites();

    app.q("reset-button").click();
    restore();

    assert.deepEqual(app.message(), { text: MESSAGES.STORAGE_WRITE_FAILED, role: "alert" });
    assert.equal(app.raw(), BROKEN);
    assert.equal(app.isVisible("reset-button"), true);
    assert.equal(app.q("new-todo-input").disabled, true);
  });

  test("초기화를 확인했지만 그사이 다른 탭이 데이터를 되살렸다면 덮어쓰지 않고 그 목록을 보여 준다", () => {
    const app = loadApp({ stored: BROKEN, confirmAnswer: true });
    const elsewhere = storageDoc(manyTodos(2));
    app.writeStorage(elsewhere);

    app.q("reset-button").click();

    assert.deepEqual(app.saved(), elsewhere);
    assert.deepEqual(app.shown(), elsewhere.todos);
    assert.equal(app.message().text, "");
    assert.equal(app.isVisible("reset-button"), false);
  });

  test("100개가 있을 때 추가하면 101번째로 표시되고 기존 100개는 그대로다 (SC-004)", () => {
    const existing = manyTodos(100);
    const app = loadApp({ stored: storageDoc(existing) });

    app.add("새 할 일");

    const expected = [...existing, { id: 101, text: "새 할 일", done: false }];
    assert.deepEqual(app.shown(), expected);
    assert.deepEqual(app.saved(), storageDoc(expected));
  });
});
