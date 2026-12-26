import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw, Shield, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import {
  consumeLastReward,
  getPomodoroState,
  pausePomodoro,
  resetPomodoro,
  setLongBreakMinutes,
  skipPomodoroPhase,
  startPomodoro,
} from '@/lib/focusGuardApi';
import { LONG_BREAK_OPTIONS, SESSIONS_BEFORE_LONG_BREAK } from '@/lib/game';
import {
  formatClock,
  getPhaseDurationMs,
  getPhaseLabel,
  getRemainingMs,
  type PomodoroState,
} from '@/lib/pomodoro';

interface FocusModeProps {
  onReward?: () => void;
}

const FocusMode = ({ onReward }: FocusModeProps) => {
  const [pomodoro, setPomodoro] = useState<PomodoroState | null>(null);
  const [now, setNow] = useState(Date.now());
  const { toast } = useToast();

  const refresh = useCallback(async () => {
    const nextPomodoro = await getPomodoroState();
    setPomodoro(nextPomodoro);
    const reward = await consumeLastReward();
    if (reward) {
      toast({
        title: reward.leveledUp ? `Level ${reward.newLevel}!` : `+${reward.xpGained} XP`,
        description: reward.unlockedBadges.length
          ? `Unlocked ${reward.unlockedBadges.map((badge) => badge.name).join(', ')}`
          : `Focus session complete. Streak ${reward.streak} day${reward.streak === 1 ? '' : 's'}.`,
      });
      onReward?.();
    }
  }, [onReward, toast]);

  useEffect(() => {
    refresh();
    const interval = setInterval(() => {
      setNow(Date.now());
      refresh();
    }, 1000);
    return () => clearInterval(interval);
  }, [refresh]);

  const remainingMs = pomodoro ? getRemainingMs(pomodoro, now) : 25 * 60000;
  const durationMs = pomodoro ? getPhaseDurationMs(pomodoro.phase === 'idle' ? 'focus' : pomodoro.phase, pomodoro.longBreakMinutes) : 25 * 60000;
  const progress = Math.min(100, Math.max(0, ((durationMs - remainingMs) / durationMs) * 100));
  const phase = pomodoro?.phase ?? 'idle';
  const isFocus = phase === 'focus';
  const ringColor = isFocus ? '#7c3aed' : phase === 'idle' ? '#6366f1' : '#10b981';

  const cycleDots = useMemo(
    () => Array.from({ length: SESSIONS_BEFORE_LONG_BREAK }, (_, index) => index < (pomodoro?.completedInCycle ?? 0)),
    [pomodoro?.completedInCycle]
  );

  const runAction = async (action: () => Promise<PomodoroState>) => {
    const next = await action();
    setPomodoro(next);
    await refresh();
  };

  return (
    <div className="space-y-3">
      <Card className="overflow-hidden border-0 bg-gradient-to-br from-indigo-600 via-purple-600 to-fuchsia-600 text-white shadow-lg">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-white/70">Focus Mode</p>
              <h2 className="text-lg font-semibold">{getPhaseLabel(phase)}</h2>
            </div>
            <div className="rounded-full bg-white/15 px-2 py-1 text-[11px]">
              {pomodoro?.completedInCycle ?? 0}/{SESSIONS_BEFORE_LONG_BREAK} cycle
            </div>
          </div>

          <div className="relative mx-auto mb-4 h-40 w-40">
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background: `conic-gradient(${ringColor} ${progress * 3.6}deg, rgba(255,255,255,0.18) 0deg)`,
              }}
            />
            <div className="absolute inset-[10px] rounded-full bg-indigo-950/40 backdrop-blur-sm flex flex-col items-center justify-center">
              <div className="text-4xl font-semibold tracking-tight">{formatClock(remainingMs)}</div>
              <div className="text-[11px] text-white/70 mt-1">
                {pomodoro?.running ? 'In progress' : phase === 'idle' ? 'Ready to start' : 'Paused'}
              </div>
            </div>
          </div>

          <div className="flex justify-center gap-1.5 mb-4">
            {cycleDots.map((filled, index) => (
              <span
                key={index}
                className={`h-2 w-2 rounded-full ${filled ? 'bg-amber-300' : 'bg-white/30'}`}
              />
            ))}
          </div>

          <div className="grid grid-cols-4 gap-2">
            <Button
              onClick={() => runAction(pomodoro?.running ? pausePomodoro : startPomodoro)}
              className="col-span-2 bg-white text-indigo-700 hover:bg-indigo-50"
            >
              {pomodoro?.running ? <Pause className="w-4 h-4 mr-1" /> : <Play className="w-4 h-4 mr-1" />}
              {pomodoro?.running ? 'Pause' : phase === 'idle' ? 'Start Focus' : 'Resume'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => runAction(resetPomodoro)}
              className="bg-white/15 text-white hover:bg-white/25 border-0"
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
            <Button
              variant="secondary"
              onClick={() => runAction(skipPomodoroPhase)}
              disabled={phase === 'idle'}
              className="bg-white/15 text-white hover:bg-white/25 border-0"
            >
              <SkipForward className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-white/70 border border-white p-3">
          <div className="flex items-center gap-1 text-xs text-purple-700 mb-1">
            <Shield className="w-3.5 h-3.5" />
            Block list
          </div>
          <p className="text-sm font-semibold text-gray-800">Independent</p>
          <p className="text-[11px] text-gray-500 mt-1">
            Site blocks use their own timers and stay separate from this focus session.
          </p>
        </div>
        <div className="rounded-xl bg-white/70 border border-white p-3">
          <p className="text-xs text-purple-700 mb-1">Long break</p>
          <div className="flex gap-1">
            {LONG_BREAK_OPTIONS.map((minutes) => (
              <button
                key={minutes}
                onClick={() => runAction(() => setLongBreakMinutes(minutes))}
                className={`flex-1 rounded-md px-1 py-1 text-[11px] font-medium ${
                  pomodoro?.longBreakMinutes === minutes
                    ? 'bg-purple-600 text-white'
                    : 'bg-purple-50 text-purple-700'
                }`}
              >
                {minutes}m
              </button>
            ))}
          </div>
          <p className="text-[11px] text-gray-500 mt-2">After 4 focus sessions.</p>
        </div>
      </div>
    </div>
  );
};

export default FocusMode;
