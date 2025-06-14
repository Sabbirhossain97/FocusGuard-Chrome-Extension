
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
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({ action: 'getBlocked' }, (response) => {
        if (response && response.blocked) {
          setBlockedSites(response.blocked);
        }
      });
    }
  };

  const unblockSite = (domain: string) => {
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({ 
        action: 'unblockSite', 
        domain 
      }, () => {
        loadBlockedSites();
      });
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
        <CardTitle className="flex items-center gap-2 text-purple-800">
          <Globe className="w-5 h-5" />
          Blocked Sites ({blockedSites.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {blockedSites.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Globe className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No sites blocked yet</p>
            <p className="text-sm">Start by adding a website to block</p>
          </div>
        ) : (
          blockedSites.map((site) => (
            <div
              key={site.domain}
              className="flex items-center justify-between p-3 bg-white rounded-lg border border-purple-100 shadow-sm hover:shadow-md transition-all duration-200"
            >
              <div className="flex-1">
                <div className="font-medium text-gray-800">{site.domain}</div>
                {site.timer && (
                  <div className="flex items-center gap-1 text-sm text-orange-600 mt-1">
                    <Timer className="w-3 h-3" />
                    {formatTimeLeft(site.timer)}
                  </div>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => unblockSite(site.domain)}
                className="text-red-500 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
};

export default BlockedSitesList;
