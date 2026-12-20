/**
 * Kaleido Potentiometer — The Tidal Prism (G1183)
 * Entry point & State Machine wiring.
 */

import { GameEngine, GAME_STATES } from './game.js';
import { THEME, hexAlpha, ICONS, createGlassButton, showToast } from './interface.js';
import { ParticlePool, CathedralBackground } from './particles.js';
import { PotentiometerBoard } from './potentiometer.js';
import { InputController } from './controls.js';
import { ShardManager } from './shards.js';
import { VoltageSystem } from './voltage.js';
import { TwinMotors } from './twinMotors.js';
import { StabilityController } from './player.js';
import { SymmetrySystem } from './symmetry.js';
import { TideSystem } from './tides.js';
import { createLevelRuntime, getLevelConfig } from './levels.js';
import { GameplayHUD } from './hud.js';
import { ScoreTracker } from './scoring.js';

const canvas = document.getElementById('game-canvas');
const uiRoot = document.getElementById('ui-root');

const engine = new GameEngine(canvas, {
  logicalWidth: 1280,
  logicalHeight: 720,
  maxDelta: 0.05,
});

const particles = new ParticlePool(240);
const background = new CathedralBackground();

const board = new PotentiometerBoard({ x: 640, y: 355, radius: 205 });
const voltageSystem = new VoltageSystem();
const twinMotors = new TwinMotors({ leftPos: { x: 200, y: 355 }, rightPos: { x: 1080, y: 355 } });
const stability = new StabilityController();
const symmetry = new SymmetrySystem();
const tides = new TideSystem();
const scoreTracker = new ScoreTracker();
const hud = new GameplayHUD(uiRoot, {
  onPause: () => engine.setState(GAME_STATES.PAUSED),
  onConfirm: () => {
    shardManager.confirmSelected();
    const net = board.getActiveNetwork();
    if (net) symmetry.alignTowardTarget(net.id, 0.75);
  },
  onSwitchNetwork: () => {
    if (board.switchNetwork(1)) {
      const net = board.getActiveNetwork();
      showToast(`Network: ${net.name}`, 1200);
    }
  },
  onToggleAssist: () => {
    const on = symmetry.toggleAssist();
    showToast(`Alignment Assist: ${on ? 'ON' : 'OFF'}`, 1300);
  },
  onNudgeShard: (delta) => {
    const shard = board.getSelectedShard();
    if (shard) {
      shardManager.nudgeShard(shard, delta);
    }
  },
});

const shardManager = new ShardManager(board, {
  onConfirmSound: () => showToast('Shard position confirmed', 1100),
  onInspectTarget: (info) => {
    const pct = Math.round(info.marker * 100);
    showToast(`Target Marker: ${pct}% along track`, 1800);
  },
});

engine.shared.particles = particles;
engine.shared.background = background;
engine.shared.audioUnlocked = false;
engine.shared.currentLevel = 1;
engine.shared.board = board;
engine.shared.stability = stability;
engine.shared.tides = tides;
engine.shared.symmetry = symmetry;
engine.shared.shardManager = shardManager;

function getNextUnlockedLevel() {
  try {
    const raw = localStorage.getItem('kaleido_progress_v1');
    if (!raw) return 1;
    const parsed = JSON.parse(raw);
    return Math.min(5, Math.max(1, Number(parsed.unlockedLevel) || 1));
  } catch {
    return 1;
  }
}

function drawMenuRoseWindow(ctx, cx, cy, radius, time) {
  ctx.save();
  ctx.translate(cx, cy);
  const glow = ctx.createRadialGradient(0, 0, radius * 0.15, 0, 0, radius * 1.15);
  glow.addColorStop(0, hexAlpha(THEME.GOLDEN_GLASS, 0.22));
  glow.addColorStop(0.55, hexAlpha(THEME.TURQUOISE, 0.14));
  glow.addColorStop(1, hexAlpha(THEME.MIDNIGHT_OCEAN, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.15, 0, Math.PI * 2);
  ctx.fill();

  const petals = 12;
  const palette = [THEME.TURQUOISE, THEME.CRYSTAL_BLUE, THEME.VIOLET_PRISM, THEME.ROSE_PINK, THEME.GOLDEN_GLASS];

  ctx.save();
  ctx.rotate(time * 0.05);
  for (let i = 0; i < petals; i++) {
    const a0 = (i / petals) * Math.PI * 2;
    const a1 = ((i + 1) / petals) * Math.PI * 2;
    const mid = (a0 + a1) * 0.5;
    ctx.fillStyle = hexAlpha(palette[i % palette.length], 0.26);
    ctx.strokeStyle = hexAlpha(THEME.PEARL_WHITE, 0.32);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a0) * radius * 0.32, Math.sin(a0) * radius * 0.32);
    ctx.lineTo(Math.cos(a0) * radius * 0.92, Math.sin(a0) * radius * 0.92);
    ctx.lineTo(Math.cos(mid) * radius, Math.sin(mid) * radius);
    ctx.lineTo(Math.cos(a1) * radius * 0.92, Math.sin(a1) * radius * 0.92);
    ctx.lineTo(Math.cos(a1) * radius * 0.32, Math.sin(a1) * radius * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = hexAlpha(THEME.GOLDEN_GLASS, 0.6);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function setupAudioHint() {
  let hint = document.getElementById('audio-hint');
  if (!hint) {
    hint = document.createElement('button');
    hint.id = 'audio-hint';
    hint.type = 'button';
    hint.className = 'audio-hint';
    hint.innerHTML = `${ICONS.sound}<span>Tap or press any key to enable sound</span>`;
    document.body.appendChild(hint);
  }
  const unlock = () => {
    engine.shared.audioUnlocked = true;
    hint.classList.add('is-hidden');
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  hint.addEventListener('click', unlock);
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
}

function runLoadingScreen(onReady) {
  const loader = document.createElement('div');
  loader.className = 'loading-screen';
  loader.innerHTML = `
    <div class="loading-title font-display">KALEIDO POTENTIOMETER</div>
    <div class="loading-bar-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
      <div class="loading-bar-fill"></div>
    </div>
  `;
  document.body.appendChild(loader);
  const fill = loader.querySelector('.loading-bar-fill');
  const bar = loader.querySelector('.loading-bar-track');

  let pct = 0;
  const step = () => {
    pct = Math.min(100, pct + 34);
    fill.style.width = `${pct}%`;
    bar.setAttribute('aria-valuenow', String(pct));
    if (pct < 100) {
      setTimeout(step, 70);
    } else {
      setTimeout(() => {
        loader.classList.add('is-done');
        onReady();
        setTimeout(() => loader.remove(), 450);
      }, 100);
    }
  };
  setTimeout(step, 50);
}

// --- MENU STATE ---
let menuKeyHandler = null;
const menuState = {
  enter(eng) {
    background.setPreset('menu');
    background.setTideMode('ebb');
    uiRoot.innerHTML = '';

    const overlay = document.createElement('div');
    overlay.className = 'menu-overlay screen-enter';
    const card = document.createElement('div');
    card.className = 'glass-panel glass-panel--arch glass-panel--shimmer menu-card';
    card.innerHTML = `
      <h1 class="menu-title">KALEIDO POTENTIOMETER</h1>
      <div class="menu-subtitle">THE TIDAL PRISM</div>
      <nav class="menu-nav" aria-label="Main Menu"></nav>
    `;
    const nav = card.querySelector('.menu-nav');

    const buttons = [
      createGlassButton({
        label: 'PLAY GAME',
        variant: 'primary',
        icon: ICONS.play,
        onClick: () => {
          const nextLvl = getNextUnlockedLevel();
          eng.shared.currentLevel = nextLvl;
          eng.setState(GAME_STATES.LEVEL_INTRO, { levelId: nextLvl });
        },
      }),
      createGlassButton({
        label: 'LEVEL SELECT',
        variant: 'secondary',
        icon: ICONS.shard,
        onClick: () => eng.setState(GAME_STATES.LEVEL_SELECT),
      }),
      createGlassButton({
        label: 'HOW TO PLAY',
        variant: 'secondary',
        icon: ICONS.axis,
        onClick: () => eng.setState(GAME_STATES.HOW_TO_PLAY),
      }),
      createGlassButton({
        label: 'SETTINGS',
        variant: 'secondary',
        icon: ICONS.sound,
        onClick: () => eng.setState(GAME_STATES.SETTINGS),
      }),
      createGlassButton({
        label: 'CREDITS',
        variant: 'secondary',
        icon: ICONS.pearl,
        onClick: () => eng.setState(GAME_STATES.CREDITS),
      }),
    ];

    buttons.forEach((b) => nav.appendChild(b));
    overlay.appendChild(card);
    uiRoot.appendChild(overlay);

    let focusIdx = 0;
    buttons[0].focus();
    menuKeyHandler = (e) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        focusIdx = (focusIdx + 1) % buttons.length;
        buttons[focusIdx].focus();
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        focusIdx = (focusIdx - 1 + buttons.length) % buttons.length;
        buttons[focusIdx].focus();
      } else if (e.key === 'Enter') {
        if (document.activeElement && nav.contains(document.activeElement)) {
          e.preventDefault();
          document.activeElement.click();
        }
      }
    };
    window.addEventListener('keydown', menuKeyHandler);
  },
  exit() {
    if (menuKeyHandler) {
      window.removeEventListener('keydown', menuKeyHandler);
      menuKeyHandler = null;
    }
    uiRoot.innerHTML = '';
  },
  update(dt, eng) {
    background.update(dt, particles, eng.logicalWidth, eng.logicalHeight);
    particles.update(dt, eng.logicalWidth, eng.logicalHeight);
  },
  render(ctx, eng) {
    background.render(ctx, eng.logicalWidth, eng.logicalHeight);
    drawMenuRoseWindow(ctx, eng.logicalWidth / 2, eng.logicalHeight / 2, 290, eng.elapsed);
    particles.render(ctx);
  },
};

// --- PLAYING STATE ---
let activeRuntime = null;
let dragTarget = null;
let tutorialStep = 0;
let levelElapsed = 0;

function initLevelSession(levelId) {
  activeRuntime = createLevelRuntime(levelId);
  const cfg = activeRuntime.config;
  engine.shared.currentLevel = cfg.id;
  engine.shared.activeRuntime = activeRuntime;

  background.setPreset(cfg.theme.backgroundPreset);
  board.setNetworks(activeRuntime.networks);
  symmetry.configure(activeRuntime.networks);
  tides.configure(cfg.tide);
  stability.reset(cfg.stability);
  scoreTracker.reset(cfg.attemptsAllowed);
  tutorialStep = 0;
  levelElapsed = 0;
}

const inputController = new InputController(engine, {
  onSelectShard: (delta) => {
    board.selectShardDelta(delta);
    if (activeRuntime?.config.id === 1 && tutorialStep === 0) tutorialStep = 1;
  },
  onSwitchNetwork: () => {
    if (board.switchNetwork(1)) {
      const net = board.getActiveNetwork();
      showToast(`Network: ${net.name}`, 1200);
    }
  },
  onConfirm: () => {
    shardManager.confirmSelected();
    const net = board.getActiveNetwork();
    if (net) symmetry.alignTowardTarget(net.id, 0.75);
  },
  onToggleAssist: () => {
    const on = symmetry.toggleAssist();
    showToast(`Alignment Assist: ${on ? 'ON' : 'OFF'}`, 1300);
  },
  onPause: () => {
    engine.setState(GAME_STATES.PAUSED);
  },
  onRestart: () => {
    initLevelSession(engine.shared.currentLevel);
    showToast('Chamber restarted', 1200);
  },
  onPointerDown: (x, y) => {
    const hit = shardManager.hitTest(x, y);
    if (!hit) return false;
    board.activeNetworkIndex = hit.networkIndex;
    board.selectedShardIndex = hit.shardIndex;
    if (hit.type === 'shard') {
      dragTarget = hit;
      if (activeRuntime?.config.id === 1 && tutorialStep === 0) tutorialStep = 1;
      return true;
    }
    return false;
  },
  onPointerDrag: (x, y) => {
    if (!dragTarget) return;
    shardManager.dragToPoint(dragTarget.shard, dragTarget.track, x, y);
    if (activeRuntime?.config.id === 1 && tutorialStep === 1) tutorialStep = 2;
  },
  onPointerUp: () => {
    dragTarget = null;
  },
});

const seenMechanicBanners = new Set();

function showMechanicBanner(text) {
  const banner = document.createElement('div');
  banner.className = 'glass-panel screen-enter';
  banner.style.cssText = 'position:fixed;top:76px;left:50%;transform:translateX(-50%);padding:12px 22px;z-index:25;max-width:680px;text-align:center;border-color:var(--c-golden-glass);';
  banner.innerHTML = `<strong style="color:var(--c-golden-glass)">NEW MECHANIC:</strong> <span>${text}</span>`;
  document.body.appendChild(banner);
  setTimeout(() => {
    banner.style.opacity = '0';
    banner.style.transition = 'opacity 0.4s ease';
    setTimeout(() => banner.remove(), 420);
  }, 4200);
}

const playingState = {
  enter(eng, prevState, payload = {}) {
    uiRoot.innerHTML = '';
    if (payload.fresh || !activeRuntime || prevState !== GAME_STATES.PAUSED) {
      initLevelSession(payload.levelId || eng.shared.currentLevel || 1);
      const cfg = activeRuntime.config;
      if (cfg.newMechanicBanner && !seenMechanicBanners.has(cfg.id)) {
        seenMechanicBanners.add(cfg.id);
        showMechanicBanner(cfg.newMechanicBanner);
      }
    }
    hud.mount(activeRuntime.config);
    inputController.attach();
  },
  exit() {
    inputController.detach();
    hud.unmount();
    dragTarget = null;
    uiRoot.innerHTML = '';
  },
  update(dt, eng) {
    if (!activeRuntime) return;
    levelElapsed += dt;
    const cfg = activeRuntime.config;

    // Keyboard sliding
    const slideDir = inputController.getSlideInput();
    if (slideDir !== 0) {
      shardManager.slideSelected(slideDir, dt);
      if (cfg.id === 1 && tutorialStep <= 1) tutorialStep = 2;
    }

    // Current nudge (Level 4+)
    if (cfg.tide.currentNudge) {
      const nudgeDir = tides.mode === 'flood' ? -1 : 1;
      for (const net of activeRuntime.networks) {
        for (const s of net.shards) {
          shardManager.nudgeShard(s, nudgeDir * cfg.tide.currentNudge * dt);
        }
      }
    }

    tides.update(dt, {
      onWarning: () => showToast('Tide Reversal Imminent!', 2200),
      onReversal: (mode) => showToast(`Tide Reversed: ${mode.toUpperCase()}`, 1800),
    });
    background.setTideMode(tides.mode);

    symmetry.update(dt);
    shardManager.update(dt);
    board.update(dt);

    const readings = voltageSystem.evaluateNetworks(activeRuntime.networks, tides.getState(), symmetry);
    const activeNet = board.getActiveNetwork();
    twinMotors.update(dt, activeNet?.reading);
    voltageSystem.update(dt);
    const alignPct = symmetry.getAverageAlignmentPercent();
    scoreTracker.recordSample(dt, activeRuntime.networks, alignPct);

    stability.update(dt, readings, {
      onStabilized: () => {
        if (tides.reversalsSurvived >= (cfg.requiredCycles || 0)) {
          const summary = scoreTracker.computeSummary(stability.stability, tides.reversalsSurvived);
          eng.shared.lastSummary = summary;
          eng.setState(cfg.id === 5 ? GAME_STATES.VICTORY : GAME_STATES.LEVEL_COMPLETE, {
            levelId: cfg.id,
            ...summary,
          });
        } else {
          stability.completed = false;
          stability.holdTime = cfg.stability.requiredHoldTime * 0.9;
        }
      },
      onCritical: (reason) => {
        scoreTracker.useAttempt();
        const summary = scoreTracker.computeSummary(stability.stability, tides.reversalsSurvived);
        eng.shared.lastSummary = summary;
        eng.setState(GAME_STATES.GAME_OVER, {
          levelId: cfg.id,
          reason,
          attemptsRemaining: scoreTracker.getAttemptsRemaining(),
          ...summary,
        });
      },
    });
    board.prismCharge = stability.prismCharge;

    hud.update({
      elapsed: levelElapsed,
      attemptsRemaining: scoreTracker.getAttemptsRemaining(),
      networksBalanced: readings.filter((r) => r.balanced).length,
      totalNetworks: activeRuntime.networks.length,
      activeNetwork: activeNet,
      tideState: tides.getState(),
      alignmentPct: alignPct,
      stabilityPct: stability.stability,
    });

    background.update(dt, particles, eng.logicalWidth, eng.logicalHeight);
    particles.update(dt, eng.logicalWidth, eng.logicalHeight);
  },
  render(ctx, eng) {
    if (!activeRuntime) return;
    const cfg = activeRuntime.config;
    const activeNet = board.getActiveNetwork();

    background.render(ctx, eng.logicalWidth, eng.logicalHeight);
    tides.render(ctx, eng.logicalWidth, eng.logicalHeight);

    if (activeNet?.reading) {
      voltageSystem.renderBeams(
        ctx,
        board,
        twinMotors.motorAPos,
        twinMotors.motorBPos,
        activeNet.reading,
        activeNet.vTotal
      );
    }

    board.render(ctx, activeNet?.color || cfg.theme.accentColors[1]);
    if (activeNet) {
      symmetry.render(ctx, board, activeNet.id);
    }
    shardManager.render(ctx);

    if (activeNet?.reading) {
      twinMotors.render(ctx, activeNet.reading, activeNet.vTotal);
    }

    const isRising = Boolean(activeNet?.reading?.balanced);
    stability.renderVial(ctx, 1185, 520, isRising);

    // Level-specific chamber UI flavour on canvas
    renderLevelFlavour(ctx, cfg, activeRuntime, board, eng.logicalWidth, eng.logicalHeight);

    // Level title & Level 1 tutorial callout on canvas
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = THEME.GOLDEN_GLASS;
    ctx.font = '700 20px Cinzel, serif';
    ctx.fillText(`LEVEL ${cfg.id}: ${cfg.name.toUpperCase()}`, eng.logicalWidth / 2, 42);

    if (cfg.id === 1 && cfg.tutorialHints && cfg.tutorialHints[tutorialStep]) {
      const hint = cfg.tutorialHints[tutorialStep].text;
      ctx.fillStyle = hexAlpha(THEME.MIDNIGHT_OCEAN, 0.85);
      ctx.strokeStyle = hexAlpha(THEME.GOLDEN_GLASS, 0.8);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(eng.logicalWidth / 2 - 330, eng.logicalHeight - 76, 660, 44, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = THEME.PEARL_WHITE;
      ctx.font = '600 15px Nunito, sans-serif';
      ctx.fillText(hint, eng.logicalWidth / 2, eng.logicalHeight - 49);
    }
    ctx.restore();

    particles.render(ctx);
  },
};

function renderLevelFlavour(ctx, cfg, runtime, brd, width, height) {
  if (!runtime || !cfg.theme) return;
  const flavour = cfg.theme.uiFlavour;
  if (flavour === 'twin-lanes') {
    // Level 2: Two split glass lane chips showing both independent circuits
    ctx.save();
    runtime.networks.forEach((net, idx) => {
      const y = idx === 0 ? 115 : height - 115;
      const isSel = idx === brd.activeNetworkIndex;
      const ok = net.reading?.balanced;
      ctx.fillStyle = hexAlpha(THEME.MIDNIGHT_OCEAN, 0.78);
      ctx.strokeStyle = isSel ? THEME.GOLDEN_GLASS : hexAlpha(net.color, 0.6);
      ctx.lineWidth = isSel ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.roundRect(width / 2 - 210, y - 18, 420, 36, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = ok ? THEME.TURQUOISE : net.color;
      ctx.font = '700 13px Nunito, sans-serif';
      ctx.textAlign = 'center';
      const r = net.reading;
      const txt = r
        ? `${net.name}: A ${Math.round(r.motorA)}/${net.targetA}V • B ${Math.round(r.motorB)}/${net.targetB}V ${ok ? '✓' : ''}`
        : net.name;
      ctx.fillText(txt, width / 2, y + 5);
    });
    ctx.restore();
  } else if (flavour === 'labyrinth') {
    // Level 3: Three colour-tagged network chips
    ctx.save();
    const chipW = 195;
    const gap = 14;
    const startX = width / 2 - (chipW * 3 + gap * 2) / 2;
    runtime.networks.forEach((net, idx) => {
      const x = startX + idx * (chipW + gap);
      const y = 94;
      const isSel = idx === brd.activeNetworkIndex;
      const ok = net.reading?.balanced;
      ctx.fillStyle = hexAlpha(THEME.MIDNIGHT_OCEAN, 0.82);
      ctx.strokeStyle = isSel ? THEME.GOLDEN_GLASS : net.color;
      ctx.lineWidth = isSel ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, chipW, 34, 10);
      ctx.fill();
      ctx.stroke();

      // Colour tag dot
      ctx.fillStyle = net.color;
      ctx.beginPath();
      ctx.arc(x + 16, y + 17, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = ok ? THEME.TURQUOISE : THEME.PEARL_WHITE;
      ctx.font = '700 12px Nunito, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${net.name} ${ok ? '✓' : ''}`, x + 28, y + 21);
    });
    ctx.restore();
  } else if (flavour === 'observatory') {
    // Level 4: Star-chart observatory rings & 4 ring-shaped lens chips
    ctx.save();
    ctx.strokeStyle = hexAlpha(THEME.CRYSTAL_BLUE, 0.25);
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(brd.cx, brd.cy, brd.radius + 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const startX = width / 2 - 270;
    runtime.networks.forEach((net, idx) => {
      const x = startX + idx * 180;
      const y = 104;
      const isSel = idx === brd.activeNetworkIndex;
      const ok = net.reading?.balanced;
      ctx.fillStyle = hexAlpha(THEME.MIDNIGHT_OCEAN, 0.85);
      ctx.strokeStyle = isSel ? THEME.GOLDEN_GLASS : hexAlpha(net.color, 0.7);
      ctx.lineWidth = isSel ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = ok ? THEME.TURQUOISE : net.color;
      ctx.font = '700 11px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ok ? '✓' : `${idx + 1}`, x, y + 4);
      ctx.fillStyle = THEME.PEARL_WHITE;
      ctx.fillText(net.name, x, y + 36);
    });
    ctx.restore();
  } else if (flavour === 'reactor') {
    // Level 5: Five network chips arranged around the central prism reactor
    ctx.save();
    const ringR = brd.radius + 42;
    runtime.networks.forEach((net, idx) => {
      const a = -Math.PI / 2 + ((idx - 2) * 0.42);
      const x = brd.cx + Math.cos(a) * ringR;
      const y = brd.cy + Math.sin(a) * ringR;
      const isSel = idx === brd.activeNetworkIndex;
      const ok = net.reading?.balanced;

      ctx.fillStyle = ok ? hexAlpha(THEME.GOLDEN_GLASS, 0.35) : hexAlpha(THEME.MIDNIGHT_OCEAN, 0.85);
      ctx.strokeStyle = isSel ? THEME.PEARL_WHITE : ok ? THEME.GOLDEN_GLASS : net.color;
      ctx.lineWidth = isSel ? 2.6 : 1.6;
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = ok ? THEME.GOLDEN_GLASS : THEME.PEARL_WHITE;
      ctx.font = '700 12px Cinzel, serif';
      ctx.textAlign = 'center';
      ctx.fillText(ok ? '✦' : `N${idx + 1}`, x, y + 4);
    });
    ctx.restore();
  }
}

function createPlaceholderScreen(title, backTarget = GAME_STATES.MENU) {
  let keyFn = null;
  return {
    enter(eng) {
      uiRoot.innerHTML = '';
      const shell = document.createElement('div');
      shell.className = 'screen-shell screen-enter';
      const panel = document.createElement('div');
      panel.className = 'glass-panel glass-panel--arch screen-panel';
      panel.innerHTML = `
        <div class="screen-header">
          <h2 class="screen-title">${title}</h2>
        </div>
        <p style="margin:0;color:var(--c-pearl-white)">Chamber screen ready for upcoming UI phase.</p>
      `;
      const backBtn = createGlassButton({
        label: 'BACK',
        variant: 'secondary',
        icon: ICONS.arrowLeft,
        onClick: () => eng.setState(backTarget),
      });
      panel.querySelector('.screen-header').appendChild(backBtn);
      shell.appendChild(panel);
      uiRoot.appendChild(shell);
      backBtn.focus();
      keyFn = (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          eng.setState(backTarget);
        }
      };
      window.addEventListener('keydown', keyFn);
    },
    exit() {
      if (keyFn) {
        window.removeEventListener('keydown', keyFn);
        keyFn = null;
      }
      uiRoot.innerHTML = '';
    },
    update(dt, eng) {
      background.update(dt, particles, eng.logicalWidth, eng.logicalHeight);
      particles.update(dt, eng.logicalWidth, eng.logicalHeight);
    },
    render(ctx, eng) {
      background.render(ctx, eng.logicalWidth, eng.logicalHeight);
      particles.render(ctx);
    },
  };
}

// --- LEVEL INTRO STATE ---
let introKeyFn = null;
const levelIntroState = {
  enter(eng, _prev, payload = {}) {
    const levelId = payload.levelId || eng.shared.currentLevel || 1;
    eng.shared.currentLevel = levelId;
    const cfg = getLevelConfig(levelId);
    background.setPreset(cfg.theme.backgroundPreset);
    uiRoot.innerHTML = '';

    const shell = document.createElement('div');
    shell.className = 'modal-backdrop screen-enter';
    const card = document.createElement('div');
    card.className = 'glass-panel glass-panel--arch modal-card';

    const mechIcons = (cfg.mechanics || []).map((m) => `<span title="${m}">${ICONS[m] || ''}</span>`).join(' ');
    card.innerHTML = `
      <div style="color:var(--c-crystal-blue);font-size:0.85rem;letter-spacing:0.16em;">${cfg.subtitle.toUpperCase()}</div>
      <h2 class="screen-title">${cfg.name.toUpperCase()}</h2>
      <p style="margin:0;color:var(--c-pearl-white)">${cfg.objective}</p>
      <div style="display:flex;gap:14px;align-items:center;color:var(--c-golden-glass);margin:6px 0;">${mechIcons}</div>
      <div class="modal-actions"></div>
    `;
    const actions = card.querySelector('.modal-actions');
    const startBtn = createGlassButton({
      label: 'START CHAMBER',
      variant: 'primary',
      icon: ICONS.play,
      onClick: () => eng.setState(GAME_STATES.PLAYING, { levelId: cfg.id, fresh: true }),
    });
    const backBtn = createGlassButton({
      label: 'BACK',
      variant: 'secondary',
      icon: ICONS.arrowLeft,
      onClick: () => eng.setState(GAME_STATES.LEVEL_SELECT),
    });
    actions.append(startBtn, backBtn);
    shell.appendChild(card);
    uiRoot.appendChild(shell);
    startBtn.focus();

    introKeyFn = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        eng.setState(GAME_STATES.LEVEL_SELECT);
      }
    };
    window.addEventListener('keydown', introKeyFn);
  },
  exit() {
    if (introKeyFn) {
      window.removeEventListener('keydown', introKeyFn);
      introKeyFn = null;
    }
    uiRoot.innerHTML = '';
  },
  update(dt, eng) {
    background.update(dt, particles, eng.logicalWidth, eng.logicalHeight);
    particles.update(dt, eng.logicalWidth, eng.logicalHeight);
  },
  render(ctx, eng) {
    background.render(ctx, eng.logicalWidth, eng.logicalHeight);
    particles.render(ctx);
  },
};

// --- PAUSED STATE ---
let pauseKeyFn = null;
const pausedState = {
  enter(eng) {
    uiRoot.innerHTML = '';
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop screen-enter';
    const card = document.createElement('div');
    card.className = 'glass-panel glass-panel--arch modal-card';
    card.innerHTML = `
      <h2 class="screen-title">CHAMBER PAUSED</h2>
      <p style="margin:0;color:var(--c-crystal-blue)">Timers, tides, and axes are suspended.</p>
      <div class="modal-actions"></div>
    `;
    const actions = card.querySelector('.modal-actions');

    const resumeBtn = createGlassButton({
      label: 'RESUME',
      variant: 'primary',
      icon: ICONS.play,
      onClick: () => eng.setState(GAME_STATES.PLAYING),
    });
    const restartBtn = createGlassButton({
      label: 'RESTART LEVEL',
      variant: 'secondary',
      onClick: () => eng.setState(GAME_STATES.PLAYING, { levelId: eng.shared.currentLevel, fresh: true }),
    });
    const howBtn = createGlassButton({
      label: 'HOW TO PLAY',
      variant: 'secondary',
      icon: ICONS.axis,
      onClick: () => eng.setState(GAME_STATES.HOW_TO_PLAY, { returnTo: GAME_STATES.PAUSED }),
    });
    const settingsBtn = createGlassButton({
      label: 'SETTINGS',
      variant: 'secondary',
      icon: ICONS.sound,
      onClick: () => eng.setState(GAME_STATES.SETTINGS, { returnTo: GAME_STATES.PAUSED }),
    });
    const menuBtn = createGlassButton({
      label: 'MAIN MENU',
      variant: 'ghost',
      onClick: () => eng.setState(GAME_STATES.MENU),
    });

    actions.append(resumeBtn, restartBtn, howBtn, settingsBtn, menuBtn);
    backdrop.appendChild(card);
    uiRoot.appendChild(backdrop);
    resumeBtn.focus();

    pauseKeyFn = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        eng.setState(GAME_STATES.PLAYING);
      }
    };
    window.addEventListener('keydown', pauseKeyFn);
  },
  exit() {
    if (pauseKeyFn) {
      window.removeEventListener('keydown', pauseKeyFn);
      pauseKeyFn = null;
    }
    uiRoot.innerHTML = '';
  },
  update(dt, eng) {
    background.update(dt, particles, eng.logicalWidth, eng.logicalHeight);
    particles.update(dt, eng.logicalWidth, eng.logicalHeight);
  },
  render(ctx, eng) {
    background.render(ctx, eng.logicalWidth, eng.logicalHeight);
    particles.render(ctx);
  },
};

engine.registerState(GAME_STATES.MENU, menuState);
engine.registerState(GAME_STATES.PLAYING, playingState);
engine.registerState(GAME_STATES.LEVEL_SELECT, createPlaceholderScreen('LEVEL SELECT'));
engine.registerState(GAME_STATES.HOW_TO_PLAY, createPlaceholderScreen('HOW TO PLAY'));
engine.registerState(GAME_STATES.SETTINGS, createPlaceholderScreen('SETTINGS'));
engine.registerState(GAME_STATES.CREDITS, createPlaceholderScreen('CREDITS'));
engine.registerState(GAME_STATES.LEVEL_INTRO, levelIntroState);
engine.registerState(GAME_STATES.PAUSED, pausedState);
engine.registerState(GAME_STATES.LEVEL_COMPLETE, createPlaceholderScreen('LEVEL RESTORED'));
engine.registerState(GAME_STATES.GAME_OVER, createPlaceholderScreen('THE PRISM IS UNSTABLE'));
engine.registerState(GAME_STATES.VICTORY, createPlaceholderScreen('THE TIDAL PRISM IS RESTORED'));

setupAudioHint();
runLoadingScreen(() => {
  engine.start(GAME_STATES.MENU);
});

window.__KALEIDO_ENGINE__ = engine;
