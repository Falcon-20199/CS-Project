import {
  MAX_PLAYERS_PER_TEAM,
  createMatch,
  deleteMatch,
  getMatchStatsReport,
  getMatches,
  getPlayers,
  getTeams,
  updateMatchWinner,
} from "./api.js?v=20261220a";
import {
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
} from "./ui.js?v=20261216p";

initChrome("matches");

const openDrawerBtn = document.getElementById("focus-schedule-btn");
const closeDrawerBtn = document.getElementById("close-schedule-drawer-btn");
const cancelDrawerBtn = document.getElementById("cancel-schedule-drawer-btn");
const drawerBackdrop = document.getElementById("schedule-drawer-backdrop");
const drawerPanel = document.getElementById("schedule-drawer");

const scheduleForm = document.getElementById("schedule-match-form");
const team1Select = document.getElementById("team1_id");
const team2Select = document.getElementById("team2_id");
const scheduleSubmitBtn = document.getElementById("schedule-submit-btn");
const tourDatalist = document.getElementById("existing-tours-datalist");

const tournamentCardsGrid = document.getElementById("tournament-cards-grid");
const bracketStagePill = document.getElementById("bracket-stage-pill");
const bracketTreeStage = document.getElementById("bracket-tree-stage");

const showdownPanel = document.getElementById("showdown-panel");
const showdownModeLabel = document.getElementById("showdown-mode-label");
const showdownDateShort = document.getElementById("showdown-date-short");
const showdownCountdownPill = document.getElementById("showdown-countdown-pill");
const showdownMatchSub = document.getElementById("showdown-match-sub");
const showdownStageFx = document.getElementById("showdown-stage-fx");
const arenaVsEmblem = document.getElementById("arena-vs-emblem");
const arenaT1Wm = document.getElementById("arena-t1-wm");
const arenaT2Wm = document.getElementById("arena-t2-wm");
const arenaT1Code = document.getElementById("arena-t1-code");
const arenaT1Name = document.getElementById("arena-t1-name");
const arenaT1Region = document.getElementById("arena-t1-region");
const arenaT2Code = document.getElementById("arena-t2-code");
const arenaT2Name = document.getElementById("arena-t2-name");
const arenaT2Region = document.getElementById("arena-t2-region");
const arenaVsText = document.getElementById("arena-vs-text");
const showdownIntelBtn = document.getElementById("showdown-intel-btn");
const showdownWinnerBtn = document.getElementById("showdown-winner-btn");

const bracketArenaPanel = document.getElementById("bracket-arena-panel");
const telemetryHubPanel = document.getElementById("bottom-telemetry-strip");

const recentFixturesMini = document.getElementById("recent-fixtures-mini");
const telemetrySeriesPill = document.getElementById("telemetry-series-pill");
const tabFixturesCount = document.getElementById("tab-fixtures-count");

let cachedTeams = [];
let cachedMatches = [];
let cachedPlayers = [];
let cachedMatchStats = [];
let rosterCounts = new Map();

let featuredMatchId = null;
let activeTourFilter = null;
let countdownIntervalId = null;
let computedTours = [];

function hexToRgb(hex) {
  const m = String(hex || "").replace("#", "").match(/.{2}/g);
  if (!m) return "239, 35, 60";
  return m.map((x) => parseInt(x, 16)).join(", ");
}

function getDisplayTourName(match) {
  const raw = String(match?.tour_name || "").trim();
  return raw && raw.toUpperCase() !== "TBD" ? raw : "Open Fixture";
}

function formatShortDateTime(dateStr) {
  const parsed = Date.parse(dateStr);
  if (!Number.isFinite(parsed)) {
    return { shortDate: "TBD", shortDateTime: String(dateStr || "TBD") };
  }
  const d = new Date(parsed);
  const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const day = String(d.getUTCDate()).padStart(2, "0");
  const mon = months[d.getUTCMonth()];
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return {
    shortDate: `${mon} ${day}`,
    shortDateTime: `${day} ${mon} • ${hh}:${mm}`,
  };
}

function renderShowdownStageFx(t1Color = "#EF233C", t2Color = "#8B5CF6") {
  if (!showdownStageFx) return;
  showdownStageFx.innerHTML = `
    <svg viewBox="0 0 560 340" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="spotBeamLeft" x1="88" y1="22" x2="255" y2="290" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.46" />
          <stop offset="28%" stop-color="${t1Color}" stop-opacity="0.34" />
          <stop offset="76%" stop-color="${t1Color}" stop-opacity="0.09" />
          <stop offset="100%" stop-color="${t1Color}" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="spotBeamRight" x1="472" y1="22" x2="305" y2="290" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.46" />
          <stop offset="28%" stop-color="${t2Color}" stop-opacity="0.34" />
          <stop offset="76%" stop-color="${t2Color}" stop-opacity="0.09" />
          <stop offset="100%" stop-color="${t2Color}" stop-opacity="0" />
        </linearGradient>
        <radialGradient id="lampFlareL" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.90" />
          <stop offset="40%" stop-color="${t1Color}" stop-opacity="0.62" />
          <stop offset="100%" stop-color="${t1Color}" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="lampFlareR" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.90" />
          <stop offset="40%" stop-color="${t2Color}" stop-opacity="0.62" />
          <stop offset="100%" stop-color="${t2Color}" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="stageAuraLeft" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${t1Color}" stop-opacity="0.36" />
          <stop offset="100%" stop-color="${t1Color}" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="stageAuraRight" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${t2Color}" stop-opacity="0.36" />
          <stop offset="100%" stop-color="${t2Color}" stop-opacity="0" />
        </radialGradient>
        <filter id="stageArcGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.0" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <!-- Dual Team-Colored Volumetric Overhead Spotlights + Ambient Backlights -->
      <polygon points="48,18 118,32 290,320 120,320" fill="url(#spotBeamLeft)" />
      <polygon points="442,32 512,18 440,320 270,320" fill="url(#spotBeamRight)" />
      <circle cx="84" cy="28" r="32" fill="url(#lampFlareL)" />
      <circle cx="476" cy="28" r="32" fill="url(#lampFlareR)" />
      <circle cx="150" cy="185" r="115" fill="url(#stageAuraLeft)" />
      <circle cx="410" cy="185" r="115" fill="url(#stageAuraRight)" />

      <!-- Crisp Team-Colored Stage Backdrop Lightning Strikes (Left & Right Flanks) -->
      <g filter="url(#stageArcGlow)" opacity="0.72">
        <path d="M 38 66 L 62 112 L 46 126 L 78 178" stroke="${t1Color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M 38 66 L 62 112 L 46 126 L 78 178" stroke="#FFFFFF" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" opacity="0.75" />
        <path d="M 522 66 L 498 112 L 514 126 L 482 178" stroke="${t2Color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M 522 66 L 498 112 L 514 126 L 482 178" stroke="#FFFFFF" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" opacity="0.75" />
      </g>
    </svg>
  `;
}

function renderVsEmblem(_t1Color = "#EF233C", _t2Color = "#8B5CF6", isScoreMode = false) {
  if (!arenaVsEmblem) return;
  arenaVsEmblem.querySelectorAll("svg, img.showdown-vs-img").forEach((el) => el.remove());
  arenaVsEmblem.classList.toggle("is-vs-art", !isScoreMode);
  const src = isScoreMode ? "assets/showdown/vs-ring.png" : "assets/showdown/vs-emblem.png";
  arenaVsEmblem.insertAdjacentHTML(
    "afterbegin",
    `<img class="showdown-vs-img" src="${src}" alt="" loading="eager" decoding="async" />`
  );
}

renderShowdownStageFx();
renderVsEmblem();

function openScheduleDrawer(prefillTour = "") {
  const tourInput = scheduleForm.elements.tour_name;
  if (tourInput) {
    tourInput.value = prefillTour && prefillTour !== "Open Fixture" ? prefillTour : "";
  }
  drawerBackdrop.classList.add("open");
  drawerPanel.classList.add("open");
  drawerPanel.setAttribute("aria-hidden", "false");
  const idInput = scheduleForm.elements.match_id;
  if (idInput) idInput.focus();
}

function closeScheduleDrawer() {
  drawerBackdrop.classList.remove("open");
  drawerPanel.classList.remove("open");
  drawerPanel.setAttribute("aria-hidden", "true");
}

openDrawerBtn.addEventListener("click", () => {
  openScheduleDrawer(activeTourFilter !== "ALL" ? activeTourFilter : "");
});
closeDrawerBtn.addEventListener("click", closeScheduleDrawer);
cancelDrawerBtn.addEventListener("click", closeScheduleDrawer);
drawerBackdrop.addEventListener("click", closeScheduleDrawer);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && drawerPanel.classList.contains("open")) {
    closeScheduleDrawer();
  }
});

function buildTeamOverallStats() {
  const teamMap = new Map(cachedTeams.map((t) => [t.team_id, t]));
  const stats = new Map();

  for (const t of cachedTeams) {
    const code = getTeamMonogram(t.team_name);
    stats.set(t.team_id, {
      team_id: t.team_id,
      team_name: t.team_name,
      region: t.region || "INTL",
      coach_name: t.coach_name || "",
      monogram: code,
      theme: getTeamBrandTheme(t.team_name, code, t.team_id),
      emblem: getTeamEmblemSvg(t.team_name, code, t.team_id),
      played: 0,
      wins: 0,
      losses: 0,
      roundsFor: 0,
      roundsAgainst: 0,
      diff: 0,
      points: 0,
      perfAvg: 0,
    });
  }

  for (const match of cachedMatches) {
    const isDone =
      (match.winner_id !== null && match.winner_id !== undefined) ||
      /^completed$/i.test(String(match.status || ""));
    if (!isDone) continue;
    const s1 = stats.get(match.team1_id);
    const s2 = stats.get(match.team2_id);
    const sc1 = Number(match.team1_score) || 0;
    const sc2 = Number(match.team2_score) || 0;

    if (s1) {
      s1.played += 1;
      s1.roundsFor += sc1;
      s1.roundsAgainst += sc2;
      s1.diff = s1.roundsFor - s1.roundsAgainst;
      if (match.winner_id === match.team1_id) {
        s1.wins += 1;
        s1.points += 3;
      } else {
        s1.losses += 1;
      }
    }
    if (s2) {
      s2.played += 1;
      s2.roundsFor += sc2;
      s2.roundsAgainst += sc1;
      s2.diff = s2.roundsFor - s2.roundsAgainst;
      if (match.winner_id === match.team2_id) {
        s2.wins += 1;
        s2.points += 3;
      } else {
        s2.losses += 1;
      }
    }
  }

  const playerTeamMap = new Map(cachedPlayers.map((p) => [p.player_id, p.team_id]));
  const perfAccum = new Map();
  for (const st of cachedMatchStats) {
    const tid = playerTeamMap.get(st.player_id);
    if (!tid) continue;
    if (!perfAccum.has(tid)) perfAccum.set(tid, { sum: 0, count: 0 });
    const rec = perfAccum.get(tid);
    const k = Number(st.kills) || 0;
    const a = Number(st.assists) || 0;
    const d = Number(st.deaths) || 0;
    const dmg = Number(st.dmg) || 0;
    rec.sum += k * 4.2 + a * 1.8 - d * 1.1 + dmg * 0.01;
    rec.count += 1;
  }
  for (const [tid, rec] of perfAccum.entries()) {
    const ts = stats.get(tid);
    if (ts && rec.count > 0) ts.perfAvg = rec.sum / rec.count;
  }

  return stats;
}

function computeTournamentSummaries() {
  const teamMap = new Map(cachedTeams.map((t) => [t.team_id, t]));
  const tourMap = new Map();

  for (const match of cachedMatches) {
    const name = getDisplayTourName(match);
    if (!tourMap.has(name)) {
      const artInfo = getTournamentArtVisual({ name });
      tourMap.set(name, {
        name,
        accentHex: artInfo.hex,
        accentRgb: hexToRgb(artInfo.hex),
        matches: [],
        completedCount: 0,
        upcomingCount: 0,
        teamStats: new Map(),
      });
    }
    const bucket = tourMap.get(name);
    bucket.matches.push(match);

    const isDone =
      (match.winner_id !== null && match.winner_id !== undefined) ||
      /^completed$/i.test(String(match.status || ""));
    if (isDone) bucket.completedCount += 1;
    else bucket.upcomingCount += 1;

    const ensureTeamStat = (tid) => {
      if (!bucket.teamStats.has(tid)) {
        const team = teamMap.get(tid);
        const tName = team ? team.team_name : `Team #${tid}`;
        const code = getTeamMonogram(tName);
        bucket.teamStats.set(tid, {
          team_id: tid,
          team_name: tName,
          monogram: code,
          theme: getTeamBrandTheme(tName, code, tid),
          emblem: getTeamEmblemSvg(tName, code, tid),
          played: 0,
          wins: 0,
          losses: 0,
          roundsFor: 0,
          roundsAgainst: 0,
          diff: 0,
          points: 0,
        });
      }
      return bucket.teamStats.get(tid);
    };

    const s1 = ensureTeamStat(match.team1_id);
    const s2 = ensureTeamStat(match.team2_id);
    if (isDone) {
      const sc1 = Number(match.team1_score) || 0;
      const sc2 = Number(match.team2_score) || 0;
      s1.played += 1;
      s2.played += 1;
      s1.roundsFor += sc1;
      s1.roundsAgainst += sc2;
      s2.roundsFor += sc2;
      s2.roundsAgainst += sc1;
      s1.diff = s1.roundsFor - s1.roundsAgainst;
      s2.diff = s2.roundsFor - s2.roundsAgainst;

      if (match.winner_id === match.team1_id) {
        s1.wins += 1;
        s1.points += 3;
        s2.losses += 1;
      } else if (match.winner_id === match.team2_id) {
        s2.wins += 1;
        s2.points += 3;
        s1.losses += 1;
      }
    }
  }

  const summaries = [];
  for (const bucket of tourMap.values()) {
    const matchIds = new Set(bucket.matches.map((m) => m.match_id));
    const standings = Array.from(bucket.teamStats.values()).sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.diff !== a.diff) return b.diff - a.diff;
      return a.team_id - b.team_id;
    });

    const leader = standings.find((s) => s.wins > 0) || null;
    const playerTotals = new Map();
    for (const stat of cachedMatchStats) {
      if (!matchIds.has(stat.match_id)) continue;
      if (!playerTotals.has(stat.player_id)) {
        playerTotals.set(stat.player_id, {
          player_id: stat.player_id,
          ign: stat.ign || `Player #${stat.player_id}`,
          kills: 0,
          deaths: 0,
          assists: 0,
          dmg: 0,
          mvp: 0,
          aces: 0,
        });
      }
      const p = playerTotals.get(stat.player_id);
      p.kills += Number(stat.kills) || 0;
      p.deaths += Number(stat.deaths) || 0;
      p.assists += Number(stat.assists) || 0;
      p.dmg += Number(stat.dmg) || 0;
      p.mvp += Number(stat.mvp) || 0;
      p.aces += Number(stat.aces) || 0;
    }

    const topPlayers = Array.from(playerTotals.values()).sort((a, b) => {
      if (b.mvp !== a.mvp) return b.mvp - a.mvp;
      if (b.kills !== a.kills) return b.kills - a.kills;
      return b.dmg - a.dmg;
    });

    const firstMatchId = Math.min(...bucket.matches.map((m) => Number(m.match_id)));
    summaries.push({
      name: bucket.name,
      accentHex: bucket.accentHex,
      accentRgb: bucket.accentRgb,
      matches: bucket.matches,
      totalCount: bucket.matches.length,
      completedCount: bucket.completedCount,
      upcomingCount: bucket.upcomingCount,
      hasUpcoming: bucket.upcomingCount > 0,
      standings,
      leader,
      topPlayers,
      mvpPlayer: topPlayers[0] || null,
      firstMatchId,
    });
  }

  return summaries.sort((a, b) => {
    const aUp = a.hasUpcoming ? 0 : 1;
    const bUp = b.hasUpcoming ? 0 : 1;
    if (aUp !== bUp) return aUp - bUp;
    return a.firstMatchId - b.firstMatchId;
  });
}

function setTourThemeOnPanels(tour) {
  if (!tour) return;
  const targets = [document.body, bracketArenaPanel, showdownPanel, telemetryHubPanel];
  for (const el of targets) {
    if (!el) continue;
    el.style.setProperty("--tour-accent", tour.accentHex);
    el.style.setProperty("--tour-rgb", tour.accentRgb);
  }
}

function renderTrophySvg(size = 24) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="trophyGoldGrad" x1="6" y1="4" x2="26" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FDE68A" />
          <stop offset="55%" stop-color="#F59E0B" />
          <stop offset="100%" stop-color="#B45309" />
        </linearGradient>
      </defs>
      <path d="M9 5h14v7c0 4.5-3 8-7 8.5C12 20 9 16.5 9 12V5z" fill="url(#trophyGoldGrad)" stroke="#FEF3C7" stroke-width="1.2"/>
      <path d="M9 7H5.5C4.7 7 4 7.7 4 8.5v1.5c0 2.5 2 4.5 5 4.5M23 7h3.5c.8 0 1.5.7 1.5 1.5v1.5c0 2.5-2 4.5-5 4.5" stroke="#FBBF24" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M16 20.5V25M11 27.5h10l-1.4-2.5h-7.2L11 27.5z" fill="#F59E0B" stroke="#FDE68A" stroke-width="1.1" stroke-linejoin="round"/>
    </svg>
  `;
}

function renderMedalSvg() {
  return `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="9" r="5.5" fill="rgba(245, 158, 11, 0.28)" stroke="#FBBF24" stroke-width="1.6"/>
      <path d="M9.5 14l-1.5 7 4-2.2 4 2.2-1.5-7" stroke="#F59E0B" stroke-width="1.5" stroke-linejoin="round"/>
    </svg>
  `;
}

async function loadData() {
  try {
    const [teams, matches, players, matchStats] = await Promise.all([
      getTeams(),
      getMatches(),
      getPlayers(),
      getMatchStatsReport().catch(() => []),
    ]);
    cachedTeams = [...teams].sort((a, b) => a.team_id - b.team_id);
    cachedMatches = [...matches].sort((a, b) => {
      const aCompleted = a.winner_id !== null && a.winner_id !== undefined ? 1 : 0;
      const bCompleted = b.winner_id !== null && b.winner_id !== undefined ? 1 : 0;
      if (aCompleted !== bCompleted) return aCompleted - bCompleted;
      return Number(a.match_id) - Number(b.match_id);
    });
    cachedPlayers = players || [];
    cachedMatchStats = matchStats || [];

    rosterCounts = new Map();
    for (const p of cachedPlayers) {
      rosterCounts.set(p.team_id, (rosterCounts.get(p.team_id) || 0) + 1);
    }

    const tours = computeTournamentSummaries();
    computedTours = tours;

    if (!activeTourFilter || !tours.some((t) => t.name === activeTourFilter)) {
      activeTourFilter = tours[0]?.name || null;
    }

    const selectedTour = tours.find((t) => t.name === activeTourFilter) || tours[0] || null;
    const selectedTourMatches = selectedTour ? selectedTour.matches : cachedMatches;

    if (!featuredMatchId || !cachedMatches.some((m) => m.match_id === featuredMatchId)) {
      const upcoming = selectedTourMatches.find((m) => m.winner_id === null || m.winner_id === undefined);
      featuredMatchId = (upcoming || selectedTourMatches[0] || cachedMatches[0])?.match_id ?? null;
    }

    if (typeof window.setArenaBackground === "function") {
      window.setArenaBackground(activeTourFilter || tours[0]?.name || "Open Fixture");
    }
    syncTeamDropdowns();
    renderTournamentBar(tours);
    renderTournamentMatches(tours);
    renderShowdownShowcase();
    renderBottomStrip(tours);
  } catch (err) {
    showToast(err.message || "Failed to load matches.", "error");
  }
}

function getTournamentArtVisual(tour, index = 0) {
  const key = String(tour?.name || "").toLowerCase();
  if (key.includes("open") || tour.hasUpcoming) {
    return {
      hex: "#EF233C",
      img: "assets/tournaments/open-fixture.jpg",
    };
  }
  if (key.includes("americas") || key.includes("kickoff")) {
    return {
      hex: "#F59E0B",
      img: "assets/tournaments/americas-kickoff.jpg",
    };
  }
  if (key.includes("pacific") || key.includes("china")) {
    return {
      hex: "#38BDF8",
      img: "assets/tournaments/pacific-china.jpg",
    };
  }
  if (key.includes("masters") || key.includes("clash")) {
    return {
      hex: "#8B5CF6",
      img: "assets/tournaments/masters-clash.jpg",
    };
  }
  if (key.includes("semifinal") || key.includes("upper")) {
    return {
      hex: "#10B981",
      img: "assets/tournaments/upper-semifinal.jpg",
    };
  }

  const stagePool = [
    "assets/tournaments/americas-kickoff.jpg",
    "assets/tournaments/pacific-china.jpg",
    "assets/tournaments/masters-clash.jpg",
    "assets/tournaments/upper-semifinal.jpg",
    "assets/tournaments/open-fixture.jpg",
  ];
  return {
    hex: tour.leader?.theme?.hex || "#8B5CF6",
    img: stagePool[index % stagePool.length],
  };
}

function renderTournamentBar(tours) {
  if (!tournamentCardsGrid) return;
  if (tourDatalist) {
    tourDatalist.innerHTML = tours
      .filter((t) => t.name !== "Open Fixture")
      .map((t) => `<option value="${escapeHtml(t.name)}"></option>`)
      .join("");
  }

  if (tours.length === 0) {
    tournamentCardsGrid.innerHTML = `<div class="tour-empty-pill">No tournament series yet &mdash; schedule a match to start your tournament schedule.</div>`;
    return;
  }

  tournamentCardsGrid.innerHTML = tours
    .map((tour, index) => {
      const isSelected = activeTourFilter === tour.name;
      const isOpen = tour.hasUpcoming;
      const art = getTournamentArtVisual(tour, index);
      const accentHex = art.hex;
      const accentRgb = hexToRgb(accentHex);

      const chipLimit = isOpen ? 4 : 2;
      const teamChips = tour.standings
        .slice(0, chipLimit)
        .map(
          (s) => `
          <span class="tour-chip-tag" title="${escapeHtml(s.team_name)}">
            <span class="tour-chip-icon" style="color:${s.theme.logo};">${s.emblem}</span>
            <span>${escapeHtml(s.monogram)}</span>
          </span>
        `
        )
        .join("");

      return `
        <button
          type="button"
          class="tour-card-box ${isSelected ? "is-selected" : ""} ${isOpen ? "is-active-series" : "is-concluded-series"}"
          data-tour-select="${escapeHtml(tour.name)}"
          style="--tour-accent:${accentHex}; --tour-rgb:${accentRgb};"
        >
          <span class="hud-bg" aria-hidden="true">
            <img class="tour-box-photo" src="${escapeHtml(art.img)}" alt="" loading="eager" decoding="async" />
            <span class="tour-box-vignette"></span>
          </span>
          <span class="hud-frame" aria-hidden="true"></span>
          <h3 class="tour-box-title" title="${escapeHtml(tour.name)}">${escapeHtml(tour.name)}</h3>
          <div class="tour-box-foot">
            <div class="tour-box-chips">${teamChips}</div>
          </div>
        </button>
      `;
    })
    .join("");
}

function buildTeamSlotHtml(team, { sideScore = null, isWinner = false, isTbd = false } = {}) {
  if (!team || isTbd) {
    return `
      <div class="bnode-team is-tbd">
        <span class="bnode-logo-box tbd"></span>
        <span class="bnode-team-code">TBD</span>
      </div>
    `;
  }
  const scoreHtml = sideScore !== null ? `<span class="bnode-score">${escapeHtml(sideScore)}</span>` : "";
  return `
    <div class="bnode-team ${isWinner ? "is-winner" : ""}">
      <span class="bnode-logo-box" style="color:${team.theme.logo}; --node-team-rgb:${hexToRgb(team.theme.hex)};">${team.emblem}</span>
      <span class="bnode-team-code">${escapeHtml(team.monogram === "FNA" ? "FNATIC" : team.team_name)}</span>
      ${scoreHtml}
    </div>
  `;
}

function buildBracketNodeHtml(node) {
  const { id, match, team1, team2, subLabel, tagPill, variant = "default", isFeatured = false, hasTrophy = false } = node;
  const hasWinner = match && match.winner_id !== null && match.winner_id !== undefined;
  const hasScore =
    match &&
    Number.isFinite(Number(match.team1_score)) &&
    Number.isFinite(Number(match.team2_score)) &&
    (hasWinner || match.team1_score > 0 || match.team2_score > 0);

  const t1Html = buildTeamSlotHtml(team1, {
    sideScore: hasScore ? match.team1_score : null,
    isWinner: hasWinner && match.winner_id === team1?.team_id,
    isTbd: !team1,
  });
  const t2Html = buildTeamSlotHtml(team2, {
    sideScore: hasScore ? match.team2_score : null,
    isWinner: hasWinner && match.winner_id === team2?.team_id,
    isTbd: !team2,
  });

  const interactiveAttr = match ? `data-bracket-match-id="${escapeHtml(match.match_id)}" role="button" tabindex="0"` : "";
  const classes = [
    "bracket-node-card",
    `variant-${variant}`,
    hasWinner ? "is-decided" : "",
    isFeatured ? "is-featured" : "",
    match ? "is-clickable" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return `
    <div id="${escapeHtml(id)}" class="${classes}" ${interactiveAttr}>
      <span class="bnode-bg" aria-hidden="true"></span>
      <span class="bnode-border" aria-hidden="true"></span>
      ${hasTrophy ? `<div class="bnode-trophy"><span class="bnode-trophy-shield">${renderTrophySvg(22)}</span></div>` : ""}
      <div class="bnode-teams-row">
        ${t1Html}
        <div class="bnode-vs-col">
          <span class="bnode-vs-text">VS</span>
          ${subLabel ? `<span class="bnode-meta">${escapeHtml(subLabel)}</span>` : ""}
        </div>
        ${t2Html}
      </div>
      ${tagPill ? `<div class="bnode-live-pill"><span class="live-dot"></span><span>${escapeHtml(tagPill)}</span></div>` : ""}
    </div>
  `;
}

function renderTournamentMatches(tours) {
  if (!bracketTreeStage) return;

  const teamStatsMap = buildTeamOverallStats();
  const resolveTeam = (tid) => teamStatsMap.get(tid) || null;

  const selectedTour = tours.find((t) => t.name === activeTourFilter) || tours[0] || null;
  const tourMatches = selectedTour ? selectedTour.matches : [];

  if (bracketStagePill) {
    if (selectedTour) {
      const statusSummary = selectedTour.hasUpcoming
        ? `${selectedTour.upcomingCount} UPCOMING`
        : `${selectedTour.completedCount}/${selectedTour.totalCount} COMPLETED`;
      bracketStagePill.textContent = `${selectedTour.name.toUpperCase()} (${statusSummary})`;
    } else {
      bracketStagePill.textContent = "NO TOURNAMENT SELECTED";
    }
  }

  if (tourMatches.length === 0) {
    const emptyMsg = selectedTour
      ? `No matches scheduled under "${escapeHtml(selectedTour.name)}" yet.`
      : "No tournament matches scheduled yet. Click + Schedule Match to add one.";
    bracketTreeStage.innerHTML = `
      <div class="tour-matches-empty">
        <p>${emptyMsg}</p>
        <button type="button" class="btn btn-primary btn-sm" data-open-schedule="true">
          <span>+ Schedule Match</span>
        </button>
      </div>
    `;
    setTourThemeOnPanels(selectedTour);
    return;
  }

  const cardsHtml = tourMatches
    .map((m) => {
      const isUpcoming = m.winner_id === null || m.winner_id === undefined;
      const dateInfo = formatShortDateTime(m.match_date);
      const isFeatured = m.match_id === featuredMatchId;
      const winnerTeam = !isUpcoming ? resolveTeam(m.winner_id) : null;

      let tagPill = isUpcoming ? "UPCOMING" : "DECIDED";
      if (isFeatured && isUpcoming) {
        tagPill = "LIVE INTEL";
      } else if (isFeatured) {
        tagPill = "FEATURED";
      } else if (winnerTeam) {
        tagPill = `WIN • ${winnerTeam.monogram}`;
      }

      return buildBracketNodeHtml({
        id: `tour-match-${m.match_id}`,
        match: m,
        team1: resolveTeam(m.team1_id),
        team2: resolveTeam(m.team2_id),
        subLabel: `#${m.match_id} • ${dateInfo.shortDateTime}`,
        tagPill,
        variant: isUpcoming ? "crimson" : "default",
        isFeatured,
      });
    })
    .join("");

  bracketTreeStage.innerHTML = `<div class="tour-matches-grid">${cardsHtml}</div>`;
  setTourThemeOnPanels(selectedTour);
}

if (bracketTreeStage) {
  const selectNodeMatch = (target) => {
    const scheduleTrigger = target.closest("[data-open-schedule]");
    if (scheduleTrigger) {
      openScheduleDrawer(activeTourFilter && activeTourFilter !== "ALL" ? activeTourFilter : "");
      return;
    }
    const card = target.closest("[data-bracket-match-id]");
    if (!card) return;
    const matchId = Number(card.dataset.bracketMatchId);
    if (!matchId) return;
    featuredMatchId = matchId;
    const tours = computeTournamentSummaries();
    computedTours = tours;
    renderTournamentMatches(tours);
    renderShowdownShowcase();
    renderBottomStrip(tours);
  };
  bracketTreeStage.addEventListener("click", (e) => selectNodeMatch(e.target));
  bracketTreeStage.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      selectNodeMatch(e.target);
    }
  });
}

function setCountdownDisplay(text, isConcluded) {
  if (!showdownCountdownPill) return;
  if (showdownCountdownPill.textContent !== text) {
    showdownCountdownPill.textContent = text;
  }
  showdownCountdownPill.classList.toggle("is-concluded", Boolean(isConcluded));
}

function updateCountdownTick(match) {
  if (!showdownCountdownPill) return;
  if (!match) {
    setCountdownDisplay("--H : --M : --S", false);
    if (countdownIntervalId) {
      clearInterval(countdownIntervalId);
      countdownIntervalId = null;
    }
    return;
  }

  const isDone = match.winner_id !== null && match.winner_id !== undefined;
  if (isDone) {
    const hasScore = Number.isFinite(Number(match.team1_score)) && Number.isFinite(Number(match.team2_score));
    const doneText = hasScore
      ? `COMPLETED • ${match.team1_score} - ${match.team2_score}`
      : "COMPLETED";
    setCountdownDisplay(doneText, true);
    if (countdownIntervalId) {
      clearInterval(countdownIntervalId);
      countdownIntervalId = null;
    }
    return;
  }

  const targetMs = Date.parse(match.match_date);
  if (!Number.isFinite(targetMs)) {
    setCountdownDisplay("SCHEDULED", false);
    if (countdownIntervalId) {
      clearInterval(countdownIntervalId);
      countdownIntervalId = null;
    }
    return;
  }

  const diffSec = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
  if (diffSec === 0) {
    setCountdownDisplay("LIVE WINDOW", false);
    if (countdownIntervalId) {
      clearInterval(countdownIntervalId);
      countdownIntervalId = null;
    }
    return;
  }

  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  setCountdownDisplay(
    `${String(hrs).padStart(2, "0")}H : ${String(mins).padStart(2, "0")}M : ${String(secs).padStart(2, "0")}S`,
    false
  );
}

function renderShowdownShowcase() {
  const overallStats = buildTeamOverallStats();
  const match = cachedMatches.find((m) => m.match_id === featuredMatchId) || cachedMatches[0] || null;

  if (countdownIntervalId) {
    clearInterval(countdownIntervalId);
    countdownIntervalId = null;
  }

  if (!match) {
    if (showdownModeLabel) showdownModeLabel.textContent = "UPCOMING SHOWDOWN";
    if (showdownDateShort) showdownDateShort.textContent = "// TBD";
    if (showdownMatchSub) showdownMatchSub.textContent = "NO MATCH SELECTED";
    arenaT1Code.innerHTML = getTeamEmblemSvg("TEAM 1", "T1", 0);
    arenaT1Code.closest(".showdown-shield")?.classList.remove("has-img-logo");
    arenaT2Code.innerHTML = getTeamEmblemSvg("TEAM 2", "T2", 1);
    arenaT2Code.closest(".showdown-shield")?.classList.remove("has-img-logo");
    arenaT1Name.textContent = "TEAM A";
    arenaT2Name.textContent = "TEAM B";
    if (arenaT1Region) arenaT1Region.textContent = "REGION";
    if (arenaT2Region) arenaT2Region.textContent = "REGION";
    arenaVsText.textContent = "VS";
    renderShowdownStageFx();
    renderVsEmblem("#F59E0B", "#38BDF8", false);
    updateCountdownTick(null);
    return;
  }

  const t1 = overallStats.get(match.team1_id);
  const t2 = overallStats.get(match.team2_id);
  const t1Name = t1 ? t1.team_name : `Team #${match.team1_id}`;
  const t2Name = t2 ? t2.team_name : `Team #${match.team2_id}`;
  const t1Code = t1 ? t1.monogram : `#${match.team1_id}`;
  const t2Code = t2 ? t2.monogram : `#${match.team2_id}`;
  const t1Theme = getTeamBrandTheme(t1Name, t1Code, match.team1_id);
  const t2Theme = getTeamBrandTheme(t2Name, t2Code, match.team2_id);

  if (showdownPanel) {
    showdownPanel.style.setProperty("--arena-t1-color", t1Theme.hex);
    showdownPanel.style.setProperty("--arena-t2-color", t2Theme.hex);
    showdownPanel.style.setProperty("--arena-t1-rim-color", t1Theme.hex);
    showdownPanel.style.setProperty("--arena-t2-rim-color", t2Theme.hex);
    showdownPanel.style.setProperty("--arena-t1-color-rgb", hexToRgb(t1Theme.hex));
    showdownPanel.style.setProperty("--arena-t2-color-rgb", hexToRgb(t2Theme.hex));
  }

  const hasWinner = match.winner_id !== null && match.winner_id !== undefined;
  const hasScore =
    Number.isFinite(Number(match.team1_score)) &&
    Number.isFinite(Number(match.team2_score)) &&
    (hasWinner || match.team1_score > 0 || match.team2_score > 0);
  renderShowdownStageFx(t1Theme.hex, t2Theme.hex);
  renderVsEmblem(t1Theme.hex, t2Theme.hex, hasScore);
  const dateInfo = formatShortDateTime(match.match_date);
  if (showdownModeLabel) showdownModeLabel.textContent = hasWinner ? "MATCH SHOWDOWN" : "UPCOMING SHOWDOWN";
  if (showdownDateShort) showdownDateShort.textContent = `// ${dateInfo.shortDate}`;

  const tourLabel = getDisplayTourName(match);
  if (showdownMatchSub) {
    showdownMatchSub.textContent = `MATCH #${match.match_id} • ${tourLabel.toUpperCase()}`;
  }

  if (arenaT1Wm) arenaT1Wm.textContent = t1Code;
  if (arenaT2Wm) arenaT2Wm.textContent = t2Code;

  arenaT1Code.innerHTML = getTeamEmblemSvg(t1Name, t1Code, match.team1_id);
  arenaT1Code.closest(".showdown-shield")?.classList.toggle("has-img-logo", arenaT1Code.innerHTML.includes("<img"));
  arenaT1Code.style.setProperty("--emblem-color", t1Theme.logo);
  arenaT1Name.textContent = t1Name;
  if (arenaT1Region) arenaT1Region.textContent = (t1?.region || "INTL").toUpperCase();

  arenaT2Code.innerHTML = getTeamEmblemSvg(t2Name, t2Code, match.team2_id);
  arenaT2Code.closest(".showdown-shield")?.classList.toggle("has-img-logo", arenaT2Code.innerHTML.includes("<img"));
  arenaT2Code.style.setProperty("--emblem-color", t2Theme.logo);
  arenaT2Name.textContent = t2Name;
  if (arenaT2Region) arenaT2Region.textContent = (t2?.region || "INTL").toUpperCase();

  arenaVsText.textContent = hasScore ? `${match.team1_score}-${match.team2_score}` : "VS";

  if (showdownWinnerBtn) {
    const labelEl = showdownWinnerBtn.querySelector(".showdown-btn-label") || showdownWinnerBtn.querySelector("span:last-child");
    if (labelEl) labelEl.textContent = hasWinner ? "EDIT RESULT" : "SET WINNER";
  }

  if (showdownIntelBtn) {
    const labelEl = showdownIntelBtn.querySelector(".showdown-btn-label") || showdownIntelBtn.querySelector("span:last-child");
    if (labelEl) labelEl.textContent = hasWinner ? "SCORECARD" : "PRE-MATCH INTEL";
  }

  updateCountdownTick(match);
  if (!hasWinner && !countdownIntervalId) {
    const targetMs = Date.parse(match.match_date);
    if (Number.isFinite(targetMs) && targetMs > Date.now()) {
      countdownIntervalId = setInterval(() => updateCountdownTick(match), 1000);
    }
  }

  const selectedTour = computedTours.find((t) => t.name === activeTourFilter) || computedTours[0] || null;
  setTourThemeOnPanels(selectedTour);
}

function applyHudModalTheme(dialog, t1Theme, t2Theme) {
  if (!dialog) return;
  const c1 = t1Theme?.hex || "#EF233C";
  const c2 = t2Theme?.hex || "#38BDF8";
  dialog.style.setProperty("--hud-t1-color", c1);
  dialog.style.setProperty("--hud-t1-rgb", hexToRgb(c1));
  dialog.style.setProperty("--hud-t2-color", c2);
  dialog.style.setProperty("--hud-t2-rgb", hexToRgb(c2));
}

function openPreMatchIntelModal(match) {
  if (!match) return;
  const overallStats = buildTeamOverallStats();
  const s1 = overallStats.get(match.team1_id);
  const s2 = overallStats.get(match.team2_id);
  const t1 = cachedTeams.find((t) => t.team_id === match.team1_id);
  const t2 = cachedTeams.find((t) => t.team_id === match.team2_id);
  const t1Name = s1?.team_name || t1?.team_name || `Team #${match.team1_id}`;
  const t2Name = s2?.team_name || t2?.team_name || `Team #${match.team2_id}`;
  const t1Code = t1 ? getTeamMonogram(t1.team_name) : `#${match.team1_id}`;
  const t2Code = t2 ? getTeamMonogram(t2.team_name) : `#${match.team2_id}`;
  const t1Theme = s1?.theme || getTeamBrandTheme(t1Name, t1Code, match.team1_id);
  const t2Theme = s2?.theme || getTeamBrandTheme(t2Name, t2Code, match.team2_id);
  const t1Emblem = s1?.emblem || getTeamEmblemSvg(t1Name, t1Code, match.team1_id);
  const t2Emblem = s2?.emblem || getTeamEmblemSvg(t2Name, t2Code, match.team2_id);
  const t1Rgb = hexToRgb(t1Theme.hex);
  const t2Rgb = hexToRgb(t2Theme.hex);
  const tourName = getDisplayTourName(match);
  const dateInfo = formatShortDateTime(match.match_date);

  const renderSquadIntel = (teamStat, fallbackName, fallbackTheme, fallbackRgb) => {
    const teamId = teamStat?.team_id;
    const teamName = teamStat?.team_name || fallbackName;
    const accent = teamStat?.theme?.hex || fallbackTheme.hex;
    const rgb = teamStat?.theme?.hex ? hexToRgb(teamStat.theme.hex) : fallbackRgb;
    const record = teamStat
      ? `${teamStat.wins}W–${teamStat.losses}L`
      : "0W–0L";
    const diff = teamStat
      ? `${teamStat.diff >= 0 ? `+${teamStat.diff}` : teamStat.diff} RD`
      : "0 RD";
    const roster = teamId ? cachedPlayers.filter((p) => p.team_id === teamId) : [];

    const rosterHtml =
      roster.length > 0
        ? roster
          .map(
            (p) => `
            <a href="players.html?playerId=${encodeURIComponent(p.player_id)}" class="intel-dossier-player">
              <span class="intel-dossier-ign">${escapeHtml(p.ign)}</span>
              <span class="intel-dossier-real">${escapeHtml(p.real_name || "Active Roster")}</span>
            </a>`
          )
          .join("")
        : `<div class="intel-dossier-empty">No active players assigned</div>`;

    return `
      <div class="hud-team-panel" style="--panel-accent:${accent};--panel-rgb:${rgb};">
        <div class="hud-team-panel-head">
          <div class="hud-team-panel-title">
            <span class="hud-panel-bar"></span>
            <span class="hud-panel-name">${escapeHtml(teamName)} Squad</span>
          </div>
        </div>
        <div class="intel-coach-bar">
          <span class="label">Head Coach</span>
          <strong>${escapeHtml(teamStat?.coach_name || "Unassigned")}</strong>
        </div>
        <div class="intel-dossier-roster">${rosterHtml}</div>
      </div>
    `;
  };

  openModal({
    title: `Match #${match.match_id} — Pre-Match Intel`,
    dialogClass: "modal-wide modal-hud",
    onOpen: (dialog) => applyHudModalTheme(dialog, t1Theme, t2Theme),
    bodyHtml: `
      <div class="hud-modal-stack">
        <div class="hud-eyebrow-bar">
          <div class="hud-eyebrow-text">
            ${escapeHtml(tourName)}<span class="sep">//</span>${escapeHtml(dateInfo.shortDateTime || match.match_date)}
          </div>
          <span class="hud-status-chip is-scheduled"><span class="dot"></span>Scheduled</span>
        </div>

        <div class="hud-matchup-banner">
          <span class="hud-banner-wm left" style="--wm-rgb:${t1Rgb};" aria-hidden="true">${escapeHtml(t1Code)}</span>
          <span class="hud-banner-wm right" style="--wm-rgb:${t2Rgb};" aria-hidden="true">${escapeHtml(t2Code)}</span>

          <div class="hud-team-slot">
            <div class="hud-emblem-frame">${t1Emblem}</div>
            <div class="hud-team-meta">
              <div class="hud-team-name">${escapeHtml(t1Name)}</div>
              <div class="hud-team-sub">Team 1 // ${escapeHtml(s1?.region || t1?.region || "TBD")}</div>
              <div class="hud-team-sub">${s1 ? `${s1.wins}W–${s1.losses}L` : "0W–0L"}</div>
            </div>
          </div>

          <div class="hud-center-chamber">
            <div class="hud-score-row">
              <span class="hud-score-vs">VS</span>
            </div>
            <div class="hud-center-sub">${escapeHtml(dateInfo.shortDate || "TBD")}</div>
          </div>

          <div class="hud-team-slot right">
            <div class="hud-team-meta">
              <div class="hud-team-name">${escapeHtml(t2Name)}</div>
              <div class="hud-team-sub">${escapeHtml(s2?.region || t2?.region || "TBD")} // Team 2</div>
              <div class="hud-team-sub">${s2 ? `${s2.wins}W–${s2.losses}L` : "0W–0L"}</div>
            </div>
            <div class="hud-emblem-frame">${t2Emblem}</div>
          </div>
        </div>

        <div class="hud-dual-grid">
          ${renderSquadIntel(s1, t1Name, t1Theme, t1Rgb)}
          ${renderSquadIntel(s2, t2Name, t2Theme, t2Rgb)}
        </div>

        <div class="hud-modal-footer">
          <button type="button" class="hud-close-btn" data-modal-close>Close</button>
        </div>
      </div>
    `,
  });
}

function renderScorecard(match) {
  const t1 = cachedTeams.find((t) => t.team_id === match.team1_id);
  const t2 = cachedTeams.find((t) => t.team_id === match.team2_id);
  const t1Name = t1 ? t1.team_name : `Team #${match.team1_id}`;
  const t2Name = t2 ? t2.team_name : `Team #${match.team2_id}`;
  const t1Code = t1 ? getTeamMonogram(t1.team_name) : `#${match.team1_id}`;
  const t2Code = t2 ? getTeamMonogram(t2.team_name) : `#${match.team2_id}`;
  const t1Theme = getTeamBrandTheme(t1Name, t1Code, match.team1_id);
  const t2Theme = getTeamBrandTheme(t2Name, t2Code, match.team2_id);
  const t1Rgb = hexToRgb(t1Theme.hex);
  const t2Rgb = hexToRgb(t2Theme.hex);

  const t1Emblem = getTeamEmblemSvg(t1Name, t1Code, match.team1_id);
  const t2Emblem = getTeamEmblemSvg(t2Name, t2Code, match.team2_id);

  const t1Score = Number(match.team1_score) || 0;
  const t2Score = Number(match.team2_score) || 0;

  const hasWinner = match.winner_id !== null && match.winner_id !== undefined;
  const t1Won = hasWinner && match.winner_id === match.team1_id;
  const t2Won = hasWinner && match.winner_id === match.team2_id;
  const winnerName = t1Won ? t1Name : t2Won ? t2Name : "Draw / TBD";
  const t1ScoreColor = t1Won ? "#10B981" : t2Won ? "#EF4444" : "#fff";
  const t2ScoreColor = t2Won ? "#10B981" : t1Won ? "#EF4444" : "#fff";
  const tourName = getDisplayTourName(match);
  const dateInfo = formatShortDateTime(match.match_date);

  const matchMvpNames = cachedMatchStats
    .filter((s) => Number(s.match_id) === Number(match.match_id) && Number(s.mvp) > 0)
    .map((s) => {
      const p = cachedPlayers.find((pl) => pl.player_id === s.player_id);
      return p ? p.ign : s.ign || "Unknown";
    });

  const getStatsForTeam = (teamId) => {
    return cachedMatchStats
      .filter((s) => Number(s.match_id) === Number(match.match_id))
      .filter((s) => {
        const p = cachedPlayers.find((pl) => pl.player_id === s.player_id);
        return p && p.team_id === teamId;
      })
      .map((s) => {
        const p = cachedPlayers.find((pl) => pl.player_id === s.player_id);
        const kills = Number(s.kills) || 0;
        const deaths = Number(s.deaths) || 0;
        const kdRatio = Number.isFinite(Number(s.kd_ratio))
          ? Number(s.kd_ratio)
          : deaths > 0
            ? kills / deaths
            : kills;
        return {
          ign: p ? p.ign : s.ign || "Unknown",
          kills,
          deaths,
          assists: Number(s.assists) || 0,
          kd_ratio: kdRatio,
          isMvp: Number(s.mvp) > 0,
        };
      });
  };

  const t1Stats = getStatsForTeam(match.team1_id);
  const t2Stats = getStatsForTeam(match.team2_id);

  const renderTable = (players) => {
    if (!players.length) {
      return `<div class="sc-empty-stats">No player statistics recorded for this match.</div>`;
    }
    return `
      <table class="sc-stat-table">
        <thead>
          <tr>
            <th>PLAYER</th>
            <th style="width:48px;">K</th>
            <th style="width:48px;">D</th>
            <th style="width:48px;">A</th>
            <th style="width:82px;">K/D</th>
          </tr>
        </thead>
        <tbody>
          ${players
        .map(
          (pl) => `
              <tr class="${pl.isMvp ? "sc-mvp-row" : ""}">
                <td class="sc-player-cell">
                  <span class="sc-player-wrap">${escapeHtml(pl.ign)}${pl.isMvp ? `<span class="sc-mvp-badge" title="Match MVP">&#9733; MVP</span>` : ""}</span>
                </td>
                <td class="sc-kills-cell">${pl.kills}</td>
                <td class="sc-muted-cell">${pl.deaths}</td>
                <td class="sc-muted-cell">${pl.assists}</td>
                <td><span class="sc-kd-pill">${pl.kd_ratio.toFixed(2)}</span></td>
              </tr>
            `
        )
        .join("")}
        </tbody>
      </table>
    `;
  };

  return `
    <div class="scorecard-wrapper hud-modal-stack">
      <div class="hud-eyebrow-bar">
        <div class="hud-eyebrow-text">
          ${escapeHtml(tourName)}<span class="sep">//</span>${escapeHtml(dateInfo.shortDateTime || match.match_date)}
        </div>
        <span class="hud-status-chip is-final"><span class="dot"></span>Final</span>
      </div>

      <!-- TOP: Tactical Matchup Score Banner -->
      <div class="hud-matchup-banner">
        <span class="hud-banner-wm left" style="--wm-rgb:${t1Rgb};" aria-hidden="true">${escapeHtml(t1Code)}</span>
        <span class="hud-banner-wm right" style="--wm-rgb:${t2Rgb};" aria-hidden="true">${escapeHtml(t2Code)}</span>

        <div class="hud-team-slot">
          <div class="hud-emblem-frame">${t1Emblem}</div>
          <div class="hud-team-meta">
            <div class="hud-team-name">${escapeHtml(t1Name)}</div>
            <div class="hud-team-sub">Team 1 // ${escapeHtml(t1?.region || "TBD")}</div>
            ${t1Won ? `<span class="hud-team-tag is-win">Victory</span>` : t2Won ? `<span class="hud-team-tag is-loss">Defeat</span>` : ""}
          </div>
        </div>

        <div class="hud-center-chamber">
          <div class="hud-score-row">
            <span class="hud-score-num" style="color:${t1ScoreColor};">${t1Score}</span>
            <span class="hud-score-vs">VS</span>
            <span class="hud-score-num" style="color:${t2ScoreColor};">${t2Score}</span>
          </div>
          <div class="hud-center-sub">Final Score</div>
        </div>

        <div class="hud-team-slot right">
          <div class="hud-team-meta">
            <div class="hud-team-name">${escapeHtml(t2Name)}</div>
            <div class="hud-team-sub">${escapeHtml(t2?.region || "TBD")} // Team 2</div>
            ${t2Won ? `<span class="hud-team-tag is-win">Victory</span>` : t1Won ? `<span class="hud-team-tag is-loss">Defeat</span>` : ""}
          </div>
          <div class="hud-emblem-frame">${t2Emblem}</div>
        </div>
      </div>

      <!-- MATCH WINNER HIGHLIGHT -->
      <div class="sc-winner-strip">
        <div class="sc-winner-left">
          <span class="sc-winner-icon" aria-hidden="true">&#9733;</span>
          <span>Match Winner // <strong>${escapeHtml(winnerName).toUpperCase()}</strong></span>
        </div>
        <div class="sc-winner-right">
          ${matchMvpNames.length ? `<span class="sc-winner-mvp">&#9733; MVP // <strong>${escapeHtml(matchMvpNames.join(", ")).toUpperCase()}</strong></span>` : ""}
          <span class="sc-winner-margin">${t1Score}–${t2Score}</span>
        </div>
      </div>

      <!-- SIDE-BY-SIDE TEAM STATS PANELS -->
      <div class="hud-dual-grid">
        <div class="hud-team-panel" style="--panel-accent:${t1Theme.hex};--panel-rgb:${t1Rgb};">
          <div class="hud-team-panel-head">
            <div class="hud-team-panel-title">
              <span class="hud-panel-bar"></span>
              <span class="hud-panel-name">${escapeHtml(t1Name)} Stats</span>
            </div>
          </div>
          ${renderTable(t1Stats)}
        </div>

        <div class="hud-team-panel" style="--panel-accent:${t2Theme.hex};--panel-rgb:${t2Rgb};">
          <div class="hud-team-panel-head">
            <div class="hud-team-panel-title">
              <span class="hud-panel-bar"></span>
              <span class="hud-panel-name">${escapeHtml(t2Name)} Stats</span>
            </div>
          </div>
          ${renderTable(t2Stats)}
        </div>
      </div>

      <div class="hud-modal-footer">
        <button type="button" class="hud-close-btn" data-modal-close>Close</button>
      </div>
    </div>
  `;
}

if (showdownIntelBtn) {
  showdownIntelBtn.addEventListener("click", () => {
    const match = cachedMatches.find((m) => m.match_id === featuredMatchId);
    if (!match) return;

    // Check if match is completed (has a winner)
    const isCompleted = match.winner_id !== null && match.winner_id !== undefined;

    if (isCompleted) {
      const t1 = cachedTeams.find((t) => t.team_id === match.team1_id);
      const t2 = cachedTeams.find((t) => t.team_id === match.team2_id);
      const t1Name = t1 ? t1.team_name : `Team #${match.team1_id}`;
      const t2Name = t2 ? t2.team_name : `Team #${match.team2_id}`;
      const t1Theme = getTeamBrandTheme(t1Name, t1 ? getTeamMonogram(t1.team_name) : `#${match.team1_id}`, match.team1_id);
      const t2Theme = getTeamBrandTheme(t2Name, t2 ? getTeamMonogram(t2.team_name) : `#${match.team2_id}`, match.team2_id);

      // Show scorecard with actual database scores for completed matches
      const scorecardHtml = renderScorecard(match);
      openModal({
        title: `Match #${match.match_id} — Final Scorecard`,
        bodyHtml: scorecardHtml,
        dialogClass: "modal-wide modal-hud",
        onOpen: (dialog) => applyHudModalTheme(dialog, t1Theme, t2Theme),
      });
    } else {
      // Show pre-match intel for upcoming matches
      if (match) openPreMatchIntelModal(match);
    }
  });
}

if (showdownWinnerBtn) {
  showdownWinnerBtn.addEventListener("click", () => {
    const match = cachedMatches.find((m) => m.match_id === featuredMatchId);
    if (match) openWinnerModal(match);
  });
}

function renderBottomStrip(tours) {
  const teamMap = new Map(cachedTeams.map((t) => [t.team_id, t]));
  const activeTourObj = tours.find((t) => t.name === activeTourFilter) || null;
  const scopedName = activeTourFilter === "ALL" ? "ALL TOURNAMENTS" : (activeTourObj?.name || "ALL TOURNAMENTS").toUpperCase();

  if (telemetrySeriesPill) {
    telemetrySeriesPill.textContent = scopedName;
  }

  // Strictly show fixtures scheduled for the selected tournament
  const fixtureSource = activeTourObj ? activeTourObj.matches : cachedMatches;

  if (tabFixturesCount) {
    tabFixturesCount.textContent = `${fixtureSource.length} FIXTURE${fixtureSource.length === 1 ? "" : "S"}`;
  }

  if (recentFixturesMini) {
    recentFixturesMini.innerHTML =
      fixtureSource.length > 0
        ? fixtureSource
          .map((m) => {
            const t1 = teamMap.get(m.team1_id);
            const t2 = teamMap.get(m.team2_id);
            const t1Name = t1 ? t1.team_name : `Team #${m.team1_id}`;
            const t2Name = t2 ? t2.team_name : `Team #${m.team2_id}`;
            const t1Code = getTeamMonogram(t1Name);
            const t2Code = getTeamMonogram(t2Name);
            const t1Theme = getTeamBrandTheme(t1Name, t1Code, m.team1_id);
            const t2Theme = getTeamBrandTheme(t2Name, t2Code, m.team2_id);
            const t1Emblem = getTeamEmblemSvg(t1Name, t1Code, m.team1_id);
            const t2Emblem = getTeamEmblemSvg(t2Name, t2Code, m.team2_id);

            const hasWinner = m.winner_id !== null && m.winner_id !== undefined;
            const winnerTeam = hasWinner ? teamMap.get(m.winner_id) : null;
            const winnerTheme = hasWinner
              ? winnerTeam?.team_id === m.team1_id
                ? t1Theme
                : t2Theme
              : { hex: "#F59E0B", logo: "#FCD34D" };
            const accentRgb = hexToRgb(winnerTheme.hex);

            const hasScore =
              Number.isFinite(Number(m.team1_score)) &&
              Number.isFinite(Number(m.team2_score)) &&
              (hasWinner || m.team1_score > 0 || m.team2_score > 0);
            const scoreText = hasScore ? `${m.team1_score} - ${m.team2_score}` : "VS";
            const dateInfo = formatShortDateTime(m.match_date);
            const tourLabel = getDisplayTourName(m);
            const statusText = hasWinner
              ? `WIN • ${winnerTeam ? winnerTeam.team_name.toUpperCase() : `#${m.winner_id}`}`
              : "UPCOMING";

            return `
                <article
                  class="telemetry-fixture-row ${hasWinner ? "is-completed" : "is-upcoming"} ${m.match_id === featuredMatchId ? "is-selected" : ""}"
                  data-mini-match="${escapeHtml(m.match_id)}"
                  style="--fix-accent:${winnerTheme.hex}; --fix-rgb:${accentRgb};"
                >
                  <span class="tfix-wedge" aria-hidden="true"></span>
                  <span class="tfix-wm left" aria-hidden="true">${escapeHtml(t1Code)}</span>
                  <span class="tfix-wm right" aria-hidden="true">${escapeHtml(t2Code)}</span>

                  <div class="tfix-meta-col">
                    <span class="tfix-id">#${escapeHtml(m.match_id)}</span>
                    <div class="tfix-tour-wrap">
                      <span class="tfix-tour-tag">${escapeHtml(tourLabel)}</span>
                      <span class="tfix-date">${escapeHtml(dateInfo.shortDateTime)}</span>
                    </div>
                  </div>

                  <div class="tfix-team-side left ${hasWinner && m.winner_id === m.team1_id ? "is-winner" : ""}">
                    <span class="tfix-crest" style="color:${t1Theme.logo}; --crest-rgb:${hexToRgb(t1Theme.hex)};">${t1Emblem}</span>
                    <div class="tfix-team-txt">
                      <span class="tfix-team-name">${escapeHtml(t1Name)}</span>
                      <span class="tfix-team-sub">${escapeHtml(t1?.region || "INTL")}</span>
                    </div>
                  </div>

                  <div class="tfix-score-col">
                    <span class="tfix-score-pill">${escapeHtml(scoreText)}</span>
                  </div>

                  <div class="tfix-team-side right ${hasWinner && m.winner_id === m.team2_id ? "is-winner" : ""}">
                    <div class="tfix-team-txt right">
                      <span class="tfix-team-name">${escapeHtml(t2Name)}</span>
                      <span class="tfix-team-sub">${escapeHtml(t2?.region || "INTL")}</span>
                    </div>
                    <span class="tfix-crest" style="color:${t2Theme.logo}; --crest-rgb:${hexToRgb(t2Theme.hex)};">${t2Emblem}</span>
                  </div>

                  <div class="tfix-status-col">
                    <span class="tfix-status-pill">${escapeHtml(statusText)}</span>
                  </div>

                  <div class="tfix-action-col">
                    <button type="button" class="btn btn-secondary btn-sm fixture-winner-btn" data-action="winner" data-match-id="${escapeHtml(m.match_id)}">
                      <span>${hasWinner ? "Edit" : "Set Winner"}</span>
                    </button>
                    <button
                      type="button"
                      class="icon-btn danger"
                      data-action="delete"
                      data-match-id="${escapeHtml(m.match_id)}"
                      title="Delete match"
                      aria-label="Delete Match #${escapeHtml(m.match_id)}"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                      </svg>
                    </button>
                  </div>
                </article>
              `;
          })
          .join("")
        : `<div class="tour-top-empty" style="padding:18px;">No fixtures logged yet.</div>`;
  }

  setTourThemeOnPanels(activeTourObj);
}

if (recentFixturesMini) {
  recentFixturesMini.addEventListener("click", async (e) => {
    const actionBtn = e.target.closest("button[data-action]");
    if (actionBtn) {
      e.stopPropagation();
      const mid = Number(actionBtn.dataset.matchId);
      const match = cachedMatches.find((m) => m.match_id === mid);
      if (!match) return;

      if (actionBtn.dataset.action === "winner") {
        openWinnerModal(match);
      } else if (actionBtn.dataset.action === "delete") {
        const confirmed = await confirmDelete({
          title: "Delete Match",
          message: `Are you sure you want to delete Match #${match.match_id} (${match.match_date})?`,
          confirmLabel: "Delete Match",
        });
        if (!confirmed) return;
        try {
          await deleteMatch(mid);
          showToast(`Match #${mid} deleted.`, "success");
          await loadData();
        } catch (err) {
          showToast(err.message || "Unable to delete match.", "error");
        }
      }
      return;
    }

    const row = e.target.closest("[data-mini-match]");
    if (!row) return;
    featuredMatchId = Number(row.dataset.miniMatch);
    const tours = computeTournamentSummaries();
    computedTours = tours;
    renderTournamentMatches(tours);
    renderShowdownShowcase();
    renderBottomStrip(tours);
  });
}

if (tournamentCardsGrid) {
  tournamentCardsGrid.addEventListener("click", (e) => {
    const card = e.target.closest("[data-tour-select]");
    if (!card) return;
    const tourName = card.dataset.tourSelect;
    activeTourFilter = tourName;

    const tourMatches = cachedMatches.filter((m) => getDisplayTourName(m) === tourName);
    const preferredMatch =
      tourMatches.find((m) => m.winner_id === null || m.winner_id === undefined) || tourMatches[0];
    if (preferredMatch) featuredMatchId = preferredMatch.match_id;

    const tours = computeTournamentSummaries();
    computedTours = tours;
    if (typeof window.setArenaBackground === "function") {
      window.setArenaBackground(tourName);
    }
    renderTournamentBar(tours);
    renderTournamentMatches(tours);
    renderShowdownShowcase();
    renderBottomStrip(tours);
  });
}


function syncTeamDropdowns() {
  if (cachedTeams.length < 2) {
    populateSelect(team1Select, [], { placeholder: "Need >= 2 teams" });
    populateSelect(team2Select, [], { placeholder: "Need >= 2 teams" });
    team1Select.disabled = true;
    team2Select.disabled = true;
    scheduleSubmitBtn.disabled = true;
    return;
  }

  team1Select.disabled = false;
  team2Select.disabled = false;
  scheduleSubmitBtn.disabled = false;

  const selectedT1 = team1Select.value;
  const selectedT2 = team2Select.value;

  populateSelect(
    team1Select,
    cachedTeams.map((t) => ({
      value: t.team_id,
      label: `${t.team_name} (#${t.team_id})`,
      disabled: selectedT2 !== "" && String(t.team_id) === selectedT2,
    })),
    { placeholder: "Select Team A...", selectedValue: selectedT1 }
  );

  populateSelect(
    team2Select,
    cachedTeams.map((t) => ({
      value: t.team_id,
      label: `${t.team_name} (#${t.team_id})`,
      disabled: selectedT1 !== "" && String(t.team_id) === selectedT1,
    })),
    { placeholder: "Select Team B...", selectedValue: selectedT2 }
  );
}

team1Select.addEventListener("change", syncTeamDropdowns);
team2Select.addEventListener("change", syncTeamDropdowns);

scheduleForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const matchIdRaw = scheduleForm.elements.match_id.value.trim();
  const tourName = scheduleForm.elements.tour_name ? scheduleForm.elements.tour_name.value.trim() : "";
  const matchDate = scheduleForm.elements.match_date.value.trim();
  const matchTime = scheduleForm.elements.match_time ? scheduleForm.elements.match_time.value.trim() : "18:00";
  const team1Raw = scheduleForm.elements.team1_id.value.trim();
  const team2Raw = scheduleForm.elements.team2_id.value.trim();

  const matchId = Number(matchIdRaw);
  const team1Id = Number(team1Raw);
  const team2Id = Number(team2Raw);

  if (!matchIdRaw || !Number.isInteger(matchId) || matchId <= 0) {
    showToast("Match ID must be a positive integer.", "error");
    return;
  }
  if (!tourName) {
    showToast("Please enter a Tournament Series name.", "error");
    return;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(matchDate)) {
    showToast("Please choose a valid Match Date (YYYY-MM-DD).", "error");
    return;
  }
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(matchTime)) {
    showToast("Please choose a valid Match Time (HH:MM).", "error");
    return;
  }
  if (!team1Raw || !Number.isInteger(team1Id) || team1Id <= 0) {
    showToast("Please select Team 1.", "error");
    return;
  }
  if (!team2Raw || !Number.isInteger(team2Id) || team2Id <= 0) {
    showToast("Please select Team 2.", "error");
    return;
  }
  if (team1Id === team2Id) {
    showToast("Team 1 and Team 2 must be different teams.", "error");
    return;
  }
  if (cachedMatches.some((m) => m.match_id === matchId)) {
    showToast(`Match ID ${matchId} already exists. Please use a unique ID.`, "error");
    return;
  }

  const normalizedTime = matchTime.length === 5 ? `${matchTime}:00` : matchTime;
  const matchDateTime = `${matchDate} ${normalizedTime}`;

  try {
    await createMatch({
      match_id: matchId,
      tour_name: tourName,
      match_date: matchDateTime,
      team1_id: team1Id,
      team2_id: team2Id,
    });
    scheduleForm.reset();
    syncTeamDropdowns();
    closeScheduleDrawer();
    featuredMatchId = matchId;
    activeTourFilter = tourName;
    showToast(`Match #${matchId} (${tourName}) scheduled for ${matchDateTime}.`, "success");
    await loadData();
  } catch (err) {
    showToast(err.message || "Unable to schedule match.", "error");
  }
});

function openWinnerModal(match) {
  const teamMap = new Map(cachedTeams.map((t) => [t.team_id, t]));
  const t1 = teamMap.get(match.team1_id);
  const t2 = teamMap.get(match.team2_id);

  const t1Name = t1 ? t1.team_name : `Team #${match.team1_id}`;
  const t2Name = t2 ? t2.team_name : `Team #${match.team2_id}`;
  const currentT1Score = Number.isFinite(Number(match.team1_score)) ? Number(match.team1_score) : 0;
  const currentT2Score = Number.isFinite(Number(match.team2_score)) ? Number(match.team2_score) : 0;

  const candidates = [
    { team_id: match.team1_id, label: `${t1Name} (#${match.team1_id})` },
    { team_id: match.team2_id, label: `${t2Name} (#${match.team2_id})` },
  ];

  const optionsHtml = candidates
    .map(
      (c) =>
        `<option value="${escapeHtml(c.team_id)}"${match.winner_id === c.team_id ? " selected" : ""
        }>${escapeHtml(c.label)}</option>`
    )
    .join("");

  openModal({
    title: `Record Result — Match #${match.match_id}`,
    bodyHtml: `
      <form id="winner-form" class="form-stack" novalidate>
        <div class="form-group">
          <label>Fixture (${escapeHtml(getDisplayTourName(match))})</label>
          <input
            type="text"
            class="form-control"
            value="${escapeHtml(candidates[0].label)} vs ${escapeHtml(candidates[1].label)}"
            disabled
          />
        </div>
        <div class="grid-2">
          <div class="form-group">
            <label for="modal_team1_score">${escapeHtml(t1Name)} Score</label>
            <input type="number" id="modal_team1_score" name="team1_score" class="form-control" min="0" step="1" value="${escapeHtml(currentT1Score)}" required />
          </div>
          <div class="form-group">
            <label for="modal_team2_score">${escapeHtml(t2Name)} Score</label>
            <input type="number" id="modal_team2_score" name="team2_score" class="form-control" min="0" step="1" value="${escapeHtml(currentT2Score)}" required />
          </div>
        </div>
        <div class="form-group">
          <label for="modal_winner_id">Verified Winner</label>
          <select id="modal_winner_id" name="winner_id" class="form-control" required>
            <option value="">Select winning team...</option>
            ${optionsHtml}
          </select>
          <span class="form-hint">Updates match result and tournament standings automatically.</span>
        </div>
        <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px;">
          <button type="button" class="btn btn-secondary" data-modal-close><span>Cancel</span></button>
          <button type="submit" class="btn btn-primary"><span>Save Result</span></button>
        </div>
      </form>
    `,
    onOpen: (dialog, close) => {
      const form = dialog.querySelector("#winner-form");
      const score1Input = form.elements.team1_score;
      const score2Input = form.elements.team2_score;
      const winnerSelect = form.elements.winner_id;

      const syncWinnerHint = () => {
        if (winnerSelect.value) return;
        const s1 = Number(score1Input.value);
        const s2 = Number(score2Input.value);
        if (Number.isInteger(s1) && Number.isInteger(s2) && s1 >= 0 && s2 >= 0 && s1 !== s2) {
          winnerSelect.value = String(s1 > s2 ? match.team1_id : match.team2_id);
        }
      };

      score1Input.addEventListener("change", syncWinnerHint);
      score2Input.addEventListener("change", syncWinnerHint);

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const t1Raw = String(score1Input.value).trim();
        const t2Raw = String(score2Input.value).trim();
        const team1Score = Number(t1Raw);
        const team2Score = Number(t2Raw);
        const winnerId = Number(winnerSelect.value);

        if (t1Raw === "" || !Number.isInteger(team1Score) || team1Score < 0) {
          showToast(`${t1Name} score must be a non-negative integer.`, "error");
          return;
        }
        if (t2Raw === "" || !Number.isInteger(team2Score) || team2Score < 0) {
          showToast(`${t2Name} score must be a non-negative integer.`, "error");
          return;
        }
        if (winnerId !== match.team1_id && winnerId !== match.team2_id) {
          showToast("Please select either Team 1 or Team 2 as the match winner.", "error");
          return;
        }

        try {
          await updateMatchWinner(match.match_id, {
            winner_id: winnerId,
            team1_score: team1Score,
            team2_score: team2Score,
          });
          close();
          showToast(`Match #${match.match_id} result (${team1Score}-${team2Score}) recorded.`, "success");
          await loadData();
        } catch (err) {
          showToast(err.message || "Failed to record match result.", "error");
        }
      });
    },
  });
}

loadData();
