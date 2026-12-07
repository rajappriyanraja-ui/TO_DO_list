(() => {
  "use strict";

  const STORAGE_KEY = "taskflow.tasks.v1";
  const THEME_KEY = "taskflow.theme.v1";

  // DOM References
  const taskInput = document.getElementById("task-input");
  const prioritySelect = document.getElementById("priority-select");
  const addTaskBtn = document.getElementById("add-task-btn");
  const inputError = document.getElementById("input-error");

  const taskListEl = document.getElementById("task-list");
  const emptyStateEl = document.getElementById("empty-state");
  const emptyTitleEl = document.getElementById("empty-title");
  const emptySubtitleEl = document.getElementById("empty-subtitle");

  const totalCountEl = document.getElementById("total-count");
  const activeCountEl = document.getElementById("active-count");
  const completedCountEl = document.getElementById("completed-count");
  const progressLabelEl = document.getElementById("progress-label");
  const progressFillEl = document.getElementById("progress-fill");
  const progressTrackEl = document.getElementById("progress-bar-track");

  const filterBtns = document.querySelectorAll(".filter-btn");
  const searchInput = document.getElementById("search-input");
  const clearCompletedBtn = document.getElementById("clear-completed-btn");
  const themeToggleBtn = document.getElementById("theme-toggle");

  // Application State
  let tasks = loadTasks();
  let currentFilter = "all";
  let searchQuery = "";
  let editingTaskId = null;

  // Initialize
  applySavedTheme();
  render();

  // --- Storage Helpers ---

  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore quota/storage errors in restricted browsing modes
    }
  }

  function applySavedTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      const preferred =
        saved ||
        (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light");
      document.documentElement.setAttribute("data-theme", preferred);
    } catch {
      document.documentElement.setAttribute("data-theme", "light");
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore storage error
    }
  }

  // --- Task State Operations ---

  function createTaskId() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function addTask() {
    const text = taskInput.value.trim();
    if (!text) {
      showError("Please enter a task before adding.");
      taskInput.focus();
      return;
    }

    clearError();

    const newTask = {
      id: createTaskId(),
      text,
      priority: prioritySelect.value || "medium",
      completed: false,
      createdAt: Date.now()
    };

    tasks.unshift(newTask);
    saveTasks();

    taskInput.value = "";
    taskInput.focus();
    render();
  }

  function toggleTaskComplete(id) {
    tasks = tasks.map((task) =>
      task.id === id ? { ...task, completed: !task.completed } : task
    );
    saveTasks();
    render();
  }

  function deleteTask(id) {
    if (editingTaskId === id) {
      editingTaskId = null;
    }
    tasks = tasks.filter((task) => task.id !== id);
    saveTasks();
    render();
  }

  function updateTaskText(id, nextText) {
    const trimmed = nextText.trim();
    editingTaskId = null;
    if (!trimmed) {
      render();
      return;
    }
    tasks = tasks.map((task) =>
      task.id === id ? { ...task, text: trimmed } : task
    );
    saveTasks();
    render();
  }

  function clearCompletedTasks() {
    tasks = tasks.filter((task) => !task.completed);
    saveTasks();
    render();
  }

  function showError(message) {
    inputError.textContent = message;
  }

  function clearError() {
    if (inputError.textContent) {
      inputError.textContent = "";
    }
  }

  // --- Filtering & Formatting ---

  function getVisibleTasks() {
    const query = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (currentFilter === "active" && task.completed) return false;
      if (currentFilter === "completed" && !task.completed) return false;
      if (query && !task.text.toLowerCase().includes(query)) return false;
      return true;
    });
  }

  function formatTimestamp(ts) {
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
      }).format(new Date(ts));
    } catch {
      return "";
    }
  }

  // --- DOM Rendering ---

  function createSvgIcon(paths) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    paths.forEach((d) => {
      const path = document.createElementNS(svgNS, "path");
      path.setAttribute("d", d);
      svg.appendChild(path);
    });

    return svg;
  }

  function buildTaskElement(task) {
    const li = document.createElement("li");
    li.className = `task-item${task.completed ? " completed" : ""}`;
    li.dataset.id = task.id;

    const main = document.createElement("div");
    main.className = "task-main";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark "${task.text}" as ${task.completed ? "active" : "completed"}`);
    main.appendChild(checkbox);

    const content = document.createElement("div");
    content.className = "task-content";

    if (editingTaskId === task.id) {
      const editInput = document.createElement("input");
      editInput.type = "text";
      editInput.className = "edit-input";
      editInput.value = task.text;
      editInput.maxLength = 160;
      editInput.setAttribute("aria-label", "Edit task text");

      let handled = false;
      const commit = () => {
        if (handled) return;
        handled = true;
        updateTaskText(task.id, editInput.value);
      };

      editInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit();
        } else if (event.key === "Escape") {
          handled = true;
          editingTaskId = null;
          render();
        }
      });

      editInput.addEventListener("blur", commit);
      content.appendChild(editInput);

      requestAnimationFrame(() => {
        editInput.focus();
        editInput.setSelectionRange(editInput.value.length, editInput.value.length);
      });
    } else {
      const textSpan = document.createElement("span");
      textSpan.className = "task-text";
      textSpan.textContent = task.text;
      textSpan.title = "Double-click to edit";
      content.appendChild(textSpan);
    }

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const badge = document.createElement("span");
    const priority = ["high", "medium", "low"].includes(task.priority) ? task.priority : "medium";
    badge.className = `priority-badge priority-${priority}`;
    badge.textContent = priority;
    meta.appendChild(badge);

    if (task.createdAt) {
      const timeSpan = document.createElement("span");
      timeSpan.textContent = formatTimestamp(task.createdAt);
      meta.appendChild(timeSpan);
    }

    content.appendChild(meta);
    main.appendChild(content);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "action-btn edit-btn";
    editBtn.setAttribute("aria-label", `Edit "${task.text}"`);
    editBtn.title = "Edit task";
    editBtn.appendChild(
      createSvgIcon([
        "M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7",
        "M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
      ])
    );

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "action-btn delete-btn";
    deleteBtn.setAttribute("aria-label", `Delete "${task.text}"`);
    deleteBtn.title = "Delete task";
    deleteBtn.appendChild(
      createSvgIcon([
        "M3 6h18",
        "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",
        "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"
      ])
    );

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(main);
    li.appendChild(actions);

    return li;
  }

  function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const active = total - completed;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

    totalCountEl.textContent = String(total);
    activeCountEl.textContent = String(active);
    completedCountEl.textContent = String(completed);
    progressLabelEl.textContent = `${percent}% complete`;
    progressFillEl.style.width = `${percent}%`;
    progressTrackEl.setAttribute("aria-valuenow", String(percent));

    clearCompletedBtn.disabled = completed === 0;
  }

  function updateEmptyState(visibleCount) {
    if (visibleCount > 0) {
      emptyStateEl.hidden = true;
      return;
    }

    emptyStateEl.hidden = false;

    if (tasks.length === 0) {
      emptyTitleEl.textContent = "No tasks yet";
      emptySubtitleEl.textContent = "Add your first task above to get started.";
    } else if (searchQuery.trim()) {
      emptyTitleEl.textContent = "No matching tasks";
      emptySubtitleEl.textContent = "Try clearing or changing your search filter.";
    } else if (currentFilter === "active") {
      emptyTitleEl.textContent = "All caught up!";
      emptySubtitleEl.textContent = "You have no active tasks remaining.";
    } else if (currentFilter === "completed") {
      emptyTitleEl.textContent = "No completed tasks yet";
      emptySubtitleEl.textContent = "Check off a task to see it here.";
    }
  }

  function render() {
    const visibleTasks = getVisibleTasks();
    taskListEl.textContent = "";

    const fragment = document.createDocumentFragment();
    visibleTasks.forEach((task) => {
      fragment.appendChild(buildTaskElement(task));
    });
    taskListEl.appendChild(fragment);

    updateStats();
    updateEmptyState(visibleTasks.length);
  }

  // --- Event Listeners ---

  addTaskBtn.addEventListener("click", addTask);

  taskInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addTask();
    }
  });

  taskInput.addEventListener("input", clearError);

  taskListEl.addEventListener("change", (event) => {
    const checkbox = event.target.closest(".task-checkbox");
    if (!checkbox) return;
    const item = checkbox.closest(".task-item");
    if (item) {
      toggleTaskComplete(item.dataset.id);
    }
  });

  taskListEl.addEventListener("click", (event) => {
    const deleteBtn = event.target.closest(".delete-btn");
    if (deleteBtn) {
      const item = deleteBtn.closest(".task-item");
      if (item) deleteTask(item.dataset.id);
      return;
    }

    const editBtn = event.target.closest(".edit-btn");
    if (editBtn) {
      const item = editBtn.closest(".task-item");
      if (item) {
        editingTaskId = item.dataset.id;
        render();
      }
    }
  });

  taskListEl.addEventListener("dblclick", (event) => {
    const textEl = event.target.closest(".task-text");
    if (!textEl) return;
    const item = textEl.closest(".task-item");
    if (item) {
      editingTaskId = item.dataset.id;
      render();
    }
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.filter || "all";
      filterBtns.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle("active", isActive);
        b.setAttribute("aria-selected", String(isActive));
      });
      render();
    });
  });

  searchInput.addEventListener("input", (event) => {
    searchQuery = event.target.value;
    render();
  });

  clearCompletedBtn.addEventListener("click", clearCompletedTasks);
  themeToggleBtn.addEventListener("click", toggleTheme);
})();
