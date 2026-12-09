"use strict";

// User Story 3 - 할 일 삭제 (spec.md)
// 기준: contracts/ui-contract.md "삭제", contracts/storage-format.md
// 초기 목록은 저장 형식으로 심는다 (추가·완료 기능에 의존하지 않는다).

const { describe, test } = require("node:test");
const assert = require("node:assert/strict");

const { loadApp, storageDoc, manyTodos, MESSAGES } = require("../helpers/load-app.js");

const threeTodos = () => [
  { id: 1, text: "우유 사기", done: true },
  { id: 2, text: "책 반납", done: false },
  { id: 3, text: "운동하기", done: false },
];

describe("User Story 3 인수 시나리오", () => {
  test("1. 3개 중 1개를 삭제하면 나머지 2개만 기존 순서와 상태 그대로 표시된다", () => {
    const app = loadApp({ stored: storageDoc(threeTodos()) });

    app.item(2).deleteButton.click();

    const expected = [
      { id: 1, text: "우유 사기", done: true },
      { id: 3, text: "운동하기", done: false },
    ];
    assert.deepEqual(app.shown(), expected);
    assert.deepEqual(app.saved(), storageDoc(expected, 4));
  });

  test("2. 완료 상태의 할 일도 삭제할 수 있다", () => {
    const app = loadApp({ stored: storageDoc(threeTodos()) });
    assert.equal(app.item(1).done, true);

    app.item(1).deleteButton.click();

    assert.equal(app.item(1), undefined);
    assert.deepEqual(
      app.shown().map((todo) => todo.id),
      [2, 3],
    );
  });

  test("3. 삭제한 뒤 종료 후 다시 시작해도 삭제한 할 일은 다시 나타나지 않는다", () => {
    const first = loadApp({ stored: storageDoc(threeTodos()) });
    first.item(2).deleteButton.click();

    const second = first.reopen();

    assert.deepEqual(second.shown(), [
      { id: 1, text: "우유 사기", done: true },
      { id: 3, text: "운동하기", done: false },
    ]);
  });

  test("4. 하나뿐인 할 일을 삭제하면 할 일이 없다는 안내가 표시된다", () => {
    const app = loadApp({ stored: storageDoc([{ id: 1, text: "우유 사기", done: false }]) });
    assert.equal(app.isVisible("empty-message"), false);

    app.item(1).deleteButton.click();

    assert.equal(app.items().length, 0);
    assert.equal(app.isVisible("empty-message"), true);
    assert.equal(app.q("empty-message").textContent, MESSAGES.EMPTY_LIST);
    assert.deepEqual(app.saved(), storageDoc([], 2));
  });
});

describe("User Story 3 추가 검증", () => {
  test("각 항목에 이름이 '삭제'인 삭제 버튼이 있다", () => {
    const app = loadApp({ stored: storageDoc(threeTodos()) });

    for (const item of app.items()) {
      assert.equal(item.deleteButton.tagName, "BUTTON");
      assert.equal(item.deleteButton.type, "button");
      assert.equal(item.deleteButton.textContent, "삭제");
    }
  });

  test("확인을 묻지 않고 즉시 삭제한다", () => {
    const app = loadApp({ stored: storageDoc(threeTodos()), confirmAnswer: false });

    app.item(2).deleteButton.click();

    assert.deepEqual(app.confirmCalls, []);
    assert.equal(app.item(2), undefined);
  });

  test("삭제한 id는 다시 쓰이지 않는다", () => {
    const app = loadApp({ stored: storageDoc(threeTodos()) });

    app.item(3).deleteButton.click();

    assert.equal(app.saved().nextId, 4);
  });

  test("이미 삭제된 할 일을 삭제하면 안내가 표시되고 목록이 다시 그려진다 (FR-012)", () => {
    const app = loadApp({ stored: storageDoc(threeTodos()) });
    const remaining = threeTodos().filter((todo) => todo.id !== 2);
    const elsewhere = storageDoc(remaining, 4);
    app.writeStorage(elsewhere);

    app.item(2).deleteButton.click();

    assert.deepEqual(app.message(), { text: MESSAGES.NOT_FOUND, role: "alert" });
    assert.deepEqual(app.shown(), remaining);
    assert.deepEqual(app.saved(), elsewhere);
  });

  test("오류 안내가 표시된 뒤 삭제에 성공하면 안내가 비워진다", () => {
    const app = loadApp({ stored: storageDoc(threeTodos()) });
    app.writeStorage(storageDoc(threeTodos().filter((todo) => todo.id !== 2), 4));
    app.item(2).deleteButton.click();
    assert.equal(app.message().role, "alert");

    app.item(3).deleteButton.click();

    assert.deepEqual(app.message(), { text: "", role: "status" });
    assert.deepEqual(
      app.shown().map((todo) => todo.id),
      [1],
    );
  });

  test("삭제 중 저장에 실패하면 안내가 표시되고 화면은 그대로다", () => {
    const stored = storageDoc(threeTodos());
    const app = loadApp({ stored });
    const restore = app.failWrites();

    app.item(2).deleteButton.click();
    restore();

    assert.deepEqual(app.message(), { text: MESSAGES.STORAGE_WRITE_FAILED, role: "alert" });
    assert.deepEqual(app.shown(), stored.todos);
    assert.deepEqual(app.saved(), stored);
  });

  test("100개 중 50번째를 삭제하면 99개가 순서대로 남는다 (SC-004)", () => {
    const app = loadApp({ stored: storageDoc(manyTodos(100)) });

    app.item(50).deleteButton.click();

    const expected = manyTodos(100).filter((todo) => todo.id !== 50);
    assert.equal(app.items().length, 99);
    assert.deepEqual(app.shown(), expected);
    assert.deepEqual(app.saved(), storageDoc(expected, 101));
  });
});
