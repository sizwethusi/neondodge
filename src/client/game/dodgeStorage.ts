export interface DodgeStats {
  best: number;
  runs: number;
  totalPickups: number;
}

const KEY = "nd:stats";
const DEFAULT: DodgeStats = { best: 0, runs: 0, totalPickups: 0 };

export function loadStats(): DodgeStats {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT };
    return { ...DEFAULT, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT };
  }
}

export function saveStats(s: DodgeStats) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}
