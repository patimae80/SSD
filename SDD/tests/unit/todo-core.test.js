"use strict";

// 규칙의 기준: specs/001-todo-management/data-model.md, contracts/storage-format.md

const { describe, test } = require("node:test");
const assert = require("node:assert/strict");

const TodoCore = require("../../src/todo-core.js");

const sampleList = () => ({
  nextId: 4,
  todos: [
    { id: 1, text: "우유 사기", done: true },
    { id: 3, text: "책 반납", done: false },
  ],
});

const sampleDoc = () => ({ version: 1, ...sampleList() });

describe("해석 (parse)", () => {
  test("저장값이 없으면 빈 목록이다", () => {
    assert.deepEqual(TodoCore.parse(null), { ok: true, list: { nextId: 1, todos: [] } });
  });

  test("형식에 맞는 문서는 그 목록으로 해석된다", () => {
    assert.deepEqual(TodoCore.parse(JSON.stringify(sampleDoc())), {
      ok: true,
      list: sampleList(),
    });
  });

  test("할 일이 없는 문서도 유효하다", () => {
    const raw = JSON.stringify({ version: 1, nextId: 7, todos: [] });
    assert.deepEqual(TodoCore.parse(raw), { ok: true, list: { nextId: 7, todos: [] } });
  });

  test("이모지 200자 내용은 유효하다 (코드 포인트 기준)", () => {
    const doc = { version: 1, nextId: 2, todos: [{ id: 1, text: "😀".repeat(200), done: false }] };
    assert.equal(TodoCore.parse(JSON.stringify(doc)).ok, true);
  });

  const withTodo = (todo) => JSON.stringify({ version: 1, nextId: 10, todos: [todo] });

  const unreadableCases = [
    ["JSON이 아님", "{ 깨진 데이터"],
    ["빈 문자열", ""],
    ["JSON null", "null"],
    ["객체가 아닌 배열", "[]"],
    ["version 누락", JSON.stringify({ nextId: 1, todos: [] })],
    ["version이 1이 아님", JSON.stringify({ version: 2, nextId: 1, todos: [] })],
    ["nextId 누락", JSON.stringify({ version: 1, todos: [] })],
    ["nextId가 0", JSON.stringify({ version: 1, nextId: 0, todos: [] })],
    ["nextId가 정수가 아님", JSON.stringify({ version: 1, nextId: 1.5, todos: [] })],
    ["nextId가 문자열", JSON.stringify({ version: 1, nextId: "1", todos: [] })],
    ["todos 누락", JSON.stringify({ version: 1, nextId: 1 })],
    ["todos가 배열이 아님", JSON.stringify({ version: 1, nextId: 1, todos: {} })],
    ["할 일이 객체가 아님", JSON.stringify({ version: 1, nextId: 10, todos: ["우유"] })],
    ["할 일이 null", JSON.stringify({ version: 1, nextId: 10, todos: [null] })],
    ["id 누락", withTodo({ text: "우유", done: false })],
    ["id가 0", withTodo({ id: 0, text: "우유", done: false })],
    ["id가 문자열", withTodo({ id: "1", text: "우유", done: false })],
    [
      "id 중복",
      JSON.stringify({
        version: 1,
        nextId: 10,
        todos: [
          { id: 1, text: "우유", done: false },
          { id: 1, text: "책", done: false },
        ],
      }),
    ],
    [
      "nextId가 기존 id 이하",
      JSON.stringify({ version: 1, nextId: 3, todos: [{ id: 3, text: "우유", done: false }] }),
    ],
    ["text 누락", withTodo({ id: 1, done: false })],
    ["text가 문자열이 아님", withTodo({ id: 1, text: 123, done: false })],
    ["text가 빈 문자열", withTodo({ id: 1, text: "", done: false })],
    ["text 앞에 공백", withTodo({ id: 1, text: " 우유", done: false })],
    ["text 뒤에 공백", withTodo({ id: 1, text: "우유 ", done: false })],
    ["text가 201자", withTodo({ id: 1, text: "가".repeat(201), done: false })],
    ["done 누락", withTodo({ id: 1, text: "우유" })],
    ["done이 불리언이 아님", withTodo({ id: 1, text: "우유", done: "true" })],
  ];

  for (const [name, raw] of unreadableCases) {
    test(`읽기 불가: ${name}`, () => {
      assert.deepEqual(TodoCore.parse(raw), { ok: false, error: "UNREADABLE" });
    });
  }
});

describe("직렬화 (serialize)", () => {
  test("저장 형식 문서를 만든다", () => {
    assert.deepEqual(JSON.parse(TodoCore.serialize(sampleList())), sampleDoc());
  });

  test("빈 목록을 직렬화한다", () => {
    assert.deepEqual(JSON.parse(TodoCore.serialize(TodoCore.createEmpty())), {
      version: 1,
      nextId: 1,
      todos: [],
    });
  });

  test("직렬화한 문서를 다시 해석하면 같은 목록이다", () => {
    const result = TodoCore.parse(TodoCore.serialize(sampleList()));
    assert.deepEqual(result, { ok: true, list: sampleList() });
  });
});

describe("추가 (add)", () => {
  test("맨 뒤에 미완료 할 일이 붙고 nextId가 1 늘어난다", () => {
    assert.deepEqual(TodoCore.add(sampleList(), "운동하기"), {
      ok: true,
      list: {
        nextId: 5,
        todos: [...sampleList().todos, { id: 4, text: "운동하기", done: false }],
      },
    });
  });

  test("빈 목록의 첫 할 일은 id 1이다", () => {
    const result = TodoCore.add(TodoCore.createEmpty(), "우유 사기");
    assert.deepEqual(result.list, {
      nextId: 2,
      todos: [{ id: 1, text: "우유 사기", done: false }],
    });
  });

  test("앞뒤 공백을 제거해 저장한다", () => {
    const result = TodoCore.add(TodoCore.createEmpty(), "  \t우유 사기 \n");
    assert.equal(result.list.todos[0].text, "우유 사기");
  });

  test("내용 중간의 공백은 그대로 둔다", () => {
    const result = TodoCore.add(TodoCore.createEmpty(), "우유   사기");
    assert.equal(result.list.todos[0].text, "우유   사기");
  });

  for (const [name, text] of [
    ["빈 문자열", ""],
    ["공백만", "   "],
    ["탭과 줄바꿈만", "\t\n"],
  ]) {
    test(`내용이 없으면 거부한다: ${name}`, () => {
      assert.deepEqual(TodoCore.add(sampleList(), text), { ok: false, error: "EMPTY_TEXT" });
    });
  }

  test("200자는 허용한다", () => {
    const result = TodoCore.add(TodoCore.createEmpty(), "가".repeat(200));
    assert.equal(result.ok, true);
  });

  test("201자는 거부한다", () => {
    assert.deepEqual(TodoCore.add(sampleList(), "가".repeat(201)), {
      ok: false,
      error: "TEXT_TOO_LONG",
    });
  });

  test("길이는 공백을 제거한 뒤에 센다", () => {
    const result = TodoCore.add(TodoCore.createEmpty(), `  ${"가".repeat(200)}  `);
    assert.equal(result.ok, true);
  });

  test("이모지는 한 글자로 센다: 200개 허용, 201개 거부", () => {
    assert.equal(TodoCore.add(TodoCore.createEmpty(), "😀".repeat(200)).ok, true);
    assert.deepEqual(TodoCore.add(TodoCore.createEmpty(), "😀".repeat(201)), {
      ok: false,
      error: "TEXT_TOO_LONG",
    });
  });

  test("이미 있는 내용과 같아도 별개의 할 일로 추가한다", () => {
    const result = TodoCore.add(sampleList(), "우유 사기");
    assert.equal(result.ok, true);
    assert.deepEqual(result.list.todos.at(-1), { id: 4, text: "우유 사기", done: false });
    assert.equal(result.list.todos.length, 3);
  });

  test("입력 목록을 변경하지 않는다", () => {
    const list = sampleList();
    TodoCore.add(list, "운동하기");
    TodoCore.add(list, "");
    assert.deepEqual(list, sampleList());
  });

  test("추가한 결과는 저장 형식으로 왕복된다", () => {
    const added = TodoCore.add(sampleList(), "  운동하기 ").list;
    assert.deepEqual(TodoCore.parse(TodoCore.serialize(added)), { ok: true, list: added });
  });
});

describe("완료 여부 설정 (setDone)", () => {
  test("대상 할 일만 완료로 바뀐다", () => {
    assert.deepEqual(TodoCore.setDone(sampleList(), 3, true), {
      ok: true,
      list: {
        nextId: 4,
        todos: [
          { id: 1, text: "우유 사기", done: true },
          { id: 3, text: "책 반납", done: true },
        ],
      },
    });
  });

  test("완료된 할 일을 미완료로 되돌린다", () => {
    const result = TodoCore.setDone(sampleList(), 1, false);
    assert.deepEqual(result.list.todos, [
      { id: 1, text: "우유 사기", done: false },
      { id: 3, text: "책 반납", done: false },
    ]);
    assert.equal(result.list.nextId, 4);
  });

  test("이미 완료된 할 일을 다시 완료로 설정해도 오류가 아니며 상태가 유지된다", () => {
    assert.deepEqual(TodoCore.setDone(sampleList(), 1, true), { ok: true, list: sampleList() });
  });

  test("없는 id는 NOT_FOUND다", () => {
    assert.deepEqual(TodoCore.setDone(sampleList(), 2, true), { ok: false, error: "NOT_FOUND" });
  });

  test("입력 목록을 변경하지 않는다", () => {
    const list = sampleList();
    TodoCore.setDone(list, 3, true);
    TodoCore.setDone(list, 99, true);
    assert.deepEqual(list, sampleList());
  });
});

describe("삭제 (remove)", () => {
  const threeList = () => ({
    nextId: 4,
    todos: [
      { id: 1, text: "우유 사기", done: true },
      { id: 2, text: "책 반납", done: false },
      { id: 3, text: "운동하기", done: false },
    ],
  });

  test("대상 할 일만 제거하고 나머지의 내용·상태·순서는 그대로다", () => {
    assert.deepEqual(TodoCore.remove(threeList(), 2), {
      ok: true,
      list: {
        nextId: 4,
        todos: [
          { id: 1, text: "우유 사기", done: true },
          { id: 3, text: "운동하기", done: false },
        ],
      },
    });
  });

  test("완료된 할 일도 삭제한다", () => {
    const result = TodoCore.remove(threeList(), 1);
    assert.deepEqual(
      result.list.todos.map((todo) => todo.id),
      [2, 3],
    );
  });

  test("마지막 할 일을 삭제해도 nextId는 줄지 않는다 (id를 재사용하지 않음)", () => {
    const removed = TodoCore.remove(threeList(), 3).list;
    assert.equal(removed.nextId, 4);
    assert.equal(TodoCore.add(removed, "새 할 일").list.todos.at(-1).id, 4);
  });

  test("하나뿐인 할 일을 삭제하면 빈 목록이 된다", () => {
    const list = { nextId: 2, todos: [{ id: 1, text: "우유 사기", done: false }] };
    assert.deepEqual(TodoCore.remove(list, 1), { ok: true, list: { nextId: 2, todos: [] } });
  });

  test("없는 id는 NOT_FOUND다", () => {
    assert.deepEqual(TodoCore.remove(threeList(), 9), { ok: false, error: "NOT_FOUND" });
  });

  test("입력 목록을 변경하지 않는다", () => {
    const list = threeList();
    TodoCore.remove(list, 2);
    TodoCore.remove(list, 9);
    assert.deepEqual(list, threeList());
  });
});
