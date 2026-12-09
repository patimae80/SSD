"use strict";

// index.html과 그 페이지가 불러오는 스크립트를 jsdom에 그대로 올려 앱을 시작한다.
// 화면 요소와 문구의 기준은 specs/001-todo-management/contracts/ui-contract.md,
// 저장 형식의 기준은 contracts/storage-format.md 이다.

const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");

const ROOT = path.resolve(__dirname, "../..");
const STORAGE_KEY = "sdd.todos.v1";

// contracts/ui-contract.md "안내 문구" 표
const MESSAGES = {
  EMPTY_LIST: "할 일이 없습니다. 새 할 일을 추가해 보세요.",
  EMPTY_TEXT: "할 일 내용을 입력해 주세요.",
  TEXT_TOO_LONG: "할 일 내용은 200자까지 입력할 수 있습니다.",
  NOT_FOUND: "해당 할 일을 찾을 수 없습니다. 이미 삭제되었을 수 있습니다.",
  UNREADABLE: "저장된 할 일 데이터를 읽을 수 없습니다. 기존 데이터는 변경하지 않았습니다.",
  RESET_CONFIRM:
    "저장된 데이터를 모두 지우고 빈 목록으로 시작할까요? 이 작업은 되돌릴 수 없습니다.",
  STORAGE_WRITE_FAILED:
    "변경 내용을 저장하지 못했습니다. 브라우저의 저장 공간과 설정을 확인해 주세요.",
};

// 저장 형식 문서를 만든다. nextId를 생략하면 가장 큰 id + 1.
function storageDoc(todos, nextId) {
  const maxId = todos.reduce((max, todo) => Math.max(max, todo.id), 0);
  return { version: 1, nextId: nextId === undefined ? maxId + 1 : nextId, todos };
}

// "할 일 1" … "할 일 n" 인 미완료 할 일 n개
function manyTodos(count) {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    text: `할 일 ${i + 1}`,
    done: false,
  }));
}

// options.stored: 시작 전에 심을 저장값(문자열 그대로 또는 저장 형식 객체). 생략하면 저장값 없음.
// options.confirmAnswer: window.confirm 이 돌려줄 값.
function loadApp(options = {}) {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const pageErrors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => pageErrors.push(error));

  const dom = new JSDOM(html, {
    url: "http://localhost/",
    runScripts: "outside-only",
    virtualConsole,
  });
  const { window } = dom;
  const { document } = window;

  if (options.stored !== undefined) {
    const value =
      typeof options.stored === "string" ? options.stored : JSON.stringify(options.stored);
    window.localStorage.setItem(STORAGE_KEY, value);
  }

  const confirmCalls = [];
  let confirmAnswer = options.confirmAnswer === true;
  window.confirm = (message) => {
    confirmCalls.push(message);
    return confirmAnswer;
  };

  // index.html 의 <script> 를 적힌 순서대로 실행한다 (브라우저가 하는 일과 같다).
  for (const script of document.querySelectorAll("script")) {
    const src = script.getAttribute("src");
    const code = src ? fs.readFileSync(path.join(ROOT, src), "utf8") : script.textContent;
    window.eval(code);
  }

  const q = (testId, root = document) => root.querySelector(`[data-testid="${testId}"]`);
  const raw = () => window.localStorage.getItem(STORAGE_KEY);

  return {
    window,
    document,
    q,
    confirmCalls,
    pageErrors,

    // 계약의 "보임": 요소가 있고 hidden 속성이 없다.
    isVisible(testId) {
      const element = q(testId);
      return element !== null && !element.hidden;
    },

    setConfirmAnswer(answer) {
      confirmAnswer = answer;
    },

    // 화면에 그려진 할 일 항목들
    items() {
      return [...document.querySelectorAll('[data-testid="todo-item"]')].map((el) => ({
        el,
        id: Number(el.dataset.id),
        text: q("todo-text", el).textContent,
        done: el.dataset.done === "true",
        toggle: q("todo-toggle", el),
        deleteButton: q("todo-delete", el),
      }));
    },

    // 화면 항목을 { id, text, done } 로만 간추린 것 (저장 문서의 todos 와 비교용)
    shown() {
      return this.items().map(({ id, text, done }) => ({ id, text, done }));
    },

    item(id) {
      return this.items().find((item) => item.id === id);
    },

    message() {
      const element = q("message");
      return { text: element.textContent, role: element.getAttribute("role") };
    },

    raw,

    saved() {
      return JSON.parse(raw());
    },

    // 다른 탭이 저장소를 바꾼 상황을 만든다 (이 창의 화면은 그대로다).
    writeStorage(doc) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
    },

    // 내용을 입력하고 추가 버튼을 누른다.
    add(text) {
      q("new-todo-input").value = text;
      q("add-button").click();
    },

    // 이후의 저장소 쓰기를 실패하게 만든다. 돌려주는 함수를 부르면 원래대로 돌아온다.
    failWrites() {
      const proto = window.Storage.prototype;
      const original = proto.setItem;
      proto.setItem = () => {
        throw new window.DOMException("저장 공간 초과", "QuotaExceededError");
      };
      return () => {
        proto.setItem = original;
      };
    },

    // 종료 후 다시 시작: 같은 저장 내용으로 새 창을 연다.
    reopen(reopenOptions = {}) {
      const current = raw();
      return loadApp({ ...reopenOptions, stored: current === null ? undefined : current });
    },
  };
}

module.exports = { loadApp, storageDoc, manyTodos, STORAGE_KEY, MESSAGES };
