import { Flame } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { getLevelProgress, type GameState } from '@/lib/game';
import logo from '@/assets/logo.png';

interface PlayerHeaderProps {
  game: GameState;
}

const PlayerHeader = ({ game }: PlayerHeaderProps) => {
  const progress = getLevelProgress(game.xp);

  return (
    <div className="mb-3">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={logo}
            alt="FocusGuard"
            className="w-8 h-8 rounded-full shrink-0 object-cover"
          />
          <div className="min-w-0">
            <h1 className="text-lg font-bold leading-none bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
              FocusGuard
            </h1>
            <p className="text-[10px] text-gray-500 mt-0.5">Level {progress.level} · {game.xp} XP</p>
          </div>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-orange-50 border border-orange-100 px-2 py-1 shrink-0">
          <Flame className="w-3.5 h-3.5 text-orange-500" />
          <span className="text-xs font-semibold text-orange-600">{game.currentStreak}</span>
        </div>
      </div>
      <Progress value={progress.percent} className="h-1.5 bg-white/70" />
    </div>
  );
};

export default PlayerHeader;
