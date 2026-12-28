import { hostMatchesBlockedDomain, normalizeDomain, todayKey } from '@/lib/domain';
import {
  applyFocusSessionReward,
  createDefaultGameState,
  normalizeGameState,
  type GameState,
  type RewardEvent,
} from '@/lib/game';
import {
  createDefaultPomodoroState,
  getPhaseDurationMs,
  getRemainingMs,
  nextBreakPhase,
  normalizePomodoroState,
  type PomodoroState,
} from '@/lib/pomodoro';

export interface BlockedSite {
  domain: string;
  timer: number | null;
}

export interface UsageMap {
  [domain: string]: number;
}

const BLOCKED_KEY = 'focusguard_blocked';
const TIMERS_KEY = 'focusguard_timers';
const USAGE_KEY = 'focusguard_usage';
const POMODORO_KEY = 'focusguard_pomodoro';
const GAME_KEY = 'focusguard_game';

function isExtensionContext(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome?.runtime?.id);
}

function sendExtensionMessage<T>(message: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!chrome?.runtime?.sendMessage) {
      reject(new Error('Extension runtime unavailable'));
      return;
    }

    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime?.lastError) {
        reject(new Error(chrome.runtime.lastError.message || 'Extension message failed'));
        return;
      }
      resolve(response as T);
    });
  });
}

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

function pruneExpiredLocalBlocks(): { blocked: string[]; timers: Record<string, number> } {
  const blocked = readLocalJson<string[]>(BLOCKED_KEY, []);
  const timers = readLocalJson<Record<string, number>>(TIMERS_KEY, {});
  const now = Date.now();
  const nextBlocked: string[] = [];
  const nextTimers: Record<string, number> = {};

  for (const domain of blocked) {
    const expiry = timers[domain];
    if (expiry && expiry <= now) continue;
    nextBlocked.push(domain);
    if (expiry) nextTimers[domain] = expiry;
  }

  writeLocalJson(BLOCKED_KEY, nextBlocked);
  writeLocalJson(TIMERS_KEY, nextTimers);
  return { blocked: nextBlocked, timers: nextTimers };
}

export async function blockSite(domainInput: string, timerMinutes: number | null): Promise<void> {
  const domain = normalizeDomain(domainInput);
  if (!domain) {
    throw new Error('Invalid domain');
  }

  if (isExtensionContext()) {
    const response = await sendExtensionMessage<{ success?: boolean; error?: string }>({
      action: 'blockSite',
      domain,
      timer: timerMinutes,
    });
    if (!response?.success) {
      throw new Error(response?.error || 'Failed to block site');
    }
    return;
  }

  const { blocked, timers } = pruneExpiredLocalBlocks();
  if (!blocked.includes(domain)) blocked.push(domain);

  if (timerMinutes && timerMinutes > 0) {
    timers[domain] = Date.now() + timerMinutes * 60000;
  } else {
    delete timers[domain];
  }

  writeLocalJson(BLOCKED_KEY, blocked);
  writeLocalJson(TIMERS_KEY, timers);
}

export async function unblockSite(domainInput: string): Promise<void> {
  const domain = normalizeDomain(domainInput);

  if (isExtensionContext()) {
    const response = await sendExtensionMessage<{ success?: boolean; error?: string }>({
      action: 'unblockSite',
      domain,
    });
    if (!response?.success) {
      throw new Error(response?.error || 'Failed to unblock site');
    }
    return;
  }

  const { blocked, timers } = pruneExpiredLocalBlocks();
  writeLocalJson(
    BLOCKED_KEY,
    blocked.filter((item) => item !== domain)
  );
  delete timers[domain];
  writeLocalJson(TIMERS_KEY, timers);
}

export async function getBlockedSites(): Promise<BlockedSite[]> {
  if (isExtensionContext()) {
    const response = await sendExtensionMessage<{ blocked?: BlockedSite[] }>({
      action: 'getBlocked',
    });
    return response?.blocked ?? [];
  }

  const { blocked, timers } = pruneExpiredLocalBlocks();

  return blocked.map((domain) => ({
    domain,
    timer: timers[domain] ?? null,
  }));
}

export async function getTodayUsage(): Promise<UsageMap> {
  if (isExtensionContext()) {
    const response = await sendExtensionMessage<{ usage?: UsageMap }>({
      action: 'getUsage',
    });
    return response?.usage ?? {};
  }

  const usage = readLocalJson<Record<string, number>>(USAGE_KEY, {});
  const prefix = `${todayKey()}|`;
  const todayUsage: UsageMap = {};

  for (const [key, time] of Object.entries(usage)) {
    if (key.startsWith(prefix)) {
      todayUsage[key.slice(prefix.length)] = time;
    }
  }

  return todayUsage;
}

export function isUrlBlockedLocally(url: string, blockedSites: BlockedSite[]): boolean {
  try {
    const hostname = new URL(url).hostname;
    return blockedSites.some((site) => hostMatchesBlockedDomain(hostname, site.domain));
  } catch {
    return false;
  }
}

function readLocalPomodoro(): PomodoroState {
  return normalizePomodoroState(readLocalJson<Partial<PomodoroState>>(POMODORO_KEY, createDefaultPomodoroState()));
}

function writeLocalPomodoro(state: PomodoroState) {
  writeLocalJson(POMODORO_KEY, state);
}

function readLocalGame(): GameState {
  return normalizeGameState(readLocalJson<Partial<GameState>>(GAME_KEY, createDefaultGameState()));
}

function writeLocalGame(state: GameState) {
  writeLocalJson(GAME_KEY, state);
}

function completeLocalPhase(state: PomodoroState): { pomodoro: PomodoroState; reward: RewardEvent | null } {
  if (state.phase === 'focus') {
    const { state: game, reward } = applyFocusSessionReward(readLocalGame());
    writeLocalGame(game);
    const completedInCycle = state.completedInCycle + 1;
    const phase = nextBreakPhase(completedInCycle);
    const duration = getPhaseDurationMs(phase, state.longBreakMinutes);
    return {
      pomodoro: {
        ...state,
        phase,
        running: true,
        endsAt: Date.now() + duration,
        remainingMs: duration,
        completedInCycle: phase === 'longBreak' ? 0 : completedInCycle,
        focusSites: [],
        lastRewardAt: Date.now(),
      },
      reward,
    };
  }

  return {
    pomodoro: {
      ...state,
      phase: 'idle',
      running: false,
      endsAt: null,
      remainingMs: getPhaseDurationMs('focus', state.longBreakMinutes),
      focusSites: [],
    },
    reward: null,
  };
}

async function tickLocalPomodoro(): Promise<PomodoroState> {
  let state = readLocalPomodoro();
  if (state.running && state.endsAt && Date.now() >= state.endsAt) {
    const completed = completeLocalPhase(state);
    state = completed.pomodoro;
    writeLocalPomodoro(state);
    if (completed.reward) {
      writeLocalJson('focusguard_last_reward', completed.reward);
    }
  } else if (state.running && state.endsAt) {
    state.remainingMs = getRemainingMs(state);
    writeLocalPomodoro(state);
  }
  return state;
}

export async function getPomodoroState(): Promise<PomodoroState> {
  if (isExtensionContext()) {
    const response = await sendExtensionMessage<{ pomodoro?: PomodoroState }>({ action: 'getPomodoro' });
    return normalizePomodoroState(response?.pomodoro);
  }
  return tickLocalPomodoro();
}

export async function getGameState(): Promise<GameState> {
  if (isExtensionContext()) {
    const response = await sendExtensionMessage<{ game?: GameState }>({ action: 'getGame' });
    return normalizeGameState(response?.game);
  }
  await tickLocalPomodoro();
  return readLocalGame();
}

export async function consumeLastReward(): Promise<RewardEvent | null> {
  if (isExtensionContext()) {
    const response = await sendExtensionMessage<{ reward?: RewardEvent | null }>({ action: 'consumeReward' });
    return response?.reward ?? null;
  }
  const reward = readLocalJson<RewardEvent | null>('focusguard_last_reward', null);
  writeLocalJson('focusguard_last_reward', null);
  return reward;
}

function openFocusTimerPreview() {
  if (typeof window === 'undefined') return;
  if (window.location.pathname.endsWith('/focus.html') || window.location.pathname.endsWith('focus.html')) {
    return;
  }
  const url = new URL('focus.html', window.location.href).href;
  window.open(url, 'focusguard-timer');
}

export async function startPomodoro(): Promise<PomodoroState> {
  if (isExtensionContext()) {
    const response = await sendExtensionMessage<{ pomodoro?: PomodoroState }>({ action: 'startPomodoro' });
    return normalizePomodoroState(response?.pomodoro);
  }

  const current = await tickLocalPomodoro();
  const phase = current.phase === 'idle' ? 'focus' : current.phase;
  const remainingMs = current.running ? getRemainingMs(current) : current.remainingMs || getPhaseDurationMs(phase, current.longBreakMinutes);
  const next: PomodoroState = {
    ...current,
    phase,
    running: true,
    endsAt: Date.now() + remainingMs,
    remainingMs,
    focusSites: [],
  };
  writeLocalPomodoro(next);
  openFocusTimerPreview();
  return next;
}

export async function pausePomodoro(): Promise<PomodoroState> {
  if (isExtensionContext()) {
    const response = await sendExtensionMessage<{ pomodoro?: PomodoroState }>({ action: 'pausePomodoro' });
    return normalizePomodoroState(response?.pomodoro);
  }

  const current = await tickLocalPomodoro();
  const next: PomodoroState = {
    ...current,
    running: false,
    remainingMs: getRemainingMs(current),
    endsAt: null,
  };
  writeLocalPomodoro(next);
  return next;
}

export async function resetPomodoro(): Promise<PomodoroState> {
  if (isExtensionContext()) {
    const response = await sendExtensionMessage<{ pomodoro?: PomodoroState }>({ action: 'resetPomodoro' });
    return normalizePomodoroState(response?.pomodoro);
  }

  const current = readLocalPomodoro();
  const next = {
    ...createDefaultPomodoroState(),
    longBreakMinutes: current.longBreakMinutes,
    completedInCycle: current.completedInCycle,
  };
  writeLocalPomodoro(next);
  return next;
}

export async function skipPomodoroPhase(): Promise<PomodoroState> {
  if (isExtensionContext()) {
    const response = await sendExtensionMessage<{ pomodoro?: PomodoroState }>({ action: 'skipPomodoro' });
    return normalizePomodoroState(response?.pomodoro);
  }

  const current = await tickLocalPomodoro();
  if (current.phase === 'focus') {
    const next: PomodoroState = {
      ...current,
      phase: 'idle',
      running: false,
      endsAt: null,
      remainingMs: getPhaseDurationMs('focus', current.longBreakMinutes),
      focusSites: [],
    };
    writeLocalPomodoro(next);
    return next;
  }

  const completed = completeLocalPhase({ ...current, phase: current.phase === 'idle' ? 'shortBreak' : current.phase });
  writeLocalPomodoro(completed.pomodoro);
  return completed.pomodoro;
}

export async function setLongBreakMinutes(minutes: number): Promise<PomodoroState> {
  if (isExtensionContext()) {
    const response = await sendExtensionMessage<{ pomodoro?: PomodoroState }>({
      action: 'setLongBreak',
      minutes,
    });
    return normalizePomodoroState(response?.pomodoro);
  }

  const current = await tickLocalPomodoro();
  const next = normalizePomodoroState({ ...current, longBreakMinutes: minutes });
  writeLocalPomodoro(next);
  return next;
}
