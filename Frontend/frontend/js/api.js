/**
 * Centralized API / Mock Data Bridge
 * ============================================================================
 * - USE_MOCK_DATA = true  -> reads/writes to empty-initialized localStorage store
 * - USE_MOCK_DATA = false -> sends fetch() requests to Flask backend (API_BASE)
 *
 * Schema alignment:
 *   teams:        { team_id, team_name, region }
 *   players:      { player_id, ign, real_name, team_id }
 *   matches:      { match_id, match_date, team1_id, team2_id, winner_id }
 *   player_stats: { stat_id, player_id, match_id, kills, assists }
 */

export const USE_MOCK_DATA = false;
export const API_BASE = "http://127.0.0.1:5000/api";
export const MAX_PLAYERS_PER_TEAM = 5;

const STORAGE_KEY = "esports_management_store_v1";

// Loading state subscribers for async fetch() feedback
let activeRequests = 0;
const loadingListeners = new Set();

export function subscribeLoading(listener) {
  loadingListeners.add(listener);
  listener(activeRequests > 0);
  return () => loadingListeners.delete(listener);
}

function setLoading(delta) {
  activeRequests = Math.max(0, activeRequests + delta);
  const isLoading = activeRequests > 0;
  loadingListeners.forEach((fn) => fn(isLoading));
}

// Initial empty state (no fake data generated)
function createEmptyStore() {
  return {
    teams: [],
    players: [],
    matches: [],
    player_stats: [],
  };
}

function seedMockStore() {
  return {
    teams: MOCK_TEAMS.map((t) => ({ ...t })),
    players: MOCK_PLAYERS.map((p) => ({ ...p })),
    matches: MOCK_MATCHES.map((m) => ({ ...m })),
    player_stats: MOCK_STATS.map((s) => ({ ...s })),
  };
}

function readMockStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const store = seedMockStore();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      return store;
    }
    const parsed = JSON.parse(raw);
    return {
      teams: Array.isArray(parsed.teams) ? parsed.teams : [],
      players: Array.isArray(parsed.players) ? parsed.players : [],
      matches: Array.isArray(parsed.matches) ? parsed.matches : [],
      player_stats: Array.isArray(parsed.player_stats) ? parsed.player_stats : [],
    };
  } catch {
    return createEmptyStore();
  }
}

function writeMockStore(store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

async function apiFetch(path, options = {}) {
  setLoading(1);
  try {
    const headers = { ...(options.headers || {}) };
    if (options.body !== undefined && !("Content-Type" in headers)) {
      headers["Content-Type"] = "application/json";
    }
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    const contentType = response.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? await response.json().catch(() => null)
      : await response.text().catch(() => "");

    if (!response.ok) {
      const serverMsg =
        (payload && (payload.error || payload.message || payload.detail)) ||
        (typeof payload === "string" && payload.trim()) ||
        `HTTP ${response.status} ${response.statusText}`;
      throw new Error(serverMsg);
    }

    return payload;
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error(`Unable to reach backend at ${API_BASE}. Verify the Flask server is running.`);
    }
    throw err;
  } finally {
    setLoading(-1);
  }
}

function toPositiveInt(value, fieldLabel) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`${fieldLabel} must be a positive integer.`);
  }
  return num;
}

function toNonNegativeInt(value, fieldLabel) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    throw new Error(`${fieldLabel} must be a non-negative integer.`);
  }
  return num;
}

// ============================================================================
// MODULE 1: TEAM MANAGEMENT
// ============================================================================

const TEAM_BRAND_REGISTRY_KEY = "ems_team_brand_registry_v1";

function isSeededBrandTeam(teamName) {
  const k = String(teamName || "").trim().toUpperCase();
  return (
    k.includes("LOUD") ||
    k === "LOU" ||
    k.includes("NRG") ||
    k.includes("EDG") ||
    k.includes("EDWARD") ||
    k.includes("GLOBAL") ||
    k === "GE" ||
    k.includes("FNATIC") ||
    k === "FNA" ||
    k === "FNC" ||
    k.includes("SENTINEL") ||
    k === "SEN"
  );
}

function readTeamBrandRegistry() {
  try {
    const raw = localStorage.getItem(TEAM_BRAND_REGISTRY_KEY);
    if (!raw) return { byId: {}, byName: {} };
    const parsed = JSON.parse(raw);
    return {
      byId: parsed && typeof parsed.byId === "object" && parsed.byId ? parsed.byId : {},
      byName: parsed && typeof parsed.byName === "object" && parsed.byName ? parsed.byName : {},
    };
  } catch {
    return { byId: {}, byName: {} };
  }
}

function writeTeamBrandRegistry(reg) {
  try {
    localStorage.setItem(TEAM_BRAND_REGISTRY_KEY, JSON.stringify(reg));
  } catch {
    // Ignore storage quota errors
  }
}

function syncTeamBrandRegistry(teams) {
  if (!Array.isArray(teams)) return;
  const prev = readTeamBrandRegistry();
  const customTeams = [...teams]
    .filter((t) => t && !isSeededBrandTeam(t.team_name))
    .sort((a, b) => (Number(a.team_id) || 0) - (Number(b.team_id) || 0));

  const nextById = {};
  const nextByName = {};
  const usedSlots = new Set();

  // First preserve existing slots for still-active custom teams
  for (const t of customTeams) {
    const idKey = String(t.team_id);
    const nameKey = String(t.team_name || "").trim().toUpperCase();
    const existing = Number.isInteger(prev.byId[idKey])
      ? prev.byId[idKey]
      : nameKey && Number.isInteger(prev.byName[nameKey])
        ? prev.byName[nameKey]
        : null;
    if (existing !== null && existing >= 0 && !usedSlots.has(existing)) {
      nextById[idKey] = existing;
      if (nameKey) nextByName[nameKey] = existing;
      usedSlots.add(existing);
    }
  }

  // Then assign lowest unused slots to any newly registered custom teams
  for (const t of customTeams) {
    const idKey = String(t.team_id);
    const nameKey = String(t.team_name || "").trim().toUpperCase();
    if (Number.isInteger(nextById[idKey])) continue;
    let slot = 0;
    while (usedSlots.has(slot)) slot++;
    nextById[idKey] = slot;
    if (nameKey) nextByName[nameKey] = slot;
    usedSlots.add(slot);
  }

  writeTeamBrandRegistry({ byId: nextById, byName: nextByName });
}

export async function getTeams() {
  if (!USE_MOCK_DATA) {
    const teams = await apiFetch("/teams");
    syncTeamBrandRegistry(teams);
    return teams;
  }
  const store = readMockStore();
  const sorted = [...store.teams].sort((a, b) => a.team_id - b.team_id);
  syncTeamBrandRegistry(sorted);
  return sorted;
}

export async function createTeam({ team_id, team_name, region, coach_name = "TBD" }) {
  const cleanCoach = String(coach_name || "TBD").trim() || "TBD";
  if (!USE_MOCK_DATA) {
    const created = await apiFetch("/teams", {
      method: "POST",
      body: JSON.stringify({ team_id, team_name, region, coach_name: cleanCoach }),
    });
    if (!isSeededBrandTeam(team_name)) {
      const reg = readTeamBrandRegistry();
      const idKey = String(team_id);
      const nameKey = String(team_name || "").trim().toUpperCase();
      const used = new Set(Object.values(reg.byId).filter((v) => Number.isInteger(v)));
      let slot = 0;
      while (used.has(slot)) slot++;
      reg.byId[idKey] = slot;
      if (nameKey) reg.byName[nameKey] = slot;
      writeTeamBrandRegistry(reg);
    }
    return created;
  }

  const id = toPositiveInt(team_id, "Team ID");
  const cleanName = String(team_name || "").trim();
  const cleanRegion = String(region || "").trim();

  if (!cleanName) throw new Error("Team Name cannot be empty.");
  if (!cleanRegion) throw new Error("Region cannot be empty.");

  const store = readMockStore();
  if (store.teams.some((t) => t.team_id === id)) {
    throw new Error(`Duplicate entry: Team ID ${id} already exists.`);
  }

  const record = { team_id: id, team_name: cleanName, region: cleanRegion, coach_name: cleanCoach };
  store.teams.push(record);
  writeMockStore(store);
  return record;
}

export async function updateTeam(teamId, { team_name, region, coach_name }) {
  const cleanCoach = coach_name !== undefined ? String(coach_name || "").trim() : undefined;
  if (!USE_MOCK_DATA) {
    return apiFetch(`/teams/${encodeURIComponent(teamId)}`, {
      method: "PUT",
      body: JSON.stringify({
        team_name,
        region,
        ...(cleanCoach ? { coach_name: cleanCoach } : {}),
      }),
    });
  }

  const id = toPositiveInt(teamId, "Team ID");
  const cleanName = String(team_name || "").trim();
  const cleanRegion = String(region || "").trim();

  if (!cleanName) throw new Error("Team Name cannot be empty.");
  if (!cleanRegion) throw new Error("Region cannot be empty.");

  const store = readMockStore();
  const team = store.teams.find((t) => t.team_id === id);
  if (!team) {
    throw new Error(`No team found with ID ${id}.`);
  }

  team.team_name = cleanName;
  team.region = cleanRegion;
  if (cleanCoach) team.coach_name = cleanCoach;
  writeMockStore(store);
  return { ...team };
}

export async function deleteTeam(teamId) {
  if (!USE_MOCK_DATA) {
    return apiFetch(`/teams/${encodeURIComponent(teamId)}`, {
      method: "DELETE",
    });
  }

  const id = toPositiveInt(teamId, "Team ID");
  const store = readMockStore();
  const index = store.teams.findIndex((t) => t.team_id === id);
  if (index === -1) {
    throw new Error(`No team found with ID ${id}.`);
  }

  const hasPlayers = store.players.some((p) => p.team_id === id);
  if (hasPlayers) {
    throw new Error(
      `Cannot delete Team ID ${id}: active players are still assigned to this team (Foreign Key Constraint).`
    );
  }

  const hasMatches = store.matches.some((m) => m.team1_id === id || m.team2_id === id);
  if (hasMatches) {
    throw new Error(
      `Cannot delete Team ID ${id}: scheduled or completed matches reference this team (Foreign Key Constraint).`
    );
  }

  store.teams.splice(index, 1);
  writeMockStore(store);
  return { deleted: true, team_id: id };
}

// ============================================================================
// MODULE 2: PLAYER ROSTER CONTROL
// ============================================================================

export async function getPlayers(ign = "") {
  const query = String(ign || "").trim();
  if (!USE_MOCK_DATA) {
    const qs = query ? `?ign=${encodeURIComponent(query)}` : "";
    return apiFetch(`/players${qs}`);
  }

  const store = readMockStore();
  const lower = query.toLowerCase();
  return store.players
    .filter((p) => !lower || p.ign.toLowerCase().includes(lower))
    .sort((a, b) => a.player_id - b.player_id);
}

export async function createPlayer({ player_id, ign, real_name, team_id }) {
  if (!USE_MOCK_DATA) {
    return apiFetch("/players", {
      method: "POST",
      body: JSON.stringify({ player_id, ign, real_name, team_id }),
    });
  }

  const id = toPositiveInt(player_id, "Player ID");
  const cleanIgn = String(ign || "").trim();
  const cleanRealName = String(real_name || "").trim();
  const tid = toPositiveInt(team_id, "Team");

  if (!cleanIgn) throw new Error("IGN cannot be empty.");
  if (!cleanRealName) throw new Error("Real Name cannot be empty.");

  const store = readMockStore();
  if (store.players.some((p) => p.player_id === id)) {
    throw new Error(`Duplicate entry: Player ID ${id} already exists.`);
  }
  if (!store.teams.some((t) => t.team_id === tid)) {
    throw new Error(`Invalid Team ID ${tid}: referenced team does not exist.`);
  }
  const currentRosterCount = store.players.filter((p) => p.team_id === tid).length;
  if (currentRosterCount >= MAX_PLAYERS_PER_TEAM) {
    throw new Error(
      `Roster full: Team ID ${tid} already has ${MAX_PLAYERS_PER_TEAM}/${MAX_PLAYERS_PER_TEAM} active players.`
    );
  }

  const record = { player_id: id, ign: cleanIgn, real_name: cleanRealName, team_id: tid };
  store.players.push(record);
  writeMockStore(store);
  return record;
}

export async function updatePlayer(playerId, { real_name, team_id }) {
  if (!USE_MOCK_DATA) {
    return apiFetch(`/players/${encodeURIComponent(playerId)}`, {
      method: "PUT",
      body: JSON.stringify({ real_name, team_id }),
    });
  }

  const id = toPositiveInt(playerId, "Player ID");
  const cleanRealName = String(real_name || "").trim();
  const tid = toPositiveInt(team_id, "Team");

  const store = readMockStore();
  const player = store.players.find((p) => p.player_id === id);
  if (!player) {
    throw new Error(`No player found with ID ${id}.`);
  }
  if (!store.teams.some((t) => t.team_id === tid)) {
    throw new Error(`Invalid Team ID ${tid}: referenced team does not exist.`);
  }
  if (player.team_id !== tid) {
    const targetRosterCount = store.players.filter((p) => p.team_id === tid).length;
    if (targetRosterCount >= MAX_PLAYERS_PER_TEAM) {
      throw new Error(
        `Transfer blocked: Team ID ${tid} already has ${MAX_PLAYERS_PER_TEAM}/${MAX_PLAYERS_PER_TEAM} active players.`
      );
    }
  }

  if (cleanRealName) player.real_name = cleanRealName;
  player.team_id = tid;
  writeMockStore(store);
  return { ...player };
}

export async function deletePlayer(playerId) {
  if (!USE_MOCK_DATA) {
    return apiFetch(`/players/${encodeURIComponent(playerId)}`, {
      method: "DELETE",
    });
  }

  const id = toPositiveInt(playerId, "Player ID");
  const store = readMockStore();
  const index = store.players.findIndex((p) => p.player_id === id);
  if (index === -1) {
    throw new Error(`No player found with ID ${id}.`);
  }

  const hasStats = store.player_stats.some((s) => s.player_id === id);
  if (hasStats) {
    throw new Error(
      `Cannot delete Player ID ${id}: post-match stat records reference this player (Foreign Key Constraint).`
    );
  }

  store.players.splice(index, 1);
  writeMockStore(store);
  return { deleted: true, player_id: id };
}

// ============================================================================
// MODULE 3: MATCH SCHEDULING & RESULTS
// ============================================================================

export async function getMatches() {
  if (!USE_MOCK_DATA) {
    return apiFetch("/matches");
  }
  const store = readMockStore();
  return [...store.matches].sort((a, b) => {
    const dateCmp = String(a.match_date).localeCompare(String(b.match_date));
    return dateCmp !== 0 ? dateCmp : a.match_id - b.match_id;
  });
}

export async function createMatch({ match_id, tour_name = "TBD", match_date, team1_id, team2_id }) {
  const cleanTour = String(tour_name || "TBD").trim() || "TBD";
  if (!USE_MOCK_DATA) {
    return apiFetch("/matches", {
      method: "POST",
      body: JSON.stringify({ match_id, tour_name: cleanTour, match_date, team1_id, team2_id }),
    });
  }

  const id = toPositiveInt(match_id, "Match ID");
  const cleanDate = String(match_date || "").trim();
  const t1 = toPositiveInt(team1_id, "Team 1");
  const t2 = toPositiveInt(team2_id, "Team 2");

  if (!/^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}(:\d{2})?)?$/.test(cleanDate)) {
    throw new Error("Match Date must be in YYYY-MM-DD or YYYY-MM-DD HH:MM:SS format.");
  }
  if (t1 === t2) {
    throw new Error("Team 1 and Team 2 must be different teams.");
  }

  const store = readMockStore();
  if (store.matches.some((m) => m.match_id === id)) {
    throw new Error(`Duplicate entry: Match ID ${id} already exists.`);
  }
  if (!store.teams.some((t) => t.team_id === t1)) {
    throw new Error(`Invalid Team 1 ID ${t1}: team does not exist.`);
  }
  if (!store.teams.some((t) => t.team_id === t2)) {
    throw new Error(`Invalid Team 2 ID ${t2}: team does not exist.`);
  }

  const record = {
    match_id: id,
    tour_name: cleanTour,
    match_date: cleanDate,
    team1_id: t1,
    team2_id: t2,
    winner_id: null,
  };
  store.matches.push(record);
  writeMockStore(store);
  return record;
}

export async function updateMatchWinner(matchId, { winner_id, team1_score = 0, team2_score = 0 }) {
  if (!USE_MOCK_DATA) {
    return apiFetch(`/matches/${encodeURIComponent(matchId)}/winner`, {
      method: "PUT",
      body: JSON.stringify({ winner_id, team1_score, team2_score }),
    });
  }

  const id = toPositiveInt(matchId, "Match ID");
  const winId = toPositiveInt(winner_id, "Winner");
  const s1 = toNonNegativeInt(team1_score, "Team 1 Score");
  const s2 = toNonNegativeInt(team2_score, "Team 2 Score");

  const store = readMockStore();
  const match = store.matches.find((m) => m.match_id === id);
  if (!match) {
    throw new Error(`No match found with ID ${id}.`);
  }

  if (winId !== match.team1_id && winId !== match.team2_id) {
    throw new Error(
      `Winner ID ${winId} must be either Team 1 (${match.team1_id}) or Team 2 (${match.team2_id}).`
    );
  }

  match.winner_id = winId;
  match.team1_score = s1;
  match.team2_score = s2;
  writeMockStore(store);
  return { ...match };
}

export async function deleteMatch(matchId) {
  if (!USE_MOCK_DATA) {
    return apiFetch(`/matches/${encodeURIComponent(matchId)}`, {
      method: "DELETE",
    });
  }

  const id = toPositiveInt(matchId, "Match ID");
  const store = readMockStore();
  const index = store.matches.findIndex((m) => m.match_id === id);
  if (index === -1) {
    throw new Error(`No match found with ID ${id}.`);
  }

  const hasStats = store.player_stats.some((s) => s.match_id === id);
  if (hasStats) {
    throw new Error(
      `Cannot delete Match ID ${id}: player stat entries reference this match (Foreign Key Constraint).`
    );
  }

  store.matches.splice(index, 1);
  writeMockStore(store);
  return { deleted: true, match_id: id };
}

// ============================================================================
// MODULE 4: PERFORMANCE ANALYTICS & CROSS-TABLE REPORTS
// ============================================================================

export async function createStat({
  stat_id,
  player_id,
  match_id,
  kills,
  deaths = 0,
  assists,
  dmg = 0,
  mvp = 0,
  aces = 0,
}) {
  if (!USE_MOCK_DATA) {
    return apiFetch("/stats", {
      method: "POST",
      body: JSON.stringify({
        stat_id,
        player_id,
        match_id,
        kills,
        deaths,
        assists,
        dmg,
        mvp,
        aces,
      }),
    });
  }

  const id = toPositiveInt(stat_id, "Stat ID");
  const pid = toPositiveInt(player_id, "Player");
  const mid = toPositiveInt(match_id, "Match");
  const k = toNonNegativeInt(kills, "Kills");
  const d = toNonNegativeInt(deaths, "Deaths");
  const a = toNonNegativeInt(assists, "Assists");
  const dm = toNonNegativeInt(dmg, "Damage");
  const mv = toNonNegativeInt(mvp, "MVPs");
  const ac = toNonNegativeInt(aces, "Aces");

  const store = readMockStore();
  if (store.player_stats.some((s) => s.stat_id === id)) {
    throw new Error(`Duplicate entry: Stat ID ${id} already exists.`);
  }
  if (!store.players.some((p) => p.player_id === pid)) {
    throw new Error(`Invalid Player ID ${pid}: player does not exist.`);
  }
  if (!store.matches.some((m) => m.match_id === mid)) {
    throw new Error(`Invalid Match ID ${mid}: match does not exist.`);
  }

  const record = {
    stat_id: id,
    player_id: pid,
    match_id: mid,
    kills: k,
    deaths: d,
    assists: a,
    dmg: dm,
    mvp: mv,
    aces: ac,
  };
  store.player_stats.push(record);
  writeMockStore(store);
  return record;
}

export async function updateStat(
  statId,
  { kills, deaths = 0, assists, dmg = 0, mvp = 0, aces = 0 }
) {
  if (!USE_MOCK_DATA) {
    return apiFetch(`/stats/${encodeURIComponent(statId)}`, {
      method: "PUT",
      body: JSON.stringify({ kills, deaths, assists, dmg, mvp, aces }),
    });
  }

  const id = toPositiveInt(statId, "Stat ID");
  const k = toNonNegativeInt(kills, "Kills");
  const d = toNonNegativeInt(deaths, "Deaths");
  const a = toNonNegativeInt(assists, "Assists");
  const dm = toNonNegativeInt(dmg, "Damage");
  const mv = toNonNegativeInt(mvp, "MVPs");
  const ac = toNonNegativeInt(aces, "Aces");

  const store = readMockStore();
  const stat = store.player_stats.find((s) => s.stat_id === id);
  if (!stat) {
    throw new Error(`No stat record found with ID ${id}.`);
  }

  stat.kills = k;
  stat.deaths = d;
  stat.assists = a;
  stat.dmg = dm;
  stat.mvp = mv;
  stat.aces = ac;
  writeMockStore(store);
  return { ...stat };
}

export async function getRosterReport() {
  if (!USE_MOCK_DATA) {
    return apiFetch("/reports/roster");
  }

  const store = readMockStore();
  const teamMap = new Map(store.teams.map((t) => [t.team_id, t]));

  return store.players
    .map((p) => {
      const team = teamMap.get(p.team_id);
      if (!team) return null;
      return {
        player_id: p.player_id,
        ign: p.ign,
        real_name: p.real_name || "",
        team_id: team.team_id,
        team_name: team.team_name,
        region: team.region,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.team_id - b.team_id || a.player_id - b.player_id);
}

export async function getMatchStatsReport() {
  if (!USE_MOCK_DATA) {
    return apiFetch("/reports/match-stats");
  }

  const store = readMockStore();
  const playerMap = new Map(store.players.map((p) => [p.player_id, p]));

  return store.player_stats
    .map((s) => {
      const player = playerMap.get(s.player_id);
      if (!player) return null;
      const kills = Number(s.kills) || 0;
      const deaths = Number(s.deaths) || 0;
      const kdRatio = deaths > 0 ? Math.round((kills / deaths) * 100) / 100 : Math.round(kills * 100) / 100;
      return {
        stat_id: s.stat_id,
        match_id: s.match_id,
        player_id: player.player_id,
        ign: player.ign,
        real_name: player.real_name || "",
        kills: s.kills,
        deaths: s.deaths ?? 0,
        kd_ratio: kdRatio,
        assists: s.assists,
        dmg: s.dmg ?? 0,
        mvp: s.mvp ?? 0,
        aces: s.aces ?? 0,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.match_id - b.match_id || b.kills - a.kills);
}

export async function getLeaderboardReport() {
  if (!USE_MOCK_DATA) {
    return apiFetch("/reports/leaderboard");
  }

  const store = readMockStore();
  const playerMap = new Map(store.players.map((p) => [p.player_id, p]));
  const teamMap = new Map(store.teams.map((t) => [t.team_id, t]));
  const totals = new Map();

  for (const stat of store.player_stats) {
    const player = playerMap.get(stat.player_id);
    if (!player) continue;
    const team = teamMap.get(player.team_id);
    if (!team) continue;

    const existing = totals.get(player.player_id) || {
      player_id: player.player_id,
      ign: player.ign,
      team_name: team.team_name,
      matches_played: 0,
      total_kills: 0,
      total_assists: 0,
      total_aces: 0,
    };

    existing.matches_played += 1;
    existing.total_kills += Number(stat.kills) || 0;
    existing.total_assists += Number(stat.assists) || 0;
    existing.total_aces += Number(stat.aces) || 0;
    totals.set(player.player_id, existing);
  }

  return Array.from(totals.values()).sort(
    (a, b) => b.total_kills - a.total_kills || b.total_assists - a.total_assists
  );
}

export async function getPendingStatsReport() {
  if (!USE_MOCK_DATA) {
    return apiFetch("/reports/pending-stats");
  }
  return { pending_count: 0, pending_matches: 0, completed_matches: 0 };
}
