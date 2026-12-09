"use strict";

// User Story 2 - 할 일 완료 처리 (spec.md)
// 기준: contracts/ui-contract.md "완료 처리와 되돌리기", contracts/storage-format.md
// 초기 목록은 저장 형식으로 심는다 (추가·삭제 기능에 의존하지 않는다).

const { describe, test } = require("node:test");
const assert = require("node:assert/strict");

const { loadApp, storageDoc, manyTodos, MESSAGES } = require("../helpers/load-app.js");

const threeTodos = () => [
  { id: 1, text: "우유 사기", done: false },
  { id: 2, text: "책 반납", done: false },
  { id: 3, text: "운동하기", done: false },
];

describe("User Story 2 인수 시나리오", () => {
  test("1. 미완료 할 일을 완료 처리하면 완료 상태로 구분되어 표시된다", () => {
    const app = loadApp({ stored: storageDoc([{ id: 1, text: "우유 사기", done: false }]) });

    app.item(1).toggle.click();

    assert.equal(app.item(1).done, true);
    assert.equal(app.item(1).el.dataset.done, "true");
    assert.equal(app.item(1).toggle.checked, true);
    assert.deepEqual(app.saved(), storageDoc([{ id: 1, text: "우유 사기", done: true }]));
  });

  test("2. 3개 중 1개를 완료 처리하면 나머지 2개는 미완료 그대로이고 순서가 바뀌지 않는다", () => {
    const app = loadApp({ stored: storageDoc(threeTodos()) });

    app.item(2).toggle.click();

    const expected = [
      { id: 1, text: "우유 사기", done: false },
      { id: 2, text: "책 반납", done: true },
      { id: 3, text: "운동하기", done: false },
    ];
    assert.deepEqual(app.shown(), expected);
    assert.deepEqual(app.saved(), storageDoc(expected));
  });

  test("3. 완료 상태의 할 일을 미완료로 되돌리면 다시 미완료로 표시된다", () => {
    const app = loadApp({ stored: storageDoc([{ id: 1, text: "우유 사기", done: true }]) });
    assert.equal(app.item(1).toggle.checked, true);

    app.item(1).toggle.click();

    assert.equal(app.item(1).done, false);
    assert.equal(app.item(1).toggle.checked, false);
    assert.equal(app.saved().todos[0].done, false);
  });

  test("4. 완료 처리한 뒤 종료 후 다시 시작해도 완료 상태로 표시된다", () => {
    const first = loadApp({ stored: storageDoc(threeTodos()) });
    first.item(1).toggle.click();

    const second = first.reopen();

    assert.equal(second.item(1).done, true);
    assert.equal(second.item(1).toggle.checked, true);
    assert.equal(second.item(2).done, false);
    assert.equal(second.item(3).done, false);
  });
});

describe("User Story 2 추가 검증", () => {
  test("각 항목에 완료 체크박스가 있고 체크 상태가 완료 여부와 일치한다", () => {
    const todos = [
      { id: 1, text: "우유 사기", done: true },
      { id: 2, text: "책 반납", done: false },
    ];
    const app = loadApp({ stored: storageDoc(todos) });

    for (const item of app.items()) {
      assert.equal(item.toggle.tagName, "INPUT");
      assert.equal(item.toggle.type, "checkbox");
    }
    assert.deepEqual(
      app.items().map((item) => item.toggle.checked),
      [true, false],
    );
  });

  test("다른 탭에서 이미 완료된 할 일을 다시 완료 처리해도 오류가 아니다", () => {
    const app = loadApp({ stored: storageDoc(threeTodos()) });
    const elsewhere = threeTodos();
    elsewhere[0].done = true;
    app.writeStorage(storageDoc(elsewhere));

    app.item(1).toggle.click();

    assert.deepEqual(app.message(), { text: "", role: "status" });
    assert.deepEqual(app.shown(), elsewhere);
    assert.deepEqual(app.saved(), storageDoc(elsewhere));
  });

  test("이미 삭제된 할 일을 완료 처리하면 안내가 표시되고 목록이 다시 그려진다 (FR-012)", () => {
    const app = loadApp({ stored: storageDoc(threeTodos()) });
    const remaining = threeTodos().filter((todo) => todo.id !== 2);
    const elsewhere = storageDoc(remaining, 4);
    app.writeStorage(elsewhere);

    app.item(2).toggle.click();

    assert.deepEqual(app.message(), { text: MESSAGES.NOT_FOUND, role: "alert" });
    assert.deepEqual(app.shown(), remaining);
    assert.deepEqual(app.saved(), elsewhere);
  });

  test("오류 안내가 표시된 뒤 완료 처리에 성공하면 안내가 비워진다", () => {
    const app = loadApp({ stored: storageDoc(threeTodos()) });
    app.writeStorage(storageDoc(threeTodos().filter((todo) => todo.id !== 2), 4));
    app.item(2).toggle.click();
    assert.equal(app.message().role, "alert");

    app.item(1).toggle.click();

    assert.deepEqual(app.message(), { text: "", role: "status" });
    assert.equal(app.item(1).done, true);
  });

  test("완료 처리 중 저장에 실패하면 안내가 표시되고 화면은 그대로다", () => {
    const stored = storageDoc(threeTodos());
    const app = loadApp({ stored });
    const restore = app.failWrites();

    app.item(1).toggle.click();
    restore();

    assert.deepEqual(app.message(), { text: MESSAGES.STORAGE_WRITE_FAILED, role: "alert" });
    assert.deepEqual(app.shown(), stored.todos);
    assert.equal(app.item(1).toggle.checked, false);
    assert.deepEqual(app.saved(), stored);
  });

  test("100개 중 50번째를 완료 처리하면 그 항목만 바뀐다 (SC-004)", () => {
    const app = loadApp({ stored: storageDoc(manyTodos(100)) });

    app.item(50).toggle.click();

    const expected = manyTodos(100);
    expected[49].done = true;
    assert.deepEqual(app.shown(), expected);
    assert.deepEqual(app.saved(), storageDoc(expected));
  });
});
