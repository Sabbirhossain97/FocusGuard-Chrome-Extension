import { useEffect, useState } from 'react';
import { Sparkles, Trophy } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AddBlockSite from '@/components/AddBlockSite';
import BlockedSitesList from '@/components/BlockedSitesList';
import UsageInsights from '@/components/UsageInsights';
import FocusMode from '@/components/FocusMode';
import GameHub from '@/components/GameHub';
import PlayerHeader from '@/components/PlayerHeader';
import { getGameState } from '@/lib/focusGuardApi';
import { createDefaultGameState, type GameState } from '@/lib/game';

const Index = () => {
  const [game, setGame] = useState<GameState>(createDefaultGameState());

  const refreshGame = async () => {
    try {
      setGame(await getGameState());
    } catch (error) {
      console.log('Failed to load game state:', error);
    }
  };

  useEffect(() => {
    refreshGame();
    const interval = setInterval(refreshGame, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full min-w-0 h-auto rounded-md bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-100 p-3">
      <div className="w-full min-w-0">
        <PlayerHeader game={game} />

        <Tabs defaultValue="focus" className="w-full">
          <TabsList className="grid w-full grid-cols-5 mb-3 bg-zinc-200/50 backdrop-blur-sm border border-white/20 h-9 p-1">
            <TabsTrigger value="focus" className="px-1 text-[10px] data-[state=active]:bg-white data-[state=active]:shadow-sm">
              Focus
            </TabsTrigger>
            <TabsTrigger value="block" className="px-1 text-[10px] data-[state=active]:bg-white data-[state=active]:shadow-sm">
              Block
            </TabsTrigger>
            <TabsTrigger value="blocked" className="px-1 text-[10px] data-[state=active]:bg-white data-[state=active]:shadow-sm">
              List
            </TabsTrigger>
            <TabsTrigger value="insights" className="px-1 text-[10px] data-[state=active]:bg-white data-[state=active]:shadow-sm">
              Stats
            </TabsTrigger>
            <TabsTrigger value="play" className="px-1 text-[10px] data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Trophy className="w-3 h-3 mr-0.5" />
              Play
            </TabsTrigger>
          </TabsList>

          <TabsContent value="focus" className="animate-fade-in">
            <FocusMode onReward={refreshGame} />
          </TabsContent>

          <TabsContent value="block" className="animate-fade-in space-y-3">
            <AddBlockSite />
            <div className="bg-white/30 backdrop-blur-sm rounded-lg p-3 border border-white/20">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <h3 className="font-semibold text-purple-800 text-sm">How it works</h3>
              </div>
              <div className="space-y-2 text-xs text-gray-700">
                <div className="flex items-start gap-2">
                  <div className="w-4 h-4 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-semibold text-xs flex-shrink-0 mt-0.5">
                    1
                  </div>
                  <p>Start a 25-minute focus session</p>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-4 h-4 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-semibold text-xs flex-shrink-0 mt-0.5">
                    2
                  </div>
                  <p>Block sites with their own optional timers</p>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-4 h-4 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-semibold text-xs flex-shrink-0 mt-0.5">
                    3
                  </div>
                  <p>Take 5-minute breaks, then a longer break</p>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-4 h-4 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-semibold text-xs flex-shrink-0 mt-0.5">
                    4
                  </div>
                  <p>Earn XP, streaks, and badges as you go</p>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="blocked" className="animate-fade-in">
            <BlockedSitesList />
          </TabsContent>

          <TabsContent value="insights" className="animate-fade-in min-w-0 overflow-hidden">
            <UsageInsights />
          </TabsContent>

          <TabsContent value="play" className="animate-fade-in">
            <GameHub game={game} />
          </TabsContent>
        </Tabs>

        <div className="text-center mt-3 text-xs text-gray-500">
          <p>Stay focused, stay productive! 🚀</p>
        </div>
      </div>
    </div>
  );
};

export default Index;
