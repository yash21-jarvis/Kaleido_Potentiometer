/**
 * Kaleido Potentiometer — The Tidal Prism (G1183)
 * Entry point & State Machine wiring.
 */

import { GameEngine, GAME_STATES } from './game.js';
import {
  THEME,
  hexAlpha,
  ICONS,
  createGlassButton,
  createGlassSlider,
  createShellToggle,
  createPearlStars,
  showToast,
} from './interface.js';
import { ParticlePool, CathedralBackground } from './particles.js';
import { PotentiometerBoard } from './potentiometer.js';
import { InputController } from './controls.js';
import { ShardManager } from './shards.js';
import { VoltageSystem } from './voltage.js';
import { TwinMotors } from './twinMotors.js';
import { StabilityController } from './player.js';
import { SymmetrySystem } from './symmetry.js';
import { TideSystem } from './tides.js';
import { LEVELS, createLevelRuntime, getLevelConfig } from './levels.js';
import { GameplayHUD } from './hud.js';
import { ScoreTracker } from './scoring.js';
import {
  loadProgress,
  recordLevelWin,
  resetProgress,
  loadSettings,
  saveSettings,
  isStorageAvailable,
} from './storage.js';
import { AudioEngine } from './audio.js';

const canvas = document.getElementById('game-canvas');
const uiRoot = document.getElementById('ui-root');

const engine = new GameEngine(canvas, {
  logicalWidth: 1280,
  logicalHeight: 720,
  maxDelta: 0.05,
});

const particles = new ParticlePool(240);
const background = new CathedralBackground();
const audio = new AudioEngine();
let userSettings = loadSettings();

function applyUserSettings(next) {
  userSettings = { ...userSettings, ...next };
  saveSettings(userSettings);
  audio.applySettings(userSettings);
  particles.enabled = Boolean(userSettings.particles);
  particles.quality = userSettings.quality || 'high';
  particles.reducedMotion = Boolean(userSettings.reducedMotion);
  background.reducedMotion = Boolean(userSettings.reducedMotion);
  document.body.classList.toggle('reduced-motion', Boolean(userSettings.reducedMotion));
}
applyUserSettings(userSettings);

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
  onSlideSound: (pos) => audio.playSlide(pos),
  onConfirmSound: () => {
    audio.playConfirm();
    showToast('Shard position confirmed', 1100);
  },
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
  return loadProgress().unlockedLevel;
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
    audio.unlock();
    audio.startMusic('calm');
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
      onWarning: () => {
        audio.playTideWarning();
        showToast('Tide Reversal Imminent!', 2200);
      },
      onReversal: (mode) => {
        audio.playTideReversal();
        showToast(`Tide Reversed: ${mode.toUpperCase()}`, 1800);
      },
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
          audio.playLevelComplete();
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
        audio.playGameOver();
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

// --- LEVEL COMPLETE STATE ---
function animateStatCounter(el, target, suffix = '') {
  const start = performance.now();
  const dur = 520;
  const tick = (now) => {
    const t = Math.min(1, (now - start) / dur);
    el.textContent = `${Math.round(target * t)}${suffix}`;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const levelCompleteState = {
  enter(eng, _prev, payload = {}) {
    const levelId = payload.levelId || eng.shared.currentLevel || 1;
    const stars = payload.stars ?? 3;
    const score = payload.score ?? 1200;
    recordLevelWin(levelId, stars, score);
    uiRoot.innerHTML = '';

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop screen-enter';
    const card = document.createElement('div');
    card.className = 'glass-panel glass-panel--arch modal-card';
    card.innerHTML = `
      <h2 class="screen-title">LEVEL RESTORED!</h2>
      <div data-ref="starsMount"></div>
      <div style="width:100%;display:grid;grid-template-columns:1fr 1fr;gap:8px;text-align:left;font-size:0.9rem;background:rgba(7,29,53,0.5);padding:12px;border-radius:12px;border:1px solid var(--lead-line);">
        <div>Voltage Accuracy: <strong data-stat="vAcc" style="color:var(--c-turquoise)">0%</strong></div>
        <div>Alignment: <strong data-stat="aAcc" style="color:var(--c-crystal-blue)">0%</strong></div>
        <div>Time: <strong style="color:var(--c-pearl-white)">${Math.round(payload.time || 0)}s</strong></div>
        <div>Tide Reversals: <strong style="color:var(--c-violet-prism)">${payload.reversalsSurvived ?? 0}</strong></div>
        <div>Stability Score: <strong data-stat="stab" style="color:var(--c-golden-glass)">0%</strong></div>
        <div>Total Score: <strong data-stat="score" style="color:var(--c-golden-glass)">0</strong></div>
      </div>
      <div class="modal-actions"></div>
    `;
    card.querySelector('[data-ref="starsMount"]').appendChild(createPearlStars(stars, true));
    animateStatCounter(card.querySelector('[data-stat="vAcc"]'), payload.voltageAccuracy ?? 95, '%');
    animateStatCounter(card.querySelector('[data-stat="aAcc"]'), payload.alignmentAccuracy ?? 98, '%');
    animateStatCounter(card.querySelector('[data-stat="stab"]'), payload.stabilityScore ?? 90, '%');
    animateStatCounter(card.querySelector('[data-stat="score"]'), score, '');

    const actions = card.querySelector('.modal-actions');
    if (levelId < 5) {
      const nextBtn = createGlassButton({
        label: 'NEXT LEVEL',
        variant: 'primary',
        icon: ICONS.arrowRight,
        onClick: () => eng.setState(GAME_STATES.LEVEL_INTRO, { levelId: levelId + 1 }),
      });
      actions.appendChild(nextBtn);
    }
    actions.appendChild(createGlassButton({
      label: 'REPLAY LEVEL',
      variant: 'secondary',
      onClick: () => eng.setState(GAME_STATES.PLAYING, { levelId, fresh: true }),
    }));
    actions.appendChild(createGlassButton({
      label: 'LEVEL SELECT',
      variant: 'secondary',
      onClick: () => eng.setState(GAME_STATES.LEVEL_SELECT),
    }));
    actions.appendChild(createGlassButton({
      label: 'MAIN MENU',
      variant: 'ghost',
      onClick: () => eng.setState(GAME_STATES.MENU),
    }));

    backdrop.appendChild(card);
    uiRoot.appendChild(backdrop);
    actions.firstElementChild?.focus();
  },
  exit() { uiRoot.innerHTML = ''; },
  update(dt, eng) {
    background.update(dt, particles, eng.logicalWidth, eng.logicalHeight);
    particles.update(dt, eng.logicalWidth, eng.logicalHeight);
  },
  render(ctx, eng) {
    background.render(ctx, eng.logicalWidth, eng.logicalHeight);
    particles.render(ctx);
  },
};

// --- GAME OVER STATE ---
const gameOverState = {
  enter(eng, _prev, payload = {}) {
    const levelId = payload.levelId || eng.shared.currentLevel || 1;
    uiRoot.innerHTML = '';
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop screen-enter';
    const card = document.createElement('div');
    card.className = 'glass-panel glass-panel--arch modal-card';
    card.innerHTML = `
      <h2 class="screen-title" style="color:var(--c-rose-pink)">THE PRISM IS UNSTABLE</h2>
      <p style="margin:0;color:var(--c-pearl-white)">${payload.reason || 'Critical voltage imbalance occurred.'}</p>
      <div class="modal-actions"></div>
    `;
    const actions = card.querySelector('.modal-actions');
    const retryBtn = createGlassButton({
      label: 'TRY AGAIN',
      variant: 'primary',
      icon: ICONS.play,
      onClick: () => eng.setState(GAME_STATES.PLAYING, { levelId, fresh: true }),
    });
    actions.append(
      retryBtn,
      createGlassButton({
        label: 'LEVEL SELECT',
        variant: 'secondary',
        onClick: () => eng.setState(GAME_STATES.LEVEL_SELECT),
      }),
      createGlassButton({
        label: 'MAIN MENU',
        variant: 'ghost',
        onClick: () => eng.setState(GAME_STATES.MENU),
      })
    );
    backdrop.appendChild(card);
    uiRoot.appendChild(backdrop);
    retryBtn.focus();
  },
  exit() { uiRoot.innerHTML = ''; },
  update(dt, eng) {
    background.update(dt, particles, eng.logicalWidth, eng.logicalHeight);
    particles.update(dt, eng.logicalWidth, eng.logicalHeight);
  },
  render(ctx, eng) {
    background.render(ctx, eng.logicalWidth, eng.logicalHeight);
    particles.render(ctx);
  },
};

// --- FINAL VICTORY STATE ---
let victoryBurstAcc = 0;
const victoryState = {
  enter(eng, _prev, payload = {}) {
    recordLevelWin(5, payload.stars ?? 3, payload.score ?? 2500);
    background.setPreset(5);
    const prog = loadProgress();
    const totalStars = Object.values(prog.stars).reduce((a, b) => a + b, 0);
    uiRoot.innerHTML = '';

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop screen-enter';
    const card = document.createElement('div');
    card.className = 'glass-panel glass-panel--arch modal-card';
    card.innerHTML = `
      <h2 class="screen-title" style="color:var(--c-golden-glass)">THE TIDAL PRISM IS RESTORED!</h2>
      <p style="margin:0;color:var(--c-turquoise)">All five stained-glass chambers resonate in harmony. The Sunken Glass Kingdom shines anew!</p>
      <div style="width:100%;display:grid;grid-template-columns:1fr 1fr;gap:8px;text-align:left;font-size:0.9rem;background:rgba(7,29,53,0.55);padding:12px;border-radius:12px;border:1px solid var(--lead-gold);">
        <div>Final Score: <strong style="color:var(--c-golden-glass)">${payload.score ?? 2500}</strong></div>
        <div>Chamber Time: <strong style="color:var(--c-pearl-white)">${Math.round(payload.time || 0)}s</strong></div>
        <div>Overall Accuracy: <strong style="color:var(--c-turquoise)">${payload.voltageAccuracy ?? 94}%</strong></div>
        <div>Total Pearl Stars: <strong style="color:var(--c-golden-glass)">${totalStars} / 15</strong></div>
      </div>
      <div class="modal-actions"></div>
    `;
    const actions = card.querySelector('.modal-actions');
    const playAgainBtn = createGlassButton({
      label: 'PLAY AGAIN',
      variant: 'primary',
      icon: ICONS.play,
      onClick: () => eng.setState(GAME_STATES.LEVEL_INTRO, { levelId: 1 }),
    });
    actions.append(
      playAgainBtn,
      createGlassButton({
        label: 'LEVEL SELECT',
        variant: 'secondary',
        onClick: () => eng.setState(GAME_STATES.LEVEL_SELECT),
      }),
      createGlassButton({
        label: 'MAIN MENU',
        variant: 'ghost',
        onClick: () => eng.setState(GAME_STATES.MENU),
      })
    );
    backdrop.appendChild(card);
    uiRoot.appendChild(backdrop);
    playAgainBtn.focus();
  },
  exit() { uiRoot.innerHTML = ''; },
  update(dt, eng) {
    background.update(dt, particles, eng.logicalWidth, eng.logicalHeight);
    victoryBurstAcc += dt * 12;
    while (victoryBurstAcc >= 1) {
      victoryBurstAcc -= 1;
      particles.spawn({
        type: 'energy',
        x: eng.logicalWidth / 2 + (Math.random() - 0.5) * 420,
        y: eng.logicalHeight / 2 + (Math.random() - 0.5) * 260,
        vx: (Math.random() - 0.5) * 60,
        vy: -30 - Math.random() * 60,
        size: 4 + Math.random() * 4,
        alpha: 0.85,
        maxLife: 2.2,
        color: Math.random() < 0.5 ? THEME.GOLDEN_GLASS : THEME.TURQUOISE,
      });
    }
    particles.update(dt, eng.logicalWidth, eng.logicalHeight);
  },
  render(ctx, eng) {
    background.render(ctx, eng.logicalWidth, eng.logicalHeight);
    drawMenuRoseWindow(ctx, eng.logicalWidth / 2, eng.logicalHeight / 2, 310, eng.elapsed * 1.4);
    particles.render(ctx);
  },
};

// --- HOW TO PLAY STATE ---
let howKeyFn = null;
const HOW_PAGES = [
  {
    title: '1. Symmetry-Shard Potentiometer',
    icon: ICONS.shard,
    body: 'Each stained-glass rose window houses crystal shards on glowing tracks. Sliding a shard divides 100 V (or chamber voltage) between Twin Motors A and B.',
    practice: true,
  },
  {
    title: '2. Reading Twin-Motor Targets',
    icon: ICONS.motor,
    body: 'Turquoise (✓) means in tolerance and spinning smoothly. Golden Glass (~) means near tolerance. Rose Pink (!) means stalling. Keep both motors Turquoise to fill the Stability Vial.',
  },
  {
    title: '3. Correcting Symmetry Axes',
    icon: ICONS.axis,
    body: 'Misaligned or rotating axes add voltage error. Press [Q] to reveal Golden Glass alignment guides, and press [Space] (or tap Confirm) to snap and stabilize the active axis.',
  },
  {
    title: '4. Ebb & Flood Tides',
    icon: ICONS.wave,
    body: 'Ebb (Crystal Blue →) and Flood (Violet Prism ←) tides reverse current flow! Watch for the Golden Glass pulse and screen ripple 3 seconds before reversal, then rebalance your shards.',
  },
];

const howToPlayState = {
  enter(eng, _prev, payload = {}) {
    const returnTo = payload.returnTo || GAME_STATES.MENU;
    let pageIdx = 0;
    uiRoot.innerHTML = '';

    const shell = document.createElement('div');
    shell.className = 'screen-shell screen-enter';
    const panel = document.createElement('div');
    panel.className = 'glass-panel glass-panel--arch screen-panel';
    panel.innerHTML = `
      <div class="screen-header">
        <h2 class="screen-title">HOW TO PLAY</h2>
        <div data-ref="backMount"></div>
      </div>
      <div data-ref="pageContent" style="display:flex;flex-direction:column;gap:14px;"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:8px;">
        <div data-ref="prevMount"></div>
        <div data-ref="dots" style="display:flex;gap:8px;align-items:center;"></div>
        <div data-ref="nextMount"></div>
      </div>
    `;

    const backBtn = createGlassButton({
      label: 'BACK',
      variant: 'secondary',
      icon: ICONS.arrowLeft,
      onClick: () => eng.setState(returnTo),
    });
    panel.querySelector('[data-ref="backMount"]').appendChild(backBtn);

    const contentEl = panel.querySelector('[data-ref="pageContent"]');
    const dotsEl = panel.querySelector('[data-ref="dots"]');
    const prevBtn = createGlassButton({
      label: 'PREVIOUS',
      variant: 'secondary',
      icon: ICONS.arrowLeft,
      onClick: () => {
        pageIdx = Math.max(0, pageIdx - 1);
        renderPage();
      },
    });
    const nextBtn = createGlassButton({
      label: 'NEXT',
      variant: 'primary',
      icon: ICONS.arrowRight,
      onClick: () => {
        pageIdx = Math.min(HOW_PAGES.length - 1, pageIdx + 1);
        renderPage();
      },
    });
    panel.querySelector('[data-ref="prevMount"]').appendChild(prevBtn);
    panel.querySelector('[data-ref="nextMount"]').appendChild(nextBtn);

    function renderPage() {
      const p = HOW_PAGES[pageIdx];
      contentEl.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;color:var(--c-golden-glass);font-family:var(--font-display);font-size:1.15rem;">
          ${p.icon}<span>${p.title}</span>
        </div>
        <p style="margin:0;color:var(--c-pearl-white);line-height:1.55;">${p.body}</p>
      `;

      if (p.practice) {
        const box = document.createElement('div');
        box.className = 'glass-panel';
        box.style.cssText = 'padding:14px;display:flex;flex-direction:column;gap:10px;';
        box.innerHTML = `
          <div style="font-size:0.88rem;color:var(--c-crystal-blue);font-weight:700;">INTERACTIVE PRACTICE (Target: A = 60 V, B = 40 V)</div>
          <input type="range" min="0" max="100" value="25" class="glass-slider" style="width:100%;" aria-label="Practice Shard Position" />
          <div style="display:flex;justify-content:space-between;font-weight:700;">
            <span data-p="a">Motor A: 25 V</span>
            <span data-p="b">Motor B: 75 V</span>
          </div>
        `;
        const slider = box.querySelector('input');
        const outA = box.querySelector('[data-p="a"]');
        const outB = box.querySelector('[data-p="b"]');
        const updatePractice = () => {
          const a = Number(slider.value);
          const b = 100 - a;
          const ok = Math.abs(a - 60) <= 5;
          outA.textContent = `Motor A: ${a} V ${ok ? '✓' : ''}`;
          outB.textContent = `Motor B: ${b} V ${ok ? '✓' : ''}`;
          outA.style.color = ok ? THEME.TURQUOISE : THEME.GOLDEN_GLASS;
          outB.style.color = ok ? THEME.TURQUOISE : THEME.GOLDEN_GLASS;
        };
        slider.addEventListener('input', updatePractice);
        updatePractice();
        contentEl.appendChild(box);
      }

      dotsEl.innerHTML = HOW_PAGES.map((_, idx) =>
        `<span style="width:10px;height:10px;border-radius:50%;background:${idx === pageIdx ? THEME.GOLDEN_GLASS : 'rgba(243,241,233,0.28)'};display:inline-block;"></span>`
      ).join('');
      prevBtn.classList.toggle('is-locked', pageIdx === 0);
      nextBtn.classList.toggle('is-locked', pageIdx === HOW_PAGES.length - 1);
    }

    renderPage();
    shell.appendChild(panel);
    uiRoot.appendChild(shell);
    backBtn.focus();

    howKeyFn = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        eng.setState(returnTo);
      } else if (e.key === 'ArrowRight') {
        pageIdx = Math.min(HOW_PAGES.length - 1, pageIdx + 1);
        renderPage();
      } else if (e.key === 'ArrowLeft') {
        pageIdx = Math.max(0, pageIdx - 1);
        renderPage();
      }
    };
    window.addEventListener('keydown', howKeyFn);
  },
  exit() {
    if (howKeyFn) {
      window.removeEventListener('keydown', howKeyFn);
      howKeyFn = null;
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

// --- CREDITS STATE ---
let creditsKeyFn = null;
const creditsState = {
  enter(eng) {
    uiRoot.innerHTML = '';
    const shell = document.createElement('div');
    shell.className = 'screen-shell screen-enter';
    const panel = document.createElement('div');
    panel.className = 'glass-panel glass-panel--arch screen-panel';
    panel.innerHTML = `
      <div class="screen-header">
        <h2 class="screen-title">CREDITS</h2>
        <div data-ref="backMount"></div>
      </div>
      <div style="display:grid;gap:12px;color:var(--c-pearl-white);">
        <div><strong style="color:var(--c-golden-glass)">KALEIDO POTENTIOMETER — THE TIDAL PRISM (G1183)</strong></div>
        <div>World & Theme: <em>The Sunken Glass Kingdom</em> — procedural HTML5 Canvas stained-glass & CSS3 architecture.</div>
        <div>Audio: Procedural Web Audio API synthesis (zero external copyrighted assets).</div>
        <div>Controls: <code>A/D</code> or <code>◀/▶</code> Slide • <code>W/S</code> Select Shard • <code>E</code> Switch Network • <code>Q</code> Assist • <code>Space</code> Confirm • <code>R</code> Restart • <code>ESC</code> Pause.</div>
      </div>
    `;
    const backBtn = createGlassButton({
      label: 'BACK',
      variant: 'secondary',
      icon: ICONS.arrowLeft,
      onClick: () => eng.setState(GAME_STATES.MENU),
    });
    panel.querySelector('[data-ref="backMount"]').appendChild(backBtn);
    shell.appendChild(panel);
    uiRoot.appendChild(shell);
    backBtn.focus();

    creditsKeyFn = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        eng.setState(GAME_STATES.MENU);
      }
    };
    window.addEventListener('keydown', creditsKeyFn);
  },
  exit() {
    if (creditsKeyFn) {
      window.removeEventListener('keydown', creditsKeyFn);
      creditsKeyFn = null;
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

// --- LEVEL SELECT STATE ---
let lsKeyFn = null;
const levelSelectState = {
  enter(eng) {
    const prog = loadProgress();
    uiRoot.innerHTML = '';
    const shell = document.createElement('div');
    shell.className = 'screen-shell screen-enter';
    const panel = document.createElement('div');
    panel.className = 'glass-panel glass-panel--arch screen-panel';
    panel.innerHTML = `
      <div class="screen-header">
        <h2 class="screen-title">LEVEL SELECT</h2>
        <div data-ref="backMount"></div>
      </div>
      <div data-ref="grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;"></div>
    `;

    const backBtn = createGlassButton({
      label: 'BACK',
      variant: 'secondary',
      icon: ICONS.arrowLeft,
      onClick: () => eng.setState(GAME_STATES.MENU),
    });
    panel.querySelector('[data-ref="backMount"]').appendChild(backBtn);

    const grid = panel.querySelector('[data-ref="grid"]');
    LEVELS.forEach((lvl) => {
      const unlocked = lvl.id <= prog.unlockedLevel;
      const isLast = lvl.id === prog.lastPlayedLevel;
      const card = document.createElement('div');
      card.className = 'glass-panel glass-panel--shimmer';
      card.style.cssText = `padding:14px;display:flex;flex-direction:column;gap:8px;border-color:${isLast ? THEME.GOLDEN_GLASS : lvl.theme.accentColors[1]};`;

      const swatch = lvl.theme.accentColors
        .map((c) => `<span style="width:12px;height:12px;border-radius:50%;background:${c};display:inline-block;border:1px solid rgba(243,241,233,0.4);"></span>`)
        .join('');

      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-family:var(--font-display);color:var(--c-golden-glass);font-weight:700;">CHAMBER ${lvl.id}</span>
          <span style="font-size:0.75rem;padding:2px 8px;border-radius:999px;border:1px solid var(--lead-line);color:var(--c-crystal-blue);">${lvl.difficulty}</span>
        </div>
        <div style="font-weight:700;font-size:1rem;">${lvl.name}</div>
        <div style="display:flex;gap:6px;align-items:center;">${swatch}</div>
        <div data-ref="stars"></div>
        <div style="font-size:0.82rem;color:var(--c-crystal-blue);">Best: ${prog.bestScores[lvl.id] || 0}</div>
        <div data-ref="btnMount"></div>
      `;
      card.querySelector('[data-ref="stars"]').appendChild(createPearlStars(prog.stars[lvl.id] || 0));
      const playBtn = createGlassButton({
        label: unlocked ? 'ENTER CHAMBER' : 'LOCKED',
        variant: unlocked ? 'primary' : 'secondary',
        icon: unlocked ? ICONS.play : ICONS.lock,
        disabled: !unlocked,
        lockedTooltip: `Complete Chamber ${lvl.id - 1} to unlock`,
        selected: isLast && unlocked,
        onClick: () => eng.setState(GAME_STATES.LEVEL_INTRO, { levelId: lvl.id }),
      });
      card.querySelector('[data-ref="btnMount"]').appendChild(playBtn);
      grid.appendChild(card);
    });

    shell.appendChild(panel);
    uiRoot.appendChild(shell);
    backBtn.focus();

    lsKeyFn = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        eng.setState(GAME_STATES.MENU);
      }
    };
    window.addEventListener('keydown', lsKeyFn);
  },
  exit() {
    if (lsKeyFn) {
      window.removeEventListener('keydown', lsKeyFn);
      lsKeyFn = null;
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

// --- SETTINGS STATE ---
let settingsKeyFn = null;
const settingsState = {
  enter(eng, _prev, payload = {}) {
    const returnTo = payload.returnTo || GAME_STATES.MENU;
    uiRoot.innerHTML = '';
    const shell = document.createElement('div');
    shell.className = 'screen-shell screen-enter';
    const panel = document.createElement('div');
    panel.className = 'glass-panel glass-panel--arch screen-panel';
    panel.innerHTML = `
      <div class="screen-header">
        <h2 class="screen-title">SETTINGS</h2>
        <div data-ref="backMount"></div>
      </div>
      <div data-ref="controls" style="display:flex;flex-direction:column;gap:8px;"></div>
    `;
    const backBtn = createGlassButton({
      label: 'BACK',
      variant: 'secondary',
      icon: ICONS.arrowLeft,
      onClick: () => eng.setState(returnTo),
    });
    panel.querySelector('[data-ref="backMount"]').appendChild(backBtn);

    const list = panel.querySelector('[data-ref="controls"]');
    list.appendChild(createGlassSlider({
      id: 'set-master',
      label: 'Master Volume',
      value: userSettings.masterVolume,
      onChange: (v) => {
        applyUserSettings({ masterVolume: v });
        audio.playSlide(0.5);
      },
    }));
    list.appendChild(createGlassSlider({
      id: 'set-music',
      label: 'Music Volume',
      value: userSettings.musicVolume,
      onChange: (v) => applyUserSettings({ musicVolume: v }),
    }));
    list.appendChild(createGlassSlider({
      id: 'set-sfx',
      label: 'Sound Effects Volume',
      value: userSettings.sfxVolume,
      onChange: (v) => {
        applyUserSettings({ sfxVolume: v });
        audio.playConfirm();
      },
    }));
    list.appendChild(createShellToggle({
      id: 'set-mute',
      label: 'Mute All Audio',
      checked: userSettings.muted,
      onChange: (v) => applyUserSettings({ muted: v }),
    }));
    list.appendChild(createShellToggle({
      id: 'set-particles',
      label: 'Particle Effects',
      checked: userSettings.particles,
      onChange: (v) => applyUserSettings({ particles: v }),
    }));
    list.appendChild(createShellToggle({
      id: 'set-shake',
      label: 'Screen Shake',
      checked: userSettings.screenShake,
      onChange: (v) => applyUserSettings({ screenShake: v }),
    }));
    list.appendChild(createShellToggle({
      id: 'set-reduced',
      label: 'Reduced Motion',
      checked: userSettings.reducedMotion,
      onChange: (v) => applyUserSettings({ reducedMotion: v }),
    }));

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;gap:12px;flex-wrap:wrap;margin-top:8px;';
    btnRow.appendChild(createGlassButton({
      label: 'TOGGLE FULLSCREEN',
      variant: 'secondary',
      onClick: () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      },
    }));
    let confirmReset = false;
    const resetBtn = createGlassButton({
      label: 'RESET PROGRESS',
      variant: 'ghost',
      onClick: () => {
        if (!confirmReset) {
          confirmReset = true;
          resetBtn.querySelector('.glass-btn__label').textContent = 'CLICK AGAIN TO CONFIRM RESET';
          showToast('Click again to permanently reset all stars and unlocks', 2600);
          return;
        }
        resetProgress();
        confirmReset = false;
        resetBtn.querySelector('.glass-btn__label').textContent = 'PROGRESS RESET ✓';
        showToast('Progress reset to Chamber 1', 2000);
      },
    });
    btnRow.appendChild(resetBtn);
    list.appendChild(btnRow);

    shell.appendChild(panel);
    uiRoot.appendChild(shell);
    backBtn.focus();

    settingsKeyFn = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        eng.setState(returnTo);
      }
    };
    window.addEventListener('keydown', settingsKeyFn);
  },
  exit() {
    if (settingsKeyFn) {
      window.removeEventListener('keydown', settingsKeyFn);
      settingsKeyFn = null;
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
engine.registerState(GAME_STATES.LEVEL_SELECT, levelSelectState);
engine.registerState(GAME_STATES.HOW_TO_PLAY, howToPlayState);
engine.registerState(GAME_STATES.SETTINGS, settingsState);
engine.registerState(GAME_STATES.CREDITS, creditsState);
engine.registerState(GAME_STATES.LEVEL_INTRO, levelIntroState);
engine.registerState(GAME_STATES.PAUSED, pausedState);
engine.registerState(GAME_STATES.LEVEL_COMPLETE, levelCompleteState);
engine.registerState(GAME_STATES.GAME_OVER, gameOverState);
engine.registerState(GAME_STATES.VICTORY, victoryState);

if (!isStorageAvailable()) {
  showToast('Local storage unavailable: progress will not persist.', 4000);
}

setupAudioHint();
runLoadingScreen(() => {
  engine.start(GAME_STATES.MENU);
});

window.__KALEIDO_ENGINE__ = engine;
