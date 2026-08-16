const STORAGE_KEY = "habit-checkin-v1";
const DEFAULT_HABITS = ["喝水", "运动", "读书", "学习", "学习编程", "学习打字", "学习 AI"];

const datePicker = document.querySelector("#date-picker");
const dateLabel = document.querySelector("#date-label");
const habitList = document.querySelector("#habit-list");
const emptyState = document.querySelector("#empty-state");
const completedCount = document.querySelector("#completed-count");
const totalCount = document.querySelector("#total-count");
const progressLabel = document.querySelector("#progress-label");
const progressValue = document.querySelector("#progress-value");
const addHabitButton = document.querySelector("#add-habit");

const localDate = (date = new Date()) => {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};

const today = localDate();
let selectedDate = today;
let state = loadState();

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try { return JSON.parse(saved); } catch { localStorage.removeItem(STORAGE_KEY); }
  }
  return { habits: DEFAULT_HABITS.map((name, index) => ({ id: `habit-${Date.now()}-${index}`, name, createdOn: today })), records: {} };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function habitsForDate(date) {
  return state.habits.filter((habit) => habit.createdOn <= date);
}

function completedIds(date) {
  return new Set(state.records[date] || []);
}

function updateRecord(date, ids) {
  if (ids.size) state.records[date] = [...ids];
  else delete state.records[date];
  saveState();
}

function formatDate(date) {
  const value = new Date(`${date}T00:00:00`);
  const label = new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric", weekday: "long" }).format(value);
  return date === today ? `今天 · ${label}` : label;
}

function render() {
  const habits = habitsForDate(selectedDate);
  const completed = completedIds(selectedDate);
  const count = habits.filter((habit) => completed.has(habit.id)).length;
  const percentage = habits.length ? (count / habits.length) * 100 : 0;

  datePicker.value = selectedDate;
  datePicker.max = today;
  dateLabel.textContent = formatDate(selectedDate);
  completedCount.textContent = count;
  totalCount.textContent = habits.length;
  progressLabel.textContent = selectedDate === today ? `今天完成了 ${count} 项` : `这天完成了 ${count} 项`;
  progressValue.style.width = `${percentage}%`;
  emptyState.hidden = habits.length !== 0;
  habitList.innerHTML = "";

  habits.forEach((habit) => {
    const isCompleted = completed.has(habit.id);
    const item = document.createElement("li");
    item.className = `habit-item${isCompleted ? " is-completed" : ""}`;
    item.innerHTML = `
      <button class="habit-check" type="button" aria-pressed="${isCompleted}" aria-label="${isCompleted ? "取消完成" : "标记完成"}：${escapeHtml(habit.name)}" data-action="toggle" data-id="${habit.id}"></button>
      <span class="habit-name">${escapeHtml(habit.name)}</span>
      <div class="actions">
        <button class="icon-button" type="button" title="改名" aria-label="改名：${escapeHtml(habit.name)}" data-action="rename" data-id="${habit.id}">✎</button>
        <button class="icon-button delete" type="button" title="删除" aria-label="删除：${escapeHtml(habit.name)}" data-action="delete" data-id="${habit.id}">×</button>
      </div>`;
    habitList.append(item);
  });
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML;
}

habitList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const habit = state.habits.find((item) => item.id === button.dataset.id);
  if (!habit) return;

  if (button.dataset.action === "toggle") {
    const ids = completedIds(selectedDate);
    ids.has(habit.id) ? ids.delete(habit.id) : ids.add(habit.id);
    updateRecord(selectedDate, ids);
  }
  if (button.dataset.action === "rename") {
    const name = prompt("请输入新的习惯名称", habit.name)?.trim();
    if (name) { habit.name = name; saveState(); }
  }
  if (button.dataset.action === "delete" && confirm(`确定删除“${habit.name}”及其所有打卡记录吗？`)) {
    state.habits = state.habits.filter((item) => item.id !== habit.id);
    Object.keys(state.records).forEach((date) => {
      state.records[date] = state.records[date].filter((id) => id !== habit.id);
      if (!state.records[date].length) delete state.records[date];
    });
    saveState();
  }
  render();
});

addHabitButton.addEventListener("click", () => {
  const name = prompt("想养成什么习惯？")?.trim();
  if (!name) return;
  state.habits.push({ id: `habit-${Date.now()}`, name, createdOn: today });
  saveState();
  render();
});

datePicker.addEventListener("change", () => {
  selectedDate = datePicker.value || today;
  render();
});

render();
