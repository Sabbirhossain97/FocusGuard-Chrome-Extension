
import React from 'react';
import { Shield, Activity, Timer, Sparkles } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AddBlockSite from '@/components/AddBlockSite';
import BlockedSitesList from '@/components/BlockedSitesList';
import UsageInsights from '@/components/UsageInsights';

const Index = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-full flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
              FocusGuard
            </h1>
          </div>
          <p className="text-gray-600 max-w-md mx-auto">
            Block distracting websites, set focus timers, and track your productivity with beautiful insights
          </p>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="block" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6 bg-white/50 backdrop-blur-sm border border-white/20">
            <TabsTrigger 
              value="block" 
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              <Shield className="w-4 h-4" />
              Block Sites
            </TabsTrigger>
            <TabsTrigger 
              value="blocked" 
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              <Timer className="w-4 h-4" />
              Blocked List
            </TabsTrigger>
            <TabsTrigger 
              value="insights" 
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              <Activity className="w-4 h-4" />
              Insights
            </TabsTrigger>
          </TabsList>

          <TabsContent value="block" className="animate-fade-in">
            <div className="grid gap-6">
              <AddBlockSite />
              <div className="bg-white/30 backdrop-blur-sm rounded-xl p-6 border border-white/20">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-5 h-5 text-purple-600" />
                  <h3 className="font-semibold text-purple-800">How it works</h3>
                </div>
                <div className="space-y-3 text-sm text-gray-700">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-semibold text-xs flex-shrink-0 mt-0.5">
                      1
                    </div>
                    <p>Enter the website URL you want to block (e.g., facebook.com)</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-semibold text-xs flex-shrink-0 mt-0.5">
                      2
                    </div>
                    <p>Optionally set a timer for temporary blocking</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-semibold text-xs flex-shrink-0 mt-0.5">
                      3
                    </div>
                    <p>When you try to visit the site, you'll see a beautiful block page instead</p>
                  </div>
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
        <div className="text-center mt-8 text-sm text-gray-500">
          <p>Stay focused, stay productive! 🚀</p>
        </div>
      </div>
    </div>
  );
};

export default Index;
