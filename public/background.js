const ALARM_NAME = 'focusguard-tick';
const FOCUS_MINUTES = 25;
const SHORT_BREAK_MINUTES = 5;
const SESSIONS_BEFORE_LONG_BREAK = 4;
const XP_PER_FOCUS_SESSION = 50;
const XP_PER_LEVEL = 100;
const POMODORO_ALARM = 'focusguard-pomodoro';

let blockedSites = new Set();
let timers = new Map();
let usageData = new Map();
let session = {
  domain: null,
  startedAt: null,
};
let pomodoro = createDefaultPomodoro();
let game = createDefaultGame();
let lastReward = null;
let focusSites = new Set();

function createDefaultPomodoro() {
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

function createDefaultGame() {
  return {
    xp: 0,
    completedSessions: 0,
    totalFocusMinutes: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastFocusDate: null,
    badges: [],
    weekKey: weekKey(),
    weeklySessions: 0,
    weeklyXp: 0,
    weeklyChallenges: [],
    sessionsToday: 0,
    todayKey: todayKey(),
  };
}

function weekKey(date = new Date()) {
  const copy = new Date(date);
  const day = (copy.getDay() + 6) % 7;
  copy.setDate(copy.getDate() - day);
  return todayKey(copy);
}

function previousDateKey(dateKey) {
  const date = new Date(`${dateKey}T00:00:00`);
  date.setDate(date.getDate() - 1);
  return todayKey(date);
}

function getLevel(xp) {
  return Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1;
}

function normalizeGame(raw) {
  const state = { ...createDefaultGame(), ...(raw || {}) };
  state.badges = Array.isArray(state.badges) ? state.badges : [];
  state.weeklyChallenges = Array.isArray(state.weeklyChallenges) ? state.weeklyChallenges : [];
  const currentWeek = weekKey();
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
    if (state.lastFocusDate !== today && state.lastFocusDate !== todayKey(yesterday)) {
      state.currentStreak = 0;
    }
  }
  return state;
}

function phaseDurationMs(phase, longBreakMinutes) {
  if (phase === 'shortBreak') return SHORT_BREAK_MINUTES * 60000;
  if (phase === 'longBreak') return longBreakMinutes * 60000;
  return FOCUS_MINUTES * 60000;
}

function isFocusSessionActive() {
  return pomodoro.phase === 'focus' && (pomodoro.running || pomodoro.remainingMs > 0) && pomodoro.phase !== 'idle';
}

function applyFocusReward() {
  game = normalizeGame(game);
  const today = todayKey();
  if (game.lastFocusDate !== today) {
    game.currentStreak = game.lastFocusDate === previousDateKey(today) ? game.currentStreak + 1 : 1;
    game.lastFocusDate = today;
  }
  game.longestStreak = Math.max(game.longestStreak, game.currentStreak);
  game.completedSessions += 1;
  game.sessionsToday += 1;
  game.totalFocusMinutes += FOCUS_MINUTES;
  game.weeklySessions += 1;

  const previousLevel = getLevel(game.xp);
  const xpGained = XP_PER_FOCUS_SESSION + Math.min(game.currentStreak, 5) * 5;
  game.xp += xpGained;
  game.weeklyXp += xpGained;

  const challenges = [
    { id: 'five-sessions', title: 'Focus Five', target: 5, rewardXp: 40, value: game.weeklySessions },
    { id: 'streak-three', title: 'Streak Builder', target: 3, rewardXp: 30, value: game.currentStreak },
    { id: 'earn-200', title: 'XP Hunter', target: 200, rewardXp: 35, value: game.weeklyXp },
  ];
  const completedChallenges = [];
  for (const challenge of challenges) {
    if (game.weeklyChallenges.includes(challenge.id) || challenge.value < challenge.target) continue;
    game.weeklyChallenges.push(challenge.id);
    game.xp += challenge.rewardXp;
    game.weeklyXp += challenge.rewardXp;
    completedChallenges.push(challenge);
  }

  const badgeRules = [
    { id: 'first-focus', name: 'First Focus', ok: game.completedSessions >= 1 },
    { id: 'focus-master', name: 'Focus Master', ok: game.completedSessions >= 5 },
    { id: 'deep-work', name: 'Deep Work', ok: game.completedSessions >= 10 },
    { id: 'century', name: 'Century Club', ok: game.completedSessions >= 100 },
    { id: 'streak-3', name: 'On a Roll', ok: game.currentStreak >= 3 },
    { id: 'streak-7', name: 'Week Warrior', ok: game.currentStreak >= 7 },
    { id: 'level-5', name: 'Rising Star', ok: getLevel(game.xp) >= 5 },
    { id: 'challenge-crusher', name: 'Challenge Crusher', ok: game.weeklyChallenges.length >= 3 },
  ];
  const unlockedBadges = [];
  for (const badge of badgeRules) {
    if (!badge.ok || game.badges.includes(badge.id)) continue;
    game.badges.push(badge.id);
    unlockedBadges.push(badge);
  }

  lastReward = {
    xpGained: xpGained + completedChallenges.reduce((sum, item) => sum + item.rewardXp, 0),
    leveledUp: getLevel(game.xp) > previousLevel,
    newLevel: getLevel(game.xp),
    unlockedBadges,
    completedChallenges,
    streak: game.currentStreak,
  };
  pomodoro.lastRewardAt = Date.now();
}

function schedulePomodoroAlarm() {
  if (pomodoro.running && pomodoro.endsAt) {
    chrome.alarms.create(POMODORO_ALARM, { when: pomodoro.endsAt });
  } else {
    chrome.alarms.clear(POMODORO_ALARM);
  }
}

async function ensureOffscreenDocument() {
  try {
    await chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: ['AUDIO_PLAYBACK'],
      justification: 'Play the Pomodoro completion alarm',
    });
  } catch (error) {
    // The offscreen document may already exist.
  }
}

async function playPomodoroAlarm() {
  try {
    await ensureOffscreenDocument();
    await chrome.runtime.sendMessage({ target: 'offscreen', action: 'playAlarm' });
  } catch (error) {
    console.log('FocusGuard failed to play alarm:', error);
  }
}

async function openFocusTimerTab() {
  const url = chrome.runtime.getURL('focus.html');
  const tabs = await chrome.tabs.query({});
  const existing = tabs.find((tab) => tab.url && tab.url.startsWith(url));

  if (existing?.id) {
    await chrome.tabs.update(existing.id, { active: true });
    if (existing.windowId) {
      await chrome.windows.update(existing.windowId, { focused: true });
    }
    return;
  }

  await chrome.tabs.create({ url, active: true });
}

async function completePomodoroPhase() {
  if (pomodoro.phase === 'focus') {
    applyFocusReward();
    const completedInCycle = pomodoro.completedInCycle + 1;
    const phase = completedInCycle >= SESSIONS_BEFORE_LONG_BREAK ? 'longBreak' : 'shortBreak';
    const duration = phaseDurationMs(phase, pomodoro.longBreakMinutes);
    pomodoro = {
      ...pomodoro,
      phase,
      running: true,
      endsAt: Date.now() + duration,
      remainingMs: duration,
      completedInCycle: phase === 'longBreak' ? 0 : completedInCycle,
      focusSites: [],
    };
    focusSites = new Set();
    await restoreUnblockedTabs();
  } else {
    pomodoro = {
      ...pomodoro,
      phase: 'idle',
      running: false,
      endsAt: null,
      remainingMs: FOCUS_MINUTES * 60000,
      focusSites: [],
    };
    focusSites = new Set();
  }
  schedulePomodoroAlarm();
}

async function syncPomodoroClock() {
  if (pomodoro.running && pomodoro.endsAt && Date.now() >= pomodoro.endsAt) {
    await completePomodoroPhase();
    await playPomodoroAlarm();
    return;
  }
  if (pomodoro.running && pomodoro.endsAt) {
    pomodoro.remainingMs = Math.max(0, pomodoro.endsAt - Date.now());
  }
}

function normalizeDomain(input) {
  try {
    let value = String(input || '').trim().toLowerCase();
    if (!value) return '';
    if (!/^https?:\/\//i.test(value)) {
      value = `https://${value}`;
    }
    const hostname = new URL(value).hostname.replace(/\.$/, '');
    return hostname.replace(/^www\./, '');
  } catch (error) {
    return '';
  }
}

function hostMatchesBlockedDomain(hostname, blockedDomain) {
  const host = normalizeDomain(hostname);
  const blocked = normalizeDomain(blockedDomain);
  if (!host || !blocked) return false;
  return host === blocked || host.endsWith(`.${blocked}`);
}

function todayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function usageKey(domain, date = new Date()) {
  return `${todayKey(date)}|${domain}`;
}

function isTrackableUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}

function persistState() {
  pomodoro.focusSites = Array.from(focusSites);
  return chrome.storage.local.set({
    blockedSites: Array.from(blockedSites),
    timers: Object.fromEntries(timers),
    usageData: Object.fromEntries(usageData),
    session,
    pomodoro,
    game,
    lastReward,
  });
}

function expireTimers() {
  const now = Date.now();
  let changed = false;

  for (const [domain, expiry] of timers.entries()) {
    if (expiry && now >= expiry) {
      timers.delete(domain);
      blockedSites.delete(domain);
      changed = true;
    }
  }

  return changed;
}

function addUsage(domain, elapsed) {
  if (!domain || elapsed <= 0) return;
  const key = usageKey(domain);
  usageData.set(key, (usageData.get(key) || 0) + elapsed);
}

function flushSession() {
  if (session.domain && session.startedAt) {
    addUsage(session.domain, Date.now() - session.startedAt);
  }
  session.startedAt = session.domain ? Date.now() : null;
}

function startSession(domain) {
  if (!domain) {
    flushSession();
    session = { domain: null, startedAt: null };
    return;
  }

  if (session.domain === domain) {
    if (!session.startedAt) session.startedAt = Date.now();
    return;
  }

  flushSession();
  session = { domain, startedAt: Date.now() };
}

function findBlockingDomain(url) {
  if (!isTrackableUrl(url)) return null;

  expireTimers();

  let hostname = '';
  try {
    hostname = new URL(url).hostname;
  } catch (error) {
    return null;
  }

  for (const domain of blockedSites) {
    if (!hostMatchesBlockedDomain(hostname, domain)) continue;
    const expiry = timers.get(domain);
    if (!expiry || Date.now() < expiry) {
      return domain;
    }
  }

  return null;
}

function isSafeReturnUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (error) {
    return false;
  }
}

function getReturnUrl(domain, originalUrl) {
  if (originalUrl && isSafeReturnUrl(originalUrl)) return originalUrl;
  return `https://${domain}`;
}

function scheduleExpiryAlarm(domain, expiry) {
  if (!domain || !expiry) return;
  chrome.alarms.create(`focusguard-expire:${domain}`, { when: expiry });
}

async function restoreUnblockedTabs() {
  const blockedPage = chrome.runtime.getURL('blocked.html');
  const tabs = await chrome.tabs.query({});

  for (const tab of tabs) {
    if (!tab.id || !tab.url || !tab.url.startsWith(blockedPage)) continue;

    let params;
    try {
      params = new URL(tab.url).searchParams;
    } catch (error) {
      continue;
    }

    const site = normalizeDomain(params.get('site') || '');
    const returnUrl = getReturnUrl(site, params.get('url') || '');
    if (!site || findBlockingDomain(returnUrl)) continue;
    chrome.tabs.update(tab.id, { url: returnUrl });
  }
}

async function redirectToBlockedPage(tabId, domain, originalUrl) {
  let title = '';
  try {
    const tab = await chrome.tabs.get(tabId);
    if (tab.title && !/site blocked/i.test(tab.title)) {
      title = tab.title;
    }
  } catch (error) {
    title = '';
  }

  const params = new URLSearchParams({
    site: domain,
    url: getReturnUrl(domain, originalUrl),
  });
  if (title) params.set('title', title);

  const expiry = timers.get(domain);
  if (expiry) params.set('timer', String(expiry));

  chrome.tabs.update(tabId, {
    url: `${chrome.runtime.getURL('blocked.html')}?${params.toString()}`,
  });
}

async function enforceBlock(tabId, url) {
  const blockedDomain = findBlockingDomain(url);
  if (!blockedDomain) return false;
  await redirectToBlockedPage(tabId, blockedDomain, url);
  return true;
}

async function syncActiveTab() {
  try {
    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const tab = tabs[0];
    if (!tab || !isTrackableUrl(tab.url)) {
      startSession(null);
      await persistState();
      return;
    }

    const blocked = await enforceBlock(tab.id, tab.url);
    if (blocked) {
      startSession(null);
    } else {
      startSession(normalizeDomain(tab.url));
    }
    await persistState();
  } catch (error) {
    console.log('FocusGuard failed to sync active tab:', error);
  }
}

const ready = chrome.storage.local
  .get(['blockedSites', 'timers', 'usageData', 'session', 'pomodoro', 'game', 'lastReward'])
  .then(async (result) => {
    if (Array.isArray(result.blockedSites)) {
      blockedSites = new Set(result.blockedSites.map(normalizeDomain).filter(Boolean));
    }
    if (result.timers && typeof result.timers === 'object') {
      timers = new Map(
        Object.entries(result.timers).map(([domain, expiry]) => [normalizeDomain(domain), Number(expiry)])
      );
    }
    if (result.usageData && typeof result.usageData === 'object') {
      usageData = new Map(Object.entries(result.usageData));
    }
    if (result.session && typeof result.session === 'object') {
      session = {
        domain: result.session.domain || null,
        startedAt: result.session.startedAt || null,
      };
    }
    if (result.pomodoro && typeof result.pomodoro === 'object') {
      pomodoro = { ...createDefaultPomodoro(), ...result.pomodoro, focusSites: [] };
    }
    focusSites = new Set();
    game = normalizeGame(result.game);
    lastReward = result.lastReward || null;
    expireTimers();
    for (const [domain, expiry] of timers.entries()) {
      scheduleExpiryAlarm(domain, expiry);
    }
    await syncPomodoroClock();
    schedulePomodoroAlarm();
    await restoreUnblockedTabs();
  });

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 });
});

chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 });
});

chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 });

chrome.alarms.onAlarm.addListener((alarm) => {
  ready.then(async () => {
    if (
      alarm.name !== ALARM_NAME &&
      alarm.name !== POMODORO_ALARM &&
      !alarm.name.startsWith('focusguard-expire:')
    ) {
      return;
    }
    const changed = expireTimers();
    await syncPomodoroClock();
    flushSession();
    await persistState();
    if (changed) await restoreUnblockedTabs();
  });
});

chrome.tabs.onActivated.addListener(() => {
  ready.then(() => syncActiveTab());
});

chrome.webNavigation.onCommitted.addListener((details) => {
  if (details.frameId !== 0) return;
  ready.then(() => enforceBlock(details.tabId, details.url));
});

chrome.webNavigation.onHistoryStateUpdated.addListener((details) => {
  if (details.frameId !== 0) return;
  ready.then(() => enforceBlock(details.tabId, details.url));
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (!tab.active) return;
  if (changeInfo.status !== 'complete' && !changeInfo.url) return;
  ready.then(async () => {
    if (!isTrackableUrl(tab.url)) return;
    const blocked = await enforceBlock(tabId, tab.url);
    if (blocked) {
      startSession(null);
    } else if (changeInfo.status === 'complete') {
      startSession(normalizeDomain(tab.url));
    }
    await persistState();
  });
});

chrome.windows.onFocusChanged.addListener((windowId) => {
  ready.then(async () => {
    if (windowId === chrome.windows.WINDOW_ID_NONE) {
      flushSession();
      session.startedAt = null;
      await persistState();
      return;
    }
    await syncActiveTab();
  });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request?.target === 'offscreen') {
    return;
  }

  ready
    .then(async () => {
      if (request.action === 'blockSite') {
        const domain = normalizeDomain(request.domain);
        if (!domain) {
          sendResponse({ success: false, error: 'Invalid domain' });
          return;
        }

        blockedSites.add(domain);
        if (request.timer && Number(request.timer) > 0) {
          const expiry = Date.now() + Number(request.timer) * 60000;
          timers.set(domain, expiry);
          scheduleExpiryAlarm(domain, expiry);
        } else {
          timers.delete(domain);
        }

        await persistState();
        await syncActiveTab();
        sendResponse({ success: true, domain });
        return;
      }

      if (request.action === 'unblockSite') {
        const domain = normalizeDomain(request.domain);
        blockedSites.delete(domain);
        timers.delete(domain);
        await persistState();
        await restoreUnblockedTabs();
        sendResponse({ success: true });
        return;
      }

      if (request.action === 'getBlocked') {
        const changed = expireTimers();
        if (changed) {
          await persistState();
          await restoreUnblockedTabs();
        }
        const blocked = Array.from(blockedSites).map((domain) => ({
          domain,
          timer: timers.get(domain) || null,
        }));
        sendResponse({ blocked });
        return;
      }

      if (request.action === 'getUsage') {
        flushSession();
        await persistState();

        const prefix = `${todayKey()}|`;
        const todayUsage = {};
        for (const [key, time] of usageData.entries()) {
          if (key.startsWith(prefix)) {
            todayUsage[key.slice(prefix.length)] = time;
          }
        }
        sendResponse({ usage: todayUsage });
        return;
      }

      if (request.action === 'checkUrl') {
        const url = request.url || sender.tab?.url;
        const domain = findBlockingDomain(url);
        sendResponse({
          blocked: Boolean(domain),
          domain,
          timer: domain ? timers.get(domain) || null : null,
        });
        return;
      }

      if (request.action === 'getBlockInfo') {
        const changed = expireTimers();
        if (changed) {
          await persistState();
          await restoreUnblockedTabs();
        }
        const lookupUrl = request.domain ? `https://${normalizeDomain(request.domain)}` : '';
        const blockedDomain = lookupUrl ? findBlockingDomain(lookupUrl) : null;
        sendResponse({
          blocked: Boolean(blockedDomain),
          domain: blockedDomain,
          timer: blockedDomain ? timers.get(blockedDomain) || null : null,
        });
        return;
      }

      if (request.action === 'getPomodoro') {
        await syncPomodoroClock();
        await persistState();
        sendResponse({ pomodoro });
        return;
      }

      if (request.action === 'getGame') {
        game = normalizeGame(game);
        sendResponse({ game });
        return;
      }

      if (request.action === 'consumeReward') {
        const reward = lastReward;
        lastReward = null;
        await persistState();
        sendResponse({ reward });
        return;
      }

      if (request.action === 'startPomodoro') {
        await syncPomodoroClock();
        const phase = pomodoro.phase === 'idle' ? 'focus' : pomodoro.phase;
        const remainingMs = pomodoro.running
          ? Math.max(0, (pomodoro.endsAt || Date.now()) - Date.now())
          : pomodoro.remainingMs || phaseDurationMs(phase, pomodoro.longBreakMinutes);
        pomodoro = {
          ...pomodoro,
          phase,
          running: true,
          endsAt: Date.now() + remainingMs,
          remainingMs,
          focusSites: [],
        };
        focusSites = new Set();
        schedulePomodoroAlarm();
        await persistState();
        await openFocusTimerTab();
        await syncActiveTab();
        sendResponse({ pomodoro });
        return;
      }

      if (request.action === 'pausePomodoro') {
        await syncPomodoroClock();
        pomodoro = {
          ...pomodoro,
          running: false,
          remainingMs: pomodoro.endsAt ? Math.max(0, pomodoro.endsAt - Date.now()) : pomodoro.remainingMs,
          endsAt: null,
        };
        schedulePomodoroAlarm();
        await persistState();
        sendResponse({ pomodoro });
        return;
      }

      if (request.action === 'resetPomodoro') {
        pomodoro = {
          ...createDefaultPomodoro(),
          longBreakMinutes: pomodoro.longBreakMinutes,
          completedInCycle: pomodoro.completedInCycle,
        };
        focusSites = new Set();
        schedulePomodoroAlarm();
        await persistState();
        await restoreUnblockedTabs();
        sendResponse({ pomodoro });
        return;
      }

      if (request.action === 'skipPomodoro') {
        await syncPomodoroClock();
        if (pomodoro.phase === 'focus') {
          pomodoro = {
            ...pomodoro,
            phase: 'idle',
            running: false,
            endsAt: null,
            remainingMs: FOCUS_MINUTES * 60000,
            focusSites: [],
          };
          focusSites = new Set();
          await restoreUnblockedTabs();
        } else if (pomodoro.phase === 'shortBreak' || pomodoro.phase === 'longBreak') {
          await completePomodoroPhase();
        }
        schedulePomodoroAlarm();
        await persistState();
        sendResponse({ pomodoro });
        return;
      }

      if (request.action === 'setLongBreak') {
        const minutes = [15, 20, 30].includes(Number(request.minutes)) ? Number(request.minutes) : 15;
        pomodoro.longBreakMinutes = minutes;
        if (pomodoro.phase === 'longBreak' && !pomodoro.running) {
          pomodoro.remainingMs = minutes * 60000;
        }
        await persistState();
        sendResponse({ pomodoro });
        return;
      }

      sendResponse({ success: false, error: 'Unknown action' });
    })
    .catch((error) => {
      console.log('FocusGuard message error:', error);
      sendResponse({ success: false, error: 'Unexpected error' });
    });

  return true;
});
