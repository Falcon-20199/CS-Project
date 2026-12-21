/* ==========================================================================
   EMS Page-Switch Loader Controller (Concept A: Pulse Crest)
   + Staggered Directional Entrance Animations across all 6 pages.
   - Click-intercept: shows the loader BEFORE navigating away
   - Frame-0 cover: hides new page content before <body> even paints
   - Tracks all window.fetch() calls across every api.js module instance
   - Stays visible for MIN_SHOW_MS even on instant localhost loads
   - Dispatches emsPlayPageReveal() right as loader/intro exits
   ========================================================================== */
(function initPageLoader() {
  const MIN_SHOW_MS = 950;
  const POST_LOAD_GRACE_MS = 180;
  const SETTLE_MS = 200;
  const MAX_WAIT_MS = 5000;

  let revealPlayed = false;

  // Staggered directional entrance choreography for every page
  function playPageReveal() {
    if (revealPlayed) return;
    revealPlayed = true;

    const groups = [
      // Top bars, banners & primary headers drop visibly from above
      { sel: ".topbar, .hero-banner-3d, .team-hero, .directory-toolbar, .tournament-carousel-section, .analytics-hero-chart", dir: "top", step: 95, start: 90 },
      // KPI / team / tour / lineup grid cards slide boldly from left & right
      { sel: ".kpi-grid > *, .team-grid > *, #teams-grid-container .team-flip-card, #tournament-cards-grid > *, .roster-lineup-grid > *", dir: "alt", step: 95, start: 140 },
      // Split 2-column panels (Matches arena, Players spotlight/roster, Team profile)
      { sel: ".hybrid-arena-grid > *, .players-split-layout > *, .team-detail-grid > *, .profile-hud-panel", dir: "alt", step: 115, start: 160 },
      // Recent match strip rows glide alternately from left & right
      { sel: ".match-strip-row, .recent-matches-list > *", dir: "alt", step: 105, start: 260 },
      // Lower panels / analytics cards / spotlights rise cleanly from below
      { sel: ".mvp-spotlight-bar, .telemetry-hub-panel, .analytics-reports-card, .section-header-inline, main > .card", dir: "bottom", step: 105, start: 280 },
    ];

    const seen = new Set();
    const animated = [];

    for (const g of groups) {
      const nodes = document.querySelectorAll(g.sel);
      nodes.forEach((el, idx) => {
        if (seen.has(el)) return;
        // Skip hidden elements or elements already nested inside another revealed box
        if (el.offsetParent === null && getComputedStyle(el).position !== "fixed") return;
        if (el.closest("#ems-intro, #ems-page-loader, .modal-backdrop, .drawer-panel")) return;
        seen.add(el);

        let dirClass = "ems-rev-bottom";
        if (g.dir === "top") dirClass = "ems-rev-top";
        else if (g.dir === "left") dirClass = "ems-rev-left";
        else if (g.dir === "right") dirClass = "ems-rev-right";
        else if (g.dir === "alt") dirClass = idx % 2 === 0 ? "ems-rev-left" : "ems-rev-right";

        const delay = Math.min(g.start + idx * g.step, 950);
        el.style.setProperty("--ems-rev-delay", `${delay}ms`);
        el.classList.add("ems-rev", dirClass);
        animated.push({ el, dirClass, delay });
      });
    }

    // Clean up animation classes & inline delays so hover/3D-tilt transforms stay pristine
    animated.forEach(({ el, dirClass, delay }) => {
      const cleanup = () => {
        el.classList.remove("ems-rev", dirClass);
        el.style.removeProperty("--ems-rev-delay");
      };
      el.addEventListener("animationend", cleanup, { once: true });
      setTimeout(cleanup, delay + 1250);
    });
  }
  window.emsPlayPageReveal = playPageReveal;

  function makeLoaderEl() {
    const el = document.createElement("div");
    el.id = "ems-page-loader";
    el.setAttribute("aria-label", "Loading page");
    el.style.cssText =
      "position:fixed;inset:0;z-index:9998;display:flex;flex-direction:column;" +
      "align-items:center;justify-content:center;gap:16px;background:#06070c;" +
      "background-image:radial-gradient(circle at 50% 46%,rgba(255,70,85,0.14) 0%,transparent 48%);";
    el.innerHTML =
      '<img class="ems-pl-crest" src="assets/ems-logo.png?v=20261220e" alt="EMS" ' +
      'style="width:82px;height:82px;object-fit:contain;display:block;" />' +
      '<div class="ems-pl-rail" aria-hidden="true"></div>';
    return el;
  }

  function navigateWithLoader(url) {
    let cover = document.getElementById("ems-page-loader");
    if (!cover) {
      cover = makeLoaderEl();
      cover.classList.add("is-entering");
      (document.body || document.documentElement).appendChild(cover);
      void cover.offsetWidth;
      cover.classList.remove("is-entering");
    }
    setTimeout(() => {
      window.location.href = url;
    }, 150);
  }
  window.emsNavigateWithLoader = navigateWithLoader;

  // Intercept internal page link clicks so the Pulse Crest covers immediately
  function wireNavTransitions() {
    document.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const link = e.target.closest && e.target.closest("a[href]");
      if (!link) return;
      if (link.target && link.target !== "_self") return;
      const rawHref = link.getAttribute("href") || "";
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return;
      }

      let dest;
      try {
        dest = new URL(link.href, location.href);
      } catch {
        return;
      }
      if (dest.origin !== location.origin) return;
      if (!/\.html?$/i.test(dest.pathname) && dest.pathname !== "/") return;
      if (dest.pathname === location.pathname && dest.search === location.search) return;

      e.preventDefault();
      navigateWithLoader(dest.href);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wireNavTransitions, { once: true });
  } else {
    wireNavTransitions();
  }

  // Never stack under the fullscreen landing intro on index.html
  if (document.documentElement.classList.contains("intro-active")) {
    return;
  }

  document.documentElement.classList.add("pl-active");

  const startTime = performance.now();
  let activeFetches = 0;
  let windowLoaded = document.readyState === "complete";
  let loadGracePassed = false;
  let done = false;
  let settleTimer = null;
  let maxTimer = null;

  const loader = makeLoaderEl();
  (document.body || document.documentElement).appendChild(loader);

  function ensureInBody() {
    if (document.body && loader.parentNode !== document.body && !done) {
      document.body.appendChild(loader);
    }
  }

  if (!document.body) {
    document.addEventListener("DOMContentLoaded", ensureInBody, { once: true });
  }

  // Track every fetch() call regardless of which api.js ?v= instance runs it
  const origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = function wrappedFetch() {
      activeFetches += 1;
      if (settleTimer) {
        clearTimeout(settleTimer);
        settleTimer = null;
      }
      return origFetch.apply(this, arguments).finally(() => {
        activeFetches = Math.max(0, activeFetches - 1);
        scheduleCheck();
      });
    };
  }

  function reveal() {
    if (done) return;
    done = true;
    if (settleTimer) clearTimeout(settleTimer);
    if (maxTimer) clearTimeout(maxTimer);

    if (typeof origFetch === "function") {
      window.fetch = origFetch;
    }

    const elapsed = performance.now() - startTime;
    const wait = Math.max(0, MIN_SHOW_MS - elapsed);

    setTimeout(() => {
      document.documentElement.classList.remove("pl-active");
      void loader.offsetWidth;
      // Start staggered slides immediately as loader fades (zero pop/blink)
      playPageReveal();
      loader.classList.add("is-done");
      setTimeout(() => {
        loader.remove();
      }, 320);
    }, wait);
  }

  function scheduleCheck() {
    if (done || !windowLoaded || !loadGracePassed) return;
    if (activeFetches > 0) return;
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      if (activeFetches === 0) {
        reveal();
      }
    }, SETTLE_MS);
  }

  function onWindowLoad() {
    windowLoaded = true;
    setTimeout(() => {
      loadGracePassed = true;
      scheduleCheck();
    }, POST_LOAD_GRACE_MS);
  }

  if (windowLoaded) {
    onWindowLoad();
  } else {
    window.addEventListener("load", onWindowLoad, { once: true });
  }

  maxTimer = setTimeout(reveal, MAX_WAIT_MS);

  // Handle browser back/forward cache restores
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    revealPlayed = false;
    const bf = document.getElementById("ems-page-loader") || makeLoaderEl();
    document.documentElement.classList.add("pl-active");
    bf.classList.remove("is-done", "is-entering");
    (document.body || document.documentElement).appendChild(bf);
    setTimeout(() => {
      document.documentElement.classList.remove("pl-active");
      void bf.offsetWidth;
      playPageReveal();
      bf.classList.add("is-done");
      setTimeout(() => bf.remove(), 320);
    }, MIN_SHOW_MS);
  });
})();
