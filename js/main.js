/**
 * Kaleido Potentiometer — The Tidal Prism (G1183)
 * Entry point: initializes GameEngine, background, particles, and states.
 */

import { GameEngine, GAME_STATES } from './game.js';
import { THEME, hexAlpha, ICONS, createGlassButton } from './interface.js';
import { ParticlePool, CathedralBackground } from './particles.js';

const canvas = document.getElementById('game-canvas');
const uiRoot = document.getElementById('ui-root');

const engine = new GameEngine(canvas, {
  logicalWidth: 1280,
  logicalHeight: 720,
  maxDelta: 0.05,
});

const particles = new ParticlePool(240);
const background = new CathedralBackground();

engine.shared.particles = particles;
engine.shared.background = background;
engine.shared.audioUnlocked = false;
engine.shared.currentLevel = 1;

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

/**
 * Draw the giant animated stained-glass rose window behind the main menu.
 */
function drawMenuRoseWindow(ctx, cx, cy, radius, time) {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer golden & pearl aura
  const glow = ctx.createRadialGradient(0, 0, radius * 0.15, 0, 0, radius * 1.15);
  glow.addColorStop(0, hexAlpha(THEME.GOLDEN_GLASS, 0.22));
  glow.addColorStop(0.55, hexAlpha(THEME.TURQUOISE, 0.14));
  glow.addColorStop(1, hexAlpha(THEME.MIDNIGHT_OCEAN, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.15, 0, Math.PI * 2);
  ctx.fill();

  const petals = 12;
  const palette = [
    THEME.TURQUOISE,
    THEME.CRYSTAL_BLUE,
    THEME.VIOLET_PRISM,
    THEME.ROSE_PINK,
    THEME.GOLDEN_GLASS,
  ];

  // Rotating outer stained-glass facets
  ctx.save();
  ctx.rotate(time * 0.05);
  for (let i = 0; i < petals; i++) {
    const a0 = (i / petals) * Math.PI * 2;
    const a1 = ((i + 1) / petals) * Math.PI * 2;
    const mid = (a0 + a1) * 0.5;
    const col = palette[i % palette.length];

    ctx.fillStyle = hexAlpha(col, 0.26);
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

  // Counter-rotating inner crystal ring
  ctx.save();
  ctx.rotate(-time * 0.08);
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2;
    const a1 = ((i + 1) / 8) * Math.PI * 2;
    const col = i % 2 === 0 ? THEME.GOLDEN_GLASS : THEME.TURQUOISE;
    ctx.fillStyle = hexAlpha(col, 0.32);
    ctx.strokeStyle = hexAlpha(THEME.GOLDEN_GLASS, 0.55);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a0) * radius * 0.42, Math.sin(a0) * radius * 0.42);
    ctx.lineTo(Math.cos((a0 + a1) * 0.5) * radius * 0.56, Math.sin((a0 + a1) * 0.5) * radius * 0.56);
    ctx.lineTo(Math.cos(a1) * radius * 0.42, Math.sin(a1) * radius * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Outer lead-line ring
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
      setTimeout(step, 90);
    } else {
      setTimeout(() => {
        loader.classList.add('is-done');
        onReady();
        setTimeout(() => loader.remove(), 450);
      }, 140);
    }
  };
  setTimeout(step, 60);
}

// Menu state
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
        <p style="margin:0;color:var(--c-pearl-white)">Chamber module preparing in upcoming phases.</p>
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

engine.registerState(GAME_STATES.MENU, menuState);
engine.registerState(GAME_STATES.LEVEL_SELECT, createPlaceholderScreen('LEVEL SELECT'));
engine.registerState(GAME_STATES.HOW_TO_PLAY, createPlaceholderScreen('HOW TO PLAY'));
engine.registerState(GAME_STATES.SETTINGS, createPlaceholderScreen('SETTINGS'));
engine.registerState(GAME_STATES.CREDITS, createPlaceholderScreen('CREDITS'));
engine.registerState(GAME_STATES.LEVEL_INTRO, createPlaceholderScreen('LEVEL INTRO', GAME_STATES.LEVEL_SELECT));
engine.registerState(GAME_STATES.PLAYING, createPlaceholderScreen('PLAYING', GAME_STATES.PAUSED));
engine.registerState(GAME_STATES.PAUSED, createPlaceholderScreen('PAUSED', GAME_STATES.PLAYING));
engine.registerState(GAME_STATES.LEVEL_COMPLETE, createPlaceholderScreen('LEVEL RESTORED'));
engine.registerState(GAME_STATES.GAME_OVER, createPlaceholderScreen('THE PRISM IS UNSTABLE'));
engine.registerState(GAME_STATES.VICTORY, createPlaceholderScreen('THE TIDAL PRISM IS RESTORED'));

setupAudioHint();
runLoadingScreen(() => {
  engine.start(GAME_STATES.MENU);
});

window.__KALEIDO_ENGINE__ = engine;
