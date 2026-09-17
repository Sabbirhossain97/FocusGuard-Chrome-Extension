
import { Shield, Activity, Timer, Sparkles } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AddBlockSite from '@/components/AddBlockSite';
import BlockedSitesList from '@/components/BlockedSitesList';
import UsageInsights from '@/components/UsageInsights';

const Index = () => {
  return (
    <div className="w-full h-auto rounded-md bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-100 p-3">
      <div className="w-full">
        <div className="text-center mb-4">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-full flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
              FocusGuard
            </h1>
          </div>
          <p className="text-gray-600 text-xs">
            Block distracting websites and track your productivity
          </p>
        </div>

        <Tabs defaultValue="block" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-4 bg-zinc-200/50 backdrop-blur-sm border border-white/20 ">
            <TabsTrigger
              value="block"
              className="flex items-center gap-1 data-[state=active]:bg-white data-[state=active]:shadow-sm text-xs"
            >
              <Shield className="w-3 h-3" />
              Block
            </TabsTrigger>
            <TabsTrigger
              value="blocked"
              className="flex items-center gap-1 data-[state=active]:bg-white data-[state=active]:shadow-sm text-xs"
            >
              <Timer className="w-3 h-3" />
              List
            </TabsTrigger>
            <TabsTrigger
              value="insights"
              className="flex items-center gap-1 data-[state=active]:bg-white data-[state=active]:shadow-sm text-xs"
            >
              <Activity className="w-3 h-3" />
              Stats
            </TabsTrigger>
          </TabsList>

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
                  <p>Enter website URL to block</p>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-4 h-4 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-semibold text-xs flex-shrink-0 mt-0.5">
                    2
                  </div>
                  <p>Set optional timer for temporary blocking</p>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-4 h-4 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-semibold text-xs flex-shrink-0 mt-0.5">
                    3
                  </div>
                  <p>Websites will be blocked permanent without timer</p>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-4 h-4 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-semibold text-xs flex-shrink-0 mt-0.5">
                    4
                  </div>
                  <p>Site will be blocked when visited</p>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="blocked" className="animate-fade-in">
            <BlockedSitesList />
          </TabsContent>

          <TabsContent value="insights" className="animate-fade-in">
            <UsageInsights />
          </TabsContent>
        </Tabs>

        {/* Footer */}
        <div className="text-center mt-3 text-xs text-gray-500">
          <p>Stay focused, stay productive! 🚀</p>
        </div>
      </div>
    </div>
  );
};

export default Index;
