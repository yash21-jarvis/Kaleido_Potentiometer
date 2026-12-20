/**
 * Kaleido Potentiometer — Stained-Glass Design System & UI Helpers
 * Strictly uses the 8-colour Sunken Glass Kingdom palette.
 */

export const THEME = Object.freeze({
  MIDNIGHT_OCEAN: '#071D35',
  DEEP_TEAL: '#075B68',
  TURQUOISE: '#38D6C5',
  CRYSTAL_BLUE: '#70BFFF',
  ROSE_PINK: '#E77FAE',
  GOLDEN_GLASS: '#F5C66B',
  VIOLET_PRISM: '#9275E8',
  PEARL_WHITE: '#F3F1E9',
});

/**
 * Convert a 6-digit hex from THEME into rgba(r, g, b, alpha).
 * @param {string} hex
 * @param {number} alpha
 * @returns {string}
 */
export function hexAlpha(hex, alpha) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Inline SVG glass-cut icon set (strictly palette-coloured via currentColor or explicit palette strokes).
 */
export const ICONS = Object.freeze({
  shard: `<svg viewBox="0 0 24 24" class="glass-icon" aria-hidden="true"><polygon points="12,2 20,12 12,22 4,12" fill="none" stroke="currentColor" stroke-width="1.8"/><polygon points="12,5 16,12 12,19 8,12" fill="currentColor" fill-opacity="0.25"/></svg>`,
  motor: `<svg viewBox="0 0 24 24" class="glass-icon" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 4v4M12 16v4M4 12h4M16 12h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/></svg>`,
  wave: `<svg viewBox="0 0 24 24" class="glass-icon" aria-hidden="true"><path d="M2 12c2.5-4 5-4 7.5 0s5 4 7.5 0 3.5-2.5 5 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M2 17c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2 5 0" fill="none" stroke="currentColor" stroke-width="1.4" stroke-opacity="0.7" stroke-linecap="round"/></svg>`,
  axis: `<svg viewBox="0 0 24 24" class="glass-icon" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 2"/><line x1="3" y1="12" x2="21" y2="12" stroke="currentColor" stroke-width="1.8"/><line x1="12" y1="3" x2="12" y2="21" stroke="currentColor" stroke-width="1.8"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" class="glass-icon" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="16" r="1.5" fill="currentColor"/></svg>`,
  pearl: `<svg viewBox="0 0 24 24" class="glass-icon" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="1.8"/><circle cx="9.5" cy="9.5" r="2" fill="currentColor" fill-opacity="0.85"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" class="glass-icon" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.2" fill="currentColor"/></svg>`,
  play: `<svg viewBox="0 0 24 24" class="glass-icon" aria-hidden="true"><polygon points="7,5 19,12 7,19" fill="currentColor"/></svg>`,
  sound: `<svg viewBox="0 0 24 24" class="glass-icon" aria-hidden="true"><polygon points="4,9 9,9 14,5 14,19 9,15 4,15" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M17.5 8.5a5 5 0 0 1 0 7M19.8 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  check: `<svg viewBox="0 0 24 24" class="glass-icon" aria-hidden="true"><polyline points="5,12.5 10,17.5 19,7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  warn: `<svg viewBox="0 0 24 24" class="glass-icon" aria-hidden="true"><polygon points="12,3 22,20 2,20" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><line x1="12" y1="9.5" x2="12" y2="14.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="17.2" r="1" fill="currentColor"/></svg>`,
  arrowRight: `<svg viewBox="0 0 24 24" class="glass-icon" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 24 24" class="glass-icon" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
});

/**
 * Create a stained-glass button with optional icon, variant, and ripple effect.
 * @param {{ label: string, variant?: 'primary'|'secondary'|'ghost', icon?: string, ariaLabel?: string, disabled?: boolean, lockedTooltip?: string, selected?: boolean, onClick?: Function }} opts
 * @returns {HTMLButtonElement}
 */
export function createGlassButton(opts) {
  const btn = document.createElement('button');
  btn.type = 'button';
  const variant = opts.variant || 'secondary';
  btn.className = `glass-btn glass-btn--${variant}`;
  if (opts.selected) btn.classList.add('is-selected');
  if (opts.disabled) {
    btn.classList.add('is-locked');
    btn.setAttribute('aria-disabled', 'true');
    if (opts.lockedTooltip) {
      btn.setAttribute('data-tooltip', opts.lockedTooltip);
      btn.title = opts.lockedTooltip;
    }
  }
  if (opts.ariaLabel) {
    btn.setAttribute('aria-label', opts.ariaLabel);
  }

  const iconHtml = opts.disabled
    ? ICONS.lock
    : opts.icon
      ? opts.icon
      : '';
  btn.innerHTML = `
    <span class="glass-btn__sweep" aria-hidden="true"></span>
    ${iconHtml ? `<span class="glass-btn__icon">${iconHtml}</span>` : ''}
    ${opts.label ? `<span class="glass-btn__label">${opts.label}</span>` : ''}
  `;

  btn.addEventListener('click', (e) => {
    if (btn.classList.contains('is-locked')) {
      e.preventDefault();
      if (opts.lockedTooltip) {
        showToast(opts.lockedTooltip);
      }
      return;
    }
    spawnRipple(btn, e);
    if (typeof opts.onClick === 'function') {
      opts.onClick(e);
    }
  });

  return btn;
}

/**
 * Spawn a brief push-in ripple inside a glass button.
 * @param {HTMLElement} el
 * @param {MouseEvent} e
 */
export function spawnRipple(el, e) {
  const rect = el.getBoundingClientRect();
  const ripple = document.createElement('span');
  ripple.className = 'glass-ripple';
  const size = Math.max(rect.width, rect.height);
  ripple.style.width = `${size}px`;
  ripple.style.height = `${size}px`;
  const x = (e && e.clientX ? e.clientX - rect.left : rect.width / 2) - size / 2;
  const y = (e && e.clientY ? e.clientY - rect.top : rect.height / 2) - size / 2;
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;
  el.appendChild(ripple);
  ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
}

/**
 * Create a stained-glass slider with a glowing pearl thumb.
 * @param {{ id: string, label: string, min?: number, max?: number, step?: number, value: number, onChange: Function }} opts
 * @returns {HTMLElement}
 */
export function createGlassSlider(opts) {
  const wrap = document.createElement('div');
  wrap.className = 'glass-control-row';
  const min = opts.min ?? 0;
  const max = opts.max ?? 100;
  const step = opts.step ?? 1;

  wrap.innerHTML = `
    <label class="glass-control-label" for="${opts.id}">${opts.label}</label>
    <div class="glass-slider-wrap">
      <input id="${opts.id}" class="glass-slider" type="range" min="${min}" max="${max}" step="${step}" value="${opts.value}" />
      <span class="glass-slider-value">${opts.value}%</span>
    </div>
  `;
  const input = wrap.querySelector('input');
  const valSpan = wrap.querySelector('.glass-slider-value');
  input.addEventListener('input', () => {
    valSpan.textContent = `${input.value}%`;
    opts.onChange(Number(input.value));
  });
  return wrap;
}

/**
 * Create a shell-shaped toggle switch that glows Turquoise when on.
 * @param {{ id: string, label: string, checked: boolean, onChange: Function }} opts
 * @returns {HTMLElement}
 */
export function createShellToggle(opts) {
  const wrap = document.createElement('div');
  wrap.className = 'glass-control-row';
  wrap.innerHTML = `
    <label class="glass-control-label" for="${opts.id}">${opts.label}</label>
    <button id="${opts.id}" type="button" role="switch" aria-checked="${Boolean(opts.checked)}" class="shell-toggle ${opts.checked ? 'is-on' : ''}">
      <span class="shell-toggle__track"></span>
      <span class="shell-toggle__pearl"></span>
    </button>
  `;
  const btn = wrap.querySelector('button');
  btn.addEventListener('click', () => {
    const next = !btn.classList.contains('is-on');
    btn.classList.toggle('is-on', next);
    btn.setAttribute('aria-checked', String(next));
    opts.onChange(next);
  });
  return wrap;
}

/**
 * Create a 3-pearl star rating display.
 * @param {number} earned 0..3
 * @param {boolean} [animate]
 * @returns {HTMLElement}
 */
export function createPearlStars(earned = 0, animate = false) {
  const row = document.createElement('div');
  row.className = 'pearl-stars';
  row.setAttribute('aria-label', `${earned} of 3 pearl stars`);
  for (let i = 0; i < 3; i++) {
    const star = document.createElement('span');
    star.className = 'pearl-star' + (i < earned ? ' is-lit' : '');
    if (animate && i < earned) {
      star.style.animationDelay = `${i * 220}ms`;
      star.classList.add('is-animating');
    }
    star.innerHTML = ICONS.pearl;
    row.appendChild(star);
  }
  return row;
}

let toastTimer = null;
/**
 * Show a non-intrusive stained-glass toast message.
 * @param {string} message
 * @param {number} [durationMs]
 */
export function showToast(message, durationMs = 2600) {
  let toast = document.getElementById('glass-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'glass-toast';
    toast.className = 'glass-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, durationMs);
}
