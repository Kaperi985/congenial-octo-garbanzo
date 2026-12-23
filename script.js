/*
  多機能ToDoアプリの動きを作るファイルです。

  次の機能を管理します。
  ・追加、編集、削除
  ・完了状態の変更と一括操作
  ・期限、優先度、カテゴリ、タグ、メモ
  ・検索、絞り込み、並べ替え
  ・localStorageへの保存
  ・ページを開いている間のブラウザ通知
*/

// --------------------------------------------------
// HTMLの要素を取得します
// --------------------------------------------------

const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const dueDateInput = document.getElementById("due-date");
const priorityInput = document.getElementById("priority");
const categoryInput = document.getElementById("category");
const memoInput = document.getElementById("memo");
const tagsInput = document.getElementById("tags");
const reminderInput = document.getElementById("reminder");
const formMessage = document.getElementById("form-message");

const searchInput = document.getElementById("search-input");
const filterSelect = document.getElementById("filter-select");
const categoryFilter = document.getElementById("category-filter");
const sortSelect = document.getElementById("sort-select");

const todoList = document.getElementById("todo-list");
const todoCount = document.getElementById("todo-count");
const visibleCount = document.getElementById("visible-count");

const emptyMessage = document.getElementById("empty-message");
const emptyTitle = document.getElementById("empty-title");
const emptyDescription = document.getElementById("empty-description");

const completeAllButton = document.getElementById(
  "complete-all-button"
);
const uncompleteAllButton = document.getElementById(
  "uncomplete-all-button"
);
const deleteCompletedButton = document.getElementById(
  "delete-completed-button"
);

const notificationButton = document.getElementById(
  "notification-button"
);
const notificationStatus = document.getElementById(
  "notification-status"
);

const editDialog = document.getElementById("edit-dialog");
const editForm = document.getElementById("edit-form");
const editIdInput = document.getElementById("edit-id");
const editTextInput = document.getElementById("edit-text");
const editDueDateInput = document.getElementById("edit-due-date");
const editPriorityInput = document.getElementById("edit-priority");
const editCategoryInput = document.getElementById("edit-category");
const editTagsInput = document.getElementById("edit-tags");
const editReminderInput = document.getElementById("edit-reminder");
const editMemoInput = document.getElementById("edit-memo");
const editMessage = document.getElementById("edit-message");
const dialogCloseButton = document.getElementById(
  "dialog-close-button"
);
const editCancelButton = document.getElementById(
  "edit-cancel-button"
);

// localStorageで使用する保存名です
const storageKey = "simpleTodoItems";

// 保存済みのToDoを読み込みます
let todos = loadTodos();

// --------------------------------------------------
// データの読み込みと保存
// --------------------------------------------------

/**
 * localStorageからToDoを読み込みます。
 * 以前のシンプル版で作成したデータも使えるように補います。
 */
function loadTodos() {
  try {
    const savedData = localStorage.getItem(storageKey);

    if (savedData === null) {
      return [];
    }

    const parsedData = JSON.parse(savedData);

    if (!Array.isArray(parsedData)) {
      return [];
    }

    return parsedData
      .filter((todo) => {
        return (
          todo !== null &&
          typeof todo === "object" &&
          typeof todo.text === "string"
        );
      })
      .map((todo, index) => {
        return normalizeTodo(todo, index);
      });
  } catch (error) {
    console.error("保存データを読み込めませんでした。", error);
    return [];
  }
}

/**
 * 不足している項目を補い、現在のデータ形式にそろえます。
 */
function normalizeTodo(todo, index) {
  const createdAt =
    typeof todo.createdAt === "number"
      ? todo.createdAt
      : Date.now() + index;

  return {
    id:
      typeof todo.id === "string"
        ? todo.id
        : createId(),
    text: todo.text.trim(),
    completed:
      typeof todo.completed === "boolean"
        ? todo.completed
        : false,
    dueDate: isValidDateText(todo.dueDate)
      ? todo.dueDate
      : "",
    priority: ["high", "medium", "low"].includes(todo.priority)
      ? todo.priority
      : "medium",
    category:
      typeof todo.category === "string"
        ? todo.category.trim()
        : "",
    tags: Array.isArray(todo.tags)
      ? todo.tags
          .filter((tag) => typeof tag === "string")
          .map((tag) => tag.trim())
          .filter(Boolean)
      : [],
    memo:
      typeof todo.memo === "string"
        ? todo.memo.trim()
        : "",
    reminder:
      typeof todo.reminder === "string"
        ? todo.reminder
        : "",
    notified:
      typeof todo.notified === "boolean"
        ? todo.notified
        : false,
    createdAt: createdAt
  };
}

/**
 * 現在のToDoをlocalStorageへ保存します。
 */
function saveTodos() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(todos));
  } catch (error) {
    console.error("ToDoを保存できませんでした。", error);
  }
}

/**
 * 重なりにくいIDを作成します。
 */
function createId() {
  if (
    window.crypto &&
    typeof window.crypto.randomUUID === "function"
  ) {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random()}`;
}

// --------------------------------------------------
// 日付や入力値を扱う関数
// --------------------------------------------------

/**
 * 日付が「年-月-日」の形式か確認します。
 */
function isValidDateText(dateText) {
  if (typeof dateText !== "string") {
    return false;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
    return false;
  }

  const [year, month, day] = dateText.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

/**
 * Dateオブジェクトを「年-月-日」の文字列に変換します。
 */
function getDateText(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/**
 * 今日の日付を文字列で取得します。
 */
function getTodayText() {
  return getDateText(new Date());
}

/**
 * 期限を日本語で読みやすく表示します。
 */
function formatDueDate(dateText) {
  if (!isValidDateText(dateText)) {
    return "";
  }

  const [year, month, day] = dateText.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short"
  }).format(date);
}

/**
 * 通知日時を日本語で表示します。
 */
function formatReminder(reminderText) {
  const date = new Date(reminderText);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("ja-JP", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

/**
 * タグの入力文字列を配列へ変換します。
 */
function parseTags(text) {
  const tags = text
    .split(/[,、\s]+/)
    .map((tag) => tag.trim())
    .filter(Boolean);

  // 同じタグが複数あった場合は1つにまとめます
  return [...new Set(tags)];
}

/**
 * 優先度の日本語名を返します。
 */
function getPriorityLabel(priority) {
  const labels = {
    high: "優先度：高",
    medium: "優先度：中",
    low: "優先度：低"
  };

  return labels[priority] || labels.medium;
}

// --------------------------------------------------
// 検索、絞り込み、並べ替え
// --------------------------------------------------

/**
 * 現在の条件に合うToDoを取得します。
 */
function getVisibleTodos() {
  const keyword = searchInput.value.trim().toLocaleLowerCase("ja");
  const filter = filterSelect.value;
  const selectedCategory = categoryFilter.value;
  const today = getTodayText();

  const filteredTodos = todos.filter((todo) => {
    const searchableText = [
      todo.text,
      todo.memo,
      todo.category,
      ...todo.tags
    ]
      .join(" ")
      .toLocaleLowerCase("ja");

    const matchesSearch =
      keyword === "" || searchableText.includes(keyword);

    let matchesStatus = true;

    if (filter === "active") {
      matchesStatus = !todo.completed;
    } else if (filter === "completed") {
      matchesStatus = todo.completed;
    } else if (filter === "today") {
      matchesStatus = todo.dueDate === today;
    } else if (filter === "overdue") {
      matchesStatus =
        !todo.completed &&
        todo.dueDate !== "" &&
        todo.dueDate < today;
    }

    const matchesCategory =
      selectedCategory === "all" ||
      todo.category === selectedCategory;

    return matchesSearch && matchesStatus && matchesCategory;
  });
// 別のタブでToDoが変更された場合に
// 最新の保存データを読み込んで画面を更新します
window.addEventListener("storage", (event) => {
  if (event.key !== storageKey) {
    return;
  }

  todos = loadTodos();
  renderTodos();
  checkReminders();
});

// 別のタブから戻ったときにもリマインダーを確認します
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    checkReminders();
  }
});

// ウィンドウが再び選択されたときにも確認します
window.addEventListener("focus", () => {
  checkReminders();
});
