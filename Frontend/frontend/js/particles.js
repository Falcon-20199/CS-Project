/**
 * 3D Perspective Tactical Background
 * ============================================================================
 * Real-time 3D perspective wireframe horizon grid, 3D tilted orbital rings,
 * rotating 3D wireframe octahedrons, and depth-projected tactical particles
 * with smooth pointer parallax camera drift.
 */

const PALETTE = [
  { r: 255, g: 70, b: 85, weight: 0.26 },   // Tactical Crimson
  { r: 168, g: 85, b: 247, weight: 0.24 },  // Neon Violet
  { r: 243, g: 212, b: 136, weight: 0.34 }, // Champagne Gold
  { r: 236, g: 240, b: 248, weight: 0.16 }, // Crisp Ice Mote
];

// Unit Octahedron vertices & edges for 3D rotating wireframe shards
const OCTA_VERTS = [
  [0, -1, 0],
  [1, 0, 0],
  [0, 0, 1],
  [-1, 0, 0],
  [0, 0, -1],
  [0, 1, 0],
];

const OCTA_EDGES = [
  [0, 1], [0, 2], [0, 3], [0, 4],
  [5, 1], [5, 2], [5, 3], [5, 4],
  [1, 2], [2, 3], [3, 4], [4, 1],
];

function pickColor() {
  const roll = Math.random();
  let acc = 0;
  for (const item of PALETTE) {
    acc += item.weight;
    if (roll <= acc) return item;
  }
  return PALETTE[0];
}

function rotatePoint3D([x, y, z], rx, ry, rz) {
  // Rotate X
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;
  // Rotate Y
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const x2 = x * cy + z1 * sy;
  const z2 = -x * sy + z1 * cy;
  // Rotate Z
  const cz = Math.cos(rz), sz = Math.sin(rz);
  const x3 = x2 * cz - y1 * sz;
  const y3 = x2 * sz + y1 * cz;
  return [x3, y3, z2];
}

export function initLiveBackground() {
  if (document.getElementById("live-bg-canvas")) return;

  const canvas = document.createElement("canvas");
  canvas.id = "live-bg-canvas";
  canvas.className = "live-bg-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let particles = [];
  let shards = [];
  let rafId = null;
  let time = 0;
  let gridOffset = 0;

  const FOV = 460;
  const MAX_Z = 920;

  const pointer = {
    x: width * 0.5,
    y: height * 0.35,
    targetX: width * 0.5,
    targetY: height * 0.35,
    normX: 0,
    normY: 0,
    active: false,
  };

  function createParticle(randomZ = true) {
    const color = pickColor();
    return {
      x: (Math.random() - 0.5) * Math.max(1500, width * 1.55),
      y: (Math.random() - 0.5) * Math.max(950, height * 1.3),
      z: randomZ ? 40 + Math.random() * MAX_Z : MAX_Z,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -(0.12 + Math.random() * 0.32),
      vz: -(0.55 + Math.random() * 1.15),
      size: 1.4 + Math.random() * 2.2,
      alpha: 0.36 + Math.random() * 0.48,
      phase: Math.random() * Math.PI * 2,
      color,
    };
  }

  function createShards() {
    const specs = [
      { x: -420, y: -150, z: 320, r: 58, rx: 0.3, ry: 0.6, rz: 0.1, drx: 0.004, dry: 0.007, color: "255, 70, 85" },
      { x: 460, y: -180, z: 360, r: 72, rx: 0.8, ry: 0.2, rz: 0.4, drx: -0.003, dry: 0.006, color: "168, 85, 247" },
      { x: -520, y: 120, z: 450, r: 52, rx: 0.2, ry: 1.1, rz: 0.2, drx: 0.005, dry: -0.004, color: "243, 212, 136" },
      { x: 540, y: 110, z: 420, r: 64, rx: 1.0, ry: 0.5, rz: 0.3, drx: -0.004, dry: -0.006, color: "255, 70, 85" },
    ];
    return specs;
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCount = Math.max(60, Math.min(120, Math.floor((width * height) / 13000)));
    if (particles.length === 0) {
      particles = Array.from({ length: targetCount }, () => createParticle(true));
    } else if (particles.length < targetCount) {
      while (particles.length < targetCount) particles.push(createParticle(true));
    } else if (particles.length > targetCount) {
      particles.length = targetCount;
    }

    if (shards.length === 0) {
      shards = createShards();
    }
  }

  function drawPerspectiveGrid(camX, camY) {
    const horizonY = height * 0.54 - camY * 32;
    const vanishX = width * 0.5 - camX * 56;
    const floorY = 225;

    // Horizon atmospheric glow
    const horizonGrad = ctx.createLinearGradient(0, horizonY - 120, 0, height);
    horizonGrad.addColorStop(0, "rgba(168, 85, 247, 0)");
    horizonGrad.addColorStop(0.24, "rgba(255, 70, 85, 0.14)");
    horizonGrad.addColorStop(0.52, "rgba(168, 85, 247, 0.10)");
    horizonGrad.addColorStop(1, "rgba(6, 7, 12, 0)");
    ctx.fillStyle = horizonGrad;
    ctx.fillRect(0, Math.max(0, horizonY - 120), width, height);

    ctx.save();
    ctx.lineWidth = 1;

    const halfCols = 12;
    const colSpacing = 150;
    const nearZ = 50;
    const farZ = 980;

    // Glowing horizon baseline
    const horizonSpan = halfCols * colSpacing * (FOV / (FOV + farZ));
    ctx.strokeStyle = "rgba(255, 70, 85, 0.24)";
    ctx.beginPath();
    ctx.moveTo(vanishX - horizonSpan, horizonY + floorY * (FOV / (FOV + farZ)));
    ctx.lineTo(vanishX + horizonSpan, horizonY + floorY * (FOV / (FOV + farZ)));
    ctx.stroke();

    // Perspective longitudinal floor lines
    for (let c = -halfCols; c <= halfCols; c += 1) {
      const worldX = c * colSpacing - camX * 70;
      const nearScale = FOV / (FOV + nearZ);
      const farScale = FOV / (FOV + farZ);

      const x1 = vanishX + worldX * nearScale;
      const y1 = horizonY + floorY * nearScale;
      const x2 = vanishX + worldX * farScale;
      const y2 = horizonY + floorY * farScale;

      const edgeFade = Math.max(0.06, 0.34 - Math.abs(c) * 0.02);
      ctx.strokeStyle =
        c % 3 === 0
          ? `rgba(255, 70, 85, ${edgeFade.toFixed(3)})`
          : `rgba(168, 85, 247, ${(edgeFade * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Horizontal Z-slices scrolling smoothly toward the viewer
    const zStep = 72;
    for (let z = nearZ + (gridOffset % zStep); z < farZ; z += zStep) {
      const scale = FOV / (FOV + z);
      const y = horizonY + floorY * scale;
      if (y < horizonY || y > height + 40) continue;

      const span = halfCols * colSpacing * scale;
      const depthAlpha = Math.max(0.04, (1 - z / farZ) * 0.28);
      ctx.strokeStyle = `rgba(243, 212, 136, ${depthAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(vanishX - span, y);
      ctx.lineTo(vanishX + span, y);
      ctx.stroke();
    }

    // 3D tilted orbital radar rings centered around vanishing horizon
    const ringCenterY = horizonY - 24;
    ctx.strokeStyle = "rgba(168, 85, 247, 0.16)";
    ctx.beginPath();
    ctx.ellipse(vanishX, ringCenterY, Math.min(460, width * 0.36), 88, camX * 0.12, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 70, 85, 0.18)";
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.ellipse(vanishX, ringCenterY, Math.min(310, width * 0.24), 56, -camX * 0.16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  function draw3DShards(camX, camY) {
    const cx = width * 0.5 - camX * 48;
    const cy = height * 0.45 - camY * 28;

    ctx.save();
    ctx.lineWidth = 1.25;

    for (const s of shards) {
      if (!reducedMotion) {
        s.rx += s.drx;
        s.ry += s.dry;
      }
      const bobY = Math.sin(time * 0.9 + s.x) * 14;
      const projectedVerts = OCTA_VERTS.map((v) => {
        const [rx, ry, rz] = rotatePoint3D(
          [v[0] * s.r, v[1] * s.r, v[2] * s.r],
          s.rx + camY * 0.4,
          s.ry + camX * 0.5,
          s.rz
        );
        const wx = s.x + rx;
        const wy = s.y + bobY + ry;
        const wz = s.z + rz;
        const scale = FOV / (FOV + wz);
        return [cx + wx * scale, cy + wy * scale];
      });

      ctx.strokeStyle = `rgba(${s.color}, 0.28)`;
      ctx.beginPath();
      for (const [i, j] of OCTA_EDGES) {
        const [x1, y1] = projectedVerts[i];
        const [x2, y2] = projectedVerts[j];
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();

      // Subtle glowing vertices
      ctx.fillStyle = `rgba(${s.color}, 0.48)`;
      for (const [vx, vy] of projectedVerts) {
        ctx.beginPath();
        ctx.arc(vx, vy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawCursorAura() {
    if (!pointer.active) return;
    const glowRadius = 220;
    const grad = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, glowRadius);
    grad.addColorStop(0, "rgba(255, 70, 85, 0.10)");
    grad.addColorStop(0.45, "rgba(168, 85, 247, 0.055)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, glowRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  function step() {
    if (!reducedMotion) {
      time += 0.016;
      gridOffset += 0.48;
    }

    ctx.clearRect(0, 0, width, height);

    pointer.x += (pointer.targetX - pointer.x) * 0.12;
    pointer.y += (pointer.targetY - pointer.y) * 0.12;
    const targetNormX = pointer.x / Math.max(1, width) - 0.5;
    const targetNormY = pointer.y / Math.max(1, height) - 0.5;
    pointer.normX += (targetNormX - pointer.normX) * 0.08;
    pointer.normY += (targetNormY - pointer.normY) * 0.08;

    drawPerspectiveGrid(pointer.normX, pointer.normY);
    draw3DShards(pointer.normX, pointer.normY);
    drawCursorAura();

    const cx = width * 0.5 - pointer.normX * 42;
    const cy = height * 0.48 - pointer.normY * 26;
    const projected = [];

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];

      if (!reducedMotion) {
        p.x += p.vx + Math.sin(time * 0.7 + p.phase) * 0.14;
        p.y += p.vy;
        p.z += p.vz;

        if (p.z < 20) {
          Object.assign(p, createParticle(false));
        }
        if (p.y < -height * 0.75) {
          p.y = height * 0.75;
        }
      }

      const scale = FOV / (FOV + p.z);
      const sx = cx + p.x * scale;
      const sy = cy + p.y * scale;

      if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;

      const depthFactor = Math.max(0.12, 1 - p.z / MAX_Z);
      const radius = Math.max(0.7, p.size * scale * 1.5);
      const twinkle = 0.85 + 0.15 * Math.sin(time * 2.2 + p.phase);
      let alpha = p.alpha * depthFactor * twinkle;

      if (pointer.active) {
        const dist = Math.hypot(pointer.x - sx, pointer.y - sy);
        if (dist < 150) {
          alpha = Math.min(0.95, alpha + (1 - dist / 150) * 0.35);
        }
      }

      projected.push({ sx, sy, radius, alpha, color: p.color, depthFactor });
    }

    ctx.lineWidth = 0.7;
    const linkDist = 110;
    for (let i = 0; i < projected.length; i += 1) {
      const a = projected[i];
      if (a.depthFactor < 0.32) continue;
      for (let j = i + 1; j < projected.length; j += 1) {
        const b = projected[j];
        if (b.depthFactor < 0.32) continue;
        const dx = a.sx - b.sx;
        if (Math.abs(dx) > linkDist) continue;
        const dy = a.sy - b.sy;
        if (Math.abs(dy) > linkDist) continue;

        const d = Math.hypot(dx, dy);
        if (d < linkDist) {
          const lineAlpha = (1 - d / linkDist) * 0.16 * Math.min(a.depthFactor, b.depthFactor);
          ctx.strokeStyle = `rgba(243, 212, 136, ${lineAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.stroke();
        }
      }
    }

    for (let i = 0; i < projected.length; i += 1) {
      const pt = projected[i];
      const { r, g, b } = pt.color;
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${pt.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, pt.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(step);
    }
  }

  window.addEventListener(
    "pointermove",
    (event) => {
      pointer.targetX = event.clientX;
      pointer.targetY = event.clientY;
      pointer.active = true;
    },
    { passive: true }
  );

  document.addEventListener("pointerleave", () => {
    pointer.active = false;
  });

  window.addEventListener("resize", resize, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (reducedMotion) return;
    if (document.hidden) {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (rafId === null) {
      rafId = window.requestAnimationFrame(step);
    }
  });

  resize();
  step();
}
