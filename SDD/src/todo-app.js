// 화면과 저장소를 TodoCore 의 규칙에 연결한다.
// 기준: specs/001-todo-management/contracts/ui-contract.md, contracts/storage-format.md
(function () {
  "use strict";

  const STORAGE_KEY = "sdd.todos.v1";

  const MESSAGES = {
    EMPTY_TEXT: "할 일 내용을 입력해 주세요.",
    TEXT_TOO_LONG: "할 일 내용은 200자까지 입력할 수 있습니다.",
    NOT_FOUND: "해당 할 일을 찾을 수 없습니다. 이미 삭제되었을 수 있습니다.",
    RESET_CONFIRM:
      "저장된 데이터를 모두 지우고 빈 목록으로 시작할까요? 이 작업은 되돌릴 수 없습니다.",
    STORAGE_WRITE_FAILED:
      "변경 내용을 저장하지 못했습니다. 브라우저의 저장 공간과 설정을 확인해 주세요.",
    UNREADABLE: "저장된 할 일 데이터를 읽을 수 없습니다. 기존 데이터는 변경하지 않았습니다.",
  };

  // storage 는 localStorage 와 같은 getItem/setItem 인터페이스다.
  function mount(document, storage) {
    const q = (testId) => document.querySelector(`[data-testid="${testId}"]`);
    const form = q("add-form");
    const input = q("new-todo-input");
    const addButton = q("add-button");
    const resetButton = q("reset-button");
    const listEl = q("todo-list");
    const emptyEl = q("empty-message");
    const messageEl = q("message");

    function showMessage(text, isError) {
      messageEl.textContent = text;
      messageEl.setAttribute("role", isError ? "alert" : "status");
    }

    function renderItem(todo) {
      const item = document.createElement("li");
      item.dataset.testid = "todo-item";
      item.dataset.id = String(todo.id);
      item.dataset.done = String(todo.done);

      const toggle = document.createElement("input");
      toggle.type = "checkbox";
      toggle.dataset.testid = "todo-toggle";
      toggle.checked = todo.done;

      const text = document.createElement("span");
      text.dataset.testid = "todo-text";
      text.textContent = todo.text;

      // 체크박스를 label 로 감싸 내용이 체크박스의 이름이 되게 한다.
      const label = document.createElement("label");
      label.append(toggle, text);

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.dataset.testid = "todo-delete";
      deleteButton.textContent = "삭제";

      item.append(label, deleteButton);
      return item;
    }

    // 읽기 불가 상태에서는 초기화 외의 조작을 막는다.
    function setUnreadableMode(unreadable) {
      input.disabled = unreadable;
      addButton.disabled = unreadable;
      listEl.hidden = unreadable;
      resetButton.hidden = !unreadable;
    }

    function renderList(list) {
      setUnreadableMode(false);
      listEl.replaceChildren(...list.todos.map(renderItem));
      emptyEl.hidden = list.todos.length > 0;
    }

    // 성공한 변경의 결과를 그리고 직전 안내를 지운다.
    function renderSuccess(list) {
      renderList(list);
      showMessage("", false);
    }

    // 읽을 수 없는 데이터: 알리기만 하고 저장값은 건드리지 않는다.
    function renderUnreadable() {
      setUnreadableMode(true);
      listEl.replaceChildren();
      emptyEl.hidden = true;
      showMessage(MESSAGES.UNREADABLE, true);
    }

    function read() {
      return TodoCore.parse(storage.getItem(STORAGE_KEY));
    }

    function write(list) {
      try {
        storage.setItem(STORAGE_KEY, TodoCore.serialize(list));
        return true;
      } catch {
        return false;
      }
    }

    // 저장소의 현재 내용으로 화면을 다시 그린다.
    function refresh() {
      const current = read();
      if (current.ok) {
        renderList(current.list);
      } else {
        renderUnreadable();
      }
      return current;
    }

    // 모든 변경의 공통 흐름: 저장소 읽기 → 규칙 적용 → 쓰기 → 다시 그리기.
    // 매번 저장소를 읽으므로 다른 탭의 변경을 덮어쓰지 않는다. 성공하면 true.
    function apply(operation) {
      const current = refresh();
      if (!current.ok) {
        return false;
      }

      const result = operation(current.list);
      if (!result.ok) {
        showMessage(MESSAGES[result.error], true);
        return false;
      }

      if (!write(result.list)) {
        showMessage(MESSAGES.STORAGE_WRITE_FAILED, true);
        return false;
      }

      renderSuccess(result.list);
      return true;
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (apply((list) => TodoCore.add(list, input.value))) {
        input.value = "";
        input.focus();
      }
    });

    const itemIdOf = (element) => Number(element.closest('[data-testid="todo-item"]').dataset.id);

    listEl.addEventListener("change", (event) => {
      if (event.target.dataset.testid !== "todo-toggle") {
        return;
      }
      const id = itemIdOf(event.target);
      const done = event.target.checked;
      apply((list) => TodoCore.setDone(list, id, done));
    });

    listEl.addEventListener("click", (event) => {
      if (event.target.dataset.testid !== "todo-delete") {
        return;
      }
      const id = itemIdOf(event.target);
      apply((list) => TodoCore.remove(list, id));
    });

    resetButton.addEventListener("click", () => {
      if (!document.defaultView.confirm(MESSAGES.RESET_CONFIRM)) {
        return;
      }
      // 그사이 다른 탭이 데이터를 되살렸다면 덮어쓰지 않고 그 내용을 보여 준다.
      const current = read();
      if (current.ok) {
        renderSuccess(current.list);
        return;
      }
      const empty = TodoCore.createEmpty();
      if (!write(empty)) {
        showMessage(MESSAGES.STORAGE_WRITE_FAILED, true);
        return;
      }
      renderSuccess(empty);
    });

    refresh();
  }

  globalThis.TodoApp = { mount };
})();
