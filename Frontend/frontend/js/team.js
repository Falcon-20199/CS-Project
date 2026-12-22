import {
  MAX_PLAYERS_PER_TEAM,
  deletePlayer,
  deleteTeam,
  getMatches,
  getPlayers,
  getTeams,
  updatePlayer,
  updateTeam,
} from "./api.js?v=20261222a";
import {
  REGION_OPTIONS,
  animateCounter,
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

const notFoundSection = document.getElementById("team-not-found");
const notFoundMsg = document.getElementById("team-not-found-msg");
const profileView = document.getElementById("team-profile-view");

const topEditTeamBtn = document.getElementById("top-edit-team-btn");
const topEnrollLink = document.getElementById("top-enroll-player-link");
const panelEditTeamBtn = document.getElementById("panel-edit-team-btn");
const panelDeleteTeamBtn = document.getElementById("panel-delete-team-btn");

const teamHero = document.getElementById("team-hero");
const heroTagWatermark = document.getElementById("hero-tag-watermark");
const heroMonogram = document.getElementById("hero-monogram");
const heroTeamName = document.getElementById("hero-team-name");
const heroRegionBadge = document.getElementById("hero-region-badge");
const heroTeamId = document.getElementById("hero-team-id");
const heroCoachBadge = document.getElementById("hero-coach-badge");

const statRoster = document.getElementById("stat-roster");
const statMatches = document.getElementById("stat-matches");
const statWinrate = document.getElementById("stat-winrate");

const lineupHeading = document.getElementById("lineup-heading");
const lineupStatusBadge = document.getElementById("lineup-status-badge");
const rosterLineupGrid = document.getElementById("roster-lineup-grid");
const teamMatchesTbody = document.getElementById("team-matches-tbody");

const infoTeamId = document.getElementById("info-team-id");
const infoRegionBadge = document.getElementById("info-region-badge");
const infoCoachName = document.getElementById("info-coach-name");
const infoRosterStatus = document.getElementById("info-roster-status");

const params = new URLSearchParams(window.location.search);
const rawId = params.get("id");
const targetTeamId = Number(rawId);

let currentTeam = null;
let allTeams = [];
let allPlayers = [];
let teamPlayers = [];
let teamMatches = [];

async function loadTeamProfile() {
  if (!rawId || !Number.isInteger(targetTeamId) || targetTeamId <= 0) {
    showNotFound("No valid team ID was provided in the URL (?id=<teamId>).");
    return;
  }

  try {
    const [teams, players, matches] = await Promise.all([
      getTeams(),
      getPlayers(),
      getMatches(),
    ]);

    allTeams = [...teams].sort((a, b) => a.team_id - b.team_id);
    allPlayers = [...players].sort((a, b) => a.player_id - b.player_id);
    currentTeam = allTeams.find((t) => t.team_id === targetTeamId) || null;

    if (!currentTeam) {
      showNotFound(`No registered squad found with Team ID #${targetTeamId}.`);
      return;
    }

    teamPlayers = allPlayers.filter((p) => p.team_id === currentTeam.team_id);
    teamMatches = matches.filter(
      (m) => m.team1_id === currentTeam.team_id || m.team2_id === currentTeam.team_id
    );

    renderProfile();
  } catch (err) {
    showToast(err.message || "Failed to load team profile.", "error");
  }
}

function showNotFound(message) {
  profileView.style.display = "none";
  notFoundSection.style.display = "block";
  notFoundMsg.textContent = message;
  document.title = "Team Not Found | Esports Management System";
}

function hexToRgba(hex, alpha) {
  const clean = String(hex || "").replace("#", "");
  if (clean.length !== 6) return `rgba(239, 35, 60, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function buildSlotOperatorSvg(slotIdx) {
  const uid = `slot${slotIdx}`;
  return `
    <svg class="player-silhouette" viewBox="0 0 180 108" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="${uid}Aura" cx="50%" cy="46%" r="50%">
          <stop offset="0%" stop-color="currentColor" stop-opacity="0.44" />
          <stop offset="55%" stop-color="currentColor" stop-opacity="0.16" />
          <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="${uid}Body" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#191B28" />
          <stop offset="60%" stop-color="#0E101A" />
          <stop offset="100%" stop-color="#07080F" />
        </linearGradient>
        <filter id="${uid}Glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.1" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <!-- Radial Backlight -->
      <ellipse cx="90" cy="52" rx="74" ry="50" fill="url(#${uid}Aura)" />

      <!-- Horizon & Tactical Telemetry Lines -->
      <line x1="8" y1="48" x2="172" y2="48" stroke="currentColor" stroke-opacity="0.34" stroke-width="0.9" stroke-dasharray="8 4 2 4" />
      <line x1="22" y1="26" x2="54" y2="26" stroke="currentColor" stroke-opacity="0.22" stroke-width="0.8" />
      <line x1="126" y1="26" x2="158" y2="26" stroke="currentColor" stroke-opacity="0.22" stroke-width="0.8" />

      <!-- Concentric Reticle HUD Rings -->
      <circle cx="90" cy="48" r="44" stroke="currentColor" stroke-opacity="0.36" stroke-width="1" stroke-dasharray="4 4" />
      <circle cx="90" cy="48" r="35" stroke="currentColor" stroke-opacity="0.58" stroke-width="1.2" filter="url(#${uid}Glow)" />
      <circle cx="90" cy="48" r="24" stroke="currentColor" stroke-opacity="0.46" stroke-width="1" stroke-dasharray="10 5" />

      <!-- Dark Esports Jersey Bust Silhouette -->
      <path
        d="M 42 108 C 44 88, 50 75, 62 68 L 77 62 C 80 57, 80 52, 80 49 L 100 49 C 100 52, 100 57, 103 62 L 118 68 C 130 75, 136 88, 138 108 Z"
        fill="url(#${uid}Body)"
        stroke="rgba(255, 255, 255, 0.22)"
        stroke-width="1"
      />
      <!-- Jersey Piping & Collar Trim -->
      <path d="M 62 68 Q 72 82 76 108" stroke="currentColor" stroke-opacity="0.82" stroke-width="1.3" fill="none" />
      <path d="M 118 68 Q 108 82 104 108" stroke="currentColor" stroke-opacity="0.82" stroke-width="1.3" fill="none" />
      <path d="M 76 62 L 90 73 L 104 62" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" fill="none" filter="url(#${uid}Glow)" />
      <polygon points="103,83 111,87 103,91" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" />

      <!-- Sculpted Head & Headset Silhouette -->
      <path
        d="M 76 34 C 76 22, 82 16, 90 16 C 98 16, 104 22, 104 34 C 104 40, 102 46, 99 50 C 96 54, 93 56, 90 56 C 87 56, 84 54, 81 50 C 78 46, 76 40, 76 34 Z"
        fill="#0b0d16"
        stroke="currentColor"
        stroke-opacity="0.65"
        stroke-width="1.1"
      />
      <rect x="73" y="31" width="3" height="10" rx="1.5" fill="#181A28" stroke="currentColor" stroke-opacity="0.6" stroke-width="0.8" />
      <rect x="104" y="31" width="3" height="10" rx="1.5" fill="#181A28" stroke="currentColor" stroke-opacity="0.6" stroke-width="0.8" />

      <!-- Precision Crosshair Ticks -->
      <line x1="90" y1="6" x2="90" y2="14" stroke="currentColor" stroke-opacity="0.85" stroke-width="1.4" stroke-linecap="round" />
      <line x1="56" y1="48" x2="66" y2="48" stroke="currentColor" stroke-opacity="0.85" stroke-width="1.3" stroke-linecap="round" />
      <line x1="114" y1="48" x2="124" y2="48" stroke="currentColor" stroke-opacity="0.85" stroke-width="1.3" stroke-linecap="round" />
    </svg>
  `;
}

function renderProfile() {
  notFoundSection.style.display = "none";
  profileView.style.display = "block";

  const meta = getRegionMeta(currentTeam.region);
  const monogram = getTeamMonogram(currentTeam.team_name);
  const brand = getTeamBrandTheme(currentTeam.team_name, monogram, currentTeam.team_id);
  const rosterCount = teamPlayers.length;
  const isComplete = rosterCount >= MAX_PLAYERS_PER_TEAM;

  document.title = `${currentTeam.team_name} | Esports Management System`;

  // Apply signature team theme + region variables across the entire Squad Profile page
  const teamVars = [
    `--team-color: ${brand.hex}`,
    `--team-glow: ${hexToRgba(brand.hex, 0.28)}`,
    `--team-glow-strong: ${hexToRgba(brand.hex, 0.56)}`,
    `--team-border: ${hexToRgba(brand.hex, 0.54)}`,
    `--team-soft: ${hexToRgba(brand.hex, 0.16)}`,
    `--logo-color: ${brand.logo}`,
    `--region-color: ${meta.hex}`,
    `--region-soft: ${meta.soft}`,
    `--region-border: ${meta.border}`,
  ].join("; ") + ";";

  profileView.setAttribute("style", teamVars);
  teamHero.removeAttribute("style");
  rosterLineupGrid.removeAttribute("style");
  lineupHeading.parentElement.removeAttribute("style");

  heroMonogram.innerHTML = getTeamEmblemSvg(currentTeam.team_name, monogram, currentTeam.team_id);
  heroMonogram.setAttribute("title", `${currentTeam.team_name} emblem`);
  const coachName = currentTeam.coach_name ? String(currentTeam.coach_name).trim() : "TBD";
  if (heroTagWatermark) heroTagWatermark.textContent = monogram;
  heroTeamName.textContent = currentTeam.team_name;
  heroTeamId.textContent = `// ID #${currentTeam.team_id}`;
  if (heroCoachBadge) heroCoachBadge.textContent = `COACH // ${coachName}`;

  const regionPillHtml = `<span class="region-dot" aria-hidden="true"></span>${escapeHtml(currentTeam.region)}`;
  heroRegionBadge.innerHTML = regionPillHtml;
  heroRegionBadge.removeAttribute("style");

  infoRegionBadge.innerHTML = regionPillHtml;
  infoRegionBadge.removeAttribute("style");
  if (infoCoachName) infoCoachName.textContent = coachName;

  // Enroll URL
  const enrollUrl = `players.html?teamId=${encodeURIComponent(currentTeam.team_id)}`;
  topEnrollLink.href = enrollUrl;

  // Stat Tiles
  const completedMatches = teamMatches.filter(
    (m) => m.winner_id !== null && m.winner_id !== undefined
  );
  const wins = completedMatches.filter((m) => m.winner_id === currentTeam.team_id).length;
  const winRateNum = completedMatches.length > 0 ? Math.round((wins / completedMatches.length) * 100) : null;

  statRoster.textContent = `${rosterCount}/${MAX_PLAYERS_PER_TEAM}`;
  animateCounter(statMatches, teamMatches.length, { duration: 550 });
  if (winRateNum !== null) {
    animateCounter(statWinrate, winRateNum, { duration: 650, suffix: "%" });
  } else {
    statWinrate.textContent = "\u2014";
  }

  // Roster status badges
  lineupStatusBadge.textContent = `${rosterCount}/${MAX_PLAYERS_PER_TEAM} Active`;
  infoTeamId.textContent = `#${currentTeam.team_id}`;
  infoRosterStatus.textContent = isComplete ? "COMPLETE" : "INCOMPLETE";
  infoRosterStatus.className = `badge ${isComplete ? "badge-success" : "badge-incomplete"}`;

  renderStartingFive(enrollUrl);
  renderRecentMatches();
}

function renderStartingFive(enrollUrl) {
  const slotsHtml = [];

  for (let i = 0; i < MAX_PLAYERS_PER_TEAM; i += 1) {
    const player = teamPlayers[i];
    const slotNum = `0${i + 1}`;

    if (player) {
      slotsHtml.push(`
        <article
          class="player-slot-card tilt-3d-surface"
          data-tilt-max="6"
          data-player-id="${escapeHtml(player.player_id)}"
          tabindex="0"
          role="link"
          aria-label="Inspect ${escapeHtml(player.ign)} on Players page"
          title="Click to inspect ${escapeHtml(player.ign)} on Players page"
        >
          <span class="hud-bg" aria-hidden="true"></span>
          <span class="hud-frame" aria-hidden="true"></span>
          <div class="player-slot-top">
            <span class="badge badge-neutral player-realname-tag">${escapeHtml(player.real_name || "COMPETITOR")}</span>
            <span class="player-slot-num">SLOT ${slotNum}</span>
          </div>

          <div class="player-avatar-stage">
            <span class="player-id-watermark" aria-hidden="true">#${escapeHtml(player.player_id)}</span>
            ${buildSlotOperatorSvg(i)}
          </div>

          <div class="player-slot-actions">
            <button
              type="button"
              class="slot-action-btn"
              data-player-action="transfer"
              data-player-id="${escapeHtml(player.player_id)}"
            >
              Transfer
            </button>
            <button
              type="button"
              class="slot-action-btn danger"
              data-player-action="remove"
              data-player-id="${escapeHtml(player.player_id)}"
            >
              Remove
            </button>
          </div>

          <div class="player-slot-footer">
            <h3 class="player-slot-ign" title="${escapeHtml(player.ign)}">${escapeHtml(player.ign)}</h3>
            <span class="player-slot-id-sub">ID #${escapeHtml(player.player_id)}</span>
          </div>
        </article>
      `);
    } else {
      slotsHtml.push(`
        <a href="${enrollUrl}" class="player-slot-empty" aria-label="Enroll player into slot ${slotNum}">
          <span class="hud-bg" aria-hidden="true"></span>
          <span class="hud-frame" aria-hidden="true"></span>
          <span class="player-slot-num">SLOT ${slotNum}</span>
          <span class="empty-slot-plus" aria-hidden="true">+</span>
          <span class="empty-slot-label">+ Enroll Player</span>
        </a>
      `);
    }
  }

  rosterLineupGrid.innerHTML = slotsHtml.join("");
}

function renderRecentMatches() {
  if (teamMatches.length === 0) {
    renderEmptyState(teamMatchesTbody, {
      title: "No Matches Recorded",
      description: "Schedule fixtures for this squad in the Matches module to see results here.",
      colSpan: 4,
    });
    return;
  }

  const teamMap = new Map(allTeams.map((t) => [t.team_id, t]));
  const sorted = [...teamMatches].reverse();

  teamMatchesTbody.innerHTML = sorted
    .map((m) => {
      const opponentId = m.team1_id === currentTeam.team_id ? m.team2_id : m.team1_id;
      const opponent = teamMap.get(opponentId);
      const opponentHtml = opponent
        ? `<a href="team.html?id=${encodeURIComponent(opponent.team_id)}" style="font-weight: 700;">${escapeHtml(
          opponent.team_name
        )}</a> <span class="mono" style="color: var(--text-muted);">(#${escapeHtml(opponent.team_id)})</span>`
        : `<span class="mono">Team #${escapeHtml(opponentId)}</span>`;

      const isCompleted = m.winner_id !== null && m.winner_id !== undefined;
      const isWin = isCompleted && m.winner_id === currentTeam.team_id;
      const isTeam1 = m.team1_id === currentTeam.team_id;
      const rawMyScore = isTeam1 ? m.team1_score : m.team2_score;
      const rawOppScore = isTeam1 ? m.team2_score : m.team1_score;
      const hasScore =
        Number.isFinite(Number(rawMyScore)) && Number.isFinite(Number(rawOppScore));

      const scoreStatus = isCompleted
        ? hasScore
          ? `${Number(rawMyScore)} - ${Number(rawOppScore)}`
          : "FINAL"
        : "SCHEDULED";
      const wlBadge = !isCompleted
        ? `<span class="badge badge-tbd">TBD</span>`
        : isWin
          ? `<span class="badge badge-success">W</span>`
          : `<span class="badge badge-loss">L</span>`;

      return `
        <tr>
          <td>${opponentHtml}</td>
          <td class="mono" style="color: ${isCompleted && hasScore ? "#eef2ff" : "var(--text-secondary)"}; font-weight: ${isCompleted && hasScore ? "700" : "400"};">${escapeHtml(scoreStatus)}</td>
          <td>${wlBadge}</td>
          <td class="mono">${escapeHtml(m.match_date)}</td>
        </tr>
      `;
    })
    .join("");
}

// ============================================================================
// Actions: Enroll Guard, Edit Team, Delete Team, Player Slot Actions
// ============================================================================

topEnrollLink.addEventListener("click", (event) => {
  if (currentTeam && teamPlayers.length >= MAX_PLAYERS_PER_TEAM) {
    event.preventDefault();
    showToast(
      `Roster full: '${currentTeam.team_name}' already has ${MAX_PLAYERS_PER_TEAM}/${MAX_PLAYERS_PER_TEAM} active players.`,
      "error"
    );
  }
});

topEditTeamBtn.addEventListener("click", () => {
  if (currentTeam) openEditTeamModal(currentTeam);
});

panelEditTeamBtn.addEventListener("click", () => {
  if (currentTeam) openEditTeamModal(currentTeam);
});

panelDeleteTeamBtn.addEventListener("click", async () => {
  if (!currentTeam) return;

  const confirmed = await confirmDelete({
    title: "Delete Team",
    message: `Are you sure you want to delete '${currentTeam.team_name}' (Team ID #${currentTeam.team_id})? This cannot be undone.`,
    confirmLabel: "Delete Team",
  });
  if (!confirmed) return;

  try {
    await deleteTeam(currentTeam.team_id);
    showToast(`Team #${currentTeam.team_id} deleted. Returning to Teams...`, "success");
    window.location.href = "teams.html";
  } catch (err) {
    showToast(err.message || "Unable to delete team.", "error");
  }
});

rosterLineupGrid.addEventListener("click", async (event) => {
  const btn = event.target.closest("button[data-player-action]");
  if (btn) {
    event.stopPropagation();
    const action = btn.dataset.playerAction;
    const playerId = Number(btn.dataset.playerId);
    const player = teamPlayers.find((p) => p.player_id === playerId);
    if (!player) return;

    if (action === "transfer") {
      openTransferModal(player);
    } else if (action === "remove") {
      const confirmed = await confirmDelete({
        title: "Remove Player",
        message: `Remove '${player.ign}' (Player ID #${player.player_id}) from the roster?`,
        confirmLabel: "Remove Player",
      });
      if (!confirmed) return;

      try {
        await deletePlayer(player.player_id);
        showToast(`Player '${player.ign}' removed from roster.`, "success");
        await loadTeamProfile();
      } catch (err) {
        showToast(err.message || "Unable to remove player.", "error");
      }
    }
    return;
  }

  const card = event.target.closest(".player-slot-card[data-player-id]");
  if (card) {
    window.location.href = `players.html?playerId=${encodeURIComponent(card.dataset.playerId)}`;
  }
});

rosterLineupGrid.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const card = event.target.closest(".player-slot-card[data-player-id]");
  if (!card || event.target.closest("button, a")) return;
  event.preventDefault();
  window.location.href = `players.html?playerId=${encodeURIComponent(card.dataset.playerId)}`;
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
      <form id="profile-edit-team-form" class="form-stack" novalidate>
        <div class="form-group">
          <label>Team ID</label>
          <input type="text" class="form-control" value="#${escapeHtml(team.team_id)}" disabled />
        </div>
        <div class="form-group">
          <label for="profile_team_name">Team Name</label>
          <input
            type="text"
            id="profile_team_name"
            name="team_name"
            class="form-control"
            maxlength="50"
            value="${escapeHtml(team.team_name)}"
            required
          />
        </div>
        <div class="form-group">
          <label for="profile_team_region">Region</label>
          <select id="profile_team_region" name="region" class="form-control" required>
            ${customRegionSelected}
            ${regionOptionsHtml}
          </select>
        </div>
        <div class="form-group">
          <label for="profile_coach_name">Coach Name</label>
          <input
            type="text"
            id="profile_coach_name"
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
      const form = dialog.querySelector("#profile-edit-team-form");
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
          showToast(`Team '${teamName}' updated.`, "success");
          await loadTeamProfile();
        } catch (err) {
          showToast(err.message || "Failed to update team.", "error");
        }
      });
    },
  });
}

function openTransferModal(player) {
  const counts = new Map();
  for (const p of allPlayers) {
    counts.set(p.team_id, (counts.get(p.team_id) || 0) + 1);
  }

  const otherTeams = allTeams.filter((t) => t.team_id !== player.team_id);
  if (otherTeams.length === 0) {
    showToast("Register another team before transferring this player.", "error");
    return;
  }

  const teamOptionsHtml = otherTeams
    .map((t) => {
      const c = counts.get(t.team_id) || 0;
      const fullTag = c >= MAX_PLAYERS_PER_TEAM ? " • FULL" : "";
      return `<option value="${escapeHtml(t.team_id)}">${escapeHtml(t.team_name)} (#${escapeHtml(
        t.team_id
      )} • ${c}/${MAX_PLAYERS_PER_TEAM}${fullTag})</option>`;
    })
    .join("");

  openModal({
    title: `Transfer Player — ${player.ign}`,
    bodyHtml: `
      <form id="profile-transfer-form" class="form-stack" novalidate>
        <div class="form-group">
          <label>Current Squad</label>
          <input type="text" class="form-control" value="${escapeHtml(currentTeam.team_name)} (#${escapeHtml(
      currentTeam.team_id
    )})" disabled />
        </div>
        <div class="form-group">
          <label for="profile_transfer_team">Destination Team</label>
          <select id="profile_transfer_team" name="team_id" class="form-control" required>
            <option value="">Select destination team...</option>
            ${teamOptionsHtml}
          </select>
          <span class="form-hint">Teams at ${MAX_PLAYERS_PER_TEAM}/${MAX_PLAYERS_PER_TEAM} cannot accept transfers.</span>
        </div>
        <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px;">
          <button type="button" class="btn btn-secondary" data-modal-close><span>Cancel</span></button>
          <button type="submit" class="btn btn-primary"><span>Confirm Transfer</span></button>
        </div>
      </form>
    `,
    onOpen: (dialog, close) => {
      const form = dialog.querySelector("#profile-transfer-form");
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const destId = Number(form.elements.team_id.value);
        if (!Number.isInteger(destId) || destId <= 0) {
          showToast("Please select a destination team.", "error");
          return;
        }
        const destCount = counts.get(destId) || 0;
        if (destCount >= MAX_PLAYERS_PER_TEAM) {
          const destTeam = allTeams.find((t) => t.team_id === destId);
          showToast(
            `Transfer blocked: '${destTeam ? destTeam.team_name : `Team #${destId}`}' already has ${MAX_PLAYERS_PER_TEAM}/${MAX_PLAYERS_PER_TEAM} active players.`,
            "error"
          );
          return;
        }

        try {
          await updatePlayer(player.player_id, { real_name: player.real_name, team_id: destId });
          close();
          showToast(`Transferred ${player.ign} to Team #${destId}.`, "success");
          await loadTeamProfile();
        } catch (err) {
          showToast(err.message || "Failed to transfer player.", "error");
        }
      });
    },
  });
}

loadTeamProfile();
