import {
  MAX_PLAYERS_PER_TEAM,
  createPlayer,
  createStat,
  deletePlayer,
  getLeaderboardReport,
  getMatches,
  getMatchStatsReport,
  getPlayers,
  getTeams,
  updateStat,
} from "./api.js?v=20261222a";
import {
  animateCounter,
  confirmDelete,
  escapeHtml,
  getTeamBrandTheme,
  getTeamEmblemSvg,
  getTeamMonogram,
  initChrome,
  openModal,
  populateSelect,
  renderEmptyState,
  showToast,
} from "./ui.js?v=20261216j";

initChrome("players");

const urlParams = new URLSearchParams(window.location.search);
const preselectedTeamId = urlParams.get("teamId") ? Number(urlParams.get("teamId")) : null;
const preselectedPlayerId = urlParams.get("playerId") ? Number(urlParams.get("playerId")) : null;

const openDrawerBtn = document.getElementById("open-enroll-drawer-btn");
const closeDrawerBtn = document.getElementById("close-enroll-drawer-btn");
const cancelDrawerBtn = document.getElementById("cancel-enroll-drawer-btn");
const drawerBackdrop = document.getElementById("enroll-drawer-backdrop");
const drawerPanel = document.getElementById("enroll-player-drawer");

const enrollForm = document.getElementById("enroll-player-form");
const teamSelect = document.getElementById("team_id");
const teamSelectHint = document.getElementById("team-select-hint");
const enrollSubmitBtn = document.getElementById("enroll-submit-btn");
const playersList = document.getElementById("players-list");
const countBadge = document.getElementById("players-count-badge");
const ignSearchInput = document.getElementById("ign-search-input");
const clearSearchBtn = document.getElementById("clear-search-btn");

const spotlightCard = document.getElementById("player-spotlight-card");
const holoFlipFrontBtn = document.getElementById("holo-flip-front-btn");
const holoFlipBackBtn = document.getElementById("holo-flip-back-btn");
const spotSerial = document.getElementById("spot-serial");
const spotlightVectorStage = document.getElementById("spotlight-vector-stage");
const spotlightIgn = document.getElementById("spotlight-ign");
const spotlightSub = document.getElementById("spotlight-sub");
const spotStatKills = document.getElementById("spot-stat-kills");
const spotStatAssists = document.getElementById("spot-stat-assists");
const spotStatMatches = document.getElementById("spot-stat-matches");
const spotBarKills = document.getElementById("spot-bar-kills");
const spotBarAssists = document.getElementById("spot-bar-assists");
const spotBarMatches = document.getElementById("spot-bar-matches");
const spotPerfScore = document.getElementById("spot-perf-score");

const spotlightBackIgn = document.getElementById("spotlight-back-ign");
const spotlightBackSub = document.getElementById("spotlight-back-sub");
const spotlightMatchHistory = document.getElementById("spotlight-match-history");
const spotKdRatio = document.getElementById("spot-kd-ratio");

let cachedTeams = [];
let cachedPlayers = [];
let allKnownPlayers = [];
let cachedMatches = [];
let cachedMatchStats = [];
let leaderboardMap = new Map();
let selectedPlayerId =
  Number.isInteger(preselectedPlayerId) && preselectedPlayerId > 0 ? preselectedPlayerId : null;
let hasScrolledToPreselected = false;
let searchTimer = null;

function getPlayerHudTone(index = 0) {
  const cycle = [
    { hex: "#10B981", soft: "rgba(16, 185, 129, 0.16)", glow: "rgba(16, 185, 129, 0.34)", name: "green" },
    { hex: "#10B981", soft: "rgba(16, 185, 129, 0.16)", glow: "rgba(16, 185, 129, 0.34)", name: "green" },
    { hex: "#8B5CF6", soft: "rgba(139, 92, 246, 0.18)", glow: "rgba(139, 92, 246, 0.36)", name: "purple" },
    { hex: "#F59E0B", soft: "rgba(245, 158, 11, 0.16)", glow: "rgba(245, 158, 11, 0.34)", name: "amber" },
    { hex: "#EF233C", soft: "rgba(239, 35, 60, 0.16)", glow: "rgba(239, 35, 60, 0.34)", name: "red" },
    { hex: "#2DD4BF", soft: "rgba(45, 212, 191, 0.16)", glow: "rgba(45, 212, 191, 0.34)", name: "teal" },
  ];
  return cycle[index % cycle.length];
}

function buildSpotlightVectorSvg() {
  const cx = 130;
  const cy = 68;
  const ticks = Array.from({ length: 36 }, (_, idx) => {
    const rad = ((idx * 10) * Math.PI) / 180;
    const isMajor = idx % 3 === 0;
    const rIn = isMajor ? 53 : 56;
    const rOut = 61;
    const x1 = (cx + Math.cos(rad) * rIn).toFixed(1);
    const y1 = (cy + Math.sin(rad) * rIn).toFixed(1);
    const x2 = (cx + Math.cos(rad) * rOut).toFixed(1);
    const y2 = (cy + Math.sin(rad) * rOut).toFixed(1);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#EF233C" stroke-opacity="${isMajor ? "0.62" : "0.30"}" stroke-width="${isMajor ? "1.1" : "0.8"}" />`;
  }).join("");

  return `
    <svg class="spotlight-operator-svg tactical-crosshair-svg" viewBox="0 0 260 184" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="opSpotGlow" cx="50%" cy="40%" r="48%">
          <stop offset="0%" stop-color="#EF233C" stop-opacity="0.42" />
          <stop offset="45%" stop-color="#9F1239" stop-opacity="0.20" />
          <stop offset="100%" stop-color="#0A0914" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="jerseyBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#191B26" />
          <stop offset="55%" stop-color="#0E1019" />
          <stop offset="100%" stop-color="#07080F" />
        </linearGradient>
        <linearGradient id="headMaskGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#12141E" />
          <stop offset="100%" stop-color="#06070C" />
        </linearGradient>
        <filter id="spotCrimsonGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <!-- Warm crimson ambient spotlight behind head & shoulders -->
      <ellipse cx="${cx}" cy="76" rx="124" ry="82" fill="url(#opSpotGlow)" />

      <!-- Radial telemetry horizon & ruler lines -->
      <g stroke="#EF233C" stroke-opacity="0.32" stroke-width="0.9">
        <line x1="12" y1="${cy}" x2="248" y2="${cy}" stroke-dasharray="10 4 3 4" />
        <line x1="28" y1="${cy - 22}" x2="72" y2="${cy - 22}" stroke-opacity="0.24" />
        <line x1="188" y1="${cy - 22}" x2="232" y2="${cy - 22}" stroke-opacity="0.24" />
        <line x1="34" y1="${cy + 22}" x2="68" y2="${cy + 22}" stroke-opacity="0.24" />
        <line x1="192" y1="${cy + 22}" x2="226" y2="${cy + 22}" stroke-opacity="0.24" />
        <line x1="58" y1="16" x2="202" y2="120" stroke-opacity="0.18" />
        <line x1="202" y1="16" x2="58" y2="120" stroke-opacity="0.18" />
      </g>

      <!-- Multi-ring crimson reticle HUD -->
      <circle cx="${cx}" cy="${cy}" r="68" stroke="#EF233C" stroke-opacity="0.28" stroke-width="0.9" stroke-dasharray="3 5" />
      <circle cx="${cx}" cy="${cy}" r="60" stroke="#EF233C" stroke-opacity="0.42" stroke-width="1" />
      ${ticks}
      <circle cx="${cx}" cy="${cy}" r="45" stroke="#FB7185" stroke-opacity="0.46" stroke-width="1.2" stroke-dasharray="16 6" class="reticle-spin-slow" style="transform-origin:${cx}px ${cy}px;" />
      <circle cx="${cx}" cy="${cy}" r="33" stroke="#EF233C" stroke-opacity="0.44" stroke-width="1" stroke-dasharray="8 5" class="reticle-spin-rev" style="transform-origin:${cx}px ${cy}px;" />

      <!-- Stylized Esports Jersey Bust Silhouette -->
      <g>
        <!-- Shoulders & Jersey Torso -->
        <path
          d="M 48 182 C 50 152, 56 132, 74 121 L 106 108 C 110 101, 111 94, 111 89 L 149 89 C 149 94, 150 101, 154 108 L 186 121 C 204 132, 210 152, 212 182 Z"
          fill="url(#jerseyBodyGrad)"
          stroke="rgba(255, 255, 255, 0.22)"
          stroke-width="1.2"
        />
        <!-- Crimson Raglan Jersey Piping & Collar V-Trim -->
        <path d="M 76 121 Q 96 142 103 182" stroke="#EF233C" stroke-opacity="0.82" stroke-width="1.5" fill="none" />
        <path d="M 184 121 Q 164 142 157 182" stroke="#EF233C" stroke-opacity="0.82" stroke-width="1.5" fill="none" />
        <path d="M 105 109 L 130 127 L 155 109" stroke="#EF233C" stroke-width="2" stroke-linejoin="round" fill="none" filter="url(#spotCrimsonGlow)" />
        <path d="M 109 104 Q 130 118 151 104" stroke="rgba(255, 255, 255, 0.28)" stroke-width="1" fill="none" />
        <!-- Chest Jersey Triangle Emblem -->
        <polygon points="154,142 167,148 154,155" fill="#EF233C" fill-opacity="0.24" stroke="#EF233C" stroke-width="1.4" stroke-linejoin="round" />

        <!-- Head & Neck Silhouette -->
        <path
          d="M 107 62 C 107 43, 117 34, 130 34 C 143 34, 153 43, 153 62 C 153 71, 150 81, 146 87 C 141 93, 136 96, 130 96 C 124 96, 119 93, 114 87 C 110 81, 107 71, 107 62 Z"
          fill="url(#headMaskGrad)"
          stroke="rgba(239, 35, 60, 0.55)"
          stroke-width="1.2"
        />
        <!-- Side Headset / Ear Silhouettes -->
        <rect x="103" y="57" width="4" height="15" rx="2" fill="#181A26" stroke="rgba(239, 35, 60, 0.55)" stroke-width="0.9" />
        <rect x="153" y="57" width="4" height="15" rx="2" fill="#181A26" stroke="rgba(239, 35, 60, 0.55)" stroke-width="0.9" />
      </g>

      <!-- Precision Target Crosshair Framing Over Head -->
      <circle cx="${cx}" cy="64" r="18" stroke="#FFE4E6" stroke-opacity="0.82" stroke-width="1.4" filter="url(#spotCrimsonGlow)" />
      <circle cx="${cx}" cy="64" r="9.5" stroke="#FCA5A5" stroke-opacity="0.62" stroke-width="1" stroke-dasharray="4 3" />
      <g stroke="#FFE4E6" stroke-opacity="0.88" stroke-width="1.4" stroke-linecap="round" filter="url(#spotCrimsonGlow)">
        <line x1="${cx}" y1="36" x2="${cx}" y2="54" />
        <line x1="${cx}" y1="74" x2="${cx}" y2="92" />
        <line x1="${cx - 28}" y1="64" x2="${cx - 10}" y2="64" />
        <line x1="${cx + 10}" y1="64" x2="${cx + 28}" y2="64" />
      </g>
      <circle cx="${cx}" cy="64" r="2.8" fill="#FFF1F2" filter="url(#spotCrimsonGlow)" class="reticle-pulse" style="transform-origin:${cx}px 64px;" />
    </svg>
  `;
}

spotlightVectorStage.innerHTML = buildSpotlightVectorSvg();

let spotlightFlipTimer = null;

function toggleSpotlightFlip(forceState = null) {
  const wasFlipped = spotlightCard.classList.contains("is-flipped");
  const next = forceState === null ? !wasFlipped : Boolean(forceState);

  spotlightCard.classList.remove("is-tilting");
  spotlightCard.style.removeProperty("--rx");
  spotlightCard.style.removeProperty("--ry");

  if (next === wasFlipped) return;

  spotlightCard.classList.add("is-flipping");
  void spotlightCard.offsetWidth;
  spotlightCard.classList.toggle("is-flipped", next);

  clearTimeout(spotlightFlipTimer);
  spotlightFlipTimer = setTimeout(() => {
    spotlightCard.classList.remove("is-flipping");
  }, 540);
}

holoFlipFrontBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  toggleSpotlightFlip(true);
});
holoFlipBackBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  toggleSpotlightFlip(false);
});

function openEnrollDrawer() {
  drawerBackdrop.classList.add("open");
  drawerPanel.classList.add("open");
  drawerPanel.setAttribute("aria-hidden", "false");
  const idInput = enrollForm.elements.player_id;
  if (idInput) idInput.focus();
}

function closeEnrollDrawer() {
  drawerBackdrop.classList.remove("open");
  drawerPanel.classList.remove("open");
  drawerPanel.setAttribute("aria-hidden", "true");
}

openDrawerBtn.addEventListener("click", openEnrollDrawer);
closeDrawerBtn.addEventListener("click", closeEnrollDrawer);
cancelDrawerBtn.addEventListener("click", closeEnrollDrawer);
drawerBackdrop.addEventListener("click", closeEnrollDrawer);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && drawerPanel.classList.contains("open")) {
    closeEnrollDrawer();
  }
});

async function loadInitialData() {
  try {
    const [teams, players, leaderboard, matches, matchStats] = await Promise.all([
      getTeams(),
      getPlayers(),
      getLeaderboardReport().catch(() => []),
      getMatches().catch(() => []),
      getMatchStatsReport().catch(() => []),
    ]);
    cachedTeams = [...teams].sort((a, b) => a.team_id - b.team_id);
    allKnownPlayers = players;
    cachedMatches = matches || [];
    cachedMatchStats = matchStats || [];
    leaderboardMap = new Map((leaderboard || []).map((row) => [row.player_id, row]));

    syncTeamDropdown();
    await fetchAndRenderPlayers(ignSearchInput.value);

    if (preselectedTeamId && Number.isInteger(preselectedTeamId)) {
      openEnrollDrawer();
    }
  } catch (err) {
    showToast(err.message || "Failed to load player roster data.", "error");
  }
}

function getTeamRosterCounts() {
  const counts = new Map();
  for (const p of allKnownPlayers) {
    counts.set(p.team_id, (counts.get(p.team_id) || 0) + 1);
  }
  return counts;
}

function syncTeamDropdown(selectedOverride = null) {
  if (cachedTeams.length === 0) {
    populateSelect(teamSelect, [], { placeholder: "No teams registered yet" });
    teamSelect.disabled = true;
    enrollSubmitBtn.disabled = true;
    teamSelectHint.textContent = "Register at least one team before enrolling players.";
    return;
  }

  const counts = getTeamRosterCounts();
  teamSelect.disabled = false;
  enrollSubmitBtn.disabled = false;
  teamSelectHint.textContent = `Max ${MAX_PLAYERS_PER_TEAM} active players per team.`;

  let initialSelection = selectedOverride ?? teamSelect.value;
  if (
    !initialSelection &&
    preselectedTeamId &&
    Number.isInteger(preselectedTeamId) &&
    cachedTeams.some((t) => t.team_id === preselectedTeamId)
  ) {
    initialSelection = String(preselectedTeamId);
  }

  populateSelect(
    teamSelect,
    cachedTeams.map((t) => {
      const c = counts.get(t.team_id) || 0;
      const fullTag = c >= MAX_PLAYERS_PER_TEAM ? " • FULL" : "";
      return {
        value: t.team_id,
        label: `${t.team_name} (#${t.team_id} • ${t.region} • ${c}/${MAX_PLAYERS_PER_TEAM}${fullTag})`,
      };
    }),
    {
      placeholder: "Select a team...",
      selectedValue: initialSelection,
    }
  );
}

async function fetchAndRenderPlayers(ignQuery = "") {
  try {
    const trimmed = String(ignQuery || "").trim();
    const players = await getPlayers(trimmed);
    cachedPlayers = [...players];
    if (!trimmed) {
      allKnownPlayers = cachedPlayers;
    }
    if (!selectedPlayerId || !cachedPlayers.some((p) => p.player_id === selectedPlayerId)) {
      selectedPlayerId = cachedPlayers[0]?.player_id ?? null;
    }
    renderSpotlight();
    renderPlayersList(trimmed);

    if (!hasScrolledToPreselected && preselectedPlayerId && selectedPlayerId === preselectedPlayerId) {
      hasScrolledToPreselected = true;
      const selectedStrip = playersList.querySelector(
        `[data-player-select="${String(preselectedPlayerId).replace(/"/g, '\\"')}"]`
      );
      if (selectedStrip) {
        selectedStrip.scrollIntoView({ block: "nearest" });
      }
    }
  } catch (err) {
    showToast(err.message || "Failed to filter players.", "error");
  }
}

function computePerfScore(playerId) {
  const stats = leaderboardMap.get(playerId);
  if (!stats) return { kills: 0, assists: 0, matches: 0, perf: 0, rating: 50 };
  const kills = Number(stats.total_kills) || 0;
  const assists = Number(stats.total_assists) || 0;
  const matches = Number(stats.matches_played) || 0;
  const perf = Number((kills * 4.5 + assists * 2 + matches * 10).toFixed(1));
  const rating = Math.min(99, Math.max(55, Math.round(55 + perf * 0.25)));
  return { kills, assists, matches, perf, rating };
}

function getSortedPlayers() {
  return [...cachedPlayers].sort((a, b) => a.player_id - b.player_id);
}

function renderSpotlight() {
  const player = cachedPlayers.find((p) => p.player_id === selectedPlayerId) || cachedPlayers[0] || null;
  if (!player) {
    spotSerial.textContent = "HOLO // #000";
    spotlightIgn.textContent = "NO PLAYER";
    spotlightSub.textContent = "ENROLL A COMPETITOR TO INSPECT";
    animateCounter(spotStatKills, 0);
    animateCounter(spotStatAssists, 0);
    animateCounter(spotStatMatches, 0);
    spotBarKills.style.width = "0%";
    spotBarAssists.style.width = "0%";
    spotBarMatches.style.width = "0%";
    animateCounter(spotPerfScore, 0, { decimals: 1 });
    spotlightBackIgn.textContent = "NO PLAYER";
    spotlightBackSub.textContent = "NO MATCH LOGS";
    spotlightMatchHistory.innerHTML = `<div class="empty-state" style="padding:24px 10px;"><p>No stats recorded.</p></div>`;
    animateCounter(spotKdRatio, 0, { decimals: 2 });
    return;
  }

  const teamMap = new Map(cachedTeams.map((t) => [t.team_id, t]));
  const matchMap = new Map(cachedMatches.map((m) => [m.match_id, m]));
  const team = teamMap.get(player.team_id);
  const metrics = computePerfScore(player.player_id);
  const subText = `${team ? team.team_name.toUpperCase() : `TEAM #${player.team_id}`}  //  ${String(
    player.real_name || "COMPETITOR"
  ).toUpperCase()}`;

  spotSerial.textContent = `HOLO // #${String(player.player_id).padStart(3, "0")}`;
  spotlightIgn.textContent = String(player.ign || "UNKNOWN").toUpperCase();
  spotlightSub.textContent = subText;

  animateCounter(spotStatKills, metrics.kills, { duration: 550 });
  animateCounter(spotStatAssists, metrics.assists, { duration: 550 });
  animateCounter(spotStatMatches, metrics.matches, { duration: 550 });

  const maxKills = Math.max(25, ...Array.from(leaderboardMap.values()).map((r) => Number(r.total_kills) || 0));
  const maxAssists = Math.max(15, ...Array.from(leaderboardMap.values()).map((r) => Number(r.total_assists) || 0));
  const maxMatches = Math.max(5, ...Array.from(leaderboardMap.values()).map((r) => Number(r.matches_played) || 0));

  spotBarKills.style.width = `${Math.min(100, Math.round((metrics.kills / maxKills) * 100))}%`;
  spotBarAssists.style.width = `${Math.min(100, Math.round((metrics.assists / maxAssists) * 100))}%`;
  spotBarMatches.style.width = `${Math.min(100, Math.round((metrics.matches / maxMatches) * 100))}%`;
  animateCounter(spotPerfScore, metrics.perf, { duration: 650, decimals: 1 });

  // Populate 3D Card Back Face (Match Box Scores)
  spotlightBackIgn.textContent = String(player.ign || "UNKNOWN").toUpperCase();
  spotlightBackSub.textContent = subText;

  const playerLogs = cachedMatchStats.filter((s) => s.player_id === player.player_id);
  const totalKills = playerLogs.length > 0
    ? playerLogs.reduce((sum, s) => sum + (Number(s.kills) || 0), 0)
    : metrics.kills;
  const totalDeaths = playerLogs.reduce((sum, s) => sum + (Number(s.deaths) || 0), 0);
  const kdRatio = totalDeaths > 0 ? totalKills / totalDeaths : totalKills;
  animateCounter(spotKdRatio, kdRatio, { duration: 550, decimals: 2 });

  if (playerLogs.length === 0) {
    spotlightMatchHistory.innerHTML = `
      <div class="empty-state" style="padding: 28px 12px;">
        <p>No post-match box scores logged for ${escapeHtml(player.ign)} yet.</p>
      </div>
    `;
  } else {
    spotlightMatchHistory.innerHTML = playerLogs
      .map((log) => {
        const m = matchMap.get(log.match_id);
        const t1 = m ? teamMap.get(m.team1_id)?.team_name || `T#${m.team1_id}` : "";
        const t2 = m ? teamMap.get(m.team2_id)?.team_name || `T#${m.team2_id}` : "";
        const fixtureLabel = m ? `${t1} vs ${t2}` : `Match #${log.match_id}`;
        const dateLabel = m ? m.match_date : `Stat #${log.stat_id}`;
        const kills = Number(log.kills) || 0;
        const deaths = Number(log.deaths) || 0;
        const assists = Number(log.assists) || 0;
        const dmg = Number(log.dmg) || 0;
        const mvp = Number(log.mvp) || 0;
        const aces = Number(log.aces) || 0;

        return `
          <div class="holo-history-item">
            <div class="holo-history-head">
              <div>
                <div class="holo-history-match">#${escapeHtml(log.match_id)} &bull; ${escapeHtml(fixtureLabel)}</div>
                <div class="holo-history-sub">${escapeHtml(dateLabel)} &bull; Stat #${escapeHtml(log.stat_id)}</div>
              </div>
              <div class="holo-history-awards">
                ${mvp > 0 ? `<span class="holo-stat-pill is-mvp">MVP</span>` : ""}
                ${aces > 0 ? `<span class="holo-stat-pill is-ace">ACE &times;${aces}</span>` : ""}
              </div>
            </div>
            <div class="holo-history-grid">
              <div class="holo-stat-cell">
                <span class="holo-stat-k">Kills</span>
                <strong class="holo-stat-v" style="color:#FBBF24;">${kills}</strong>
              </div>
              <div class="holo-stat-cell">
                <span class="holo-stat-k">Deaths</span>
                <strong class="holo-stat-v" style="color:#FF6B7F;">${deaths}</strong>
              </div>
              <div class="holo-stat-cell">
                <span class="holo-stat-k">Assists</span>
                <strong class="holo-stat-v" style="color:#34D399;">${assists}</strong>
              </div>
              <div class="holo-stat-cell">
                <span class="holo-stat-k">Damage</span>
                <strong class="holo-stat-v" style="color:#38BDF8;">${dmg.toLocaleString()}</strong>
              </div>
              <div class="holo-stat-cell">
                <span class="holo-stat-k">MVPs</span>
                <strong class="holo-stat-v" style="color:${mvp > 0 ? "#FBBF24" : "#8b98b8"};">${mvp}</strong>
              </div>
              <div class="holo-stat-cell">
                <span class="holo-stat-k">Aces</span>
                <strong class="holo-stat-v" style="color:${aces > 0 ? "#C4B5FD" : "#8b98b8"};">${aces}</strong>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }
}

function renderPlayersList(activeQuery = "") {
  const teamMap = new Map(cachedTeams.map((t) => [t.team_id, t]));
  const sorted = getSortedPlayers();
  countBadge.textContent = `${sorted.length} ${sorted.length === 1 ? "Player" : "Players"}`;

  if (sorted.length === 0) {
    renderEmptyState(playersList, {
      title: activeQuery ? `No Players Matching "${activeQuery}"` : "No Players Enrolled",
      description: activeQuery
        ? "Try another IGN keyword or clear the search filter."
        : "Click + Enroll Player to add competitors after registering a team.",
    });
    return;
  }

  playersList.innerHTML = sorted
    .map((player, index) => {
      const team = teamMap.get(player.team_id);
      const teamName = team ? team.team_name : `TEAM #${player.team_id}`;
      const teamCode = team ? getTeamMonogram(team.team_name) : `#${player.team_id}`;
      const teamTheme = getTeamBrandTheme(teamName, teamCode, player.team_id);
      const teamEmblem = getTeamEmblemSvg(teamName, teamCode, player.team_id);
      const tone = getPlayerHudTone(index);
      const isSelected = player.player_id === selectedPlayerId;
      const realNameLabel = String(player.real_name || "—").trim() || "—";

      return `
        <div
          class="skew-strip skew-strip-player ${isSelected ? "is-selected" : ""}"
          data-player-select="${escapeHtml(player.player_id)}"
          style="--strip-accent:${tone.hex}; --strip-soft:${tone.soft}; --strip-glow:${tone.glow};"
        >
          <span class="strip-wedge" aria-hidden="true"></span>
          <span class="strip-id">#${escapeHtml(player.player_id)}</span>
          <span class="player-row-ign">
            ${escapeHtml(player.ign)}
          </span>
          <span class="player-row-role-cell">
            <span class="role-outline-badge player-realname-badge"><span>${escapeHtml(realNameLabel)}</span></span>
          </span>
          <span class="player-team-chip">
            <span class="player-team-emblem" style="color:${teamTheme.logo}; --emblem-glow:${teamTheme.glow};" aria-hidden="true">${teamEmblem}</span>
            <span class="mono">${escapeHtml(teamName)}</span>
          </span>
          <div class="actions-cell">
            <button
              type="button"
              class="btn btn-secondary btn-sm player-stat-btn"
              data-action="update-stat"
              data-player-id="${escapeHtml(player.player_id)}"
              title="Update player match stats"
            >
              <span>Update Stat</span>
            </button>
            <button
              type="button"
              class="icon-btn danger"
              data-action="delete"
              data-player-id="${escapeHtml(player.player_id)}"
              title="Delete player"
              aria-label="Delete ${escapeHtml(player.ign)}"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              </svg>
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

enrollForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const playerIdRaw = enrollForm.elements.player_id.value.trim();
  const ign = enrollForm.elements.ign.value.trim();
  const realName = enrollForm.elements.real_name.value.trim();
  const teamIdRaw = enrollForm.elements.team_id.value.trim();

  const playerId = Number(playerIdRaw);
  const teamId = Number(teamIdRaw);

  if (!playerIdRaw || !Number.isInteger(playerId) || playerId <= 0) {
    showToast("Player ID must be a positive integer.", "error");
    return;
  }
  if (!ign) {
    showToast("In-Game Name (IGN) cannot be empty.", "error");
    return;
  }
  if (!realName) {
    showToast("Player Real Name cannot be empty.", "error");
    return;
  }
  if (!teamIdRaw || !Number.isInteger(teamId) || teamId <= 0) {
    showToast("Please select an assigned Team.", "error");
    return;
  }
  if (allKnownPlayers.some((p) => p.player_id === playerId)) {
    showToast(`Player ID ${playerId} already exists. Please use a unique ID.`, "error");
    return;
  }
  const counts = getTeamRosterCounts();
  if ((counts.get(teamId) || 0) >= MAX_PLAYERS_PER_TEAM) {
    const fullTeam = cachedTeams.find((t) => t.team_id === teamId);
    showToast(
      `Roster full: '${fullTeam ? fullTeam.team_name : `Team #${teamId}`}' already has ${MAX_PLAYERS_PER_TEAM}/${MAX_PLAYERS_PER_TEAM} active players.`,
      "error"
    );
    return;
  }

  try {
    await createPlayer({ player_id: playerId, ign, real_name: realName, team_id: teamId });
    enrollForm.reset();
    closeEnrollDrawer();
    selectedPlayerId = playerId;
    showToast(`Player '${ign}' (ID: ${playerId}) enrolled successfully.`, "success");
    allKnownPlayers = await getPlayers();
    syncTeamDropdown("");
    await fetchAndRenderPlayers(ignSearchInput.value);
  } catch (err) {
    showToast(err.message || "Unable to enroll player.", "error");
  }
});

ignSearchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    fetchAndRenderPlayers(ignSearchInput.value);
  }, 180);
});

clearSearchBtn.addEventListener("click", () => {
  ignSearchInput.value = "";
  fetchAndRenderPlayers("");
});

playersList.addEventListener("click", async (event) => {
  const btn = event.target.closest("button[data-action]");
  if (btn) {
    event.stopPropagation();
    const playerId = Number(btn.dataset.playerId);
    const player = cachedPlayers.find((p) => p.player_id === playerId);
    if (!player) return;

    if (btn.dataset.action === "update-stat") {
      openUpdateStatModal(player);
    } else if (btn.dataset.action === "delete") {
      const confirmed = await confirmDelete({
        title: "Delete Player",
        message: `Remove '${player.ign}' (Player ID #${player.player_id}) from the roster?`,
        confirmLabel: "Delete Player",
      });
      if (!confirmed) return;

      try {
        await deletePlayer(playerId);
        showToast(`Player #${playerId} ('${player.ign}') deleted.`, "success");
        await loadInitialData();
      } catch (err) {
        showToast(err.message || "Unable to delete player.", "error");
      }
    }
    return;
  }

  const strip = event.target.closest("[data-player-select]");
  if (strip) {
    selectedPlayerId = Number(strip.dataset.playerSelect);
    toggleSpotlightFlip(false);
    renderSpotlight();
    renderPlayersList(ignSearchInput.value.trim());
  }
});

function openUpdateStatModal(player) {
  const teamMap = new Map(cachedTeams.map((t) => [t.team_id, t]));
  const isCompletedMatch = (m) =>
    (m.winner_id !== null && m.winner_id !== undefined) ||
    String(m.status || "").toLowerCase() === "completed";

  const playerLogsByMatch = new Map();
  for (const s of cachedMatchStats) {
    if (Number(s.player_id) === Number(player.player_id)) {
      playerLogsByMatch.set(Number(s.match_id), s);
    }
  }

  const eligibleMatches = cachedMatches
    .filter(
      (m) =>
        (isCompletedMatch(m) &&
          (Number(m.team1_id) === Number(player.team_id) ||
            Number(m.team2_id) === Number(player.team_id))) ||
        playerLogsByMatch.has(Number(m.match_id))
    )
    .sort((a, b) => {
      const aLogged = playerLogsByMatch.has(Number(a.match_id)) ? 1 : 0;
      const bLogged = playerLogsByMatch.has(Number(b.match_id)) ? 1 : 0;
      if (aLogged !== bLogged) return aLogged - bLogged;
      return Number(b.match_id) - Number(a.match_id);
    });

  if (eligibleMatches.length === 0) {
    showToast(
      `No completed matches found for ${player.ign}'s team yet. Set a match winner in Match Center first.`,
      "error"
    );
    return;
  }

  const nextStatId =
    cachedMatchStats.reduce((maxId, s) => Math.max(maxId, Number(s.stat_id) || 0), 400) + 1;

  const initialMatch = eligibleMatches[0];
  const initialLog = playerLogsByMatch.get(Number(initialMatch.match_id)) || null;

  const matchOptionsHtml = eligibleMatches
    .map((m) => {
      const t1 = teamMap.get(m.team1_id)?.team_name || `T#${m.team1_id}`;
      const t2 = teamMap.get(m.team2_id)?.team_name || `T#${m.team2_id}`;
      const existing = playerLogsByMatch.get(Number(m.match_id));
      const suffix = existing ? `Stat #${existing.stat_id}` : "New Entry";
      return `<option value="${escapeHtml(m.match_id)}">Match #${escapeHtml(m.match_id)} • ${escapeHtml(t1)} vs ${escapeHtml(t2)} (${escapeHtml(suffix)})</option>`;
    })
    .join("");

  openModal({
    title: `Match Stats — ${player.ign}`,
    bodyHtml: `
      <form id="update-player-stat-form" class="form-stack" novalidate>
        <div class="form-row-2">
          <div class="form-group">
            <label for="upd_match_id">Completed Match</label>
            <select id="upd_match_id" name="match_id" class="form-control" required>
              ${matchOptionsHtml}
            </select>
          </div>
          <div class="form-group">
            <label for="upd_stat_id">Stat ID</label>
            <input
              type="number"
              id="upd_stat_id"
              name="stat_id"
              class="form-control"
              min="1"
              step="1"
              value="${escapeHtml(initialLog ? initialLog.stat_id : nextStatId)}"
              ${initialLog ? "disabled" : ""}
              required
            />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label for="upd_kills">Kills</label>
            <input type="number" id="upd_kills" name="kills" class="form-control" min="0" step="1" value="${escapeHtml(initialLog ? initialLog.kills : 0)}" required />
          </div>
          <div class="form-group">
            <label for="upd_deaths">Deaths</label>
            <input type="number" id="upd_deaths" name="deaths" class="form-control" min="0" step="1" value="${escapeHtml(initialLog ? (initialLog.deaths ?? 0) : 0)}" required />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label for="upd_assists">Assists</label>
            <input type="number" id="upd_assists" name="assists" class="form-control" min="0" step="1" value="${escapeHtml(initialLog ? initialLog.assists : 0)}" required />
          </div>
          <div class="form-group">
            <label for="upd_dmg">Damage</label>
            <input type="number" id="upd_dmg" name="dmg" class="form-control" min="0" step="1" value="${escapeHtml(initialLog ? (initialLog.dmg ?? 0) : 0)}" required />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label for="upd_mvp">MVPs</label>
            <input type="number" id="upd_mvp" name="mvp" class="form-control" min="0" step="1" value="${escapeHtml(initialLog ? (initialLog.mvp ?? 0) : 0)}" required />
          </div>
          <div class="form-group">
            <label for="upd_aces">Aces</label>
            <input type="number" id="upd_aces" name="aces" class="form-control" min="0" step="1" value="${escapeHtml(initialLog ? (initialLog.aces ?? 0) : 0)}" required />
          </div>
        </div>
        <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px;">
          <button type="button" class="btn btn-secondary" data-modal-close><span>Cancel</span></button>
          <button type="submit" id="upd_stat_submit_btn" class="btn btn-primary"><span>${initialLog ? "Save Stats" : "Log Stat"}</span></button>
        </div>
      </form>
    `,
    onOpen: (dialog, close) => {
      const form = dialog.querySelector("#update-player-stat-form");
      const matchSelectEl = form.elements.match_id;
      const statIdInput = form.elements.stat_id;
      const submitBtnLabel = dialog.querySelector("#upd_stat_submit_btn span");

      const syncSelectedMatchFields = () => {
        const selectedMatchId = Number(matchSelectEl.value);
        const existing = playerLogsByMatch.get(selectedMatchId) || null;
        if (existing) {
          statIdInput.value = existing.stat_id;
          statIdInput.disabled = true;
          form.elements.kills.value = existing.kills ?? 0;
          form.elements.deaths.value = existing.deaths ?? 0;
          form.elements.assists.value = existing.assists ?? 0;
          form.elements.dmg.value = existing.dmg ?? 0;
          form.elements.mvp.value = existing.mvp ?? 0;
          form.elements.aces.value = existing.aces ?? 0;
          if (submitBtnLabel) submitBtnLabel.textContent = "Save Stats";
        } else {
          statIdInput.value = nextStatId;
          statIdInput.disabled = false;
          form.elements.kills.value = 0;
          form.elements.deaths.value = 0;
          form.elements.assists.value = 0;
          form.elements.dmg.value = 0;
          form.elements.mvp.value = 0;
          form.elements.aces.value = 0;
          if (submitBtnLabel) submitBtnLabel.textContent = "Log Stat";
        }
      };

      matchSelectEl.addEventListener("change", syncSelectedMatchFields);

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const matchId = Number(matchSelectEl.value);
        const existing = playerLogsByMatch.get(matchId) || null;
        const statId = existing ? Number(existing.stat_id) : Number(statIdInput.value);
        const kills = Number(form.elements.kills.value);
        const deaths = Number(form.elements.deaths.value);
        const assists = Number(form.elements.assists.value);
        const dmg = Number(form.elements.dmg.value);
        const mvp = Number(form.elements.mvp.value);
        const aces = Number(form.elements.aces.value);

        if (!Number.isInteger(statId) || statId <= 0) {
          showToast("Stat ID must be a positive integer.", "error");
          return;
        }
        if ([kills, deaths, assists, dmg, mvp, aces].some((v) => !Number.isInteger(v) || v < 0)) {
          showToast("All stat fields must be non-negative integers.", "error");
          return;
        }
        if (!existing && cachedMatchStats.some((s) => Number(s.stat_id) === statId)) {
          showToast(`Stat ID ${statId} already exists. Please use a unique ID.`, "error");
          return;
        }

        try {
          if (existing) {
            await updateStat(statId, { kills, deaths, assists, dmg, mvp, aces });
            showToast(`Updated Stat #${statId} for ${player.ign} (Match #${matchId}).`, "success");
          } else {
            await createStat({
              stat_id: statId,
              player_id: player.player_id,
              match_id: matchId,
              kills,
              deaths,
              assists,
              dmg,
              mvp,
              aces,
            });
            showToast(`Logged Stat #${statId} for ${player.ign} (Match #${matchId}).`, "success");
          }
          close();
          selectedPlayerId = player.player_id;
          await loadInitialData();
        } catch (err) {
          showToast(err.message || "Failed to save player stats.", "error");
        }
      });
    },
  });
}

loadInitialData();
