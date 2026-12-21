import {
  MAX_PLAYERS_PER_TEAM,
  createTeam,
  deleteTeam,
  getMatches,
  getPlayers,
  getTeams,
  updateTeam,
} from "./api.js?v=20261215d";
import {
  PRIMARY_REGIONS,
  REGION_OPTIONS,
  confirmDelete,
  escapeHtml,
  getRegionMeta,
  getTeamBrandTheme,
  getTeamEmblemSvg,
  getTeamMonogram,
  initChrome,
  openModal,
  renderEmptyState,
  showToast,
} from "./ui.js?v=20261216j";

initChrome("teams");

const openDrawerBtn = document.getElementById("open-register-team-btn");
const closeDrawerBtn = document.getElementById("close-register-drawer-btn");
const cancelDrawerBtn = document.getElementById("cancel-register-drawer-btn");
const drawerBackdrop = document.getElementById("register-drawer-backdrop");
const drawerPanel = document.getElementById("register-team-drawer");
const registerForm = document.getElementById("register-team-form");

const regionFilterBar = document.getElementById("region-filter-bar");
const countBadge = document.getElementById("teams-count-badge");

const teamsGridContainer = document.getElementById("teams-grid-container");
const teamsGrid = document.getElementById("teams-grid");
const teamsGridEmpty = document.getElementById("teams-grid-empty");

let cachedTeams = [];
let rosterCounts = new Map();
let teamRosterPlayers = new Map();
let teamRecords = new Map();
let activeRegion = "ALL";

function openRegisterDrawer() {
  drawerBackdrop.classList.add("open");
  drawerPanel.classList.add("open");
  drawerPanel.setAttribute("aria-hidden", "false");
  const idInput = registerForm.elements.team_id;
  if (idInput) idInput.focus();
}

function closeRegisterDrawer() {
  drawerBackdrop.classList.remove("open");
  drawerPanel.classList.remove("open");
  drawerPanel.setAttribute("aria-hidden", "true");
}

openDrawerBtn.addEventListener("click", openRegisterDrawer);
closeDrawerBtn.addEventListener("click", closeRegisterDrawer);
cancelDrawerBtn.addEventListener("click", closeRegisterDrawer);
drawerBackdrop.addEventListener("click", closeRegisterDrawer);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && drawerPanel.classList.contains("open")) {
    closeRegisterDrawer();
  }
});

async function loadTeams() {
  try {
    const [teams, players, matches] = await Promise.all([
      getTeams(),
      getPlayers(),
      getMatches().catch(() => []),
    ]);
    cachedTeams = [...teams].sort((a, b) => a.team_id - b.team_id);

    rosterCounts = new Map();
    teamRosterPlayers = new Map();
    for (const p of players) {
      rosterCounts.set(p.team_id, (rosterCounts.get(p.team_id) || 0) + 1);
      if (!teamRosterPlayers.has(p.team_id)) teamRosterPlayers.set(p.team_id, []);
      teamRosterPlayers.get(p.team_id).push(p);
    }

    teamRecords = new Map();
    for (const m of matches || []) {
      if (m.winner_id === null || m.winner_id === undefined) continue;
      for (const tid of [m.team1_id, m.team2_id]) {
        const rec = teamRecords.get(tid) || { wins: 0, losses: 0 };
        if (m.winner_id === tid) rec.wins += 1;
        else rec.losses += 1;
        teamRecords.set(tid, rec);
      }
    }

    renderRegionFilters();
    renderDirectory();
  } catch (err) {
    showToast(err.message || "Failed to load teams.", "error");
  }
}

function getOrderedRegions() {
  const present = [];
  for (const r of PRIMARY_REGIONS) {
    if (cachedTeams.some((t) => String(t.region || "").trim().toUpperCase() === r)) {
      present.push(r);
    }
  }
  const seen = new Set(present);
  for (const team of cachedTeams) {
    const r = String(team.region || "").trim().toUpperCase();
    if (r && !seen.has(r)) {
      seen.add(r);
      present.push(r);
    }
  }
  return present.length > 0 ? present : ["NA", "EU", "ASIA"];
}

function renderRegionFilters() {
  const regions = getOrderedRegions();
  if (activeRegion !== "ALL" && !regions.includes(activeRegion)) {
    activeRegion = "ALL";
  }

  const counts = new Map();
  for (const t of cachedTeams) {
    const r = String(t.region || "").trim().toUpperCase();
    counts.set(r, (counts.get(r) || 0) + 1);
  }

  const tabsHtml = [
    `
    <button
      type="button"
      class="region-tab ${activeRegion === "ALL" ? "active" : ""}"
      data-region-filter="ALL"
      role="tab"
      aria-selected="${activeRegion === "ALL"}"
      style="--region-color: #b84d5d;"
    >
      <span>All Regions (${cachedTeams.length})</span>
    </button>
    `,
    ...regions.map((region) => {
      const meta = getRegionMeta(region);
      const count = counts.get(region) || 0;
      const isActive = activeRegion === region;
      return `
        <button
          type="button"
          class="region-tab ${isActive ? "active" : ""}"
          data-region-filter="${escapeHtml(region)}"
          role="tab"
          aria-selected="${isActive}"
          style="--region-color: ${meta.hex};"
        >
          <span class="region-dot" aria-hidden="true"></span>
          <span>${escapeHtml(region)} (${count})</span>
        </button>
      `;
    }),
  ];

  regionFilterBar.innerHTML = tabsHtml.join("");
}

function getFilteredTeams() {
  if (activeRegion === "ALL") return cachedTeams;
  return cachedTeams.filter(
    (t) => String(t.region || "").trim().toUpperCase() === activeRegion
  );
}

function renderDirectory() {
  const filtered = getFilteredTeams();
  countBadge.textContent = `${filtered.length} ${filtered.length === 1 ? "Team" : "Teams"}`;
  teamsGridContainer.style.display = "block";
  renderTeamsGrid(filtered);
}

const PORTRAIT_ASSETS = [
  "assets/portraits/duelist.jpg",
  "assets/portraits/controller.jpg",
  "assets/portraits/igl.jpg",
  "assets/portraits/sentinel.jpg",
  "assets/portraits/initiator.jpg",
  "assets/portraits/flex.jpg",
];

function getPlayerPortraitSrc(slotIdx) {
  return PORTRAIT_ASSETS[slotIdx % PORTRAIT_ASSETS.length];
}

function renderPortraitSlots(teamId, players) {
  const usedSrcs = new Set();
  const slots = [];
  for (let i = 0; i < MAX_PLAYERS_PER_TEAM; i += 1) {
    const p = players[i];
    if (p) {
      let src = getPlayerPortraitSrc(i);
      if (usedSrcs.has(src)) {
        const alt = PORTRAIT_ASSETS.find((candidate) => !usedSrcs.has(candidate));
        if (alt) src = alt;
      }
      usedSrcs.add(src);
      const nameMeta = p.real_name ? ` (${escapeHtml(p.real_name)})` : "";
      slots.push(`
        <div class="team-portrait-slot" title="${escapeHtml(p.ign)}${nameMeta}">
          <img src="${src}" alt="${escapeHtml(p.ign)}" loading="lazy" />
        </div>
      `);
    } else {
      slots.push(`<div class="team-portrait-slot empty" aria-hidden="true">+</div>`);
    }
  }
  return slots.join("");
}

function renderRosterPips(filledCount) {
  const capped = Math.min(MAX_PLAYERS_PER_TEAM, Math.max(0, filledCount));
  let pips = "";
  for (let i = 0; i < MAX_PLAYERS_PER_TEAM; i += 1) {
    pips += `<span class="roster-pip ${i < capped ? "filled" : ""}" aria-hidden="true"></span>`;
  }
  return pips;
}

function getRoleSummary(teamId, activeCount) {
  if (activeCount === 0) return "0/5 OPEN";
  const players = teamRosterPlayers.get(teamId) || [];
  const lead = players[0];
  if (lead && lead.ign) {
    return `${String(lead.ign).toUpperCase()} +${activeCount}`;
  }
  return `${activeCount}/${MAX_PLAYERS_PER_TEAM} ACTIVE`;
}

function renderTeamsGrid(teams) {
  if (teams.length === 0) {
    teamsGrid.innerHTML = "";
    teamsGrid.style.display = "none";
    teamsGridEmpty.style.display = "block";
    renderEmptyState(teamsGridEmpty, {
      title: activeRegion === "ALL" ? "No Teams Registered" : `No Teams in ${activeRegion}`,
      description:
        activeRegion === "ALL"
          ? "Click + Register Team in the header to create your first esports organization."
          : "Switch to All Regions or register a new squad under this region.",
    });
    return;
  }

  teamsGrid.style.display = "grid";
  teamsGridEmpty.style.display = "none";

  teamsGrid.innerHTML = teams
    .map((team) => {
      const meta = getRegionMeta(team.region);
      const monogram = getTeamMonogram(team.team_name);
      const brand = getTeamBrandTheme(team.team_name, monogram, team.team_id);
      const activeCount = rosterCounts.get(team.team_id) || 0;
      const fillPct = Math.min(100, Math.round((activeCount / MAX_PLAYERS_PER_TEAM) * 100));
      const profileUrl = `team.html?id=${encodeURIComponent(team.team_id)}`;
      const darkText = meta.tone === "amber" ? "true" : "false";
      const idStr = String(team.team_id).padStart(2, "0");
      const rec = teamRecords.get(team.team_id) || { wins: 0, losses: 0 };
      const totalPlayed = rec.wins + rec.losses;
      const winPct = totalPlayed > 0 ? `${Math.round((rec.wins / totalPlayed) * 100)}%` : "0%";
      const playersForTeam = (teamRosterPlayers.get(team.team_id) || []).slice(0, MAX_PLAYERS_PER_TEAM);
      const emblemSvg = getTeamEmblemSvg(team.team_name, monogram, team.team_id);
      const coachName = team.coach_name ? String(team.coach_name).trim() : "TBD";

      return `
        <article
          class="team-flip-card team-card"
          data-tilt-max="6"
          data-team-id="${escapeHtml(team.team_id)}"
          tabindex="0"
          role="link"
          aria-label="Open ${escapeHtml(team.team_name)} squad profile"
          style="--region-color: ${meta.hex}; --region-soft: ${meta.soft}; --region-border: ${meta.border}; --team-color: ${brand.hex}; --team-glow: ${brand.glow}; --logo-color: ${brand.logo};"
        >
          <div class="team-flip-inner">
            <!-- Card Face -->
            <div class="team-face front">
              <div class="team-card-tag-row">
                <span class="team-region-tag">
                  <span>${escapeHtml(team.region)} // #${escapeHtml(idStr)}</span>
                </span>
                <span class="team-coach-pill" title="Head Coach: ${escapeHtml(coachName)}">
                  COACH // ${escapeHtml(coachName)}
                </span>
              </div>

              <div class="team-card-main">
                <div class="team-card-left">
                  <div class="team-monogram-box" aria-hidden="true">${emblemSvg}</div>
                  <div style="min-width:0;">
                    <h2 class="team-card-name" title="${escapeHtml(team.team_name)}">${escapeHtml(team.team_name)}</h2>
                    <span class="team-card-roster-sub">${activeCount}/${MAX_PLAYERS_PER_TEAM} ACTIVE ROSTER</span>
                  </div>
                </div>
                <div class="team-watermark-wrap" aria-hidden="true">
                  <div class="team-watermark-emblem">${emblemSvg}</div>
                  <div class="team-watermark-code">${escapeHtml(monogram)}</div>
                </div>
              </div>

              <div class="team-pips-row">
                <div class="roster-pips" aria-label="${activeCount} of ${MAX_PLAYERS_PER_TEAM} active players">
                  ${renderRosterPips(activeCount)}
                </div>
                <span class="team-role-summary">${escapeHtml(getRoleSummary(team.team_id, activeCount))}</span>
              </div>

              <div class="team-progress-track" aria-hidden="true">
                <div class="team-progress-fill" style="width:${fillPct}%"></div>
              </div>

              <div class="team-roster-media-row">
                <div class="team-portrait-strip" aria-label="Active squad portraits">
                  ${renderPortraitSlots(team.team_id, playersForTeam)}
                </div>
                <div class="team-winrate-stat">
                  <span class="team-winrate-val">${winPct}</span>
                  <span class="team-winrate-sub">${totalPlayed > 0 ? `${rec.wins}W-${rec.losses}L WINRATE` : "WINRATE"}</span>
                </div>
              </div>

              <div class="team-card-actions">
                <button
                  type="button"
                  class="team-btn-edit"
                  data-action="edit"
                  data-team-id="${escapeHtml(team.team_id)}"
                >
                  <span>Edit</span>
                </button>
                <a
                  href="${profileUrl}"
                  class="team-btn-view"
                  data-action="view"
                  data-dark-text="${darkText}"
                >
                  <span>View Squad &rsaquo;</span>
                </a>
                <button
                  type="button"
                  class="icon-btn danger"
                  data-action="delete"
                  data-team-id="${escapeHtml(team.team_id)}"
                  title="Delete team"
                  aria-label="Delete ${escapeHtml(team.team_name)}"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

regionFilterBar.addEventListener("click", (event) => {
  const tab = event.target.closest("button[data-region-filter]");
  if (!tab) return;
  activeRegion = tab.dataset.regionFilter;
  renderRegionFilters();
  renderDirectory();
});

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const teamIdRaw = registerForm.elements.team_id.value.trim();
  const teamName = registerForm.elements.team_name.value.trim();
  const region = registerForm.elements.region.value.trim();
  const coachName = registerForm.elements.coach_name ? registerForm.elements.coach_name.value.trim() : "TBD";

  const teamId = Number(teamIdRaw);
  if (!teamIdRaw || !Number.isInteger(teamId) || teamId <= 0) {
    showToast("Team ID must be a positive integer.", "error");
    return;
  }
  if (!teamName) {
    showToast("Team Name cannot be empty.", "error");
    return;
  }
  if (!region) {
    showToast("Please select a valid Region.", "error");
    return;
  }
  if (!coachName) {
    showToast("Coach Name cannot be empty.", "error");
    return;
  }
  if (cachedTeams.some((t) => t.team_id === teamId)) {
    showToast(`Team ID ${teamId} already exists. Please use a unique ID.`, "error");
    return;
  }

  try {
    await createTeam({ team_id: teamId, team_name: teamName, region, coach_name: coachName });
    registerForm.reset();
    closeRegisterDrawer();
    showToast(`Team '${teamName}' (ID: ${teamId}) registered in ${region}.`, "success");
    await loadTeams();
  } catch (err) {
    showToast(err.message || "Unable to register team.", "error");
  }
});

async function handleTeamAction(action, teamId) {
  const team = cachedTeams.find((t) => t.team_id === teamId);
  if (!team) return;

  if (action === "edit") {
    openEditTeamModal(team);
  } else if (action === "delete") {
    const confirmed = await confirmDelete({
      title: "Delete Team",
      message: `Are you sure you want to delete '${team.team_name}' (Team ID #${team.team_id})? This cannot be undone.`,
      confirmLabel: "Delete Team",
    });
    if (!confirmed) return;

    try {
      await deleteTeam(teamId);
      showToast(`Team #${teamId} ('${team.team_name}') deleted.`, "success");
      await loadTeams();
    } catch (err) {
      showToast(err.message || "Unable to delete team.", "error");
    }
  }
}

teamsGrid.addEventListener("click", (event) => {
  const actionBtn = event.target.closest("button[data-action]");
  if (actionBtn) {
    event.stopPropagation();
    handleTeamAction(actionBtn.dataset.action, Number(actionBtn.dataset.teamId));
    return;
  }

  if (event.target.closest("a[data-action='view']")) {
    return;
  }

  const card = event.target.closest(".team-flip-card[data-team-id]");
  if (card) {
    const url = `team.html?id=${encodeURIComponent(card.dataset.teamId)}`;
    if (typeof window.emsNavigateWithLoader === "function") {
      window.emsNavigateWithLoader(url);
    } else {
      window.location.href = url;
    }
  }
});

teamsGrid.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const card = event.target.closest(".team-flip-card[data-team-id]");
  if (!card || event.target.closest("button, a")) return;
  event.preventDefault();
  const url = `team.html?id=${encodeURIComponent(card.dataset.teamId)}`;
  if (typeof window.emsNavigateWithLoader === "function") {
    window.emsNavigateWithLoader(url);
  } else {
    window.location.href = url;
  }
});

function openEditTeamModal(team) {
  const regionOptionsHtml = REGION_OPTIONS.map(
    (r) => `<option value="${escapeHtml(r)}"${r === team.region ? " selected" : ""}>${escapeHtml(r)}</option>`
  ).join("");

  const customRegionSelected = !REGION_OPTIONS.includes(team.region)
    ? `<option value="${escapeHtml(team.region)}" selected>${escapeHtml(team.region)}</option>`
    : "";

  openModal({
    title: `Edit Team #${team.team_id}`,
    bodyHtml: `
      <form id="edit-team-form" class="form-stack" novalidate>
        <div class="form-group">
          <label for="edit_team_id">Team ID</label>
          <input type="text" id="edit_team_id" class="form-control" value="${escapeHtml(team.team_id)}" disabled />
        </div>
        <div class="form-group">
          <label for="edit_team_name">Team Name</label>
          <input
            type="text"
            id="edit_team_name"
            name="team_name"
            class="form-control"
            maxlength="50"
            value="${escapeHtml(team.team_name)}"
            required
          />
        </div>
        <div class="form-group">
          <label for="edit_region">Region</label>
          <select id="edit_region" name="region" class="form-control" required>
            ${customRegionSelected}
            ${regionOptionsHtml}
          </select>
        </div>
        <div class="form-group">
          <label for="edit_coach_name">Coach Name</label>
          <input
            type="text"
            id="edit_coach_name"
            name="coach_name"
            class="form-control"
            maxlength="20"
            value="${escapeHtml(team.coach_name || "")}"
            placeholder="e.g. Bruno Garcia"
            required
          />
        </div>
        <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px;">
          <button type="button" class="btn btn-secondary" data-modal-close><span>Cancel</span></button>
          <button type="submit" class="btn btn-primary"><span>Save Changes</span></button>
        </div>
      </form>
    `,
    onOpen: (dialog, close) => {
      const form = dialog.querySelector("#edit-team-form");
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const teamName = form.elements.team_name.value.trim();
        const region = form.elements.region.value.trim();
        const coachName = form.elements.coach_name.value.trim();

        if (!teamName) {
          showToast("Team Name cannot be empty.", "error");
          return;
        }
        if (!region) {
          showToast("Region cannot be empty.", "error");
          return;
        }
        if (!coachName) {
          showToast("Coach Name cannot be empty.", "error");
          return;
        }

        try {
          await updateTeam(team.team_id, { team_name: teamName, region, coach_name: coachName });
          close();
          showToast(`Team #${team.team_id} updated successfully.`, "success");
          await loadTeams();
        } catch (err) {
          showToast(err.message || "Failed to update team.", "error");
        }
      });
    },
  });
}

loadTeams();
