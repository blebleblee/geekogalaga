import { createEmptyKills } from './catalog';
import type { KillsByType, ScoreEntry } from './types';

export const SCORE_STORAGE_KEY = 'geeko_galaga_scores_v1';
export const MAX_SCORE_ENTRIES = 15;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const SEEDED_SCORES: ScoreEntry[] = [
  {
    id: 'seed-1',
    callsign: 'CHAMELEON',
    score: 28450,
    wave: 6,
    accuracy: 78,
    maxCombo: 19,
    longhornsDefeated: 11,
    killsByType: {
      k3s: 42,
      rke2: 36,
      rancher: 18,
      harvester: 14,
      observability: 12,
      neuvector: 10,
      longhorn: 11,
    },
    durationSeconds: 312,
    dateIso: '2026-11-18T14:20:00.000Z',
    isSeeded: true,
  },
  {
    id: 'seed-2',
    callsign: 'KUBECTL',
    score: 19200,
    wave: 4,
    accuracy: 71,
    maxCombo: 14,
    longhornsDefeated: 7,
    killsByType: {
      k3s: 31,
      rke2: 26,
      rancher: 12,
      harvester: 10,
      observability: 8,
      neuvector: 6,
      longhorn: 7,
    },
    durationSeconds: 228,
    dateIso: '2026-11-22T09:15:00.000Z',
    isSeeded: true,
  },
  {
    id: 'seed-3',
    callsign: 'ZYPPER',
    score: 12850,
    wave: 3,
    accuracy: 66,
    maxCombo: 11,
    longhornsDefeated: 5,
    killsByType: {
      k3s: 24,
      rke2: 19,
      rancher: 9,
      harvester: 7,
      observability: 5,
      neuvector: 4,
      longhorn: 5,
    },
    durationSeconds: 164,
    dateIso: '2026-11-29T18:45:00.000Z',
    isSeeded: true,
  },
  {
    id: 'seed-4',
    callsign: 'HELM',
    score: 7600,
    wave: 2,
    accuracy: 61,
    maxCombo: 8,
    longhornsDefeated: 2,
    killsByType: {
      k3s: 16,
      rke2: 13,
      rancher: 5,
      harvester: 4,
      observability: 2,
      neuvector: 1,
      longhorn: 2,
    },
    durationSeconds: 108,
    dateIso: '2026-12-01T11:30:00.000Z',
    isSeeded: true,
  },
];

export function sanitizeCallsign(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 10);
  return cleaned.length >= 2 ? cleaned : 'GEEKO';
}

export function computeAccuracy(shotsFired: number, shotsHit: number): number {
  if (shotsFired <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((shotsHit / shotsFired) * 100)));
}

function isValidKills(obj: unknown): obj is KillsByType {
  if (!obj || typeof obj !== 'object') return false;
  const rec = obj as Record<string, unknown>;
  const keys: Array<keyof KillsByType> = [
    'k3s',
    'rke2',
    'rancher',
    'harvester',
    'observability',
    'neuvector',
    'longhorn',
  ];
  return keys.every((k) => typeof rec[k] === 'number' && Number.isFinite(rec[k]) && (rec[k] as number) >= 0);
}

function normalizeEntry(raw: unknown): ScoreEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.score !== 'number' || !Number.isFinite(r.score) || r.score < 0) return null;
  if (typeof r.wave !== 'number' || !Number.isFinite(r.wave) || r.wave < 1) return null;

  return {
    id: typeof r.id === 'string' && r.id.length > 0 ? r.id : `score-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    callsign: sanitizeCallsign(typeof r.callsign === 'string' ? r.callsign : 'GEEKO'),
    score: Math.floor(r.score),
    wave: Math.floor(r.wave),
    accuracy: typeof r.accuracy === 'number' && Number.isFinite(r.accuracy)
      ? Math.min(100, Math.max(0, Math.round(r.accuracy)))
      : 0,
    maxCombo: typeof r.maxCombo === 'number' && Number.isFinite(r.maxCombo) ? Math.max(0, Math.floor(r.maxCombo)) : 0,
    longhornsDefeated: typeof r.longhornsDefeated === 'number' && Number.isFinite(r.longhornsDefeated)
      ? Math.max(0, Math.floor(r.longhornsDefeated))
      : 0,
    killsByType: isValidKills(r.killsByType) ? r.killsByType : createEmptyKills(),
    durationSeconds: typeof r.durationSeconds === 'number' && Number.isFinite(r.durationSeconds)
      ? Math.max(0, Math.round(r.durationSeconds))
      : 0,
    dateIso: typeof r.dateIso === 'string' && !Number.isNaN(Date.parse(r.dateIso))
      ? r.dateIso
      : new Date().toISOString(),
    isSeeded: Boolean(r.isSeeded),
  };
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function sortScores(entries: ScoreEntry[]): ScoreEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.wave !== a.wave) return b.wave - a.wave;
    return b.accuracy - a.accuracy;
  });
}

export function loadScoreboard(storage: StorageLike | null = getDefaultStorage()): {
  scores: ScoreEntry[];
  lifetimeKills: KillsByType;
} {
  const defaults = { scores: sortScores(SEEDED_SCORES), lifetimeKills: createEmptyKills() };
  try {
    const raw = storage?.getItem(SCORE_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed: unknown = JSON.parse(raw);
    const record = parsed && typeof parsed === 'object' ? parsed as Record<string, unknown> : null;
    const entries = Array.isArray(parsed) ? parsed : record?.scores;
    if (!Array.isArray(entries)) return defaults;
    const valid = entries
      .map(normalizeEntry)
      .filter((entry): entry is ScoreEntry => entry !== null);
    return {
      scores: valid.length ? sortScores(valid).slice(0, MAX_SCORE_ENTRIES) : defaults.scores,
      lifetimeKills: isValidKills(record?.lifetimeKills)
        ? record.lifetimeKills
        : aggregateLifetimeKills(valid),
    };
  } catch {
    return defaults;
  }
}

export function loadScores(storage: StorageLike | null = getDefaultStorage()): ScoreEntry[] {
  return loadScoreboard(storage).scores;
}

export function saveScoreEntry(
  input: Omit<ScoreEntry, 'id' | 'dateIso' | 'callsign' | 'isSeeded'> & { callsign: string },
  storage: StorageLike | null = getDefaultStorage(),
): { entry: ScoreEntry; scores: ScoreEntry[]; rank: number | null; lifetimeKills: KillsByType; persisted: boolean } {
  const existing = loadScoreboard(storage);
  const entry: ScoreEntry = {
    id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    callsign: sanitizeCallsign(input.callsign),
    score: Math.max(0, Math.floor(input.score)),
    wave: Math.max(1, Math.floor(input.wave)),
    accuracy: Math.min(100, Math.max(0, Math.round(input.accuracy))),
    maxCombo: Math.max(0, Math.floor(input.maxCombo)),
    longhornsDefeated: Math.max(0, Math.floor(input.longhornsDefeated)),
    killsByType: { ...input.killsByType },
    durationSeconds: Math.max(0, Math.round(input.durationSeconds)),
    dateIso: new Date().toISOString(),
    isSeeded: false,
  };

  const scores = sortScores([...existing.scores, entry]).slice(0, MAX_SCORE_ENTRIES);
  const idx = scores.findIndex((item) => item.id === entry.id);
  const rank = idx >= 0 ? idx + 1 : null;
  const lifetimeKills = { ...existing.lifetimeKills };
  for (const key of Object.keys(lifetimeKills) as Array<keyof KillsByType>) {
    lifetimeKills[key] += entry.killsByType[key];
  }

  if (storage) {
    try {
      storage.setItem(SCORE_STORAGE_KEY, JSON.stringify({ scores, lifetimeKills }));
      return { entry, scores, rank, lifetimeKills, persisted: true };
    } catch {
      // A retry can save the same run because the write is atomic.
    }
  }
  return { entry, ...existing, rank: null, persisted: false };
}

export function clearScoreboard(storage: StorageLike | null = getDefaultStorage()): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(SCORE_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function resetScoresToDefault(storage: StorageLike | null = getDefaultStorage()): ScoreEntry[] {
  clearScoreboard(storage);
  return loadScores(storage);
}

export function aggregateLifetimeKills(entries: ScoreEntry[]): KillsByType {
  const totals = createEmptyKills();
  for (const entry of entries) {
    if (entry.isSeeded) continue;
    (Object.keys(totals) as Array<keyof KillsByType>).forEach((key) => {
      totals[key] += entry.killsByType[key] ?? 0;
    });
  }
  return totals;
}
