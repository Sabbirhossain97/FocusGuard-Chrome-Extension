import {
  FOCUS_MINUTES,
  LONG_BREAK_OPTIONS,
  SESSIONS_BEFORE_LONG_BREAK,
  SHORT_BREAK_MINUTES,
} from '@/lib/game';

export type PomodoroPhase = 'idle' | 'focus' | 'shortBreak' | 'longBreak';

export interface PomodoroState {
  phase: PomodoroPhase;
  running: boolean;
  endsAt: number | null;
  remainingMs: number;
  completedInCycle: number;
  longBreakMinutes: number;
  focusSites: string[];
  lastRewardAt: number | null;
}

export function createDefaultPomodoroState(): PomodoroState {
  return {
    phase: 'idle',
    running: false,
    endsAt: null,
    remainingMs: FOCUS_MINUTES * 60000,
    completedInCycle: 0,
    longBreakMinutes: 15,
    focusSites: [],
    lastRewardAt: null,
  };
}

export function normalizePomodoroState(raw: Partial<PomodoroState> | null | undefined): PomodoroState {
  const defaults = createDefaultPomodoroState();
  const longBreakMinutes = LONG_BREAK_OPTIONS.includes(raw?.longBreakMinutes as 15 | 20 | 30)
    ? Number(raw?.longBreakMinutes)
    : defaults.longBreakMinutes;

  return {
    ...defaults,
    ...(raw || {}),
    longBreakMinutes,
    focusSites: Array.isArray(raw?.focusSites) ? raw!.focusSites : [],
    remainingMs: Math.max(0, Number(raw?.remainingMs ?? defaults.remainingMs)),
  };
}

export function getPhaseDurationMs(phase: PomodoroPhase, longBreakMinutes: number): number {
  if (phase === 'focus') return FOCUS_MINUTES * 60000;
  if (phase === 'shortBreak') return SHORT_BREAK_MINUTES * 60000;
  if (phase === 'longBreak') return longBreakMinutes * 60000;
  return FOCUS_MINUTES * 60000;
}

export function getPhaseLabel(phase: PomodoroPhase): string {
  if (phase === 'focus') return 'Focus';
  if (phase === 'shortBreak') return 'Short Break';
  if (phase === 'longBreak') return 'Long Break';
  return 'Ready';
}

export function getRemainingMs(state: PomodoroState, now = Date.now()): number {
  if (state.running && state.endsAt) {
    return Math.max(0, state.endsAt - now);
  }
  return Math.max(0, state.remainingMs);
}

export function formatClock(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function nextBreakPhase(completedInCycle: number): PomodoroPhase {
  return completedInCycle >= SESSIONS_BEFORE_LONG_BREAK ? 'longBreak' : 'shortBreak';
}
