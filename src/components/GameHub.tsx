import { Award, Flame, Target, Trophy } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  BADGES,
  WEEKLY_CHALLENGES,
  getChallengeProgress,
  getLevelProgress,
  type GameState,
} from '@/lib/game';

interface GameHubProps {
  game: GameState;
}

const GameHub = ({ game }: GameHubProps) => {
  const progress = getLevelProgress(game.xp);

  return (
    <div className="space-y-3">
      <Card className="border-amber-100 bg-gradient-to-br from-amber-50 to-orange-100">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-amber-900 text-base">
            <Trophy className="w-4 h-4" />
            Level {progress.level}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-2xl font-bold text-amber-900">{game.xp} XP</p>
              <p className="text-[11px] text-amber-800">{progress.current}/{progress.needed} to next level</p>
            </div>
            <div className="text-right">
              <div className="flex items-center justify-end gap-1 text-orange-600 font-semibold">
                <Flame className="w-4 h-4" />
                {game.currentStreak} day streak
              </div>
              <p className="text-[11px] text-amber-800">Best {game.longestStreak} · {game.completedSessions} sessions</p>
            </div>
          </div>
          <Progress value={progress.percent} className="h-2 bg-white/70" />
        </CardContent>
      </Card>

      <Card className="border-violet-100 bg-white/80">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-violet-900 text-base">
            <Target className="w-4 h-4" />
            Weekly Challenges
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {WEEKLY_CHALLENGES.map((challenge) => {
            const value = Math.min(challenge.target, getChallengeProgress(game, challenge));
            const done = game.weeklyChallenges.includes(challenge.id);
            return (
              <div key={challenge.id} className="rounded-lg border border-violet-100 bg-violet-50/60 p-2">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-xs font-semibold text-violet-900 truncate">{challenge.title}</p>
                  <span className="text-[10px] text-violet-700 shrink-0">
                    {done ? 'Done' : `${value}/${challenge.target}`}
                  </span>
                </div>
                <p className="text-[11px] text-gray-600 mb-1">{challenge.description}</p>
                <Progress value={(value / challenge.target) * 100} className="h-1.5" />
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card className="border-indigo-100 bg-white/80">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-indigo-900 text-base">
            <Award className="w-4 h-4" />
            Achievement Badges
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2">
            {BADGES.map((badge) => {
              const unlocked = game.badges.includes(badge.id);
              return (
                <div
                  key={badge.id}
                  className={`rounded-xl border p-2 ${
                    unlocked ? 'border-indigo-200 bg-indigo-50' : 'border-gray-100 bg-gray-50 opacity-70'
                  }`}
                >
                  <div className="text-lg leading-none mb-1">{unlocked ? badge.icon : '🔒'}</div>
                  <p className="text-xs font-semibold text-gray-800">{badge.name}</p>
                  <p className="text-[10px] text-gray-500 leading-snug mt-0.5">{badge.description}</p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default GameHub;
