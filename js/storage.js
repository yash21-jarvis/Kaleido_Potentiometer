/**
 * Kaleido Potentiometer — Safe localStorage Persistence for Progress & Settings
 */

const PROGRESS_KEY = 'kaleido_progress_v1';
const SETTINGS_KEY = 'kaleido_settings_v1';

export const DEFAULT_PROGRESS = {
  unlockedLevel: 1,
  lastPlayedLevel: 1,
  stars: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  bestScores: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
};

export const DEFAULT_SETTINGS = {
  masterVolume: 80,
  musicVolume: 65,
  sfxVolume: 85,
  muted: false,
  quality: 'high',
  particles: true,
  screenShake: true,
  reducedMotion: false,
};

export function isStorageAvailable() {
  try {
    const test = '__kaleido_test__';
    localStorage.setItem(test, '1');
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return structuredClone(DEFAULT_PROGRESS);
    const parsed = JSON.parse(raw);
    return {
      unlockedLevel: Math.min(5, Math.max(1, Number(parsed.unlockedLevel) || 1)),
      lastPlayedLevel: Math.min(5, Math.max(1, Number(parsed.lastPlayedLevel) || 1)),
      stars: { ...DEFAULT_PROGRESS.stars, ...(parsed.stars || {}) },
      bestScores: { ...DEFAULT_PROGRESS.bestScores, ...(parsed.bestScores || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_PROGRESS);
  }
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function recordLevelWin(levelId, stars, score) {
  const prog = loadProgress();
  prog.lastPlayedLevel = levelId;
  if (levelId >= prog.unlockedLevel && levelId < 5) {
    prog.unlockedLevel = levelId + 1;
  }
  prog.stars[levelId] = Math.max(prog.stars[levelId] || 0, stars);
  prog.bestScores[levelId] = Math.max(prog.bestScores[levelId] || 0, score);
  saveProgress(prog);
  return prog;
}

export function resetProgress() {
  const fresh = structuredClone(DEFAULT_PROGRESS);
  saveProgress(fresh);
  return fresh;
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
