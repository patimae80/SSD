// 할 일 목록의 규칙. 화면(DOM)과 저장소를 모른다.
// 기준: specs/001-todo-management/data-model.md, contracts/storage-format.md
//
// 목록은 { nextId, todos: [{ id, text, done }] } 이고, 모든 동작은 입력 목록을 바꾸지 않고
// { ok: true, list } 또는 { ok: false, error } 를 돌려준다.
(function () {
  "use strict";

  const VERSION = 1;
  const MAX_TEXT_LENGTH = 200;

  const ok = (list) => ({ ok: true, list });
  const fail = (error) => ({ ok: false, error });

  function createEmpty() {
    return { nextId: 1, todos: [] };
  }

  // 사용자가 보는 글자 수에 가깝게 코드 포인트로 센다 (이모지 한 글자 = 1).
  function textLength(text) {
    return Array.from(text).length;
  }

  function isObject(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  function isId(value) {
    return Number.isInteger(value) && value >= 1;
  }

  function isStoredText(value) {
    return (
      typeof value === "string" &&
      value === value.trim() &&
      value.length > 0 &&
      textLength(value) <= MAX_TEXT_LENGTH
    );
  }

  // 저장된 문자열(없으면 null)을 목록으로 해석한다.
  function parse(raw) {
    if (raw === null || raw === undefined) {
      return ok(createEmpty());
    }

    let doc;
    try {
      doc = JSON.parse(raw);
    } catch {
      return fail("UNREADABLE");
    }

    if (
      !isObject(doc) ||
      doc.version !== VERSION ||
      !isId(doc.nextId) ||
      !Array.isArray(doc.todos)
    ) {
      return fail("UNREADABLE");
    }

    const seenIds = new Set();
    const todos = [];
    for (const item of doc.todos) {
      if (
        !isObject(item) ||
        !isId(item.id) ||
        item.id >= doc.nextId ||
        seenIds.has(item.id) ||
        !isStoredText(item.text) ||
        typeof item.done !== "boolean"
      ) {
        return fail("UNREADABLE");
      }
      seenIds.add(item.id);
      todos.push({ id: item.id, text: item.text, done: item.done });
    }

    return ok({ nextId: doc.nextId, todos });
  }

  // 목록을 저장 형식의 문자열로 만든다.
  function serialize(list) {
    return JSON.stringify({
      version: VERSION,
      nextId: list.nextId,
      todos: list.todos.map(({ id, text, done }) => ({ id, text, done })),
    });
  }

  function hasTodo(list, id) {
    return list.todos.some((todo) => todo.id === id);
  }

  // 내용의 앞뒤 공백을 제거하고 검증한 뒤 맨 뒤에 미완료 할 일로 붙인다.
  function add(list, rawText) {
    const text = String(rawText).trim();
    if (text.length === 0) {
      return fail("EMPTY_TEXT");
    }
    if (textLength(text) > MAX_TEXT_LENGTH) {
      return fail("TEXT_TOO_LONG");
    }
    return ok({
      nextId: list.nextId + 1,
      todos: [...list.todos, { id: list.nextId, text, done: false }],
    });
  }

  // 해당 할 일의 완료 여부를 지정한 값으로 만든다. 이미 그 값이어도 오류가 아니다.
  function setDone(list, id, done) {
    if (!hasTodo(list, id)) {
      return fail("NOT_FOUND");
    }
    return ok({
      nextId: list.nextId,
      todos: list.todos.map((todo) => (todo.id === id ? { ...todo, done } : todo)),
    });
  }

  // 해당 할 일만 제거한다. nextId 는 그대로 두어 삭제된 id 를 다시 쓰지 않는다.
  function remove(list, id) {
    if (!hasTodo(list, id)) {
      return fail("NOT_FOUND");
    }
    return ok({
      nextId: list.nextId,
      todos: list.todos.filter((todo) => todo.id !== id),
    });
  }

  const api = { createEmpty, parse, serialize, add, setDone, remove };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    globalThis.TodoCore = api;
  }
})();
