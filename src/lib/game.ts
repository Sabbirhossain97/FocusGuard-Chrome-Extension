import { todayKey } from '@/lib/domain';

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
}

export interface WeeklyChallenge {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardXp: number;
}

export interface GameState {
  xp: number;
  completedSessions: number;
  totalFocusMinutes: number;
  currentStreak: number;
  longestStreak: number;
  lastFocusDate: string | null;
  badges: string[];
  weekKey: string;
  weeklySessions: number;
  weeklyXp: number;
  weeklyChallenges: string[];
  sessionsToday: number;
  todayKey: string;
}

export interface RewardEvent {
  xpGained: number;
  leveledUp: boolean;
  newLevel: number;
  unlockedBadges: BadgeDefinition[];
  completedChallenges: WeeklyChallenge[];
  streak: number;
}

export const FOCUS_MINUTES = 25;
export const SHORT_BREAK_MINUTES = 5;
export const LONG_BREAK_OPTIONS = [15, 20, 30] as const;
export const SESSIONS_BEFORE_LONG_BREAK = 4;
export const XP_PER_FOCUS_SESSION = 50;
export const XP_PER_LEVEL = 100;

export const BADGES: BadgeDefinition[] = [
  { id: 'first-focus', name: 'First Focus', description: 'Complete your first focus session.', icon: '🌱' },
  { id: 'focus-master', name: 'Focus Master', description: 'Complete five focus sessions.', icon: '🏆' },
  { id: 'deep-work', name: 'Deep Work', description: 'Complete ten focus sessions.', icon: '🧠' },
  { id: 'streak-3', name: 'On a Roll', description: 'Keep a 3-day productivity streak.', icon: '🔥' },
  { id: 'streak-7', name: 'Week Warrior', description: 'Keep a 7-day productivity streak.', icon: '⚡' },
  { id: 'level-5', name: 'Rising Star', description: 'Reach level 5.', icon: '⭐' },
  { id: 'challenge-crusher', name: 'Challenge Crusher', description: 'Finish every weekly challenge.', icon: '🎯' },
  { id: 'century', name: 'Century Club', description: 'Complete 100 focus sessions.', icon: '💯' },
];

export const WEEKLY_CHALLENGES: WeeklyChallenge[] = [
  {
    id: 'five-sessions',
    title: 'Focus Five',
    description: 'Complete 5 focus sessions this week.',
    target: 5,
    rewardXp: 40,
  },
  {
    id: 'streak-three',
    title: 'Streak Builder',
    description: 'Reach a 3-day streak this week.',
    target: 3,
    rewardXp: 30,
  },
  {
    id: 'earn-200',
    title: 'XP Hunter',
    description: 'Earn 200 XP this week.',
    target: 200,
    rewardXp: 35,
  },
];

export function createDefaultGameState(): GameState {
  return {
    xp: 0,
    completedSessions: 0,
    totalFocusMinutes: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastFocusDate: null,
    badges: [],
    weekKey: getWeekKey(),
    weeklySessions: 0,
    weeklyXp: 0,
    weeklyChallenges: [],
    sessionsToday: 0,
    todayKey: todayKey(),
  };
}

export function getWeekKey(date = new Date()): string {
  const copy = new Date(date);
  const day = (copy.getDay() + 6) % 7;
  copy.setDate(copy.getDate() - day);
  return todayKey(copy);
}

export function getLevel(xp: number): number {
  return Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1;
}

export function getLevelProgress(xp: number): { level: number; current: number; needed: number; percent: number } {
  const level = getLevel(xp);
  const current = xp % XP_PER_LEVEL;
  return {
    level,
    current,
    needed: XP_PER_LEVEL,
    percent: Math.round((current / XP_PER_LEVEL) * 100),
  };
}

export function normalizeGameState(raw: Partial<GameState> | null | undefined): GameState {
  const defaults = createDefaultGameState();
  const state: GameState = {
    ...defaults,
    ...(raw || {}),
    badges: Array.isArray(raw?.badges) ? raw!.badges : [],
    weeklyChallenges: Array.isArray(raw?.weeklyChallenges) ? raw!.weeklyChallenges : [],
  };

  const currentWeek = getWeekKey();
  if (state.weekKey !== currentWeek) {
    state.weekKey = currentWeek;
    state.weeklySessions = 0;
    state.weeklyXp = 0;
    state.weeklyChallenges = [];
  }

  const today = todayKey();
  if (state.todayKey !== today) {
    state.todayKey = today;
    state.sessionsToday = 0;
  }

  if (state.lastFocusDate) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = todayKey(yesterday);
    if (state.lastFocusDate !== today && state.lastFocusDate !== yesterdayKey) {
      state.currentStreak = 0;
    }
  }

  return state;
}

function previousDateKey(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00`);
  date.setDate(date.getDate() - 1);
  return todayKey(date);
}

function unlockBadges(state: GameState): BadgeDefinition[] {
  const unlocked: BadgeDefinition[] = [];
  const maybeUnlock = (id: string, condition: boolean) => {
    if (!condition || state.badges.includes(id)) return;
    const badge = BADGES.find((item) => item.id === id);
    if (!badge) return;
    state.badges.push(id);
    unlocked.push(badge);
  };

  maybeUnlock('first-focus', state.completedSessions >= 1);
  maybeUnlock('focus-master', state.completedSessions >= 5);
  maybeUnlock('deep-work', state.completedSessions >= 10);
  maybeUnlock('century', state.completedSessions >= 100);
  maybeUnlock('streak-3', state.currentStreak >= 3);
  maybeUnlock('streak-7', state.currentStreak >= 7);
  maybeUnlock('level-5', getLevel(state.xp) >= 5);
  maybeUnlock('challenge-crusher', state.weeklyChallenges.length >= WEEKLY_CHALLENGES.length);

  return unlocked;
}

function completeWeeklyChallenges(state: GameState): WeeklyChallenge[] {
  const completed: WeeklyChallenge[] = [];
  const progress: Record<string, number> = {
    'five-sessions': state.weeklySessions,
    'streak-three': state.currentStreak,
    'earn-200': state.weeklyXp,
  };

  for (const challenge of WEEKLY_CHALLENGES) {
    if (state.weeklyChallenges.includes(challenge.id)) continue;
    if ((progress[challenge.id] || 0) < challenge.target) continue;
    state.weeklyChallenges.push(challenge.id);
    state.xp += challenge.rewardXp;
    state.weeklyXp += challenge.rewardXp;
    completed.push(challenge);
  }

  return completed;
}

export function applyFocusSessionReward(rawState: Partial<GameState> | null | undefined): {
  state: GameState;
  reward: RewardEvent;
} {
  const state = normalizeGameState(rawState);
  const today = todayKey();
  const previousLevel = getLevel(state.xp);

  if (state.lastFocusDate !== today) {
    state.currentStreak = state.lastFocusDate === previousDateKey(today) ? state.currentStreak + 1 : 1;
    state.lastFocusDate = today;
  }

  state.longestStreak = Math.max(state.longestStreak, state.currentStreak);
  state.completedSessions += 1;
  state.sessionsToday += 1;
  state.totalFocusMinutes += FOCUS_MINUTES;
  state.weeklySessions += 1;

  const streakBonus = Math.min(state.currentStreak, 5) * 5;
  const xpGained = XP_PER_FOCUS_SESSION + streakBonus;
  state.xp += xpGained;
  state.weeklyXp += xpGained;

  const completedChallenges = completeWeeklyChallenges(state);
  const unlockedBadges = unlockBadges(state);
  const newLevel = getLevel(state.xp);

  return {
    state,
    reward: {
      xpGained: xpGained + completedChallenges.reduce((sum, challenge) => sum + challenge.rewardXp, 0),
      leveledUp: newLevel > previousLevel,
      newLevel,
      unlockedBadges,
      completedChallenges,
      streak: state.currentStreak,
    },
  };
}

export function getChallengeProgress(state: GameState, challenge: WeeklyChallenge): number {
  if (challenge.id === 'five-sessions') return state.weeklySessions;
  if (challenge.id === 'streak-three') return state.currentStreak;
  if (challenge.id === 'earn-200') return state.weeklyXp;
  return 0;
}
