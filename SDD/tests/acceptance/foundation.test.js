"use strict";

// 모든 스토리가 공유하는 화면 동작: 저장된 목록 표시, 빈 목록 안내, 읽기 불가 안내.
// 기준: contracts/ui-contract.md "페이지 열기", contracts/storage-format.md

const { test } = require("node:test");
const assert = require("node:assert/strict");

const { loadApp, storageDoc, MESSAGES } = require("../helpers/load-app.js");

test("저장된 할 일이 저장 순서대로 내용·완료 여부와 함께 표시된다 (FR-005)", () => {
  const todos = [
    { id: 1, text: "우유 사기", done: true },
    { id: 3, text: "책 반납", done: false },
    { id: 4, text: "운동하기", done: false },
  ];
  const app = loadApp({ stored: storageDoc(todos) });

  assert.deepEqual(app.shown(), todos);
  assert.deepEqual(
    app.items().map((item) => item.el.dataset.done),
    ["true", "false", "false"],
  );
  assert.equal(app.isVisible("todo-list"), true);
  assert.equal(app.isVisible("empty-message"), false);
  assert.equal(app.message().text, "");
});

test("저장값이 없으면 빈 목록 안내가 보인다 (FR-006)", () => {
  const app = loadApp();

  assert.equal(app.items().length, 0);
  assert.equal(app.q("todo-list").children.length, 0);
  assert.equal(app.isVisible("empty-message"), true);
  assert.equal(app.q("empty-message").textContent, MESSAGES.EMPTY_LIST);
  assert.equal(app.raw(), null);
});

test("할 일 내용은 HTML로 해석되지 않고 글자 그대로 표시된다", () => {
  const text = '<b>굵게</b><img src=x onerror="alert(1)">';
  const app = loadApp({ stored: storageDoc([{ id: 1, text, done: false }]) });

  assert.equal(app.item(1).text, text);
  assert.equal(app.item(1).el.querySelector("b, img"), null);
});

test("읽을 수 없는 저장값이면 안내가 표시되고 저장값은 그대로다 (FR-013)", () => {
  const broken = "{ 깨진 데이터";
  const app = loadApp({ stored: broken });

  assert.deepEqual(app.message(), { text: MESSAGES.UNREADABLE, role: "alert" });
  assert.equal(app.items().length, 0);
  assert.equal(app.isVisible("empty-message"), false);
  assert.equal(app.raw(), broken);
});
