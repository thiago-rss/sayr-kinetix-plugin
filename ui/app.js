// Sayr Kinetix — UI Controller, 12 Artefatos Físicos, Animated Esoteric Knobs & JUCE Bridge
(function () {
  function callNative(name, ...args) {
    try {
      if (window.__JUCE__ && window.__JUCE__.backend && window.__JUCE__.backend.emitEvent) {
        return new Promise((resolve) => {
          const id = Math.floor(Math.random() * 1e9);
          const off = window.__JUCE__.backend.addEventListener("__juce__complete", (ev) => {
            if (ev && ev.promiseId === id) {
              window.__JUCE__.backend.removeEventListener(off);
              resolve(ev.result);
            }
          });
          window.__JUCE__.backend.emitEvent("__juce__invoke", { name, params: args, resultId: id });
        });
      }
    } catch (_) {}
    return Promise.resolve(null);
  }

  const PRESETS = {
    "pendulum-microtonal": { layers: { pendulum: true, orbit: false, particles: false }, engine: 0, scale: 3, grav: 1.15, damp: 8, slew: 0.22, zones: [{ x: -0.42, y: 0.18, r: 0.17, noteOffset: 0 }, { x: 0.42, y: 0.15, r: 0.17, noteOffset: 7 }, { x: 0, y: 0.46, r: 0.15, noteOffset: 12 }], ff: [] },
    "orbit-drone": { layers: { pendulum: false, orbit: true, particles: false }, engine: 2, scale: 0, grav: 0.85, damp: 6, slew: 0.45, zones: [{ x: -0.35, y: -0.25, r: 0.20, noteOffset: 0 }, { x: 0.35, y: 0.25, r: 0.20, noteOffset: 5 }], ff: [] },
    "particles-percussive": { layers: { pendulum: false, orbit: false, particles: true }, engine: 0, scale: 4, grav: 1.35, damp: 6, slew: 0.12, zones: [{ x: -0.52, y: 0.42, r: 0.18, noteOffset: 0 }, { x: 0.52, y: 0.42, r: 0.18, noteOffset: 5 }, { x: -0.45, y: -0.38, r: 0.16, noteOffset: 7 }, { x: 0.45, y: -0.38, r: 0.16, noteOffset: 12 }], ff: [] },
    "vortex-hijaz": { layers: { pendulum: false, orbit: true, particles: false }, engine: 0, scale: 5, grav: 1.05, damp: 8, slew: 0.28, zones: [{ x: -0.45, y: 0, r: 0.16, noteOffset: 0 }, { x: 0.45, y: 0, r: 0.16, noteOffset: 7 }, { x: 0, y: -0.45, r: 0.16, noteOffset: 12 }], ff: [{ type: "vortex", x: 0.25, y: -0.15, strength: 0.85, r: 0.32 }] },
    "hybrid-collider": { layers: { pendulum: true, orbit: true, particles: true }, engine: 1, scale: 2, grav: 1.25, damp: 8, slew: 0.18, zones: [{ x: -0.5, y: 0.2, r: 0.15, noteOffset: 0 }, { x: 0.5, y: 0.2, r: 0.15, noteOffset: 7 }, { x: 0, y: -0.48, r: 0.15, noteOffset: 10 }], ff: [{ type: "attractor", x: 0, y: 0.22, strength: 0.75, r: 0.30 }] },
    "zero-g-crystal": { layers: { pendulum: false, orbit: false, particles: true }, engine: 1, scale: 0, grav: 0.22, damp: 4, slew: 0.55, zones: [{ x: -0.55, y: -0.4, r: 0.16, noteOffset: 0 }, { x: 0.55, y: -0.4, r: 0.16, noteOffset: 4 }, { x: -0.55, y: 0.4, r: 0.16, noteOffset: 7 }, { x: 0.55, y: 0.4, r: 0.16, noteOffset: 12 }], ff: [{ type: "repulsor", x: 0, y: 0, strength: 0.65, r: 0.28 }] },
    "double-whip": { layers: { pendulum: true, orbit: false, particles: false }, engine: 1, scale: 6, grav: 1.95, damp: 4, slew: 0.10, pendLinks: 5, zones: [{ x: -0.35, y: 0.35, r: 0.18, noteOffset: 0 }, { x: 0.35, y: 0.35, r: 0.18, noteOffset: 5 }], ff: [] },
    "nebula-pad": { layers: { pendulum: false, orbit: true, particles: false }, engine: 2, scale: 2, grav: 0.45, damp: 10, slew: 0.72, zones: [{ x: -0.38, y: 0, r: 0.22, noteOffset: 0 }, { x: 0.38, y: 0, r: 0.22, noteOffset: 7 }], ff: [] },
    "saba-attractor": { layers: { pendulum: false, orbit: true, particles: false }, engine: 0, scale: 6, grav: 1.10, damp: 8, slew: 0.30, zones: [{ x: -0.32, y: 0.22, r: 0.16, noteOffset: 0 }, { x: 0.42, y: -0.22, r: 0.16, noteOffset: 4 }], ff: [{ type: "attractor", x: -0.32, y: 0.22, strength: 0.9, r: 0.28 }] },
    "binary-storm": { layers: { pendulum: false, orbit: false, particles: true }, engine: 1, scale: 1, grav: 1.50, damp: 4, slew: 0.14, zones: [{ x: 0, y: -0.42, r: 0.16, noteOffset: 0 }, { x: 0, y: 0.42, r: 0.16, noteOffset: 7 }], ff: [{ type: "attractor", x: -0.35, y: 0, strength: 0.95, r: 0.26 }, { type: "repulsor", x: 0.35, y: 0, strength: 0.95, r: 0.26 }] },
    "bayati-pendula": { layers: { pendulum: true, orbit: false, particles: false }, engine: 0, scale: 4, grav: 0.92, damp: 6, slew: 0.32, pendCount: 2, zones: [{ x: -0.46, y: 0.1, r: 0.16, noteOffset: 0 }, { x: 0, y: 0.48, r: 0.16, noteOffset: 5 }, { x: 0.46, y: 0.1, r: 0.16, noteOffset: 7 }], ff: [] },
    "cosmic-clockwork": { layers: { pendulum: true, orbit: true, particles: true }, engine: 0, scale: 3, grav: 0.95, damp: 6, slew: 0.25, zones: [{ x: -0.45, y: 0.35, r: 0.15, noteOffset: 0 }, { x: 0.45, y: -0.35, r: 0.15, noteOffset: 7 }, { x: 0, y: 0, r: 0.14, noteOffset: 12 }], ff: [{ type: "vortex", x: -0.38, y: -0.22, strength: 0.75, r: 0.26 }, { type: "vortex", x: 0.38, y: 0.22, strength: -0.75, r: 0.26 }] }
  };

  const state = {
    running: true,
    autoImpulse: false,
    editZones: false,
    grav: 1.0,
    damp: 8,
    slew: 0.25,
    bpm: 35,
    cutoff: 3600,
    reso: 0.28,
    delayMix: 0.28,
    attackMs: 25,
    releaseSec: 0.45,
    lastCollisionMs: 0,
    lastAutoMs: 0,
    lastModMs: 0
  };

  const engine = new window.KinetixPhysicsEngine();
  const canvas = document.getElementById("kinetix-canvas");
  const view = new window.KinetixCanvasView(
    canvas,
    engine,
    () => state.editZones,
    () => { document.getElementById("val-zones").textContent = String(engine.zones.length); }
  );

  // Esoteric hand-inked SVG knob factory
  const knobRegistry = [];
  function createEsotericKnob(container, cfg) {
    const el = document.createElement("div");
    el.className = "esoteric-knob";
    let ticks = "";
    for (let i = 0; i <= 10; i++) {
      const a = ((-225 + i * 27) * Math.PI) / 180;
      const x1 = (24 + Math.cos(a) * 20.5).toFixed(1), y1 = (24 + Math.sin(a) * 20.5).toFixed(1);
      const x2 = (24 + Math.cos(a) * 22.8).toFixed(1), y2 = (24 + Math.sin(a) * 22.8).toFixed(1);
      ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-opacity="0.28" stroke-width="0.85"/>`;
    }
    el.innerHTML = `
      <svg viewBox="0 0 48 48">
        ${ticks}
        <circle cx="24" cy="24" r="18.5" fill="none" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.0"/>
        <path class="k-arc" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round"/>
        <g class="k-glyph" transform="translate(24,24)">${cfg.glyph}</g>
      </svg>
      <span class="k-val"></span>
      <span class="k-lbl">${cfg.label}</span>
    `;
    container.appendChild(el);

    const arc = el.querySelector(".k-arc");
    const glyph = el.querySelector(".k-glyph");
    const valEl = el.querySelector(".k-val");

    function norm() {
      return (cfg.get() - cfg.min) / Math.max(1e-6, cfg.max - cfg.min);
    }

    function render() {
      const n = Math.max(0, Math.min(1, norm()));
      const startA = (-225 * Math.PI) / 180;
      const endA = startA + n * ((270 * Math.PI) / 180);
      const r = 19;
      const x0 = 24 + Math.cos(startA) * r, y0 = 24 + Math.sin(startA) * r;
      const x1 = 24 + Math.cos(endA) * r, y1 = 24 + Math.sin(endA) * r;
      const large = n * 270 > 180 ? 1 : 0;
      arc.setAttribute("d", `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`);
      const deg = -135 + n * 270;
      glyph.setAttribute("transform", `translate(24,24) rotate(${deg.toFixed(1)})`);
      valEl.textContent = cfg.fmt(cfg.get());
    }

    let startY = 0, startVal = 0;
    el.addEventListener("pointerdown", (ev) => {
      el.setPointerCapture(ev.pointerId);
      startY = ev.clientY;
      startVal = cfg.get();
    });
    el.addEventListener("pointermove", (ev) => {
      if (ev.buttons === 0) return;
      const delta = (startY - ev.clientY) / 130;
      const next = Math.max(cfg.min, Math.min(cfg.max, startVal + delta * (cfg.max - cfg.min)));
      cfg.set(next);
      render();
    });
    el.addEventListener("dblclick", () => {
      cfg.set(cfg.def);
      render();
    });

    render();
    knobRegistry.push(render);
  }

  function pushSynthParams() {
    callNative("setSynthParams", state.cutoff, state.reso, state.delayMix, state.attackMs, state.releaseSec, state.slew);
  }

  const physContainer = document.getElementById("knobs-physics");
  createEsotericKnob(physContainer, {
    label: "Gravidade", min: 0.2, max: 2.5, def: 1.0,
    get: () => state.grav, set: (v) => { state.grav = v; engine.gravity = v; },
    fmt: (v) => `${v.toFixed(2)}G`,
    glyph: `<circle r="3.8" fill="var(--accent)"/><circle cx="-6" cy="5" r="2" fill="var(--vermilion)"/><circle cx="6" cy="4" r="1.8" fill="var(--verdigris)"/><ellipse rx="11" ry="4.5" fill="none" stroke="var(--ink)" stroke-opacity="0.7" stroke-width="1.0"/><line x1="0" y1="-13" x2="0" y2="-6" stroke="var(--accent)" stroke-width="1.4"/>`
  });
  createEsotericKnob(physContainer, {
    label: "Atrito", min: 0, max: 100, def: 8,
    get: () => state.damp, set: (v) => { state.damp = v; engine.damping = 1 - (v / 100) * 0.012; },
    fmt: (v) => `${Math.round(v)}%`,
    glyph: `<polygon points="0,-11 9.5,6.5 -9.5,6.5" fill="none" stroke="var(--ink)" stroke-width="1.15"/><circle r="2.5" fill="var(--verdigris)"/>`
  });
  createEsotericKnob(physContainer, {
    label: "Slew", min: 0.05, max: 0.95, def: 0.25,
    get: () => state.slew, set: (v) => { state.slew = v; pushSynthParams(); },
    fmt: (v) => v.toFixed(2),
    glyph: `<path d="M-9,5 Q0,-11 9,5" fill="none" stroke="var(--ink)" stroke-width="1.2"/><circle cy="-6" r="2.2" fill="var(--accent)"/>`
  });
  createEsotericKnob(physContainer, {
    label: "Pulso BPM", min: 15, max: 140, def: 35,
    get: () => state.bpm, set: (v) => { state.bpm = v; },
    fmt: (v) => `${Math.round(v)}`,
    glyph: `<rect x="-7" y="-7" width="14" height="14" transform="rotate(45)" fill="none" stroke="var(--ink)" stroke-width="1.1"/><line x1="0" y1="0" x2="0" y2="-11.5" stroke="var(--vermilion)" stroke-width="1.4"/>`
  });

  const synthContainer = document.getElementById("knobs-synth");
  createEsotericKnob(synthContainer, {
    label: "Cutoff", min: 200, max: 12000, def: 3600,
    get: () => state.cutoff, set: (v) => { state.cutoff = v; pushSynthParams(); },
    fmt: (v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${Math.round(v)}`,
    glyph: `<circle r="8.5" fill="none" stroke="var(--ink)" stroke-width="1.0"/><path d="M0,-8.5 A8.5,8.5 0 0,1 0,8.5 Z" fill="var(--accent)" fill-opacity="0.35"/><line x1="0" y1="-12" x2="0" y2="-5" stroke="var(--accent)" stroke-width="1.4"/>`
  });
  createEsotericKnob(synthContainer, {
    label: "Reso", min: 0.05, max: 0.85, def: 0.28,
    get: () => state.reso, set: (v) => { state.reso = v; pushSynthParams(); },
    fmt: (v) => `${Math.round(v * 100)}%`,
    glyph: `<circle r="8" fill="none" stroke="var(--ink)" stroke-width="1.05"/><path d="M0,-12 L3,-3 L0,-5 L-3,-3 Z" fill="var(--vermilion)"/>`
  });
  createEsotericKnob(synthContainer, {
    label: "Delay / Halo", min: 0, max: 0.75, def: 0.28,
    get: () => state.delayMix, set: (v) => { state.delayMix = v; pushSynthParams(); },
    fmt: (v) => `${Math.round(v * 100)}%`,
    glyph: `<circle r="10" fill="none" stroke="var(--ink)" stroke-dasharray="2.5 2.5" stroke-width="1.05"/><circle r="4.5" fill="none" stroke="var(--verdigris)" stroke-width="1.25"/><circle r="1.6" fill="var(--accent)"/>`
  });
  createEsotericKnob(synthContainer, {
    label: "Attack", min: 5, max: 800, def: 25,
    get: () => state.attackMs, set: (v) => { state.attackMs = v; pushSynthParams(); },
    fmt: (v) => `${Math.round(v)}ms`,
    glyph: `<path d="M-9,7 L-2,-9 L9,7" fill="none" stroke="var(--ink)" stroke-width="1.15"/><circle cx="-2" cy="-9" r="2.2" fill="var(--accent)"/>`
  });
  createEsotericKnob(synthContainer, {
    label: "Release", min: 0.08, max: 3.0, def: 0.45,
    get: () => state.releaseSec, set: (v) => { state.releaseSec = v; pushSynthParams(); },
    fmt: (v) => `${v.toFixed(2)}s`,
    glyph: `<path d="M-9,-7 Q2,-6 9,8" fill="none" stroke="var(--ink)" stroke-width="1.2"/><circle cx="-9" cy="-7" r="2.2" fill="var(--indigo)"/>`
  });

  function syncLayerButtons() {
    document.querySelectorAll("#layer-group button[data-layer]").forEach((btn) => {
      btn.classList.toggle("is-active", !!engine.activeLayers[btn.dataset.layer]);
    });
    const allOn = engine.activeLayers.pendulum && engine.activeLayers.orbit && engine.activeLayers.particles;
    document.getElementById("btn-all-layers").classList.toggle("is-active", allOn);
  }

  function applyPreset(key) {
    const p = PRESETS[key];
    if (!p) return;
    engine.activeLayers = { ...p.layers };
    engine.gravity = p.grav;
    state.grav = p.grav;
    state.damp = p.damp;
    engine.damping = 1 - (p.damp / 100) * 0.012;
    state.slew = p.slew;
    if (p.pendCount) { engine.setPopulation({ pendulumCount: p.pendCount }); document.getElementById("rng-pend-count").value = p.pendCount; document.getElementById("val-pend-count").textContent = p.pendCount; }
    if (p.pendLinks) { engine.setPopulation({ pendulumLinks: p.pendLinks }); document.getElementById("rng-pend-links").value = p.pendLinks; document.getElementById("val-pend-links").textContent = p.pendLinks; }
    engine.zones = p.zones.map((z, idx) => ({ id: `z${idx + 1}`, x: z.x, y: z.y, r: z.r, active: false, noteOffset: z.noteOffset }));
    engine.forceFields = p.ff.map((f, idx) => ({ id: `ff${idx}`, ...f }));
    engine.resetActiveLayers();
    engine.exciteAll(1.1);

    document.getElementById("val-zones").textContent = String(engine.zones.length);
    document.getElementById("sel-scale").value = String(p.scale);
    document.querySelectorAll("#engine-group button").forEach((b) => b.classList.toggle("is-active", Number(b.dataset.engine) === p.engine));
    syncLayerButtons();
    knobRegistry.forEach((fn) => fn());

    callNative("setEngine", p.engine);
    callNative("setScale", p.scale);
    pushSynthParams();
  }

  // Bind Top & Harmony Controls
  document.getElementById("btn-run").addEventListener("click", (ev) => {
    state.running = !state.running;
    const btn = ev.currentTarget;
    const lbl = btn.querySelector("span");
    if (lbl) lbl.textContent = state.running ? "Pausar" : "Iniciar";
    btn.classList.toggle("is-active", state.running);
    document.getElementById("status-pill").textContent = state.running ? "Ativo" : "Pausado";
    callNative("setRunning", state.running);
  });
  document.getElementById("btn-excite").addEventListener("click", () => {
    engine.exciteAll(1.2);
    callNative("triggerNote", 0, 0.82, 0.35, 0.72);
    setTimeout(() => callNative("triggerNote", 4, 0.72, 0.65, 0.65), 95);
  });
  document.getElementById("btn-impulse").addEventListener("click", () => {
    engine.applyImpulse(0.95);
    callNative("triggerNote", Math.floor(Math.random() * 8), 0.78, 0.5, 0.7);
  });
  document.getElementById("btn-auto").addEventListener("click", (ev) => {
    state.autoImpulse = !state.autoImpulse;
    ev.target.classList.toggle("is-active", state.autoImpulse);
  });
  document.getElementById("btn-reset").addEventListener("click", () => engine.resetActiveLayers());
  document.getElementById("btn-panic").addEventListener("click", () => callNative("panic"));
  document.getElementById("btn-paper").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-paper") === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-paper", next);
  });
  const hudToggle = document.getElementById("btn-hud-toggle");
  if (hudToggle) {
    hudToggle.addEventListener("click", () => {
      const layer = document.getElementById("hud-layer");
      const zen = layer.classList.toggle("is-zen");
      hudToggle.classList.toggle("is-active", zen);
    });
  }

  document.querySelectorAll("#layer-group button[data-layer]").forEach((btn) => {
    btn.addEventListener("click", () => {
      engine.toggleLayer(btn.dataset.layer);
      syncLayerButtons();
    });
  });
  document.getElementById("btn-all-layers").addEventListener("click", () => {
    engine.enableAllLayers();
    syncLayerButtons();
  });

  document.querySelectorAll("#engine-group button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#engine-group button").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      callNative("setEngine", Number(btn.dataset.engine));
    });
  });

  document.getElementById("sel-scale").addEventListener("change", (ev) => callNative("setScale", Number(ev.target.value)));
  document.getElementById("sel-root").addEventListener("change", (ev) => callNative("setRoot", Number(ev.target.value)));
  document.getElementById("sel-preset").addEventListener("change", (ev) => {
    if (ev.target.value) applyPreset(ev.target.value);
  });
  document.querySelectorAll(".recipe-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById("sel-preset").value = btn.dataset.preset;
      applyPreset(btn.dataset.preset);
    });
  });

  document.getElementById("btn-zone-dec").addEventListener("click", () => {
    engine.setZoneCount(Math.max(0, engine.zones.length - 1));
    document.getElementById("val-zones").textContent = String(engine.zones.length);
  });
  document.getElementById("btn-zone-inc").addEventListener("click", () => {
    engine.setZoneCount(Math.min(12, engine.zones.length + 1));
    document.getElementById("val-zones").textContent = String(engine.zones.length);
  });
  document.getElementById("btn-zone-clear").addEventListener("click", () => {
    engine.setZoneCount(0);
    document.getElementById("val-zones").textContent = "0";
  });
  document.getElementById("btn-zone-edit").addEventListener("click", (ev) => {
    state.editZones = !state.editZones;
    ev.currentTarget.classList.toggle("is-active", state.editZones);
    document.getElementById("hud-hint").textContent = state.editZones
      ? "Modo Zonas: clique para adicionar, arraste para mover, duplo clique para remover"
      : "Arraste corpos no palco · Ative \"Zonas\" para criar ou mover portais tonais";
  });

  document.getElementById("btn-ff-attractor").addEventListener("click", () => engine.addForceField("attractor"));
  document.getElementById("btn-ff-repulsor").addEventListener("click", () => engine.addForceField("repulsor"));
  document.getElementById("btn-ff-vortex").addEventListener("click", () => engine.addForceField("vortex"));
  document.getElementById("btn-ff-clear").addEventListener("click", () => engine.clearForceFields());

  function bindPop(id, valId, key) {
    const inp = document.getElementById(id);
    const lbl = document.getElementById(valId);
    inp.addEventListener("input", () => {
      const v = Number(inp.value);
      lbl.textContent = String(v);
      engine.setPopulation({ [key]: v });
    });
  }
  bindPop("rng-pend-count", "val-pend-count", "pendulumCount");
  bindPop("rng-pend-links", "val-pend-links", "pendulumLinks");
  bindPop("rng-orbit-count", "val-orbit-count", "orbitCount");
  bindPop("rng-part-count", "val-part-count", "particleCount");

  // Listen to native DSP telemetry
  if (window.__JUCE__ && window.__JUCE__.backend) {
    window.__JUCE__.backend.addEventListener("kinetixTelemetry", (t) => {
      if (!t) return;
      document.getElementById("hud-telemetry").textContent =
        `Vozes: ${t.voices || 0} · ${(t.lastHz || 261.6).toFixed(1)} Hz`;
    });
  }

  // Main 60fps Physics + Canvas + DSP Trigger Loop
  let lastT = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    if (state.running) {
      if (state.autoImpulse) {
        const intervalMs = 60000 / Math.max(15, state.bpm);
        if (now - state.lastAutoMs >= intervalMs) {
          state.lastAutoMs = now;
          engine.applyImpulse(0.72);
        }
      }

      const { metrics, points, zoneEvents } = engine.step(dt);

      for (const ev of zoneEvents) {
        if (ev.type === "enter") {
          const vel = Math.max(0.28, Math.min(0.95, 0.42 + metrics.speed * 0.55));
          const pan = Math.max(0.1, Math.min(0.9, ev.zone.x * 0.45 + 0.5));
          callNative("triggerNote", ev.zone.noteOffset, vel, pan, metrics.kineticEnergy);
          view.pushZoneRipple(ev.zone);
        }
      }

      if (metrics.collision > 0.22 && now - state.lastCollisionMs > 85) {
        state.lastCollisionMs = now;
        const deg = Math.round(metrics.x * 11);
        callNative("triggerNote", deg, Math.min(0.95, 0.35 + metrics.collision * 0.6), metrics.x, metrics.speed);
      }

      if (now - state.lastModMs > 33) {
        state.lastModMs = now;
        callNative("updateMod", metrics.x, metrics.y, metrics.speed, metrics.distCenter, metrics.kineticEnergy);
      }

      view.draw(points, metrics);
      const eraPill = document.getElementById("era-pill");
      if (eraPill && eraPill.dataset.era !== view.era) {
        eraPill.dataset.era = view.era;
        eraPill.classList.toggle("is-syzygy", view.era === "syzygy");
        eraPill.classList.toggle("is-chaos", view.era === "chaos");
        eraPill.textContent = view.era === "syzygy" ? "Sizígia" : view.era === "chaos" ? "Era Caótica" : "Era Estável";
      }
    } else {
      view.draw(engine.getPoints(), { kineticEnergy: 0, speed: 0, x: 0.5, y: 0.5, distCenter: 0, collision: 0 });
    }

    requestAnimationFrame(loop);
  }

  // Start alive with initial preset synced to C++ DSP and an audible welcome pluck
  applyPreset("pendulum-microtonal");
  setTimeout(() => {
    callNative("triggerNote", 0, 0.76, 0.42, 0.65);
    setTimeout(() => callNative("triggerNote", 4, 0.64, 0.62, 0.58), 160);
  }, 260);
  requestAnimationFrame(loop);
})();
