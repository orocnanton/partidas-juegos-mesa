const STORAGE_KEY = "partidas_juegos_mesa";

const form = document.getElementById("matchForm");
const matchList = document.getElementById("matchList");
const emptyState = document.getElementById("emptyState");
const totalMatches = document.getElementById("totalMatches");
const topGame = document.getElementById("topGame");
const lastMatch = document.getElementById("lastMatch");
const gameFilter = document.getElementById("gameFilter");
const searchInput = document.getElementById("searchInput");

const state = {
  matches: loadMatches(),
};

function loadMatches() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch (error) {
    console.error("No se pudieron cargar las partidas", error);
    return [];
  }
}

function saveMatches() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.matches));
}

function formatDate(value) {
  if (!value) return "Sin fecha";
  const date = new Date(value + "T00:00:00");
  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function buildMatchCard(match) {
  const card = document.createElement("article");
  card.className = "match-card";
  card.setAttribute("role", "listitem");

  const title = document.createElement("h3");
  title.textContent = match.game;

  const meta = document.createElement("div");
  meta.className = "match-meta";
  meta.innerHTML = `
    <span>🧑‍🤝‍🧑 ${match.players.join(", ")}</span>
    <span class="badge">🏆 ${match.winner}</span>
    <span>⏱️ ${match.duration ? `${match.duration} min` : "Duración libre"}</span>
    <span>📅 ${formatDate(match.date)}</span>
  `;

  const notes = document.createElement("p");
  notes.className = "muted";
  notes.textContent = match.notes || "Sin notas adicionales.";

  const actions = document.createElement("div");
  actions.className = "actions";

  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.textContent = "Eliminar";
  removeButton.addEventListener("click", () => removeMatch(match.id));

  actions.append(removeButton);

  card.append(title, meta, notes, actions);
  return card;
}

function updateHero() {
  totalMatches.textContent = state.matches.length;
  if (state.matches.length === 0) {
    topGame.textContent = "—";
    lastMatch.textContent = "—";
    return;
  }

  const gameCounts = state.matches.reduce((acc, match) => {
    acc[match.game] = (acc[match.game] || 0) + 1;
    return acc;
  }, {});

  const [top] = Object.entries(gameCounts).sort((a, b) => b[1] - a[1]);
  topGame.textContent = `${top[0]} (${top[1]})`;

  const last = [...state.matches].sort((a, b) => b.createdAt - a.createdAt)[0];
  lastMatch.textContent = `${last.game} · ${formatDate(last.date)}`;
}

function updateFilters() {
  const games = Array.from(new Set(state.matches.map((match) => match.game))).sort();
  const current = gameFilter.value;
  gameFilter.innerHTML = '<option value="">Todos los juegos</option>';
  games.forEach((game) => {
    const option = document.createElement("option");
    option.value = game;
    option.textContent = game;
    gameFilter.appendChild(option);
  });
  if (games.includes(current)) {
    gameFilter.value = current;
  }
}

function render() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedGame = gameFilter.value;

  const filtered = state.matches.filter((match) => {
    const matchesGame = selectedGame ? match.game === selectedGame : true;
    const inPlayers = match.players.join(" ").toLowerCase().includes(query);
    const inWinner = match.winner.toLowerCase().includes(query);
    return matchesGame && (!query || inPlayers || inWinner);
  });

  matchList.innerHTML = "";
  filtered
    .sort((a, b) => b.createdAt - a.createdAt)
    .forEach((match) => matchList.appendChild(buildMatchCard(match)));

  emptyState.style.display = filtered.length === 0 ? "block" : "none";
  updateHero();
  updateFilters();
}

function addMatch(data) {
  state.matches.push({
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    ...data,
  });
  saveMatches();
  render();
}

function removeMatch(id) {
  state.matches = state.matches.filter((match) => match.id !== id);
  saveMatches();
  render();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  const game = formData.get("game").trim();
  const players = formData
    .get("players")
    .split(",")
    .map((player) => player.trim())
    .filter(Boolean);
  const winner = formData.get("winner").trim();
  const duration = formData.get("duration").trim();
  const date = formData.get("date") || "";
  const notes = formData.get("notes").trim();

  if (!game || players.length === 0 || !winner) {
    return;
  }

  addMatch({
    game,
    players,
    winner,
    duration: duration ? Number(duration) : null,
    date,
    notes,
  });

  form.reset();
});

searchInput.addEventListener("input", render);

gameFilter.addEventListener("change", render);

render();
