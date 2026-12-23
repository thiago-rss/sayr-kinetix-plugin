// Sayr Kinetix — Pintura Abstrata em Poças Minerais + Zonas Metamórficas Pseudo-Aleatórias + O Problema dos Três Corpos
(function () {
  function readPalette() {
    const light = document.documentElement.getAttribute("data-paper") === "light";
    return {
      light,
      bg: light ? "#e6ddcb" : "#0c1015",
      poolSlate: light ? "rgba(182, 168, 144, 0.42)" : "rgba(22, 31, 42, 0.72)",
      poolPrussian: light ? "rgba(68, 96, 122, 0.14)" : "rgba(46, 78, 106, 0.22)",
      washOchre: light ? "rgba(166, 102, 26, 0.17)" : "rgba(216, 178, 104, 0.125)",
      washVermilion: light ? "rgba(176, 72, 52, 0.15)" : "rgba(207, 106, 76, 0.115)",
      washVerdigris: light ? "rgba(42, 114, 98, 0.16)" : "rgba(94, 163, 148, 0.115)",
      washIndigo: light ? "rgba(88, 76, 134, 0.14)" : "rgba(157, 140, 199, 0.105)",
      washSienna: light ? "rgba(148, 86, 46, 0.14)" : "rgba(186, 118, 72, 0.095)",
      washMoss: light ? "rgba(96, 114, 62, 0.13)" : "rgba(142, 166, 98, 0.09)",
      syzygyPool: light ? "rgba(176, 72, 52, 0.16)" : "rgba(216, 178, 104, 0.14)",
      ink: light ? "#211c16" : "#ece2cf",
      inkSoft: light ? "rgba(33, 28, 22, 0.20)" : "rgba(236, 226, 207, 0.13)",
      inkWarm: light ? "rgba(154, 90, 24, 0.30)" : "rgba(216, 178, 104, 0.24)",
      accent: light ? "#9a5a18" : "#d8b268",      // Sol I — Ocre / Ouro
      vermilion: light ? "#a94432" : "#cf6a4c",   // Sol II — Vermelhão Queimado
      verdigris: light ? "#2a6d5e" : "#5ea394",   // Sol III — Verdete
      indigo: light ? "#534c82" : "#9d8cc7",
      arm: light ? "rgba(33, 28, 22, 0.55)" : "rgba(236, 226, 207, 0.48)",
      voidCore: light ? "#211b15" : "#06080b",
      colors: light
        ? ["#9a5a18", "#2a6d5e", "#a94432", "#534c82", "#7a5c2e", "#365f82", "#8e4351", "#5c6e38"]
        : ["#d8b268", "#5ea394", "#cf6a4c", "#9d8cc7", "#c49456", "#78a6cc", "#c77580", "#9cb070"],
      zoneVivid: light
        ? ["#d97a16", "#158f7d", "#d63c46", "#7842b8", "#2669b5", "#c94b8c", "#4b8f29", "#c75b28"]
        : ["#f2b84b", "#47d1b8", "#f06458", "#c785f2", "#5aa9f0", "#eb78a8", "#9bd457", "#f08e48"]
    };
  }

  class ThreeBodyCore {
    constructor() {
      this.reset();
      this.era = "stable";
      this.syzygyAmount = 0;
      this.chaosAmount = 0;
    }

    reset() {
      this.suns = [
        { x: -0.34, y: 0.12, vx: 0.13, vy: 0.24, m: 1.35, r: 30, trail: [] },
        { x: 0.30, y: -0.10, vx: 0.14, vy: -0.22, m: 0.98, r: 21, trail: [] },
        { x: 0.04, y: -0.28, vx: -0.27, vy: -0.02, m: 0.82, r: 16, trail: [] }
      ];
    }

    step(dt, energy, shock) {
      const subSteps = 3;
      const h = Math.min(0.025, dt) / subSteps;
      const G = 0.050 + energy * 0.028 + shock * 0.055;
      const eps = 0.025;

      for (let s = 0; s < subSteps; s++) {
        for (let i = 0; i < 3; i++) {
          let ax = 0, ay = 0;
          const a = this.suns[i];
          for (let j = 0; j < 3; j++) {
            if (i === j) continue;
            const b = this.suns[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const distSq = dx * dx + dy * dy + eps;
            const inv = G * b.m / (distSq * Math.sqrt(distSq));
            ax += dx * inv;
            ay += dy * inv;
          }
          const rCenter = Math.hypot(a.x, a.y);
          if (rCenter > 0.42) {
            const pull = (rCenter - 0.42) * 1.25;
            ax -= (a.x / rCenter) * pull;
            ay -= (a.y / rCenter) * pull;
          }
          a.vx = (a.vx + ax * h) * 0.9993;
          a.vy = (a.vy + ay * h) * 0.9993;
          const spd = Math.hypot(a.vx, a.vy);
          if (spd < 0.12) {
            a.vx += -a.y * 0.04;
            a.vy += a.x * 0.04;
          } else if (spd > 0.72) {
            a.vx *= 0.72 / spd;
            a.vy *= 0.72 / spd;
          }
        }
        for (let i = 0; i < 3; i++) {
          this.suns[i].x += this.suns[i].vx * h;
          this.suns[i].y += this.suns[i].vy * h;
        }
      }

      let cx = 0, cy = 0;
      for (const sun of this.suns) { cx += sun.x; cy += sun.y; }
      cx /= 3; cy /= 3;
      for (const sun of this.suns) {
        sun.x -= cx * 0.06;
        sun.y -= cy * 0.06;
        sun.trail.push({ x: sun.x, y: sun.y });
        if (sun.trail.length > 86) sun.trail.shift();
      }

      const [s0, s1, s2] = this.suns;
      const area = Math.abs((s1.x - s0.x) * (s2.y - s0.y) - (s2.x - s0.x) * (s1.y - s0.y)) * 0.5;
      const minD = Math.min(
        Math.hypot(s1.x - s0.x, s1.y - s0.y),
        Math.hypot(s2.x - s1.x, s2.y - s1.y),
        Math.hypot(s0.x - s2.x, s0.y - s2.y)
      );

      this.syzygyAmount = Math.max(0, Math.min(1, 1 - area / 0.045));
      this.chaosAmount = Math.max(0, Math.min(1, (minD < 0.18 ? (0.18 - minD) / 0.11 : 0) + energy * 0.45 + shock * 0.5));

      if (this.syzygyAmount > 0.60) this.era = "syzygy";
      else if (this.chaosAmount > 0.50) this.era = "chaos";
      else this.era = "stable";
    }
  }

  class KinetixCanvasView {
    constructor(canvas, engine, isZoneEditMode, onZoneCountChanged) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.engine = engine;
      this.isZoneEditMode = isZoneEditMode || (() => false);
      this.onZoneCountChanged = onZoneCountChanged || (() => {});
      this.t = 0;
      this.threeBody = new ThreeBodyCore();
      this.zoneRipples = [];
      this.zoneMorphs = new Map();
      this.rng = 7391;
      this.grainPattern = null;
      this.era = "stable";
      this.bindPointer();
    }

    nextRand() {
      this.rng = (this.rng * 16807) % 2147483647;
      return (this.rng - 1) / 2147483646;
    }

    getZoneMorph(z, zi) {
      const key = z.id || `z${zi}`;
      let m = this.zoneMorphs.get(key);
      if (!m) {
        const s0 = Math.floor(this.nextRand() * 6);
        const s1 = (s0 + 1 + Math.floor(this.nextRand() * 5)) % 6;
        m = {
          from: s0,
          to: s1,
          progress: this.nextRand() * 0.5,
          speed: 0.11 + this.nextRand() * 0.13,
          rot: this.nextRand() * Math.PI * 2,
          rotSpd: (this.nextRand() > 0.5 ? 1 : -1) * (0.06 + this.nextRand() * 0.14),
          stretch: 0.78 + this.nextRand() * 0.42,
          phase: this.nextRand() * 6.28,
          pulse: 0
        };
        this.zoneMorphs.set(key, m);
      }
      return m;
    }

    // 6 arquétipos de arte abstrata (Kandinsky / Miró / Hilma af Klint — zero simetria infantil)
    drawAbstractZoneForm(ctx, formId, r, col, col2, ink, active, alpha) {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const fillA = active ? 0.68 : 0.44;
      const fillB = active ? 0.54 : 0.30;

      switch (formId % 6) {
        case 0: { // Arco de Eclipse Fendido + lasca deslocada
          ctx.beginPath();
          ctx.arc(-r * 0.08, 0, r * 0.94, 0.35, Math.PI * 1.72);
          ctx.quadraticCurveTo(r * 0.12, -r * 0.15, Math.cos(0.35) * r * 0.94 - r * 0.08, Math.sin(0.35) * r * 0.94);
          ctx.closePath();
          ctx.fillStyle = col;
          ctx.globalAlpha = alpha * fillA;
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(r * 0.34, -r * 0.22, r * 0.46, r * 0.22, -0.55, 0, Math.PI * 2);
          ctx.fillStyle = col2;
          ctx.globalAlpha = alpha * fillB;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(0, 0, r * 1.04, -0.8, 1.4);
          ctx.strokeStyle = active ? ink : col;
          ctx.globalAlpha = alpha * 0.92;
          ctx.lineWidth = active ? 2.1 : 1.35;
          ctx.stroke();
          break;
        }
        case 1: { // Recorte Assimétrico (Matisse / Brutalismo curvo-reto)
          ctx.beginPath();
          ctx.moveTo(-r * 0.88, -r * 0.36);
          ctx.bezierCurveTo(-r * 0.25, -r * 1.05, r * 0.72, -r * 0.72, r * 0.96, -r * 0.08);
          ctx.lineTo(r * 0.58, r * 0.86);
          ctx.bezierCurveTo(-r * 0.12, r * 0.96, -r * 0.84, r * 0.54, -r * 0.88, -r * 0.36);
          ctx.closePath();
          ctx.fillStyle = col;
          ctx.globalAlpha = alpha * fillA;
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(-r * 0.48, r * 0.22);
          ctx.lineTo(r * 0.42, -r * 0.52);
          ctx.lineTo(r * 0.62, r * 0.18);
          ctx.closePath();
          ctx.fillStyle = col2;
          ctx.globalAlpha = alpha * fillB;
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(-r * 1.02, r * 0.44);
          ctx.quadraticCurveTo(0, -r * 0.18, r * 0.96, -r * 0.58);
          ctx.strokeStyle = active ? ink : col;
          ctx.globalAlpha = alpha * 0.88;
          ctx.lineWidth = active ? 2.0 : 1.2;
          ctx.stroke();
          break;
        }
        case 2: { // Dupla Mancha Fluida Assimétrica
          ctx.beginPath();
          ctx.ellipse(-r * 0.20, r * 0.08, r * 0.86, r * 0.62, -0.38, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.globalAlpha = alpha * fillA;
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(r * 0.30, -r * 0.18, r * 0.56, r * 0.72, 0.52, 0, Math.PI * 2);
          ctx.fillStyle = col2;
          ctx.globalAlpha = alpha * (fillB + 0.12);
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(r * 0.06, 0, r * 1.02, r * 0.74, -0.25, 0.4, Math.PI * 1.85);
          ctx.strokeStyle = active ? ink : col;
          ctx.globalAlpha = alpha * 0.85;
          ctx.lineWidth = active ? 2.0 : 1.25;
          ctx.stroke();
          break;
        }
        case 3: { // Concha / Arcos Excêntricos Quebrados
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.82, -0.5, Math.PI * 1.15);
          ctx.bezierCurveTo(-r * 0.35, r * 0.35, r * 0.25, -r * 0.35, Math.cos(-0.5) * r * 0.82, Math.sin(-0.5) * r * 0.82);
          ctx.closePath();
          ctx.fillStyle = col;
          ctx.globalAlpha = alpha * fillA;
          ctx.fill();

          ctx.strokeStyle = col2;
          ctx.globalAlpha = alpha * 0.88;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(-r * 0.12, r * 0.10, r * 0.98, 1.1, 2.85);
          ctx.stroke();

          ctx.strokeStyle = active ? ink : col;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(r * 0.14, -r * 0.08, r * 0.64, -2.4, -0.2);
          ctx.stroke();
          break;
        }
        case 4: { // Vesica / Lente Oblíqua de Gravura
          ctx.beginPath();
          ctx.moveTo(-r * 1.02, 0);
          ctx.quadraticCurveTo(0, -r * 0.92, r * 1.02, 0);
          ctx.quadraticCurveTo(0, r * 0.92, -r * 1.02, 0);
          ctx.closePath();
          ctx.fillStyle = col;
          ctx.globalAlpha = alpha * fillA;
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(r * 0.16, 0, r * 0.44, r * 0.30, 0.25, 0, Math.PI * 2);
          ctx.fillStyle = col2;
          ctx.globalAlpha = alpha * (fillB + 0.14);
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(-r * 1.12, -r * 0.12);
          ctx.quadraticCurveTo(0, r * 0.22, r * 1.12, -r * 0.06);
          ctx.strokeStyle = active ? ink : col;
          ctx.globalAlpha = alpha * 0.9;
          ctx.lineWidth = active ? 2.0 : 1.25;
          ctx.stroke();
          break;
        }
        default: { // Fragmento Tectônico (3 lascas assimétricas flutuantes)
          ctx.beginPath();
          ctx.moveTo(-r * 0.92, -r * 0.18);
          ctx.lineTo(-r * 0.12, -r * 0.94);
          ctx.lineTo(r * 0.22, -r * 0.14);
          ctx.lineTo(-r * 0.44, r * 0.32);
          ctx.closePath();
          ctx.fillStyle = col;
          ctx.globalAlpha = alpha * fillA;
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(r * 0.18, -r * 0.56);
          ctx.lineTo(r * 0.96, -r * 0.08);
          ctx.lineTo(r * 0.48, r * 0.74);
          ctx.lineTo(-r * 0.06, r * 0.22);
          ctx.closePath();
          ctx.fillStyle = col2;
          ctx.globalAlpha = alpha * (fillB + 0.10);
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(-r * 0.22, r * 0.62, r * 0.48, r * 0.22, 0.2, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.globalAlpha = alpha * (fillA * 0.72);
          ctx.fill();

          ctx.beginPath();
          ctx.arc(0, 0, r * 0.96, -1.9, 0.75);
          ctx.strokeStyle = active ? ink : col;
          ctx.globalAlpha = alpha * 0.85;
          ctx.lineWidth = active ? 2.0 : 1.2;
          ctx.stroke();
          break;
        }
      }
      ctx.restore();
    }

    buildGrain(ctx) {
      if (this.grainPattern) return this.grainPattern;
      const off = document.createElement("canvas");
      off.width = 128;
      off.height = 128;
      const octx = off.getContext("2d");
      const img = octx.createImageData(128, 128);
      let seed = 8821;
      for (let i = 0; i < img.data.length; i += 4) {
        seed = (seed * 16807) % 2147483647;
        const v = seed & 255;
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = 16;
      }
      octx.putImageData(img, 0, 0);
      this.grainPattern = ctx.createPattern(off, "repeat");
      return this.grainPattern;
    }

    pushZoneRipple(zone) {
      this.zoneRipples.push({ x: zone.x, y: zone.y, r: zone.r, life: 1.0, phase: Math.random() * 6.28, id: zone.id });
      if (this.zoneRipples.length > 18) this.zoneRipples.shift();
      // Ao disparar uma nota, a zona salta pseudo-aleatoriamente para uma nova forma
      const m = this.zoneMorphs.get(zone.id);
      if (m) {
        m.from = m.to;
        m.to = (m.to + 1 + Math.floor(this.nextRand() * 5)) % 6;
        m.progress = 0;
        m.pulse = 1.0;
      }
    }

    toNorm(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const scale = Math.min(rect.width, rect.height) * 0.42;
      return {
        nx: (clientX - rect.left - rect.width * 0.5) / scale,
        ny: (clientY - rect.top - rect.height * 0.5) / scale
      };
    }

    bindPointer() {
      this.canvas.addEventListener("pointerdown", (ev) => {
        this.canvas.setPointerCapture(ev.pointerId);
        const { nx, ny } = this.toNorm(ev.clientX, ev.clientY);
        if (this.isZoneEditMode()) {
          if (ev.shiftKey) {
            this.engine.removeZoneNear(nx, ny);
            this.onZoneCountChanged();
            return;
          }
          const hit = this.engine.beginZoneDrag(nx, ny);
          if (!hit && this.engine.zones.length < 12) {
            this.engine.addZone(nx, ny, (this.engine.zones.length * 3) % 12);
            this.onZoneCountChanged();
          }
          return;
        }
        this.engine.beginDrag(nx, ny);
      });
      this.canvas.addEventListener("dblclick", (ev) => {
        if (!this.isZoneEditMode()) return;
        const { nx, ny } = this.toNorm(ev.clientX, ev.clientY);
        this.engine.removeZoneNear(nx, ny);
        this.onZoneCountChanged();
      });
      this.canvas.addEventListener("pointermove", (ev) => {
        const { nx, ny } = this.toNorm(ev.clientX, ev.clientY);
        if (this.engine.dragZone) { this.engine.moveZoneDrag(nx, ny); return; }
        if (this.engine.dragTarget !== null) this.engine.moveDrag(nx, ny);
      });
      const end = () => { this.engine.endDrag(); this.engine.endZoneDrag(); };
      this.canvas.addEventListener("pointerup", end);
      this.canvas.addEventListener("pointercancel", end);
    }

    traceOrganicBlob(ctx, cx, cy, rx, ry, seed, wobble = 0.08, steps = 44) {
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const mod = 1
          + wobble * Math.sin(3 * a + seed)
          + (wobble * 0.6) * Math.cos(5 * a - seed * 1.3)
          + (wobble * 0.4) * Math.sin(2 * a + seed * 0.8);
        const px = cx + Math.cos(a) * rx * mod;
        const py = cy + Math.sin(a) * ry * mod;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    // 1. Pintura Abstrata em Poças Minerais Orgânicas (zero feixes retos)
    drawMonumentalCanvas(ctx, w, h, cx, cy, scale, pal) {
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const [s0, s1, s2] = this.threeBody.suns;
      const energy = this.engine.shockwave || 0;

      ctx.save();

      const pools = [
        { x: cx - w * 0.30 + s0.x * 26, y: cy - h * 0.14 + s0.y * 22, rx: scale * 1.05, ry: scale * 0.88, seed: 0.4, spd: 0.05, wob: 0.09, col: pal.poolSlate, rot: -0.25 },
        { x: cx + w * 0.26 + s1.x * 24, y: cy + h * 0.22 + s1.y * 24, rx: scale * 0.96, ry: scale * 0.76, seed: 2.1, spd: -0.04, wob: 0.085, col: pal.poolPrussian, rot: 0.32 },
        { x: cx - scale * 0.56 + s0.x * 32, y: cy + scale * 0.28 + s0.y * 28, rx: scale * 0.78, ry: scale * 0.62, seed: 1.2, spd: 0.07, wob: 0.095, col: pal.washOchre, rot: 0.18 },
        { x: cx + scale * 0.50 + s1.x * 30, y: cy - scale * 0.34 + s1.y * 26, rx: scale * 0.72, ry: scale * 0.84, seed: 3.4, spd: -0.06, wob: 0.085, col: pal.washVerdigris, rot: -0.40 },
        { x: cx + scale * 0.08 + s2.x * 48, y: cy + scale * 0.44 + s2.y * 34, rx: scale * 0.62, ry: scale * 0.46, seed: 5.0, spd: 0.08, wob: 0.105, col: pal.washVermilion, rot: 0.12 },
        { x: cx - scale * 0.36 + s2.x * 28, y: cy - scale * 0.46 + s0.y * 26, rx: scale * 0.58, ry: scale * 0.48, seed: 6.3, spd: -0.07, wob: 0.095, col: pal.washIndigo, rot: -0.18 },
        { x: cx + scale * 0.68 - s0.x * 24, y: cy + scale * 0.18 - s2.y * 22, rx: scale * 0.52, ry: scale * 0.64, seed: 7.7, spd: 0.055, wob: 0.10, col: pal.washSienna, rot: 0.48 },
        { x: cx - scale * 0.74 - s1.x * 20, y: cy - scale * 0.06 + s2.y * 26, rx: scale * 0.54, ry: scale * 0.44, seed: 9.1, spd: -0.05, wob: 0.09, col: pal.washMoss, rot: -0.35 },
        { x: cx + (s0.x + s1.x) * scale * 0.35, y: cy + (s0.y + s2.y) * scale * 0.35, rx: scale * (0.48 + energy * 0.16), ry: scale * (0.42 + energy * 0.14), seed: 11.4, spd: 0.09, wob: 0.11, col: pal.washOchre, rot: 0.22 }
      ];

      for (const p of pools) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot + Math.sin(this.t * 0.12 + p.seed) * 0.08);
        this.traceOrganicBlob(ctx, 0, 0, p.rx, p.ry, p.seed + this.t * p.spd, p.wob, 52);
        ctx.fillStyle = p.col;
        ctx.fill();

        this.traceOrganicBlob(ctx, p.rx * 0.06, -p.ry * 0.05, p.rx * 0.74, p.ry * 0.72, p.seed * 1.4 - this.t * p.spd * 0.8, p.wob * 1.15, 44);
        ctx.globalAlpha = 0.65;
        ctx.fill();
        ctx.restore();
      }

      if (this.threeBody.syzygyAmount > 0.45) {
        const syz = Math.min(1, (this.threeBody.syzygyAmount - 0.45) * 1.85);
        ctx.save();
        ctx.translate(cx, cy);
        this.traceOrganicBlob(ctx, 0, 0, scale * (0.58 + syz * 0.36), scale * (0.48 + syz * 0.28), this.t * 0.35 + 1.5, 0.11, 52);
        ctx.fillStyle = pal.syzygyPool;
        ctx.globalAlpha = syz;
        ctx.fill();
        ctx.restore();
      }

      // Feixes de linhas orgânicas de xilogravura deformados pelo campo gravitacional dos 3 Sóis
      const suns = this.threeBody.suns;
      const ribbonCount = 15;
      for (let li = 0; li < ribbonCount; li++) {
        const frac = (li + 0.5) / ribbonCount;
        const baseY = h * (0.06 + frac * 0.88);
        ctx.beginPath();
        const segs = 68;
        for (let s = 0; s <= segs; s++) {
          const u = s / segs;
          const x = -20 + u * (w + 40);
          let y = baseY + Math.sin(u * 3.4 + li * 0.7 + this.t * 0.22) * 14;

          const nx = (x - cx) / scale;
          const ny = (y - cy) / scale;
          for (let k = 0; k < 3; k++) {
            const sun = suns[k];
            const dx = nx - sun.x;
            const dy = ny - sun.y;
            const d2 = dx * dx + dy * dy + 0.045;
            const deflect = (sun.m * 28) / d2;
            y += (dy / Math.sqrt(d2)) * Math.min(54, deflect);
          }
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = li % 4 === 0 ? pal.inkWarm : pal.inkSoft;
        ctx.lineWidth = li % 4 === 0 ? 1.15 : 0.72;
        ctx.stroke();
      }

      const grain = this.buildGrain(ctx);
      if (grain) {
        ctx.fillStyle = grain;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
    }

    // 2. Os Três Sóis em Escala Monumental
    drawThreeBodySystem(ctx, cx, cy, scale, pal, metrics) {
      const energy = metrics.kineticEnergy || 0;
      const shock = this.engine.shockwave || 0;
      const suns = this.threeBody.suns;
      const sunColors = [pal.accent, pal.vermilion, pal.verdigris];
      const pts = suns.map((s) => ({ x: cx + s.x * scale, y: cy + s.y * scale }));

      ctx.save();

      for (let i = 0; i < 3; i++) {
        const tr = suns[i].trail;
        if (tr.length < 3) continue;
        for (let k = 1; k < tr.length; k++) {
          const frac = k / tr.length;
          ctx.beginPath();
          ctx.moveTo(cx + tr[k - 1].x * scale, cy + tr[k - 1].y * scale);
          ctx.lineTo(cx + tr[k].x * scale, cy + tr[k].y * scale);
          ctx.strokeStyle = sunColors[i];
          ctx.globalAlpha = frac * 0.44;
          ctx.lineWidth = 1.0 + frac * 5.2;
          ctx.lineCap = "round";
          ctx.stroke();
        }
      }

      for (let i = 0; i < 3; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % 3];
        const mx = (a.x + b.x) * 0.5 + Math.sin(this.t * 0.7 + i * 2.4) * 44;
        const my = (a.y + b.y) * 0.5 + Math.cos(this.t * 0.6 + i * 1.9) * 44;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.strokeStyle = sunColors[i];
        ctx.globalAlpha = 0.24 + this.threeBody.syzygyAmount * 0.4;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      for (let i = 0; i < 3; i++) {
        const s = suns[i];
        const sx = pts[i].x;
        const sy = pts[i].y;
        const col = sunColors[i];
        const rad = s.r * (1 + energy * 0.22 + shock * 0.26);

        this.traceOrganicBlob(ctx, sx, sy, rad * 2.15, rad * 1.85, this.t * 0.4 + i * 2.3, 0.09, 44);
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.10;
        ctx.fill();

        this.traceOrganicBlob(ctx, sx, sy, rad * 1.62, rad * 1.54, this.t * 0.5 + i * 1.7, 0.075, 42);
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 1.15;
        ctx.stroke();

        ctx.globalAlpha = 0.96;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();

        const eAng = this.t * (0.28 + i * 0.11) * (i % 2 === 0 ? 1 : -1) + i * 1.9;
        ctx.save();
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.clip();
        ctx.beginPath();
        ctx.arc(sx + Math.cos(eAng) * rad * 0.42, sy + Math.sin(eAng) * rad * 0.42, rad * 0.78, 0, Math.PI * 2);
        ctx.fillStyle = pal.voidCore;
        ctx.globalAlpha = 0.86;
        ctx.fill();
        ctx.restore();
      }

      if (shock > 0.015) {
        const rr = (1 - shock) * scale * 1.65 + 24;
        this.traceOrganicBlob(ctx, cx, cy, rr * 1.1, rr * 0.88, this.t * 2.8, 0.095, 56);
        ctx.strokeStyle = pal.accent;
        ctx.globalAlpha = shock * 0.72;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      ctx.restore();
    }

    draw(points, metrics) {
      const dt = 0.016;
      this.t += dt;
      this.threeBody.step(dt, metrics.kineticEnergy || 0, this.engine.shockwave || 0);
      this.era = this.threeBody.era;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = this.canvas.clientWidth || 360;
      const h = this.canvas.clientHeight || 300;
      if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
        this.canvas.width = Math.floor(w * dpr);
        this.canvas.height = Math.floor(h * dpr);
      }

      const ctx = this.ctx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const pal = readPalette();

      const cx = w * 0.5;
      const cy = h * 0.5;
      const scale = Math.min(w, h) * 0.42;
      const editZones = this.isZoneEditMode();

      this.drawMonumentalCanvas(ctx, w, h, cx, cy, scale, pal);
      this.drawThreeBodySystem(ctx, cx, cy, scale, pal, metrics);

      // Campos de Força (espirais orgânicas)
      for (const ff of this.engine.forceFields) {
        const fx = cx + ff.x * scale;
        const fy = cy + ff.y * scale;
        const fr = ff.r * scale * 0.56;
        const col = ff.type === "attractor" ? pal.accent : ff.type === "repulsor" ? pal.vermilion : pal.indigo;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(this.t * (ff.type === "vortex" ? 1.2 : ff.type === "attractor" ? -0.45 : 0.45));
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let s = 0; s <= 46; s++) {
          const u = s / 46;
          const a = u * Math.PI * 3.8;
          const rr = u * fr * 0.82;
          const x = Math.cos(a) * rr;
          const y = Math.sin(a) * rr;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Zonas Tonais Abstratas de Alto Contraste (6 arquétipos Kandinsky/Miró/Hilma, zero estrela-do-mar)
      for (let zi = 0; zi < this.engine.zones.length; zi++) {
        const z = this.engine.zones[zi];
        const zx = cx + z.x * scale;
        const zy = cy + z.y * scale;
        const zr = z.r * scale;
        const col = pal.zoneVivid[zi % pal.zoneVivid.length];
        const col2 = pal.zoneVivid[(zi + 3) % pal.zoneVivid.length];
        const m = this.getZoneMorph(z, zi);

        m.rot += m.rotSpd * dt;
        m.progress += m.speed * dt * (z.active ? 2.2 : 1.0);
        m.pulse = Math.max(0, m.pulse - dt * 1.8);
        if (m.progress >= 1.0) {
          m.progress = 0;
          m.from = m.to;
          m.to = (m.to + 1 + Math.floor(this.nextRand() * 5)) % 6;
          m.speed = 0.11 + this.nextRand() * 0.16;
          m.stretch = 0.78 + this.nextRand() * 0.42;
        }

        const u = m.progress * m.progress * (3 - 2 * m.progress);
        const popScale = 1 + m.pulse * 0.16 + (z.active ? 0.08 : 0);

        ctx.save();
        ctx.translate(zx, zy);
        ctx.rotate(m.rot);
        ctx.scale(popScale, popScale * (0.86 + 0.14 * Math.sin(this.t * 0.4 + m.phase)));

        // Transição suave (crossfade + rotação orgânica) entre dois arquétipos abstratos
        this.drawAbstractZoneForm(ctx, m.from, zr, col, col2, pal.ink, z.active, 1 - u);
        ctx.rotate(0.35 * u);
        this.drawAbstractZoneForm(ctx, m.to, zr, col, col2, pal.ink, z.active, u);

        if (editZones) {
          ctx.beginPath();
          ctx.arc(0, 0, zr * 1.05, 0, Math.PI * 2);
          ctx.setLineDash([4, 5]);
          ctx.strokeStyle = pal.ink;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 1.0;
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();

        // Etiqueta discreta gravada sem medalhão de botão
        ctx.save();
        ctx.fillStyle = pal.ink;
        ctx.globalAlpha = z.active ? 1.0 : 0.85;
        ctx.font = '600 10px "Iowan Old Style", Georgia, serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`+${z.noteOffset}`, zx, zy);
        ctx.restore();
      }

      // Ondas orgânicas coloridas de disparo
      for (let i = this.zoneRipples.length - 1; i >= 0; i--) {
        const rp = this.zoneRipples[i];
        rp.life -= 0.022;
        if (rp.life <= 0) { this.zoneRipples.splice(i, 1); continue; }
        const zi = Math.max(0, this.engine.zones.findIndex((z) => z.id === rp.id));
        const col = pal.zoneVivid[zi % pal.zoneVivid.length];
        ctx.save();
        const rr = (rp.r + (1 - rp.life) * 0.28) * scale;
        this.traceOrganicBlob(ctx, cx + rp.x * scale, cy + rp.y * scale, rr * 1.06, rr * 0.94, rp.phase + this.t, 0.11, 46);
        ctx.strokeStyle = col;
        ctx.globalAlpha = rp.life * 0.82;
        ctx.lineWidth = 1.9;
        ctx.stroke();
        ctx.restore();
      }

      // Trilhas caligráficas dos corpos musicais
      this.engine.trails.forEach((trail, idx) => {
        if (trail.length < 2) return;
        const col = pal.colors[idx % pal.colors.length];
        for (let i = 1; i < trail.length; i++) {
          const frac = i / trail.length;
          ctx.beginPath();
          ctx.moveTo(cx + trail[i - 1].x * scale, cy + trail[i - 1].y * scale);
          ctx.lineTo(cx + trail[i].x * scale, cy + trail[i].y * scale);
          ctx.strokeStyle = col;
          ctx.globalAlpha = frac * 0.56;
          ctx.lineWidth = 0.8 + frac * 2.8;
          ctx.lineCap = "round";
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      });

      // Pêndulos
      if (this.engine.activeLayers.pendulum) {
        const chains = this.engine.getPendulumChains();
        chains.forEach((chain, pIdx) => {
          const col = pal.colors[pIdx % pal.colors.length];
          ctx.save();
          ctx.beginPath();
          chain.forEach((n, i) => {
            const px = cx + n.x * scale, py = cy + n.y * scale;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.strokeStyle = pal.arm;
          ctx.lineWidth = 1.3;
          ctx.stroke();

          const pv = chain[0];
          ctx.beginPath();
          ctx.arc(cx + pv.x * scale, cy + pv.y * scale, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = pal.accent;
          ctx.fill();

          for (let i = 1; i < chain.length; i++) {
            const n = chain[i];
            const isTip = i === chain.length - 1;
            const px = cx + n.x * scale, py = cy + n.y * scale;
            const r = isTip ? 9.2 : 5.2;
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fillStyle = col;
            ctx.fill();
            ctx.beginPath();
            ctx.arc(px + r * 0.28, py - r * 0.2, r * 0.48, 0, Math.PI * 2);
            ctx.fillStyle = pal.voidCore;
            ctx.fill();
          }
          ctx.restore();
        });
      }

      // Órbitas
      if (this.engine.activeLayers.orbit) {
        this.engine.bodies.forEach((b, idx) => {
          const col = pal.colors[(idx + 1) % pal.colors.length];
          const px = cx + b.x * scale, py = cy + b.y * scale;
          const rad = 7.6;
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(px, py, rad * 1.85, rad * 0.85, this.t * 0.7 + idx, 0, Math.PI * 2);
          ctx.strokeStyle = col;
          ctx.globalAlpha = 0.42;
          ctx.lineWidth = 1.0;
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(px - rad * 0.25, py + rad * 0.18, rad * 0.46, 0, Math.PI * 2);
          ctx.fillStyle = pal.voidCore;
          ctx.fill();
          ctx.restore();
        });
      }

      // Partículas
      if (this.engine.activeLayers.particles) {
        this.engine.particles.forEach((pt, idx) => {
          const col = pal.colors[(idx + 2) % pal.colors.length];
          const px = cx + pt.x * scale, py = cy + pt.y * scale;
          const rad = Math.max(4.8, pt.r * scale * 0.86);
          ctx.save();
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(px + rad * 0.22, py - rad * 0.2, rad * 0.4, 0, Math.PI * 2);
          ctx.fillStyle = pal.voidCore;
          ctx.fill();
          ctx.restore();
        });
      }
    }
  }

  window.KinetixCanvasView = KinetixCanvasView;
})();
