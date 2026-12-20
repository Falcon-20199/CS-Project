import { API_BASE, USE_MOCK_DATA, subscribeLoading } from "./api.js?v=20261214k";

/**
 * Escape HTML special characters before interpolating data into templates.
 */
export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Initialize global chrome: live interactive background, topbar active link,
 * mobile nav drawer, data-mode pill, toast container, modal container, and loading indicator.
 */
export function initChrome(activePage) {
  ensureFeedbackContainers();
  setupModePill();
  setupActiveNav(activePage);
  setupMobileTopNav();
  init3DTiltCards();
  initCustomCursor();
  subscribeLoading((isLoading) => {
    const loader = document.getElementById("global-loading");
    if (loader) {
      loader.classList.toggle("active", isLoading);
    }
  });
}

/**
 * Interactive 3D perspective tilt + specular light tracking for tactical cards.
 * Uses event delegation on pointermove/pointerleave so dynamically rendered cards
 * automatically receive smooth 3D depth without leaking listeners.
 */
export function init3DTiltCards() {
  if (window.__ems3dTiltInit) return;
  window.__ems3dTiltInit = true;

  const SELECTOR = "[data-tilt-3d], .kpi-card, .team-flip-card:not(.is-flipped), .spotlight-card:not(.is-flipping), .match-arena-banner, .hero-banner-3d, .player-slot-card, .quick-link-card";
  let activeCard = null;

  document.addEventListener("pointermove", (e) => {
    if (!(e.target instanceof Element)) return;
    const card = e.target.closest(SELECTOR);
    if (activeCard && activeCard !== card) {
      resetTilt(activeCard);
      activeCard = null;
    }
    if (!card) return;

    activeCard = card;
    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const maxDeg = Number(card.dataset.tiltMax) || 6;
    const rx = (0.5 - py) * maxDeg * 2;
    const ry = (px - 0.5) * maxDeg * 2;

    card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    card.style.setProperty("--tilt-x", (px - 0.5).toFixed(4));
    card.style.setProperty("--tilt-y", (py - 0.5).toFixed(4));
    card.style.setProperty("--holo-angle", `${Math.round(px * 180 + py * 90)}deg`);
    card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
    card.classList.add("is-tilting");
  });

  document.addEventListener("pointerout", (e) => {
    if (!activeCard) return;
    const next = e.relatedTarget;
    if (!next || !(next instanceof Element) || !activeCard.contains(next)) {
      resetTilt(activeCard);
      activeCard = null;
    }
  });

  document.addEventListener("pointerleave", () => {
    if (activeCard) {
      resetTilt(activeCard);
      activeCard = null;
    }
  });

  window.addEventListener("blur", () => {
    if (activeCard) {
      resetTilt(activeCard);
      activeCard = null;
    }
  });
}

/**
 * Smoothly animate a numeric stat counter from its previous value to a new target.
 */
export function animateCounter(el, targetValue, { duration = 700, decimals = 0, suffix = "" } = {}) {
  if (!el) return;
  const target = Number(targetValue);
  if (!Number.isFinite(target)) {
    el.textContent = String(targetValue ?? "0");
    return;
  }

  const reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion || duration <= 0) {
    el.textContent = `${target.toFixed(decimals)}${suffix}`;
    el.dataset.counterValue = String(target);
    return;
  }

  const startValue = Number(el.dataset.counterValue);
  const from = Number.isFinite(startValue) ? startValue : 0;
  el.dataset.counterValue = String(target);

  if (el.__counterRaf) {
    cancelAnimationFrame(el.__counterRaf);
  }

  const startTime = performance.now();
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  function frame(now) {
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = easeOutCubic(progress);
    const current = from + (target - from) * eased;
    el.textContent = `${current.toFixed(decimals)}${suffix}`;
    if (progress < 1) {
      el.__counterRaf = requestAnimationFrame(frame);
    } else {
      el.textContent = `${target.toFixed(decimals)}${suffix}`;
      el.__counterRaf = null;
    }
  }

  el.__counterRaf = requestAnimationFrame(frame);
}

function resetTilt(card) {
  card.style.removeProperty("--rx");
  card.style.removeProperty("--ry");
  card.style.removeProperty("--tilt-x");
  card.style.removeProperty("--tilt-y");
  card.classList.remove("is-tilting");
}

/**
 * Animated SVG Tactical Crosshair Reticle (clean vector geometry, zero stray artifacts).
 */
export function createCrosshairSvg(size = 112, accent = "#ffffff") {
  return `
    <svg class="tactical-crosshair-svg" width="${size}" height="${size}" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <defs>
        <filter id="crosshairGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <circle cx="60" cy="60" r="50" stroke="${accent}" stroke-opacity="0.24" stroke-width="1" stroke-dasharray="6 6" class="reticle-spin-slow" />
      <circle cx="60" cy="60" r="42" stroke="${accent}" stroke-opacity="0.88" stroke-width="1.6" filter="url(#crosshairGlow)" />
      <circle cx="60" cy="60" r="24" stroke="${accent}" stroke-opacity="0.6" stroke-width="1.2" class="reticle-spin-rev" stroke-dasharray="14 6" />
      <line x1="60" y1="4" x2="60" y2="30" stroke="${accent}" stroke-width="1.8" stroke-linecap="round" />
      <line x1="60" y1="90" x2="60" y2="116" stroke="${accent}" stroke-width="1.8" stroke-linecap="round" />
      <line x1="4" y1="60" x2="30" y2="60" stroke="${accent}" stroke-width="1.8" stroke-linecap="round" />
      <line x1="90" y1="60" x2="116" y2="60" stroke="${accent}" stroke-width="1.8" stroke-linecap="round" />
      <circle cx="60" cy="60" r="3.5" fill="${accent}" filter="url(#crosshairGlow)" class="reticle-pulse" />
    </svg>
  `;
}

/**
 * Role accent palette matching the tactical UI mockups (Red, Green, Purple, Amber).
 */
export function getRoleTone(role, index = 0) {
  const key = String(role || "").trim().toLowerCase();
  if (key.includes("duelist")) return { hex: "#b84d5d", soft: "rgba(184, 77, 93, 0.14)", name: "red" };
  if (key.includes("sentinel")) return { hex: "#38946d", soft: "rgba(56, 148, 109, 0.14)", name: "green" };
  if (key.includes("controller") || key.includes("igl")) return { hex: "#8463b8", soft: "rgba(132, 99, 184, 0.15)", name: "purple" };
  if (key.includes("initiator") || key.includes("flex")) return { hex: "#b58c44", soft: "rgba(181, 140, 68, 0.14)", name: "amber" };
  const cycle = [
    { hex: "#b84d5d", soft: "rgba(184, 77, 93, 0.14)", name: "red" },
    { hex: "#38946d", soft: "rgba(56, 148, 109, 0.14)", name: "green" },
    { hex: "#8463b8", soft: "rgba(132, 99, 184, 0.15)", name: "purple" },
    { hex: "#b58c44", soft: "rgba(181, 140, 68, 0.14)", name: "amber" },
  ];
  return cycle[index % cycle.length];
}

function ensureFeedbackContainers() {
  if (!document.getElementById("toast-container")) {
    const toastRoot = document.createElement("div");
    toastRoot.id = "toast-container";
    toastRoot.className = "toast-container";
    toastRoot.setAttribute("aria-live", "polite");
    document.body.appendChild(toastRoot);
  }

  if (!document.getElementById("modal-backdrop")) {
    const backdrop = document.createElement("div");
    backdrop.id = "modal-backdrop";
    backdrop.className = "modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    document.body.appendChild(backdrop);
  }

  if (!document.getElementById("global-loading")) {
    const loader = document.createElement("div");
    loader.id = "global-loading";
    loader.className = "loading-overlay";
    loader.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>Syncing with API...</span>`;
    document.body.appendChild(loader);
  }
}

function setupModePill() {
  const pill = document.getElementById("data-mode-pill");
  if (!pill) return;

  if (USE_MOCK_DATA) {
    pill.innerHTML = `<span class="mode-dot"></span><span>Mock Store</span>`;
    pill.title = "USE_MOCK_DATA = true (localStorage)";
  } else {
    pill.innerHTML = `<span class="mode-dot live"></span><span>Live Flask API</span>`;
    pill.title = `Connected to ${API_BASE}`;
  }
}

function setupActiveNav(activePage) {
  const links = document.querySelectorAll(".topbar-nav .nav-link[data-page]");
  links.forEach((link) => {
    const isMatch = link.dataset.page === activePage;
    link.classList.toggle("active", isMatch);
    if (isMatch) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function setupMobileTopNav() {
  const menuBtn = document.getElementById("mobile-menu-btn");
  const nav = document.getElementById("topbar-nav");
  if (!menuBtn || !nav) return;

  menuBtn.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(isOpen));
  });

  document.addEventListener("click", (event) => {
    if (!nav.classList.contains("open")) return;
    if (event.target.closest("#topbar-nav") || event.target.closest("#mobile-menu-btn")) return;
    nav.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
  });
}

/**
 * Show a dismissible toast banner with [SUCCESS] or [ERROR] prefix.
 */
export function showToast(message, type = "success", durationMs = 4200) {
  ensureFeedbackContainers();
  const container = document.getElementById("toast-container");

  const toast = document.createElement("div");
  const isError = type === "error";
  toast.className = `toast ${isError ? "toast-error" : "toast-success"}`;

  const tag = isError ? "[ERROR]" : "[SUCCESS]";
  toast.innerHTML = `
    <span class="toast-tag">${tag}</span>
    <span class="toast-msg">${escapeHtml(message)}</span>
    <button type="button" class="toast-close" aria-label="Dismiss notification">&times;</button>
  `;

  const remove = () => {
    toast.remove();
  };

  toast.querySelector(".toast-close").addEventListener("click", remove);
  container.appendChild(toast);

  if (durationMs > 0) {
    setTimeout(remove, durationMs);
  }
}

/**
 * Render an empty-state placeholder row/block when a table has 0 rows.
 */
export function renderEmptyState(container, { title, description, colSpan = null }) {
  const content = `
    <div class="empty-state">
      <div class="empty-state-icon" aria-hidden="true"><span>&#9671;</span></div>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(description)}</p>
    </div>
  `;

  if (colSpan !== null) {
    container.innerHTML = `<tr><td colspan="${Number(colSpan)}">${content}</td></tr>`;
  } else {
    container.innerHTML = content;
  }
}

/**
 * Open a modal dialog with arbitrary body HTML and return a handle to close it.
 */
export function openModal({ title, bodyHtml, footerHtml = "", onOpen, dialogClass = "" }) {
  ensureFeedbackContainers();
  const backdrop = document.getElementById("modal-backdrop");

  backdrop.innerHTML = `
    <div class="modal-dialog glass-panel modal-3d-flip ${dialogClass}">
      <div class="modal-header">
        <h2 class="modal-title">${escapeHtml(title)}</h2>
        <button type="button" class="modal-close" data-modal-close aria-label="Close modal">&times;</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ""}
    </div>
  `;

  const close = () => {
    backdrop.classList.remove("open");
    backdrop.innerHTML = "";
    document.removeEventListener("keydown", onKeyDown);
  };

  const onKeyDown = (event) => {
    if (event.key === "Escape") close();
  };

  backdrop.addEventListener(
    "click",
    (event) => {
      if (event.target === backdrop || event.target.closest("[data-modal-close]")) {
        close();
      }
    },
    { once: false }
  );

  document.addEventListener("keydown", onKeyDown);
  backdrop.classList.add("open");

  if (typeof onOpen === "function") {
    onOpen(backdrop.querySelector(".modal-dialog"), close);
  }

  return close;
}

/**
 * Display a confirmation modal before destructive DELETE actions.
 */
export function confirmDelete({ title = "Confirm Deletion", message, confirmLabel = "Delete" }) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value, closeFn) => {
      if (settled) return;
      settled = true;
      closeFn();
      resolve(value);
    };

    openModal({
      title,
      bodyHtml: `<p style="margin: 0; color: var(--text-secondary);">${escapeHtml(message)}</p>`,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-confirm-cancel>Cancel</button>
        <button type="button" class="btn btn-danger" data-confirm-ok>${escapeHtml(confirmLabel)}</button>
      `,
      onOpen: (dialog, close) => {
        dialog.querySelector("[data-confirm-cancel]").addEventListener("click", () => finish(false, close));
        dialog.querySelector("[data-confirm-ok]").addEventListener("click", () => finish(true, close));
        dialog.querySelector("[data-modal-close]").addEventListener("click", () => finish(false, close));
      },
    });
  });
}

export const PRIMARY_REGIONS = ["NA", "EU", "ASIA", "APAC", "KR"];

/**
 * Initialize custom crosshair cursor using native browser cursor.
 * Shows crosshair everywhere except text inputs/selects (shows I-beam there).
 */
function initCustomCursor() {
  const crosshairSvg = `
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="6" stroke="#b84d5d" stroke-width="1.5" fill="none"/>
      <line x1="12" y1="2" x2="12" y2="5" stroke="#b84d5d" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="12" y1="19" x2="12" y2="22" stroke="#b84d5d" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="2" y1="12" x2="5" y2="12" stroke="#b84d5d" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="19" y1="12" x2="22" y2="12" stroke="#b84d5d" stroke-width="1.5" stroke-linecap="round"/>
    </svg>
  `;
  const crosshairDataUrl = `data:image/svg+xml;base64,${btoa(crosshairSvg)}`;

  function checkTextInput(target) {
    if (!target) return false;
    const tag = target.tagName?.toLowerCase();
    const type = (target.type || '').toLowerCase();
    return tag === 'textarea' ||
      tag === 'select' ||
      (tag === 'input' && ['text', 'search', 'url', 'tel', 'email', 'password', 'number', 'date'].includes(type)) ||
      target.isContentEditable;
  }

  let lastCursorMode = '';
  function updateCursor(e) {
    const target = e.target instanceof Element ? e.target : null;
    const overTextInput = checkTextInput(target) || Boolean(target && target.closest('input, textarea, select, [contenteditable="true"]'));
    const nextMode = overTextInput ? 'text' : 'crosshair';
    if (nextMode === lastCursorMode) return;
    lastCursorMode = nextMode;

    if (overTextInput) {
      document.body.style.cursor = 'text';
    } else {
      document.body.style.cursor = `url("${crosshairDataUrl}") 12 12, crosshair`;
    }
  }

  document.addEventListener("pointermove", updateCursor, { passive: true });
  document.addEventListener("pointerenter", updateCursor, { passive: true });
  document.addEventListener("pointerleave", () => {
    document.body.style.cursor = `url("${crosshairDataUrl}") 12 12, crosshair`;
  }, { passive: true });

  document.body.style.cursor = `url("${crosshairDataUrl}") 12 12, crosshair`;
}

/**
 * Initialize KPI count-up animations on viewport entry using IntersectionObserver.
 */
function initKPICountUp() {
  const kpiValues = document.querySelectorAll(".kpi-value");

  if (kpiValues.length === 0) return;

  const kpiFinalValues = {};
  kpiValues.forEach((el) => {
    const text = el.textContent.trim();
    // Extract numeric value from text like "156" or "0" — store what's currently there
    // Count-up will animate from 0 to the value stored in data-kpi-final attribute
    // or we use the text content as the target
    const finalValue = el.dataset.kpiFinal !== undefined
      ? Number(el.dataset.kpiFinal)
      : null;
    kpiFinalValues[el.id] = finalValue;
  });

  // For kpis without explicit final values, use their current text content
  const observed = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const kpiEl = entry.target;
          const finalValue = kpiFinalValues[kpiEl.id];
          if (finalValue !== null && finalValue !== undefined) {
            animateCountUp(kpiEl, finalValue);
          } else {
            // Parse from text content
            const parsed = parseInt(kpiEl.textContent.replace(/[^\d]/g, ""), 10) || 0;
            animateCountUp(kpiEl, parsed);
          }
          observed.unobserve(kpiEl);
        }
      });
    },
    {
      rootMargin: "200px 0px",
    }
  );

  kpiValues.forEach((el) => observed.observe(el));
}

function animateCountUp(el, target) {
  const duration = 1500;
  const start = performance.now() - duration; // start animation from beginning

  function updateCount(currentTime) {
    const elapsed = currentTime - start;
    const progress = Math.min(elapsed / duration, 1);
    // Easing: ease-out-quart
    const ease = 1 - Math.pow(1 - progress, 4);
    const current = Math.round(target * ease);
    el.textContent = current.toLocaleString();

    if (progress < 1) {
      requestAnimationFrame(updateCount);
    }
  }

  requestAnimationFrame(updateCount);
}
export const REGION_OPTIONS = ["NA", "EU", "ASIA", "APAC", "KR", "EMEA", "LATAM", "CN"];
export const ROLE_OPTIONS = ["Duelist", "Controller", "IGL", "Sentinel", "Initiator", "Flex"];

const REGION_PALETTE = {
  NA: { tone: "crimson", hex: "#b84d5d", soft: "rgba(184, 77, 93, 0.14)", border: "rgba(184, 77, 93, 0.36)" },
  EU: { tone: "violet", hex: "#8463b8", soft: "rgba(132, 99, 184, 0.14)", border: "rgba(132, 99, 184, 0.36)" },
  EMEA: { tone: "violet", hex: "#8463b8", soft: "rgba(132, 99, 184, 0.14)", border: "rgba(132, 99, 184, 0.36)" },
  ASIA: { tone: "amber", hex: "#b58c44", soft: "rgba(181, 140, 68, 0.14)", border: "rgba(181, 140, 68, 0.36)" },
  APAC: { tone: "amber", hex: "#b58c44", soft: "rgba(181, 140, 68, 0.14)", border: "rgba(181, 140, 68, 0.36)" },
  KR: { tone: "amber", hex: "#b58c44", soft: "rgba(181, 140, 68, 0.14)", border: "rgba(181, 140, 68, 0.36)" },
  LATAM: { tone: "emerald", hex: "#38946d", soft: "rgba(56, 148, 109, 0.14)", border: "rgba(56, 148, 109, 0.34)" },
  CN: { tone: "amber", hex: "#b58c44", soft: "rgba(181, 140, 68, 0.14)", border: "rgba(181, 140, 68, 0.36)" },
};

/**
 * Return muted dark-tactical accent metadata for a team region.
 */
export function getRegionMeta(region) {
  const key = String(region || "").trim().toUpperCase();
  const match = REGION_PALETTE[key];
  if (match) {
    return { label: key, ...match };
  }
  return {
    label: key || "INTL",
    tone: "slate",
    hex: "#94a3b8",
    soft: "rgba(148, 163, 184, 0.14)",
    border: "rgba(148, 163, 184, 0.34)",
  };
}

/**
 * Auto-generate a crisp 2-3 character geometric monogram from a team name.
 */
export function getTeamMonogram(teamName) {
  const clean = String(teamName || "").trim();
  if (!clean) return "TM";
  const words = clean.split(/[\s\-_]+/).filter(Boolean);
  if (words.length >= 2) {
    const initials = words
      .slice(0, 3)
      .map((w) => w.replace(/[^a-zA-Z0-9]/g, "")[0] || "")
      .join("")
      .toUpperCase();
    if (initials.length >= 2) return initials.slice(0, 3);
  }
  const compact = clean.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return (compact.slice(0, 3) || "TM");
}

export const TEAM_BRAND_CYCLE = [
  { hex: "#22C55E", glow: "rgba(34, 197, 94, 0.24)", logo: "#22C55E" },
  { hex: "#EF233C", glow: "rgba(239, 35, 60, 0.24)", logo: "#E5EAF5" },
  { hex: "#EAB308", glow: "rgba(234, 179, 8, 0.24)", logo: "#EAB308" },
  { hex: "#38BDF8", glow: "rgba(56, 189, 248, 0.24)", logo: "#38BDF8" },
  { hex: "#8B5CF6", glow: "rgba(139, 92, 246, 0.24)", logo: "#F97316" },
  { hex: "#F43F5E", glow: "rgba(244, 63, 94, 0.24)", logo: "#EF233C" },
];

// Extended non-repeating palette strictly separate from the 6 seeded team colors
const CUSTOM_TEAM_PALETTE = [
  { hex: "#EC4899", glow: "rgba(236, 72, 153, 0.24)", logo: "#EC4899" },
  { hex: "#14B8A6", glow: "rgba(20, 184, 166, 0.24)", logo: "#2DD4BF" },
  { hex: "#6366F1", glow: "rgba(99, 102, 241, 0.24)", logo: "#818CF8" },
  { hex: "#A3E635", glow: "rgba(163, 230, 53, 0.24)", logo: "#A3E635" },
  { hex: "#06B6D4", glow: "rgba(6, 182, 212, 0.24)", logo: "#22D3EE" },
  { hex: "#D946EF", glow: "rgba(217, 70, 239, 0.24)", logo: "#E879F9" },
  { hex: "#FB7185", glow: "rgba(251, 113, 133, 0.24)", logo: "#FB7185" },
  { hex: "#3B82F6", glow: "rgba(59, 130, 246, 0.24)", logo: "#60A5FA" },
  { hex: "#2DD4BF", glow: "rgba(45, 212, 191, 0.24)", logo: "#5EEAD4" },
  { hex: "#C084FC", glow: "rgba(192, 132, 252, 0.24)", logo: "#C084FC" },
  { hex: "#FDE047", glow: "rgba(253, 224, 71, 0.24)", logo: "#FDE047" },
  { hex: "#94A3B8", glow: "rgba(148, 163, 184, 0.24)", logo: "#CBD5E1" },
];

const TEAM_BRAND_REGISTRY_KEY = "ems_team_brand_registry_v1";

function hslToHex(h, s, l) {
  const sn = s / 100;
  const ln = l / 100;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const color = ln - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, "0").toUpperCase();
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function resolveCustomBrandSlot(teamName, monogram, idOrIndex) {
  const nameKey = String(teamName || "").trim().toUpperCase();
  const idKey = idOrIndex !== undefined && idOrIndex !== null ? String(idOrIndex) : "";
  try {
    const raw = localStorage.getItem(TEAM_BRAND_REGISTRY_KEY);
    const parsed = raw ? JSON.parse(raw) : { byId: {}, byName: {} };
    const byId = parsed && typeof parsed.byId === "object" && parsed.byId ? parsed.byId : {};
    const byName = parsed && typeof parsed.byName === "object" && parsed.byName ? parsed.byName : {};

    if (nameKey && Number.isInteger(byName[nameKey])) return byName[nameKey];
    if (idKey && Number.isInteger(byId[idKey])) return byId[idKey];

    // If team was rendered before getTeams() ran, reserve lowest unused slot cleanly
    if (nameKey && nameKey !== "TEAM 1" && nameKey !== "TEAM 2" && nameKey !== "FREE AGENT") {
      const used = new Set([
        ...Object.values(byId).filter((v) => Number.isInteger(v)),
        ...Object.values(byName).filter((v) => Number.isInteger(v)),
      ]);
      let slot = 0;
      while (used.has(slot)) slot++;
      byName[nameKey] = slot;
      if (idKey) byId[idKey] = slot;
      localStorage.setItem(TEAM_BRAND_REGISTRY_KEY, JSON.stringify({ byId, byName }));
      return slot;
    }
  } catch {
    // Fallback cleanly if storage is unavailable
  }
  const str = `${nameKey}|${monogram}|${idKey}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

/**
 * Resolve signature team color tokens from team name or 3-letter monogram.
 */
export function getTeamBrandTheme(teamName, monogram, index = 0) {
  const nameKey = String(teamName || "").trim().toUpperCase();
  const code = String(monogram || "").trim().toUpperCase();
  if (nameKey.includes("LOUD") || code === "LOU") return TEAM_BRAND_CYCLE[0];
  if (nameKey.includes("NRG") || code === "NRG") return TEAM_BRAND_CYCLE[1];
  if (nameKey.includes("EDG") || nameKey.includes("EDWARD") || code === "EDG") return TEAM_BRAND_CYCLE[2];
  if (nameKey.includes("GLOBAL") || code === "GE") return TEAM_BRAND_CYCLE[3];
  if (nameKey.includes("FNATIC") || code === "FNA" || code === "FNC") return TEAM_BRAND_CYCLE[4];
  if (nameKey.includes("SENTINEL") || code === "SEN") return TEAM_BRAND_CYCLE[5];
  if (nameKey === "T1" || code === "T1") {
    return { hex: "#EF233C", glow: "rgba(239, 35, 60, 0.24)", logo: "#EF4444" };
  }

  const slot = resolveCustomBrandSlot(teamName, monogram, index);
  if (slot < CUSTOM_TEAM_PALETTE.length) {
    return CUSTOM_TEAM_PALETTE[slot];
  }
  const hue = Math.round(((slot - CUSTOM_TEAM_PALETTE.length) * 137.508 + 198) % 360);
  const hex = hslToHex(hue, 80, 60);
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { hex, glow: `rgba(${r}, ${g}, ${b}, 0.24)`, logo: hex };
}

const CUSTOM_TEAM_EMBLEMS = [
  // 0: Phoenix Twin-Wing Crest
  `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <path d="M8 20L24 30L32 10L40 30L56 20L46 46L32 56L18 46L8 20Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>
    <polygon points="32,24 39,36 32,46 25,36" fill="#eef2ff" fill-opacity="0.86"/>
  </svg>`,
  // 1: 8-Point Cyber Star
  `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <polygon points="32,5 39,23 58,18 44,32 58,46 39,41 32,59 25,41 6,46 20,32 6,18 25,23" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round"/>
    <circle cx="32" cy="32" r="6" stroke="#eef2ff" stroke-width="2.6"/>
  </svg>`,
  // 2: Horned Visor Crown
  `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <path d="M12 14L24 24L32 14L40 24L52 14L48 44L32 56L16 44L12 14Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M21 34L32 40L43 34" stroke="#eef2ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  // 3: Orbital Atomic Core
  `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <ellipse cx="32" cy="32" rx="24" ry="11" transform="rotate(-35 32 32)" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="3"/>
    <ellipse cx="32" cy="32" rx="24" ry="11" transform="rotate(35 32 32)" stroke="#eef2ff" stroke-opacity="0.82" stroke-width="2.6"/>
    <circle cx="32" cy="32" r="5.5" fill="currentColor"/>
  </svg>`,
  // 4: Voltage Bolt Hex
  `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <polygon points="32,6 54,19 54,45 32,58 10,45 10,19" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>
    <polygon points="35,14 20,34 31,34 27,50 44,29 33,29" fill="#eef2ff" fill-opacity="0.90"/>
  </svg>`,
  // 5: Crossed Tactical Blades
  `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <path d="M13 13L51 51M51 13L13 51" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M19 41L25 47M39 47L45 41" stroke="#eef2ff" stroke-width="3" stroke-linecap="round"/>
    <polygon points="32,22 40,32 32,42 24,32" fill="currentColor" fill-opacity="0.28" stroke="#eef2ff" stroke-width="2.2"/>
  </svg>`,
  // 6: Cyber Trident Spear
  `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <path d="M32 7V57M16 18V33L32 42L48 33V18" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    <polygon points="32,6 38,18 32,24 26,18" fill="#eef2ff"/>
  </svg>`,
  // 7: Citadel Bastion Cross
  `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <polygon points="21,8 43,8 56,21 56,43 43,56 21,56 8,43 8,21" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M32 18V46M18 32H46" stroke="#eef2ff" stroke-width="3" stroke-linecap="round"/>
    <circle cx="32" cy="32" r="5" fill="currentColor"/>
  </svg>`,
  // 8: Crescent Eclipse Dagger
  `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <path d="M41 11A22 22 0 1 0 41 53A16 16 0 1 1 41 11Z" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
    <polygon points="44,14 49,32 44,50 39,32" fill="#eef2ff"/>
  </svg>`,
  // 9: 3-Blade Turbine Reactor
  `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <circle cx="32" cy="32" r="24" stroke="currentColor" stroke-width="3" stroke-dasharray="14 6"/>
    <path d="M32 10L39 27L32 32Z M51 43L33 39L32 32Z M13 43L27 29L32 32Z" fill="currentColor" fill-opacity="0.88"/>
    <circle cx="32" cy="32" r="5" fill="#eef2ff"/>
  </svg>`,
  // 10: Triple Wing Chevron
  `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <path d="M10 26L32 11L54 26L46 31L32 21L18 31L10 26Z" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M12 40L32 26L52 40L44 45L32 36L20 45L12 40Z" stroke="#eef2ff" stroke-width="2.8" stroke-linejoin="round"/>
    <polygon points="32,43 42,53 32,57 22,53" fill="currentColor"/>
  </svg>`,
  // 11: Quantum Hourglass Prism
  `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <polygon points="12,10 52,10 32,32" fill="currentColor" fill-opacity="0.20" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>
    <polygon points="12,54 52,54 32,32" fill="currentColor" fill-opacity="0.20" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>
    <circle cx="32" cy="32" r="4.5" fill="#eef2ff"/>
  </svg>`,
];

function buildOverflowEmblemSvg(slot) {
  const sides = 5 + (slot % 5);
  const rotDeg = ((slot * 29) % 45);
  const outerPts = [];
  const innerPts = [];
  for (let i = 0; i < sides; i++) {
    const a1 = (((i * 360) / sides - 90 + rotDeg) * Math.PI) / 180;
    const a2 = ((((i + 0.5) * 360) / sides - 90 + rotDeg) * Math.PI) / 180;
    outerPts.push(`${(32 + Math.cos(a1) * 24).toFixed(1)},${(32 + Math.sin(a1) * 24).toFixed(1)}`);
    innerPts.push(`${(32 + Math.cos(a2) * 11).toFixed(1)},${(32 + Math.sin(a2) * 11).toFixed(1)}`);
  }
  return `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <polygon points="${outerPts.join(" ")}" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>
    <polygon points="${innerPts.join(" ")}" stroke="#eef2ff" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="32" cy="32" r="3.5" fill="currentColor"/>
  </svg>`;
}

/**
 * Resolve extracted official logo asset path from assets/teams/ (sourced from logos.webp).
 */
export function getTeamLogoUrl(teamName, monogram = "") {
  const nameKey = String(teamName || "").trim().toUpperCase();
  const code = String(monogram || "").trim().toUpperCase();

  if (nameKey.includes("LOUD") || code === "LOU") return "assets/teams/loud.png";
  if (nameKey.includes("GLOBAL") || nameKey === "GE" || code === "GE") return "assets/teams/ge.png";
  if (nameKey.includes("FNATIC") || code === "FNA" || code === "FNC") return "assets/teams/fnatic.png";
  if (nameKey === "T1" || code === "T1") return "assets/teams/t1.png";
  if (nameKey.includes("SENTINEL") || nameKey === "SEN" || code === "SEN") return "assets/teams/sen.png";
  if (nameKey.includes("NRG") || code === "NRG") return "assets/teams/nrg.png";
  if (nameKey.includes("EDG") || nameKey.includes("EDWARD") || code === "EDG") return "assets/teams/edg.png";
  return null;
}

/**
 * Return exact team logo <img> (from logos.webp assets) or crisp fallback vector SVG for custom teams.
 */
export function getTeamEmblemSvg(teamName, monogram, idx = 0) {
  const logoUrl = getTeamLogoUrl(teamName, monogram);
  if (logoUrl) {
    const label = escapeHtml(String(teamName || monogram || "Team").trim());
    return `<img class="team-emblem-img" src="${logoUrl}" alt="${label} logo" loading="eager" decoding="async" />`;
  }

  const slot = resolveCustomBrandSlot(teamName, monogram, idx);
  if (slot < CUSTOM_TEAM_EMBLEMS.length) {
    return CUSTOM_TEAM_EMBLEMS[slot];
  }
  return buildOverflowEmblemSvg(slot);
}

/**
 * Populate a <select> element from an array of { value, label } items.
 */
export function populateSelect(selectEl, items, { placeholder = "Select an option...", selectedValue = "" } = {}) {
  const optionsHtml = [`<option value="">${escapeHtml(placeholder)}</option>`];
  for (const item of items) {
    const val = String(item.value);
    const isSelected = String(selectedValue) === val ? " selected" : "";
    const isDisabled = item.disabled ? " disabled" : "";
    optionsHtml.push(
      `<option value="${escapeHtml(val)}"${isSelected}${isDisabled}>${escapeHtml(item.label)}</option>`
    );
  }
  selectEl.innerHTML = optionsHtml.join("");
}
