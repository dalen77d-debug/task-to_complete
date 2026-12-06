// ===== Simple To-Do (Fetch API + MongoDB via Express) =====
const API = (window.API_BASE_URL || "/api") + "/todos";
const state = { todos: [], filter: "all", editingId: null, saving: false };
const $ = (id) => document.getElementById(id);

// One helper for every request: sends JSON, throws a friendly error on failure
async function api(path = "", options = {}) {
  let res;
  try { res = await fetch(API + path, { headers: { "Content-Type": "application/json" }, ...options }); }
  catch { throw new Error("Cannot reach the server. Please try again."); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Something went wrong.");
  return data;
}
const showError = (msg) => { $("error").textContent = msg || ""; };

async function load() {
  try { state.todos = await api(); showError(""); } catch (e) { showError(e.message); $("summary").textContent = "Could not load tasks"; }
  render();
}

// Create (POST) - blocked while a save is in progress
$("addForm").addEventListener("submit", async (e) => {
  e.preventDefault(); // pressing Enter submits the form
  const title = $("newTitle").value.trim();
  if (!title) return showError("Please type a task first.");
  if (state.saving) return;
  state.saving = true; $("addBtn").disabled = true; $("addBtn").textContent = "…";
  try {
    state.todos.unshift(await api("", { method: "POST", body: JSON.stringify({ title }) }));
    $("newTitle").value = ""; showError("");
  } catch (err) { showError(err.message); }
  state.saving = false; $("addBtn").disabled = false; $("addBtn").textContent = "Add";
  render();
});

// Complete / un-complete (PATCH)
async function toggle(todo) {
  try {
    const updated = await api("/" + todo._id, { method: "PATCH", body: JSON.stringify({ completed: !todo.completed }) });
    state.todos = state.todos.map((t) => (t._id === updated._id ? updated : t)); showError("");
  } catch (e) { showError(e.message); }
  render();
}

// Edit title (PUT)
async function saveEdit(todo, title) {
  title = title.trim();
  state.editingId = null;
  if (!title) { showError("Task title cannot be empty."); return render(); }
  if (title !== todo.title) {
    try {
      const updated = await api("/" + todo._id, { method: "PUT", body: JSON.stringify({ title }) });
      state.todos = state.todos.map((t) => (t._id === updated._id ? updated : t)); showError("");
    } catch (e) { showError(e.message); }
  }
  render();
}

// Delete (DELETE) with confirmation
async function remove(todo, li) {
  if (!confirm(`Delete "${todo.title}"?`)) return;
  try {
    await api("/" + todo._id, { method: "DELETE" });
    li.classList.add("removing");
    await new Promise((r) => setTimeout(r, 220));
    state.todos = state.todos.filter((t) => t._id !== todo._id); showError("");
  } catch (e) { showError(e.message); }
  render();
}

// Build one list row with safe DOM methods (textContent, never innerHTML)
function row(todo) {
  const li = document.createElement("li");
  li.className = "item" + (todo.completed ? " done" : "");
  const box = document.createElement("input");
  box.type = "checkbox"; box.checked = todo.completed; box.setAttribute("aria-label", "Mark complete");
  box.addEventListener("change", () => toggle(todo));
  li.append(box);

  if (state.editingId === todo._id) {
    const input = document.createElement("input");
    input.type = "text"; input.className = "edit-input"; input.value = todo.title; input.maxLength = 120;
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") saveEdit(todo, input.value); if (e.key === "Escape") { state.editingId = null; render(); } });
    const ok = btn("✔️", "Save", () => saveEdit(todo, input.value));
    li.append(input, ok);
    setTimeout(() => input.focus(), 0);
  } else {
    const title = document.createElement("span");
    title.className = "title"; title.textContent = todo.title;
    li.append(title, btn("✏️", "Edit", () => { state.editingId = todo._id; render(); }), btn("🗑️", "Delete", () => remove(todo, li)));
  }
  return li;
}
function btn(label, aria, onClick) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = label; b.setAttribute("aria-label", aria); b.addEventListener("click", onClick);
  return b;
}

function render() {
  const done = state.todos.filter((t) => t.completed).length;
  $("summary").textContent = state.todos.length ? `${done} of ${state.todos.length} completed` : "Nothing to do yet";
  const shown = state.todos.filter((t) => state.filter === "all" || (state.filter === "completed" ? t.completed : !t.completed));
  $("list").replaceChildren(...shown.map(row));
  $("empty").classList.toggle("hidden", shown.length > 0);
  $("empty").textContent = state.todos.length ? "No tasks in this tab." : "✨ No tasks yet. Add your first one above!";
}

document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => {
  state.filter = b.dataset.filter;
  document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("active", x === b));
  render();
}));

// Theme toggle (only the theme choice is remembered, never task data)
function applyTheme(t) { document.documentElement.dataset.theme = t; $("themeBtn").textContent = t === "dark" ? "☀️" : "🌙"; }
let theme = "light";
try { theme = localStorage.getItem("todo-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); } catch {}
applyTheme(theme);
$("themeBtn").addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark"; applyTheme(theme);
  try { localStorage.setItem("todo-theme", theme); } catch {}
});

load();
