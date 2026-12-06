"use strict";

const GAMES = {
  "blue-archive": { label: "ブルーアーカイブ", short: "ブルアカ", color: "#0284c7", soft: "#e0f2fe" },
  "genshin": { label: "原神", short: "原神", color: "#059669", soft: "#d1fae5" },
  "zenless": { label: "ゼンレスゾーンゼロ", short: "ゼンゼロ", color: "#db2777", soft: "#fce7f3" },
  "star-rail": { label: "崩壊：スターレイル", short: "スタレ", color: "#7c3aed", soft: "#ede9fe" },
};

const SAVED_KEY = "game-event-app:saved-event-ids";

const state = {
  events: [],
  game: "all",
  status: "all",
  query: "",
  saved: loadSaved(),
  calendarCursor: startOfMonth(new Date()),
  selectedDate: toDateKey(new Date()),
};

const els = {
  updatedAt: document.getElementById("updatedAt"),
  gameFilters: document.getElementById("gameFilters"),
  statusFilters: document.getElementById("statusFilters"),
  searchInput: document.getElementById("searchInput"),
  savedCount: document.getElementById("savedCount"),
  resultCount: document.getElementById("resultCount"),
  eventList: document.getElementById("eventList"),
  emptyMessage: document.getElementById("emptyMessage"),
  calendarTitle: document.getElementById("calendarTitle"),
  calendar: document.getElementById("calendar"),
  calendarDetail: document.getElementById("calendarDetail"),
  prevMonth: document.getElementById("prevMonth"),
  nextMonth: document.getElementById("nextMonth"),
};

init();

async function init() {
  renderGameFilters();
  bindControls();
  try {
    const response = await fetch("events.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`events.json: ${response.status}`);
    const data = await response.json();
    state.events = Array.isArray(data.events) ? data.events : [];
    if (data.updatedAt) {
      els.updatedAt.textContent = `データ更新日：${formatDate(parseDate(data.updatedAt))}`;
    }
  } catch (error) {
    console.error(error);
    els.eventList.innerHTML = "";
    els.emptyMessage.hidden = false;
    els.emptyMessage.textContent = "イベントデータを読み込めませんでした。ローカルで開く場合は、READMEの方法で簡易サーバーを起動してください。";
    return;
  }
  render();
}

function bindControls() {
  els.statusFilters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-status]");
    if (!button) return;
    state.status = button.dataset.status;
    for (const chip of els.statusFilters.querySelectorAll(".chip")) {
      chip.classList.toggle("is-active", chip === button);
    }
    renderList();
  });

  els.searchInput.addEventListener("input", () => {
    state.query = els.searchInput.value.trim().toLowerCase();
    renderList();
  });

  els.prevMonth.addEventListener("click", () => moveMonth(-1));
  els.nextMonth.addEventListener("click", () => moveMonth(1));

  els.eventList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-save-id]");
    if (!button) return;
    toggleSaved(button.dataset.saveId);
  });

  els.calendar.addEventListener("click", (event) => {
    const day = event.target.closest("[data-date]");
    if (!day) return;
    state.selectedDate = day.dataset.date;
    renderCalendar();
  });
}

function renderGameFilters() {
  const entries = [["all", "すべてのゲーム"], ...Object.entries(GAMES).map(([key, game]) => [key, game.short])];
  els.gameFilters.innerHTML = entries.map(([key, label]) => `
    <button type="button" class="chip${key === state.game ? " is-active" : ""}" data-game="${key}">${escapeHtml(label)}</button>
  `).join("");

  els.gameFilters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-game]");
    if (!button) return;
    state.game = button.dataset.game;
    for (const chip of els.gameFilters.querySelectorAll(".chip")) {
      chip.classList.toggle("is-active", chip === button);
    }
    render();
  });
}

function render() {
  renderList();
  renderCalendar();
}

function filteredEvents() {
  const today = todayStart();
  return state.events
    .filter((event) => state.game === "all" || event.game === state.game)
    .filter((event) => {
      const status = eventStatus(event, today);
      if (state.status === "saved") return state.saved.has(event.id);
      if (state.status === "all") return true;
      return status === state.status;
    })
    .filter((event) => {
      if (!state.query) return true;
      const game = GAMES[event.game];
      const haystack = [event.title, event.venue, event.area, event.description, game?.label, game?.short]
        .filter(Boolean).join(" ").toLowerCase();
      return haystack.includes(state.query);
    })
    .sort(compareEvents);
}

function compareEvents(a, b) {
  const today = todayStart();
  const order = { ongoing: 0, upcoming: 1, ended: 2 };
  const statusDiff = order[eventStatus(a, today)] - order[eventStatus(b, today)];
  if (statusDiff !== 0) return statusDiff;
  return parseDate(a.startDate) - parseDate(b.startDate) || parseDate(a.endDate) - parseDate(b.endDate);
}

function renderList() {
  const events = filteredEvents();
  els.savedCount.textContent = state.saved.size ? `(${state.saved.size})` : "";
  els.resultCount.textContent = `${events.length}件を表示中`;
  els.emptyMessage.hidden = events.length !== 0;
  els.eventList.innerHTML = events.map(eventCardHtml).join("");
}

function eventCardHtml(event) {
  const game = GAMES[event.game] || { label: event.game, short: event.game, color: "#4f46e5", soft: "#eef2ff" };
  const status = eventStatus(event, todayStart());
  const statusLabel = { ongoing: "開催中", upcoming: "開催予定", ended: "終了" }[status];
  const countdown = countdownLabel(event, status);
  const saved = state.saved.has(event.id);
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.venue || event.area || event.title)}`;

  return `
    <article class="event-card${status === "ended" ? " is-ended" : ""}" style="--game-color:${game.color};--game-soft:${game.soft}">
      <div class="card-top">
        <span class="game-badge">${escapeHtml(game.label)}</span>
        <span class="status-badge ${status}">${statusLabel}</span>
        ${countdown ? `<span class="countdown-badge">${escapeHtml(countdown)}</span>` : ""}
      </div>
      <h3>${escapeHtml(event.title)}</h3>
      <p class="event-meta">
        <span>📅 ${formatDate(parseDate(event.startDate))} 〜 ${formatDate(parseDate(event.endDate))}</span>
        <span>📍 ${escapeHtml(event.venue || "")}${event.area ? `（${escapeHtml(event.area)}）` : ""}</span>
      </p>
      ${event.description ? `<p class="event-description">${escapeHtml(event.description)}</p>` : ""}
      <div class="card-actions">
        <button type="button" class="btn save" data-save-id="${escapeHtml(event.id)}" aria-pressed="${saved}">
          ${saved ? "★ 保存済み" : "☆ 行きたい"}
        </button>
        <a class="btn" href="${mapUrl}" target="_blank" rel="noopener noreferrer">地図で見る</a>
        ${event.sourceUrl ? `<a class="btn primary" href="${escapeHtml(event.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(event.sourceName || "公式情報")}</a>` : ""}
      </div>
    </article>
  `;
}

function countdownLabel(event, status) {
  const today = todayStart();
  if (status === "upcoming") {
    const days = diffDays(today, parseDate(event.startDate));
    return days === 0 ? "今日から" : `あと${days}日`;
  }
  if (status === "ongoing") {
    const days = diffDays(today, parseDate(event.endDate));
    return days === 0 ? "今日まで" : `終了まであと${days}日`;
  }
  return "";
}

function eventStatus(event, today) {
  const start = parseDate(event.startDate);
  const end = parseDate(event.endDate);
  if (today < start) return "upcoming";
  if (today > end) return "ended";
  return "ongoing";
}

function renderCalendar() {
  const cursor = state.calendarCursor;
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  els.calendarTitle.textContent = `${year}年${month + 1}月`;

  const firstDay = new Date(year, month, 1);
  const gridStart = new Date(year, month, 1 - firstDay.getDay());
  const todayKey = toDateKey(new Date());
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];

  let html = '<div class="calendar-grid">';
  html += weekdays.map((day) => `<div class="calendar-weekday">${day}</div>`).join("");

  for (let i = 0; i < 42; i += 1) {
    const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    const key = toDateKey(date);
    const dayEvents = eventsOnDate(date).filter((event) => state.game === "all" || event.game === state.game);
    const classes = [
      "calendar-day",
      date.getMonth() !== month ? "is-outside" : "",
      key === todayKey ? "is-today" : "",
      key === state.selectedDate ? "is-selected" : "",
    ].filter(Boolean).join(" ");

    html += `
      <button type="button" class="${classes}" data-date="${key}" aria-label="${formatDate(date)}">
        <span class="day-number">${date.getDate()}</span>
        <span class="day-events">
          ${dayEvents.slice(0, 3).map((event) => {
            const game = GAMES[event.game] || {};
            return `<span class="day-event" style="--game-color:${game.color || "#4f46e5"};--game-soft:${game.soft || "#eef2ff"}">${escapeHtml(game.short || "")} ${escapeHtml(shortTitle(event.title))}</span>`;
          }).join("")}
          ${dayEvents.length > 3 ? `<span class="day-event">ほか${dayEvents.length - 3}件</span>` : ""}
        </span>
      </button>
    `;
  }
  html += "</div>";
  els.calendar.innerHTML = html;
  renderCalendarDetail();
}

function renderCalendarDetail() {
  const date = parseDate(state.selectedDate);
  const events = eventsOnDate(date).filter((event) => state.game === "all" || event.game === state.game);
  if (!events.length) {
    els.calendarDetail.innerHTML = `<h3>${formatDate(date)}</h3><p>この日に開催中のイベントはありません。</p>`;
    return;
  }
  els.calendarDetail.innerHTML = `
    <h3>${formatDate(date)} のイベント</h3>
    <ul>
      ${events.map((event) => `<li><strong>${escapeHtml((GAMES[event.game] || {}).short || "")}</strong> ${escapeHtml(event.title)}（${escapeHtml(event.area || event.venue || "")}）</li>`).join("")}
    </ul>
  `;
}

function eventsOnDate(date) {
  const target = startOfDay(date);
  return state.events
    .filter((event) => parseDate(event.startDate) <= target && target <= parseDate(event.endDate))
    .sort(compareEvents);
}

function moveMonth(delta) {
  const cursor = state.calendarCursor;
  state.calendarCursor = new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1);
  renderCalendar();
}

function toggleSaved(id) {
  if (state.saved.has(id)) state.saved.delete(id);
  else state.saved.add(id);
  saveSaved();
  renderList();
}

function loadSaved() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveSaved() {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify([...state.saved]));
  } catch (error) {
    console.warn("保存できませんでした", error);
  }
}

function shortTitle(title) {
  return title.length > 14 ? `${title.slice(0, 14)}…` : title;
}

function parseDate(value) {
  const [year, month, day] = String(value).split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

function formatDate(date) {
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日（${weekdays[date.getDay()]}）`;
}

function todayStart() {
  return startOfDay(new Date());
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function toDateKey(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function diffDays(from, to) {
  return Math.round((startOfDay(to) - startOfDay(from)) / 86400000);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
