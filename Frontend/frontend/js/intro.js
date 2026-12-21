(function initEmsIntro() {
  const intro = document.getElementById("ems-intro");
  if (!intro) return;

  if (!document.documentElement.classList.contains("intro-active")) {
    intro.remove();
    return;
  }

  window.__emsIntroOpening = false;

  const canvas = document.getElementById("ems-intro-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  const headline = document.getElementById("ems-intro-headline");
  const lockLabel = document.getElementById("ems-intro-lock");
  const skipBtn = document.getElementById("ems-intro-skip");

  const timers = [];
  let rafId = null;
  let particles = [];
  let gridOffset = 0;
  let exited = false;

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function spawnParticles(count = 64) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2.2 + 0.7,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -(Math.random() * 0.85 + 0.25),
      a: Math.random() * 0.65 + 0.2,
      red: Math.random() > 0.32,
    }));
  }

  function drawFx() {
    if (!canvas || !ctx || exited) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // Perspective wireframe floor matching preview
    const horizonY = h * 0.58;
    gridOffset = (gridOffset + 0.36) % 28;
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255, 70, 85, 0.14)";
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + i * 26, horizonY);
      ctx.lineTo(w / 2 + i * 115, h + 10);
      ctx.stroke();
    }
    for (let y = 0; y < h - horizonY; y += 22) {
      const p = Math.pow((y + gridOffset * 0.7) / (h - horizonY), 1.65);
      const yy = horizonY + p * (h - horizonY);
      ctx.strokeStyle = `rgba(255, 70, 85, ${0.04 + p * 0.16})`;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.lineTo(w, yy);
      ctx.stroke();
    }
    ctx.restore();

    // Rising crimson/silver ember particles (batched draws)
    ctx.fillStyle = "rgba(255, 70, 85, 0.58)";
    ctx.beginPath();
    for (const pt of particles) {
      pt.x += pt.vx;
      pt.y += pt.vy;
      if (pt.y < -12) {
        pt.y = h + 12;
        pt.x = Math.random() * w;
      }
      if (pt.x < -12) pt.x = w + 12;
      if (pt.x > w + 12) pt.x = -12;
      if (pt.red) {
        ctx.moveTo(pt.x + pt.r, pt.y);
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      }
    }
    ctx.fill();

    ctx.fillStyle = "rgba(248, 250, 252, 0.42)";
    ctx.beginPath();
    for (const pt of particles) {
      if (!pt.red) {
        ctx.moveTo(pt.x + pt.r, pt.y);
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      }
    }
    ctx.fill();

    rafId = requestAnimationFrame(drawFx);
  }

  function decodeText(el, target) {
    if (!el) return;
    const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#%";
    let frame = 0;
    const total = target.length;
    const id = setInterval(() => {
      frame += 0.5;
      let out = "";
      for (let i = 0; i < total; i++) {
        if (target[i] === " ") out += " ";
        else if (i < frame) out += target[i];
        else out += glyphs[Math.floor(Math.random() * glyphs.length)];
      }
      el.textContent = out;
      if (frame >= total) {
        el.textContent = target;
        clearInterval(id);
      }
    }, 48);
    timers.push(id);
  }

  function clearAll() {
    timers.forEach((id) => {
      clearTimeout(id);
      clearInterval(id);
    });
    timers.length = 0;
  }

  function finishIntro() {
    if (exited) return;
    exited = true;
    clearAll();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.__emsIntroOpening = true;
    intro.classList.add("exit-blades");
    window.removeEventListener("resize", resizeCanvas);
    window.removeEventListener("keydown", onKeyDown);

    // Trigger staggered box entrances once the diagonal blades have opened
    setTimeout(() => {
      if (typeof window.emsPlayPageReveal === "function") {
        window.emsPlayPageReveal();
      }
    }, 520);

    setTimeout(() => {
      document.documentElement.classList.remove("intro-active");
      intro.remove();
    }, 1450);
  }

  function onKeyDown(e) {
    if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
      finishIntro();
    }
  }

  // Wire skip interactions
  if (skipBtn) {
    skipBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      finishIntro();
    });
  }
  intro.addEventListener("click", finishIntro);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("resize", resizeCanvas);

  // Start exact preview choreography (~5.9s total)
  void intro.offsetWidth;
  resizeCanvas();
  spawnParticles(64);
  drawFx();

  timers.push(setTimeout(() => intro.classList.add("phase-boot"), 140));
  timers.push(setTimeout(() => intro.classList.add("phase-slash"), 860));
  timers.push(
    setTimeout(() => {
      intro.classList.add("phase-slam", "shake");
      if (lockLabel) {
        lockLabel.textContent = "\u25CF ONLINE";
        lockLabel.style.color = "#10B981";
      }
    }, 1420)
  );
  timers.push(setTimeout(() => intro.classList.add("phase-sheen"), 2250));
  timers.push(
    setTimeout(() => {
      intro.classList.add("phase-text");
      decodeText(headline, "ESPORTS MANAGEMENT");
    }, 2550)
  );
  timers.push(setTimeout(finishIntro, 5100));
})();

