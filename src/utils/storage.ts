import { DebugSession, RecommendedExercise } from '../types';
import { INITIAL_SEED_SESSIONS } from '../data/seedSessions';

const STORAGE_KEY = 'thinkcode_sessions_v1';

export function loadSessions(): DebugSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SEED_SESSIONS));
      return INITIAL_SEED_SESSIONS;
    }
    const parsed = JSON.parse(raw) as DebugSession[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_SEED_SESSIONS;
    }
    return parsed;
  } catch {
    return INITIAL_SEED_SESSIONS;
  }
}

export function saveSessions(sessions: DebugSession[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatDateLabel(ts: number): string {
  return new Date(ts).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDuration(totalSeconds: number): string {
  const secs = Math.max(1, Math.floor(totalSeconds));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  if (mins === 0) return `${rem}s`;
  return `${mins}m ${rem}s`;
}

export function createSessionFromExercise(ex: RecommendedExercise): DebugSession {
  const now = Date.now();
  return {
    id: `session-${now}`,
    title: ex.title,
    filename: ex.filename,
    language: 'Python 3.12',
    experienceLevel: ex.level,
    problemDesc: ex.problemDesc,
    code: ex.starterCode,
    errorMessage: ex.errorMessage,
    concept: ex.concept,
    conceptExplanation: ex.conceptExplanation,
    bugCategory: ex.bugCategory,
    shortError: ex.shortError,
    dateLabel: formatDateLabel(now),
    createdAt: now,
    elapsedSeconds: 0,
    attempts: 1,
    hintsUsed: 0,
    hintLevel: 1,
    status: 'in-progress',
    diagnosisSummary: ex.diagnosisSummary,
    levelReason: 'Selected Step 1: Observation',
    messages: [
      {
        id: `m-${now}`,
        role: 'tutor',
        text: ex.initialQuestion,
        timestamp: now,
      },
    ],
    tests: ex.tests.map((t) => ({ ...t })),
    nextExerciseId: ex.id === 'ex-dict-get' ? 'ex-loop-bounds' : 'ex-dict-get',
  };
}
