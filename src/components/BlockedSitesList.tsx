
import React, { useState, useEffect } from 'react';
import { Trash2, Timer, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface BlockedSite {
  domain: string;
  timer: number | null;
}

const BlockedSitesList = () => {
  const [blockedSites, setBlockedSites] = useState<BlockedSite[]>([]);

  useEffect(() => {
    loadBlockedSites();
    const interval = setInterval(loadBlockedSites, 1000); // Update every second for timers
    return () => clearInterval(interval);
  }, []);

  const loadBlockedSites = () => {
    // Check if we're in a Chrome extension context
    if (typeof window !== 'undefined' && window.chrome?.runtime?.sendMessage) {
      try {
        window.chrome.runtime.sendMessage({ action: 'getBlocked' }, (response) => {
          if (window.chrome?.runtime?.lastError) {
            console.log('Chrome runtime error:', window.chrome.runtime.lastError);
            // Use demo data as fallback
            setDemoData();
            return;
          }
          if (response && response.blocked) {
            setBlockedSites(response.blocked);
          }
        });
      } catch (error) {
        console.log('Extension API not available, using demo data');
        setDemoData();
      }
    } else {
      // Fallback for web preview
      setDemoData();
    }
  };

  const setDemoData = () => {
    const demoSites: BlockedSite[] = [
      { domain: 'facebook.com', timer: Date.now() + 1800000 }, // 30 minutes from now
      { domain: 'twitter.com', timer: null },
      { domain: 'youtube.com', timer: Date.now() + 600000 }, // 10 minutes from now
    ];
    setBlockedSites(demoSites);
  };

  const unblockSite = (domain: string) => {
    if (typeof window !== 'undefined' && window.chrome?.runtime?.sendMessage) {
      try {
        window.chrome.runtime.sendMessage({ 
          action: 'unblockSite', 
          domain 
        }, () => {
          if (window.chrome?.runtime?.lastError) {
            console.log('Chrome runtime error:', window.chrome.runtime.lastError);
            return;
          }
          loadBlockedSites();
        });
      } catch (error) {
        console.log('Extension API not available');
        // Remove from demo data
        setBlockedSites(sites => sites.filter(site => site.domain !== domain));
      }
    } else {
      // Fallback for web preview - remove from local state
      setBlockedSites(sites => sites.filter(site => site.domain !== domain));
    }
  };

  const formatTimeLeft = (timer: number) => {
    const timeLeft = Math.max(0, timer - Date.now());
    const minutes = Math.floor(timeLeft / 60000);
    const seconds = Math.floor((timeLeft % 60000) / 1000);
    
    if (timeLeft <= 0) return 'Expired';
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <Card className="w-full bg-gradient-to-br from-white to-purple-50 border-purple-100">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-purple-800 text-lg">
          <Globe className="w-4 h-4" />
          Blocked Sites ({blockedSites.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {blockedSites.length === 0 ? (
          <div className="text-center py-6 text-gray-500">
            <Globe className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No sites blocked yet</p>
            <p className="text-xs">Start by adding a website to block</p>
          </div>
        ) : (
          blockedSites.map((site) => (
            <div
              key={site.domain}
              className="flex items-center justify-between p-2 bg-white rounded-lg border border-purple-100 shadow-sm hover:shadow-md transition-all duration-200"
            >
              <div className="flex-1 min-w-0">
                <div className="font-medium text-gray-800 text-sm truncate">{site.domain}</div>
                {site.timer && (
                  <div className="flex items-center gap-1 text-xs text-orange-600 mt-1">
                    <Timer className="w-3 h-3" />
                    {formatTimeLeft(site.timer)}
                  </div>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => unblockSite(site.domain)}
                className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0"
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
};

export default BlockedSitesList;
