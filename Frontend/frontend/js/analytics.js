import {
  getLeaderboardReport,
  getTeams,
} from "./api.js?v=20261222a";
import {
  animateCounter,
  escapeHtml,
  getTeamBrandTheme,
  getTeamEmblemSvg,
  getTeamMonogram,
  initChrome,
  renderEmptyState,
  showToast,
} from "./ui.js?v=20261216j";

initChrome("analytics");

const refreshReportsBtn = document.getElementById("refresh-reports-btn");

const perfChartBars = document.getElementById("perf-chart-bars");
const perfChartAxis = document.getElementById("perf-chart-axis");
const perfAxisTicks = document.getElementById("perf-axis-ticks");

const leaderboardThead = document.getElementById("leaderboard-thead");
const leaderboardTbody = document.getElementById("report-leaderboard-tbody");

let cachedLeaderboard = [];

let tableSortMetric = "perf";
let tableSortDir = "desc";

const BAR_PALETTE = [
  {
    color: "#E03A52",
    tip: "#F2798B",
    glow: "rgba(224, 58, 82, 0.34)",
    fill: "linear-gradient(90deg, #6E182A 0%, #B82940 58%, #D9485F 100%)",
    num: "#EB7285",
    badgeBg: "rgba(224, 58, 82, 0.16)",
    badgeBorder: "rgba(224, 58, 82, 0.56)",
  },
  {
    color: "#8A65D9",
    tip: "#B9A0F2",
    glow: "rgba(138, 101, 217, 0.34)",
    fill: "linear-gradient(90deg, #3D2470 0%, #6D48B8 58%, #8F6CE0 100%)",
    num: "#B19AF0",
    badgeBg: "rgba(138, 101, 217, 0.16)",
    badgeBorder: "rgba(138, 101, 217, 0.56)",
  },
  {
    color: "#D99B38",
    tip: "#F0BE69",
    glow: "rgba(217, 155, 56, 0.34)",
    fill: "linear-gradient(90deg, #6B4412 0%, #BA7A1C 58%, #D99B38 100%)",
    num: "#E6B357",
    badgeBg: "rgba(217, 155, 56, 0.16)",
    badgeBorder: "rgba(217, 155, 56, 0.56)",
  },
  {
    color: "#229E76",
    tip: "#5EC9A6",
    glow: "rgba(34, 158, 118, 0.34)",
    fill: "linear-gradient(90deg, #0D4B38 0%, #1C8866 58%, #34AC86 100%)",
    num: "#59C7A3",
    badgeBg: "rgba(34, 158, 118, 0.16)",
    badgeBorder: "rgba(34, 158, 118, 0.56)",
  },
  {
    color: "#3994C7",
    tip: "#6EBDE6",
    glow: "rgba(57, 148, 199, 0.34)",
    fill: "linear-gradient(90deg, #104260 0%, #2478A8 58%, #419ED1 100%)",
    num: "#6BBCE6",
    badgeBg: "rgba(57, 148, 199, 0.16)",
    badgeBorder: "rgba(57, 148, 199, 0.56)",
  },
];

function computePerfScore(row) {
  const kills = Number(row.total_kills) || 0;
  const assists = Number(row.total_assists) || 0;
  const matches = Number(row.matches_played) || 0;
  return Number((kills * 4.5 + assists * 2 + matches * 10).toFixed(1));
}

function getSortedLeaderboardRows() {
  const factor = tableSortDir === "asc" ? 1 : -1;
  return [...cachedLeaderboard].sort((a, b) => {
    if (tableSortMetric === "ign") {
      return factor * String(a.ign).localeCompare(String(b.ign));
    }
    if (tableSortMetric === "team_name") {
      return factor * String(a.team_name).localeCompare(String(b.team_name));
    }
    if (tableSortMetric === "player_id") {
      return factor * (Number(a.player_id) - Number(b.player_id));
    }
    if (tableSortMetric === "rank") {
      return factor * ((Number(a.rank) || 0) - (Number(b.rank) || 0));
    }
    if (tableSortMetric === "kills") {
      return factor * ((Number(a.total_kills) || 0) - (Number(b.total_kills) || 0));
    }
    if (tableSortMetric === "assists") {
      return factor * ((Number(a.total_assists) || 0) - (Number(b.total_assists) || 0));
    }
    if (tableSortMetric === "aces") {
      return factor * ((Number(a.total_aces) || 0) - (Number(b.total_aces) || 0));
    }
    if (tableSortMetric === "matches") {
      return factor * ((Number(a.matches_played) || 0) - (Number(b.matches_played) || 0));
    }
    return factor * (computePerfScore(a) - computePerfScore(b));
  });
}

function syncSortUi() {
  const labels = {
    rank: "RK",
    player_id: "Player ID",
    ign: "Player",
    team_name: "Team",
    matches: "Matches",
    kills: "Total Kills",
    assists: "Total Assists",
    aces: "Aces",
    perf: "Perf",
  };
  const arrow = tableSortDir === "desc" ? " \u25BC" : " \u25B2";
  leaderboardThead.querySelectorAll("th[data-col-sort]").forEach((th) => {
    const key = th.dataset.colSort;
    const isActive = key === tableSortMetric;
    th.classList.toggle("active", isActive);
    th.textContent = isActive ? `${labels[key]}${arrow}` : labels[key];
  });
}

leaderboardThead.addEventListener("click", (event) => {
  const th = event.target.closest("th[data-col-sort]");
  if (!th) return;
  const key = th.dataset.colSort;
  if (tableSortMetric === key) {
    tableSortDir = tableSortDir === "desc" ? "asc" : "desc";
  } else {
    tableSortMetric = key;
    tableSortDir = key === "ign" || key === "team_name" || key === "player_id" || key === "rank" ? "asc" : "desc";
  }
  syncSortUi();
  renderLeaderboardReport();
});

async function loadAllAnalytics() {
  try {
    const [, leaderboardRows] = await Promise.all([
      getTeams().catch(() => []),
      getLeaderboardReport(),
    ]);
    cachedLeaderboard = (leaderboardRows || []).map((r, idx) => ({ ...r, rank: r.rank || idx + 1 }));

    syncSortUi();
    renderPerformanceChart();
    renderLeaderboardReport();
  } catch (err) {
    showToast(err.message || "Failed to load analytics and reports.", "error");
  }
}

function renderPerformanceChart() {
  if (!cachedLeaderboard || cachedLeaderboard.length === 0) {
    perfChartAxis.style.display = "none";
    renderEmptyState(perfChartBars, {
      title: "No Performance Telemetry Yet",
      description: "Click + Log Match Stats to record kills and assists for competitors.",
    });
    return;
  }

  const visible = [...cachedLeaderboard]
    .sort((a, b) => computePerfScore(b) - computePerfScore(a))
    .slice(0, 5);
  const scored = visible.map((r) => ({
    ign: r.ign,
    val: computePerfScore(r),
  }));

  const rawMax = Math.max(...scored.map((s) => s.val), 10);
  const stepBase = rawMax <= 15 ? 5 : rawMax <= 60 ? 20 : 50;
  const axisMax = Math.ceil(rawMax / stepBase) * stepBase;

  perfChartBars.innerHTML = scored
    .map((item, idx) => {
      const tone = BAR_PALETTE[idx % BAR_PALETTE.length];
      const pct = Math.min(100, Math.max(4, Math.round((item.val / axisMax) * 100)));
      return `
        <div class="perf-bar-row ${idx === 0 ? "is-leader" : ""}" style="--bar-color:${tone.color}; --bar-tip:${tone.tip}; --bar-glow:${tone.glow};">
          <div class="perf-player-col">
            <span class="perf-rank-pill" style="color:${tone.num}; background:${tone.badgeBg}; border-color:${tone.badgeBorder}; box-shadow: 0 0 10px ${tone.glow};">
              #${idx + 1}
            </span>
            <span class="perf-player-label" title="${escapeHtml(item.ign)}">${escapeHtml(item.ign)}</span>
          </div>
          <div class="perf-track">
            <div
              class="perf-fill"
              style="width:0%; background:${tone.fill};"
              data-target-width="${pct}%"
            ></div>
          </div>
          <span
            class="perf-score-num"
            data-target-val="${item.val.toFixed(1)}"
            data-decimals="1"
            style="color:${tone.num}; text-shadow: 0 0 10px ${tone.glow};"
          >
            0
          </span>
        </div>
      `;
    })
    .join("");

  requestAnimationFrame(() => {
    perfChartBars.querySelectorAll(".perf-fill[data-target-width]").forEach((bar) => {
      bar.style.width = bar.dataset.targetWidth;
    });
    perfChartBars.querySelectorAll(".perf-score-num[data-target-val]").forEach((numEl) => {
      animateCounter(numEl, Number(numEl.dataset.targetVal), {
        duration: 600,
        decimals: Number(numEl.dataset.decimals) || 0,
      });
    });
  });

  const step = Math.round(axisMax / 3);
  perfAxisTicks.innerHTML = `
    <span>0</span>
    <span>${step}</span>
    <span>${step * 2}</span>
    <span>${axisMax}</span>
  `;
  perfChartAxis.style.display = "grid";
}

function renderLeaderboardReport() {
  const rows = getSortedLeaderboardRows();
  if (!rows || rows.length === 0) {
    renderEmptyState(leaderboardTbody, {
      title: "No Leaderboard Data Available",
      description: "Career totals will appear once post-match player stats have been logged.",
      colSpan: 9,
    });
    return;
  }

  leaderboardTbody.innerHTML = rows
    .map((r, index) => {
      const isTop5 = index < BAR_PALETTE.length;
      const tone = isTop5
        ? BAR_PALETTE[index]
        : {
          num: "#b8c4de",
          glow: "rgba(139, 92, 246, 0.24)",
          badgeBg: "rgba(255, 255, 255, 0.04)",
          badgeBorder: "rgba(255, 255, 255, 0.14)",
        };
      const perfPillTone = isTop5
        ? tone
        : {
          num: "#a7b4d4",
          glow: "rgba(139, 92, 246, 0.22)",
          badgeBg: "rgba(139, 92, 246, 0.12)",
          badgeBorder: "rgba(139, 92, 246, 0.36)",
        };
      const perf = computePerfScore(r).toFixed(1);
      const acesCount = Number(r.total_aces) || 0;
      const teamName = String(r.team_name || "FREE AGENT");
      const teamCode = getTeamMonogram(teamName);
      const teamTheme = getTeamBrandTheme(teamName, teamCode, index);
      const teamEmblem = getTeamEmblemSvg(teamName, teamCode, index);

      return `
        <tr>
          <td>
            <span
              class="rank-skew-badge ${isTop5 ? "is-top-rank" : ""}"
              style="background:${tone.badgeBg}; border:1px solid ${tone.badgeBorder}; color:${isTop5 ? tone.num : "#9aa6c2"}; ${isTop5 ? `box-shadow: 0 0 10px ${tone.glow};` : ""}"
            >
              <span>${index + 1}</span>
            </span>
          </td>
          <td class="mono" style="color:#8c98b8;">#${escapeHtml(r.player_id)}</td>
          <td><strong class="table-player-ign">${escapeHtml(r.ign)}</strong></td>
          <td>
            <span class="lb-team-cell">
              <span class="lb-team-icon" style="color:${teamTheme.logo}; --emblem-glow:${teamTheme.glow};" aria-hidden="true">${teamEmblem}</span>
              <span class="mono" style="color:#d4dcf0; font-weight:700;">${escapeHtml(teamName)}</span>
            </span>
          </td>
          <td class="mono" style="color:#c4cee6;">${escapeHtml(r.matches_played)}</td>
          <td class="mono lb-kills-cell"><strong>${escapeHtml(r.total_kills)}</strong></td>
          <td class="mono" style="color:#c4cee6;">${escapeHtml(r.total_assists)}</td>
          <td class="mono">
            <span class="lb-aces-badge ${acesCount > 0 ? "has-aces" : ""}">${acesCount}</span>
          </td>
          <td>
            <span
              class="lb-perf-pill"
              style="color:${perfPillTone.num}; background:${perfPillTone.badgeBg}; border-color:${perfPillTone.badgeBorder}; box-shadow: 0 0 12px ${perfPillTone.glow};"
            >
              ${perf}
            </span>
          </td>
        </tr>
      `;
    })
    .join("");
}

refreshReportsBtn.addEventListener("click", loadAllAnalytics);
syncSortUi();
loadAllAnalytics();
