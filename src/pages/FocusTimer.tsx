import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import {
  getGameState,
  getPomodoroState,
  pausePomodoro,
  resetPomodoro,
  skipPomodoroPhase,
  startPomodoro,
} from '@/lib/focusGuardApi';
import { playAlarmSound } from '@/lib/alarm';
import { SESSIONS_BEFORE_LONG_BREAK, getLevelProgress, type GameState } from '@/lib/game';
import {
  formatClock,
  getPhaseDurationMs,
  getPhaseLabel,
  getRemainingMs,
  type PomodoroPhase,
  type PomodoroState,
} from '@/lib/pomodoro';
import logo from '@/assets/logo.png';

function isExtensionContext(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome?.runtime?.id);
}

function phaseMessage(phase: PomodoroPhase, running: boolean): string {
  if (phase === 'focus') return running ? 'Stay with this one task. You are doing well.' : 'Focus is paused. Resume when you are ready.';
  if (phase === 'shortBreak') return running ? 'Step away, stretch, and rest your eyes.' : 'Break is paused.';
  if (phase === 'longBreak') return running ? 'You earned this longer rest. Breathe slowly.' : 'Long break is paused.';
  return 'Start a session when you are ready to focus.';
}

function completionMessage(previous: PomodoroPhase, next: PomodoroPhase): string {
  if (previous === 'focus' && next === 'longBreak') return 'Focus complete. Time for a long break.';
  if (previous === 'focus') return 'Focus complete. Take a short break.';
  if (previous === 'shortBreak' || previous === 'longBreak') return 'Break is over. Ready for the next session?';
  return 'Timer finished.';
}

const FocusTimer = () => {
  const [pomodoro, setPomodoro] = useState<PomodoroState | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [now, setNow] = useState(Date.now());
  const [alertText, setAlertText] = useState<string | null>(null);
  const previousState = useRef<PomodoroState | null>(null);

  const refresh = useCallback(async () => {
    const [nextPomodoro, nextGame] = await Promise.all([getPomodoroState(), getGameState()]);
    const previous = previousState.current;
    if (
      previous &&
      previous.phase !== 'idle' &&
      nextPomodoro.phase !== previous.phase &&
      previous.running &&
      previous.endsAt &&
      Date.now() >= previous.endsAt
    ) {
      setAlertText(completionMessage(previous.phase, nextPomodoro.phase));
      if (!isExtensionContext()) {
        await playAlarmSound();
      }
    }
    previousState.current = nextPomodoro;
    setPomodoro(nextPomodoro);
    setGame(nextGame);
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(() => {
      setNow(Date.now());
      refresh();
    }, 250);
    return () => clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    if (!alertText) return;
    const timeout = setTimeout(() => setAlertText(null), 6000);
    return () => clearTimeout(timeout);
  }, [alertText]);

  const phase = pomodoro?.phase ?? 'idle';
  const remainingMs = pomodoro ? getRemainingMs(pomodoro, now) : 25 * 60000;
  const durationMs = pomodoro
    ? getPhaseDurationMs(phase === 'idle' ? 'focus' : phase, pomodoro.longBreakMinutes)
    : 25 * 60000;
  const progress = Math.min(100, Math.max(0, ((durationMs - remainingMs) / durationMs) * 100));
  const isBreak = phase === 'shortBreak' || phase === 'longBreak';
  const level = game ? getLevelProgress(game.xp) : null;

  useEffect(() => {
    document.title = phase === 'idle' ? 'FocusGuard Timer' : `${formatClock(remainingMs)} · ${getPhaseLabel(phase)}`;
  }, [phase, remainingMs]);

  const cycleDots = useMemo(
    () => Array.from({ length: SESSIONS_BEFORE_LONG_BREAK }, (_, index) => index < (pomodoro?.completedInCycle ?? 0)),
    [pomodoro?.completedInCycle]
  );

  const runAction = async (action: () => Promise<PomodoroState>) => {
    const next = await action();
    setPomodoro(next);
    previousState.current = next;
    await refresh();
  };

  return (
    <div
      className={`relative min-h-screen w-full overflow-hidden text-white ${
        isBreak
          ? 'bg-[radial-gradient(circle_at_top,_#134e4a,_#042f2e_45%,_#020617)]'
          : 'bg-[radial-gradient(circle_at_top,_#4c1d95,_#1e1b4b_42%,_#020617)]'
      }`}
    >
      <div className="pointer-events-none absolute inset-0 opacity-40">
        <div className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-fuchsia-500/30 blur-3xl" />
        <div className="absolute -right-16 bottom-10 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 py-10">
        <div className="mb-8 flex items-center gap-3">
          <img src={logo} alt="FocusGuard" className="h-12 w-12 rounded-full shadow-lg" />
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-white/60">FocusGuard</p>
            <h1 className="text-2xl font-semibold">{getPhaseLabel(phase)}</h1>
          </div>
        </div>

        {alertText && (
          <div className="mb-6 w-full rounded-2xl border border-amber-200/30 bg-amber-300/15 px-4 py-3 text-center text-amber-50 shadow-lg">
            {alertText}
          </div>
        )}

        <div className="relative mb-8 h-72 w-72 sm:h-80 sm:w-80">
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: `conic-gradient(${isBreak ? '#34d399' : '#c4b5fd'} ${progress * 3.6}deg, rgba(255,255,255,0.12) 0deg)`,
            }}
          />
          <div className="absolute inset-[14px] flex flex-col items-center justify-center rounded-full bg-slate-950/55 shadow-2xl backdrop-blur-md">
            <div className="text-6xl font-semibold tracking-tight sm:text-7xl">{formatClock(remainingMs)}</div>
            <div className="mt-3 text-sm text-white/70">
              {pomodoro?.running ? 'In progress' : phase === 'idle' ? 'Ready to start' : 'Paused'}
            </div>
          </div>
        </div>

        <div className="mb-6 flex gap-2">
          {cycleDots.map((filled, index) => (
            <span
              key={index}
              className={`h-2.5 w-2.5 rounded-full ${filled ? 'bg-amber-300' : 'bg-white/25'}`}
            />
          ))}
        </div>

        <p className="mb-8 max-w-md text-center text-base text-white/75">{phaseMessage(phase, Boolean(pomodoro?.running))}</p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => runAction(pomodoro?.running ? pausePomodoro : startPomodoro)}
            className="inline-flex items-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-indigo-800 shadow-lg hover:bg-indigo-50"
          >
            {pomodoro?.running ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
            {pomodoro?.running ? 'Pause' : phase === 'idle' ? 'Start Focus' : 'Resume'}
          </button>
          <button
            onClick={() => runAction(resetPomodoro)}
            className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-5 py-3 text-sm font-medium hover:bg-white/15"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset
          </button>
          <button
            onClick={() => runAction(skipPomodoroPhase)}
            disabled={phase === 'idle'}
            className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-5 py-3 text-sm font-medium hover:bg-white/15 disabled:opacity-40"
          >
            <SkipForward className="mr-2 h-4 w-4" />
            Skip
          </button>
        </div>

        {game && level && (
          <div className="mt-10 grid w-full max-w-lg grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-3">
              <p className="text-[11px] uppercase tracking-wider text-white/50">Level</p>
              <p className="text-lg font-semibold">{level.level}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-3">
              <p className="text-[11px] uppercase tracking-wider text-white/50">Streak</p>
              <p className="text-lg font-semibold">{game.currentStreak}d</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-3">
              <p className="text-[11px] uppercase tracking-wider text-white/50">Sessions</p>
              <p className="text-lg font-semibold">{game.completedSessions}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FocusTimer;
